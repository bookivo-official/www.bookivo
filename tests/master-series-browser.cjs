// Chrome runs against a local copy. External traffic is intercepted, including all account and payment requests.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),assert=require('node:assert/strict');
const {chromium}=require('playwright-core');
const root=path.resolve(__dirname,'..'), uid='10000000-0000-0000-0000-000000000001';
const user={id:uid,email:'reader@example.test',role:'authenticated',aud:'authenticated',user_metadata:{username:'Shelf tester'},email_confirmed_at:new Date().toISOString()};
const expiry=Math.floor(Date.now()/1000)+3600;
const jwt=[{alg:'HS256',typ:'JWT'},{sub:uid,exp:expiry,iat:expiry-3600,role:'authenticated',aud:'authenticated'}].map(o=>Buffer.from(JSON.stringify(o)).toString('base64url')).join('.')+'.fixture';
const session={user,access_token:jwt,refresh_token:'browser-test-only',expires_at:expiry,expires_in:3600,token_type:'bearer'};
const book={id:'book-2',title:'Turn Your Photos Into Cinematic Masterpieces',subtitle:'25 portrait prompts',pages:30,cover:'BOOK-2/images/portrait-prompts-3d-cover.png',storage_prefix:'cinematic-prompts'};
const row={user_id:uid,book_id:book.id,book,reading_status:'currently_reading',last_page:17,revision:1,purchased_at:'2026-11-20T00:00:00Z'};
const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  const file=path.resolve(root,'.'+pathname+(pathname.endsWith('/')?'index.html':''));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  const type={'.js':'text/javascript','.html':'text/html','.css':'text/css','.png':'image/png'}[path.extname(file)];
  res.setHeader('Content-Type',type||'application/octet-stream');fs.createReadStream(file).pipe(res);
});
(async()=>{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'C:/Program Files/Google/Chrome/Application/chrome.exe',headless:true});
  try{
    const ctx=await browser.newContext({permissions:['clipboard-read','clipboard-write']}),page=await ctx.newPage(),errors=[],writes=[],loads=[];
    await ctx.addInitScript(args=>{if(innerWidth>500)localStorage.setItem('sb-xwfzuqbkckmmzzidmsgf-auth-token',JSON.stringify(args))},session);
    let entries=[],missing=false,libraryError=false;
    await ctx.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.origin===origin || url.protocol==='blob:')return route.continue();
      if(!url.hostname.endsWith('.supabase.co'))return route.abort();
      const endpoint=url.pathname.split('/').pop(),method=route.request().method();
      async function reply(data,status=200){return route.fulfill({status,json:data,headers:{'access-control-allow-origin':'*'}});}
      if(method==='OPTIONS')return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-methods':'GET,POST,OPTIONS','access-control-allow-headers':'*'}});
      if(url.pathname.startsWith('/storage/')){
        loads.push(endpoint);
        if(endpoint==='book.pdf'){
          const slug=url.pathname.split('/').at(-2);
          const source=process.env['TEST_'+slug.split('-').at(-1).toUpperCase()+'_PDF'];
          return route.fulfill({...(source?{path:source}:{body:await (async()=>{const pdf=await require('../js/vendor/pdf-lib.min.js').PDFDocument.create();pdf.addPage();return Buffer.from(await pdf.save())})()}),contentType:'application/pdf',headers:{'access-control-allow-origin':'*'}});
        }
        if(endpoint==='prompts.json'){
          const data=process.env.BOOKIVO_TEST_PROMPTS ? JSON.parse(fs.readFileSync(process.env.BOOKIVO_TEST_PROMPTS,'utf8')) : {17:'Offline clipboard test'};
          return reply(data);
        }
        if(missing)return reply({message:'Missing'},404);
        const folder = url.pathname.includes('/bachelor-cookbook/') ? process.env.BOOKIVO_TEST_COOKBOOK_IMAGES : process.env.BOOKIVO_TEST_IMAGES;
        const image = folder ? path.join(folder,endpoint) : path.join(root,book.cover);
        return route.fulfill({path:image,contentType:'image/png',headers:{'access-control-allow-origin':'*'}});
      }
      if(endpoint==='bv_public_settings')return reply({disabled:false,offers:[{code:'BOOKIVO',percent:2,minimum:10000,cap:null,listed:true,show_product:true,book_ids:['book-3']}],banner:'BOOKIVO'});
      if(endpoint==='bv_books')return reply([{id:'cookbook'},{id:'book-2'},{id:'book-3'},{id:'book-4'},{id:'book-5'},{id:'book-6'}].filter(b=>!url.searchParams.get('id')||url.searchParams.get('id').includes(b.id)));
      if(endpoint==='user')return reply(user);
      if(endpoint==='bv_profiles')return reply({bits:0,welcome_state:'dismissed'});
      if(endpoint==='bv_library')return libraryError?reply({message:'Offline'},503):reply(entries);
      if(endpoint==='bookivo-store'){const body=route.request().postDataJSON();writes.push(body);
        const series=['book-4','book-5','book-6'];
        if(body.action==='status')return reply({status:'paid',amount:14900,items:series.map(id=>({id}))});
        if(body.action==='guest-library')return reply(body.book?{url:'https://fixture.supabase.co/storage/test/book.pdf'}:{rows:series.map(book_id=>({book_id,last_page:1,reading_status:'next_up'}))});
        if(body.action==='coupon')return reply(body.code==='BOOKIVO'?{valid:true,message:'Coupon applied successfully.',offer:{code:'BOOKIVO',percent:2,minimum:10000,cap:null,book_ids:['book-3']}}:{valid:false,message:'You entered the wrong coupon code.'});if(body.action==='prime')return reply({reply:'Once payment is confirmed, open My Shelf.'});return body.action==='checkout'?reply({id:body.id,session:'offline-session',mode:'production',expiresAt:Date.now()+900000}):reply({revision:body.revision+1});}
      return reply([]);
    });
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(10000);


    for(const width of [1366,360]){
      await page.setViewportSize({width,height:820});
      await page.goto(origin+'/master-money/');
      await page.locator('.master-audio').waitFor();
      if(width>500){
        await page.locator('#zoneCenter').click();
        const img=page.locator('#lightboxImg');
        await img.waitFor();
        await img.evaluate(el=>el.decode());
        await img.hover();
        for(let i=0;i<6;i++)await page.mouse.wheel(0,-100);
        await page.waitForFunction(()=>document.querySelector('#lightboxImg').style.transform.includes('scale(1.'));
        const offset=()=>img.evaluate(el=>new DOMMatrix(getComputedStyle(el).transform).m41);
        await page.mouse.move(650,400);
        assert.equal(await offset(),0);
        await page.mouse.down();
        await page.mouse.move(1350,410,{steps:5});
        const moved=await offset();
        assert(moved>0);
        assert(await img.evaluate(el=>el.getBoundingClientRect().left<=el.parentElement.getBoundingClientRect().left+1));
        await page.mouse.up();
        await page.mouse.move(300,400);
        assert.equal(await offset(),moved);
        await page.keyboard.press('Escape');
      }
      assert.equal(await page.locator('.ms-banner').evaluate(el=>getComputedStyle(el).borderTopWidth),'5px');
      await page.locator('.ms-banner').scrollIntoViewIfNeeded();
      if(process.env.QA_DIR)await page.locator('.ms-banner').screenshot({path:path.join(process.env.QA_DIR,'banner'+width+'.png')});
      await page.locator('.ms-banner').click();
      await page.locator('#msBuy').waitFor();
      await page.locator('.chat-fab').waitFor({state:'attached'});
      assert.equal(await page.locator('.floating-actions').evaluate(el=>getComputedStyle(el).position),'fixed');
      for(const selector of ['.contact-fab','.chat-fab'])assert(await page.locator(selector).isVisible());
      assert.equal(await page.locator('#menuDrawer a[href="books.html"] + a').first().getAttribute('href'),'my-books.html');
      const headerSize=()=>page.locator('#siteHeader').evaluate(el=>[el.offsetHeight,el.querySelector('.brand img').offsetWidth]);
      const size=await headerSize();
      await page.evaluate(()=>scrollTo({top:45,behavior:'instant'}));
      await page.waitForFunction(()=>document.querySelector('#siteHeader').classList.contains('is-compact'));
      assert.deepEqual(await headerSize(),size);
      await page.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
      if(process.env.QA_DIR)await page.screenshot({path:path.join(process.env.QA_DIR,'ms'+width+'.png'),fullPage:width<500});
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
      for(let mask=0;mask<8;mask++){
        for(let j=0;j<3;j++)await page.locator('.ms-line input').nth(j).setChecked(!!(mask&(1<<j)));
        assert.equal(await page.locator('.ms-pay b').textContent(),'₹'+[0,59,99,158,99,158,198,149][mask]);
      }
      for(const total of [257,149]){
        await page.locator('.ms-code button').click();
        await page.locator('#msBuy').click();await page.locator('#checkoutModal').waitFor();
        assert.equal(await page.locator('[data-grand-total]').textContent(),'₹'+total);
        await page.keyboard.press('Escape');
      }
    }
    await page.evaluate(()=>{localStorage.clear();sessionStorage.setItem('bv_guest_token_test','fixture')});
    await page.goto(origin+'/thankyou.html?order_id=test');
    await page.locator('.paid-book').first().waitFor();
    assert.equal(await page.locator('.paid-book').count(),3);
    for(const [i,name] of ['money','yourself','business'].entries()){
      const row=page.locator('.paid-book').nth(i);
      const download=page.waitForEvent('download');
      await row.locator('button').click();
      const saved=await download;
      const lib=require('../js/vendor/pdf-lib.min.js');
      const linked=await lib.PDFDocument.load(fs.readFileSync(await saved.path()));
      for(const pdfPage of linked.getPages())assert.ok(pdfPage.node.Annots().asArray().some(ref=>linked.context.lookup(ref).toString().includes('https://bookivo.in/master-series.html')));
      assert.equal(saved.suggestedFilename(),'master-'+name+'.pdf');
      assert.equal(await row.locator('a').getAttribute('href'),'read.html?book=book-'+(4+i));
    }
    await page.locator('.paid-book a').first().click();
    await page.locator('[data-stage] iframe').waitFor();
    await page.goto(origin+'/my-books.html');
    await page.locator('.shelf-volume[href*="book-4"]').waitFor();
    assert.equal(await page.locator('.shelf-volume[href*="read.html"]').count(),3);
    assert.deepEqual(errors,[]);console.log('PASS series desktop + mobile');
  }finally{await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
