CREATE OR REPLACE FUNCTION public.bv_prepare(p_user uuid, p_id uuid, p_books text[], p_coupon text, p_bits integer, p_expected integer)
 RETURNS bv_orders
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare result public.bv_orders; balance integer; rate integer; total integer; used integer:=0;
  offer public.bv_offers; remaining int; item public.bv_books; discount integer; eligible integer; ordered text[]; remainder integer; line record; take integer;
begin
  if (select disabled from public.bv_controls where id=1) then raise exception 'BOOKIVO is temporarily unavailable';end if;
  select bits into strict balance from public.bv_profiles where id=p_user for update;
  select array_agg(s order by s) into ordered from unnest(p_books) s;
  if cardinality(ordered) is null or cardinality(ordered) not between 1 and 20 or p_bits<0 or (p_bits>0 and p_coupon<>'') then raise exception 'Invalid selection'; end if;
  update public.bv_orders set status='expired'
    where user_id=p_user and status in ('pending','failed') and created_at<=now()-interval '15 minutes';
  select * into result from public.bv_orders where id=p_id;
  if not found and not exists(select 1 from public.bv_guest_checkout where order_id=p_id) then
    -- Signed-in users can resume matching orders across devices. Guests must prove the original ID.
    select o.* into result from public.bv_orders o where o.user_id=p_user and o.status in ('pending','failed')
      and o.coupon=p_coupon and o.requested_bits=p_bits and o.amount=p_expected
      and ordered=(select array_agg(i.book_id order by i.book_id) from public.bv_order_items i where i.order_id=o.id)
      order by o.created_at desc limit 1;
  end if;
  if result.id is not null then
    if result.user_id<>p_user or result.coupon<>p_coupon or result.requested_bits<>p_bits or ordered is distinct from
      (select array_agg(book_id order by book_id) from public.bv_order_items where order_id=result.id)
    then raise exception 'This payment session has ended.'; end if;
    if result.amount is distinct from p_expected then raise exception 'The total changed. Refresh checkout.'; end if;
    return result;
  end if;
  if (select count(*) from public.bv_orders where user_id=p_user and created_at>now()-interval '15 minutes')>=5 then raise exception 'You can start 5 checkouts in 15 minutes. Please try again when the oldest one expires.'; end if;
  if (select count(*) from public.bv_books where active and id=any(ordered))<>cardinality(ordered) then raise exception 'An ebook is unavailable for purchase'; end if;
  if exists(select 1 from public.bv_library where user_id=p_user and book_id=any(ordered) and revoked_at is null) then raise exception 'An ebook is already on your shelf'; end if;
  if p_coupon<>'' then
    select * into offer from public.bv_offers where (code=p_coupon and code<>'PARTNER_PATTERN' or code='PARTNER_PATTERN' and p_coupon ~ '^BOOKIVO[0-9]{3,}$') and enabled and (starts is null or starts<=now()) and (expires is null or expires>now()) and (not day19 or extract(day from now() at time zone 'Asia/Kolkata')=19) order by (code=p_coupon) desc limit 1;
    if not found then raise exception 'Coupon unavailable';end if;
    if not exists(select 1 from public.bv_books where id=any(ordered) and id<>'book-4' and price_paise>offer.minimum and (offer.book_ids is null or id=any(offer.book_ids))) then raise exception 'Coupon does not apply to these ebooks';end if;
    select least(coalesce(offer.cap,2147483647),sum(price_paise) - case when offer.percent=100 then 0 else 100 end) into remaining from public.bv_books where id=any(ordered);
  end if;
  select balance-coalesce(sum(bits_used),0) into balance from public.bv_orders where user_id=p_user and status in ('pending','failed');
  insert into public.bv_orders(id,user_id,amount,requested_bits,coupon) values(p_id,p_user,100,p_bits,p_coupon);
  total:=0;
  for item in select * from public.bv_books where id=any(ordered) order by id loop
    eligible:=case when item.price_paise>9900 then floor(item.price_paise*.20/100)::int else 0 end;
    discount:=least(eligible,greatest(0,least(balance,p_bits)-used));
    used:=used+discount;
    discount:=discount*100;
    if p_coupon<>'' and item.id<>'book-4' and item.price_paise>offer.minimum and (offer.book_ids is null or item.id=any(offer.book_ids)) then
      discount:=least(remaining,round(item.price_paise::numeric*offer.percent/100)::int);
      remaining:=remaining-discount;
    end if;
    insert into public.bv_order_items values(p_id,item.id,item.price_paise,discount);
    total:=total+item.price_paise-discount;
  end loop;
  remainder:=total%100;
  for line in select oi.book_id,oi.price-oi.discount as payable from public.bv_order_items oi where oi.order_id=p_id and oi.book_id<>'book-4' order by oi.discount desc, oi.book_id desc loop
    take:=least(remainder,line.payable);update public.bv_order_items set discount=bv_order_items.discount+take where order_id=p_id and book_id=line.book_id;remainder:=remainder-take;
    exit when remainder=0;
  end loop;
  total:=total-total%100;
  if used<>p_bits then raise exception 'Bits balance or redemption limit has changed'; end if;
  if total is distinct from p_expected then raise exception 'The total changed. Refresh checkout.'; end if;
  update public.bv_orders set amount=total,bits_used=used where id=p_id returning * into result;
  if total=0 then
    if p_coupon='' or offer.percent is distinct from 100 then raise exception 'A full discount coupon is required'; end if;
    perform public.bv_settle(p_id,'paid',0,'INR','coupon:' || p_id::text,'coupon_redemption');
    select * into strict result from public.bv_orders where id=p_id;
  end if;
  return result;
end $function$;
-- Expire abandoned sessions even if nobody returns. Keep payment records for verified late webhooks.
update public.bv_orders set status='expired'
where status in ('pending','failed') and created_at<=now()-interval '15 minutes';
do $job$
begin
  if exists(select from pg_extension where extname='pg_cron') then
    perform cron.schedule('bookivo-expire-checkouts','* * * * *',
      $cleanup$update public.bv_orders set status='expired'
        where status in ('pending','failed') and created_at<=now()-interval '15 minutes'$cleanup$);
  end if;
end $job$;

