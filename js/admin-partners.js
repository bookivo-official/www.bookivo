'use strict';
window.partnerAdmin = async function (view, config, current, notice) {
  const token = sessionStorage.bv_admin;
  const active = () => current() && token === sessionStorage.bv_admin;
  let period = 7, selected = '', model;
  const rupees = n => '₹' + Number(n).toLocaleString('en-IN');
  const india = value => new Date(Date.parse(value) + 19800000).toISOString();
  const sum = (rows, key) => rows.reduce((n,r) => n + Number(r[key]),0);
  async function call(action,args={}) {
    const response = await fetch(config.url+'/rest/v1/rpc/bp_admin',{
      method:'POST',headers:{apikey:config.publishableKey,'Content-Type':'application/json'},
      body:JSON.stringify({session_token:token,action,args})
    });
    const result=await response.json();
    if (!response.ok) throw Error(result.message || 'Unable to load affiliate data');
    return result;
  }
  async function load() {
    model=await call('overview');
    if(active()) draw();
  }
  function draw(){
    const people=model.partners, person=people.find(p=>p.id===selected);
    const history=model.sales.filter(s=>!selected || s.partner===selected);
    const today=india(new Date().toISOString()).slice(0,10), end=Date.parse(today);
    const first=period?end-(period-1)*86400000:history.reduce((n,s)=>Math.min(n,Date.parse(india(s.paid).slice(0,10))),end);
    const rows=history.filter(s=>Date.parse(india(s.paid).slice(0,10))>=first);
    const points=new Map();
    if(period===1) for(let i=0;i<24;i++) points.set(String(i).padStart(2,'0')+':00',0);
    else for(let t=first;t<=end;t+=86400000) points.set(new Date(t).toISOString().slice(0,period?10:7),0);
    for(const s of rows){const d=india(s.paid), k=period===1?d.slice(11,13)+':00':d.slice(0,period?10:7);points.set(k,(points.get(k)||0)+1);}
    const queue=model.payouts.filter(x=>!selected||x.partner===selected);
    view.innerHTML='<div class="partner-admin"><h1>BOOKIVO Affiliate</h1><div class="fields"><label>Sales period<select id="partnerPeriod">'+options([[1,'Today'],[7,'Last 7 days'],[30,'Last 30 days'],[0,'All time']],period)+'</select></label><label>Partner account<select id="partnerPerson">'+options([['','All partners'],...people.map(p=>[p.id,p.email+' · '+p.code])],selected)+'</select></label><button id="partnerRefresh">Refresh</button></div><div class="metrics">'+metric('Confirmed sales',rows.length)+metric('Eligible ebook value',money(sum(rows,'basis')))+metric('Commission earned',rupees(sum(rows,'earned')))+metric('Partner accounts',people.length)+'</div>'+graph('Affiliate sales',Array.from(points),'#7254ef',String)
      +(person?'<section class="box"><h2>'+esc(person.code)+'</h2><p>'+esc(person.email)+' · Joined '+esc(india(person.joined).slice(0,10))+'</p><p>Pending '+rupees(person.wallet.pending)+' · Available '+rupees(person.wallet.available)+' · In progress '+rupees(person.wallet.reserved)+' · Paid '+rupees(person.wallet.paid)+'</p></section>':'')
      +'<section class="box"><h2>Commission boosts</h2><form id="partnerBoost"><label>Permanent commission (%)<input name="rate" type="number" min="21" max="40" value="40" required></label><button class="primary">Generate single-use code</button></form><ul>'+model.boosts.map(b=>'<li><code>'+esc(b.code)+'</code> · '+esc(b.rate)+'% · '+esc(people.find(p=>p.id===b.claimed)?.code||'Available')+'</li>').join('')+'</ul></section><section class="box"><h2>Withdrawals</h2>'+(!queue.length?'<p>No withdrawal requests.</p>':'')+queue.map(x=>'<article><strong>'+esc(x.method)+' · '+rupees(x.amount)+'</strong><p>'+esc(x.email)+' · '+esc(x.phone)+' · '+esc(x.destination||"Gift card delivery")+'</p><p>'+esc(x.state)+' · '+esc(india(x.created).slice(0,16).replace("T"," "))+' IST · '+esc(x.reference||"")+'</p>'+(x.state==='Requested'?'<form class="resolve"><input type="hidden" name="id" value="'+esc(x.id)+'"><label>Delivery reference or decline reason<input name="reference" maxlength="180" required></label><select name="state" aria-label="Payout decision"><option>Paid</option><option>Declined</option></select><button>Record decision</button></form>':'')+'</article>').join('')+'</section><section class="box"><h2>Attributed orders</h2>'+(!rows.length?'<p>No confirmed sales in this period.</p>':'')+rows.map(r=>'<p><strong>'+esc(people.find(p=>p.id===r.partner)?.code)+'</strong> · '+esc(india(r.paid).slice(0,10))+' · '+esc(r.items.map(i=>i.title).join(", "))+' · '+rupees(r.earned)+' at '+esc(r.rate)+'% · '+esc(r.id)+'</p>').join('')+'</section></div>';
    view.querySelector('#partnerPeriod').onchange=e=>{period=Number(e.target.value);draw();};
    view.querySelector('#partnerPerson').onchange=e=>{selected=e.target.value;draw();};
    view.querySelector('#partnerRefresh').onclick=safe(load);
    for(const form of view.querySelectorAll('form'))form.onsubmit=safe(async e=>{
      e.preventDefault();e.stopPropagation();
      const v=Object.fromEntries(new FormData(form)), boost=form.id==='partnerBoost';
      if(!await confirmBox(boost?'<h2>Create a '+esc(v.rate)+'% boost?</h2>':'<h2>Mark this withdrawal '+esc(v.state)+'?</h2>',0,'Confirm'))return;
      const result=await call(boost?'boost':'resolve',v);
      if(!active())return;
      if(boost){notice('Boost created: '+result);await load();}else{model=result;draw();notice('Withdrawal updated');}
    });
  }
  view.innerHTML='<p role="status">Loading affiliate accounts…</p>';
  await load();
};
