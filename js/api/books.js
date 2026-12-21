'use strict';
(function (w) {
  const books = w.Bookivo.Data.books;
  const topics=[
  "pizza burger food junk jung fast meals meal cooking kitchen recipes recipe bachelor bachelors budget hostel student snacks snack breakfast dinner lunch supper indian veg vegetarian chicken rice curry dal roti chapati noodles maggi pasta biryani sandwich egg eggs paneer bread salad healthy diet fruit sweets dessert drinks tea coffee chocolate garlic potatoes potato fries soup cheese butter momo momos poha idli paratha chaat pav dosa fish meat vegan masala tasty hungry khana cook cookbook chef tiffin restaurant street takeaway baking cake ramen sushi tacos wrap rolls",
  "portrait cinematic portraits girl girls selfie women woman photography photo pictures image generation prompts prompt artistic ai floral dream beauty flash posing poses editing retouch lighting sunset sunrise violet black red golden hour glamour fashion camera lens studio model headshot bokeh style makeup pretty elegant crimson fantasy flowers roses butterfly silver hair collage aesthetic rockstar anime desi sari instagram pinterest dreamy faces",
  "tools toolkit productivity beginner free software apps automation writing design coding images video editing research assistant chatgpt gemini canva generate content creators artificial intelligence chatbot ai machine learning quick guide technology digital marketing work office documents presentations spreadsheets summaries notes captions graphics audio voice text creative search internet web email workflow beginners shortcuts online platforms ten useful",
  "rich wealth wealthy money finance financial finances personal savings saving save invest investing investments stocks cash bank debt credit loan interest compound compounding inflation assets liabilities networth budget budgeting salary income expenses expense spending retirement emergency fund freedom rupees millionaire richdad paisa mutual funds planning goals portfolio independence earning earn investment bills mindset psychology capital banking surplus tracker wallet",
  "discipline habits habit motivation productivity self care selfcare wellness yourself routine growth improvement mindset focus attention procrastination goals planning daily actions consistency distractions willpower confidence change progress atomic deep work time morning evening journal journaling reflection balance reset energy burnout stress health better life development success personal boundaries schedule tracker challenges action grit purpose resilience organisation tasks priorities",
  "rich wealth business startup startups entrepreneur entrepreneurship profit revenue company launch sales success idea ideas strategy earning earn income founder market customer customers pricing demand validation product service capital growth shop venture small scale online commerce ecommerce freelance freelancing hustle side value lean prototype test costs margin operations management team leadership risk profitable cashflow brand investment money millionaire opportunity funding",
  "portrait portraits photography selfies creative cinematic girls women pictures poses girl photo photos shoot photoshoot images ai generation prompts prompt realistic lighting shadows camera fashion style mood beauty editing glamour makeup hair reference character scenery looks outfit indian traditional western modern social instagram profile dp wallpaper backgrounds avatar digital filters colours model posing trendy viral inspiration angles film personal branding",
  "communication talk speaking speech public listening listen conversation difficult negotiation feedback conflict presentation language english confidence clarity relationships empathy assertive boundaries requests storytelling messages writing interview networking workplace team social skills leadership persuasion verbal nonverbal body tone voice expression discussion disagreement conversations dialogue question questions rapport respect explain pitches nervous audience practice fluency articulation",
  "psychology mind behaviour behavior thinking thoughts decisions decision emotions emotional patterns awareness bias biases brain perception mental habits mistakes empathy assumptions judgement cognitive stress feeling feelings relationships personality reactions motivation memory attention beliefs trust reasoning understanding people influence intuition first impressions fear social pressure expectations triggers self reflection curiosity confidence perspective learning observation human mindset",
  "learning learn study studying school college exam exams test memory recall practice revision remember spaced repetition knowledge notes students student education marks grades skills reading concentration focus timetable schedule lessons review flashcards active retention forgetting concepts understanding mastery techniques methods productivity science brain planning syllabus questions quiz academic homework teaching smarter speed preparation",
  "marketing sales sell selling leads lead pitch offer advertising ads outreach follow conversion customer clients funnel targeting branding audience positioning strategy ecommerce revenue growth entrepreneurship persuasion business campaign copywriting analytics content internet social instagram traffic promotions product launch research demand pricing negotiation closing objections referral retention service value prospects email digital message brand online customers freelance",
  "ai artificial intelligence machine learning generative prompts prompting prompt chatgpt gemini automation productivity research writing assistant workflows language models llm chatbot questions answers accuracy editing instructions critical thinking tools digital software office work coding data analysis technology creative content design tasks planning context examples hallucinations verification check facts bias safety privacy documents summary brainstorming"
];
  for(const [i,terms] of topics.entries()){
    const book=books.find(b=>b.id===(i?'book-'+(i+1):'cookbook'));
    book.tags=[...new Set([...(book.tags||[]),...terms.split(' ')])];
  }
  // Audio products are separate entitlements, never part of the ebook catalogue.
  const B=w.Bookivo;
  const audioBooks=B.Pricing.seriesIds.map(id=>{
    const parent=books.find(b=>b.id===id);
    return {id:id.replace('book-','audio-'),parent:id,slug:parent.slug+'-hindi-audio',
      title:parent.title+' · Hindi audio',cover:parent.cover,price:19,audio:true};
  });
  B.Audio={
    async mount(host,parentId){
      const item=audioBooks.find(a=>a.parent===parentId);
      if(!item)return;
      const btn=document.createElement('button');
      btn.type='button';btn.className='bv-listen';
      btn.innerHTML='<span>▶ &nbsp;Hindi audio summary<small>30 min · MP3 · Separate purchase</small></span><strong>Buy ₹19</strong>';
      host.append(btn);
      const showOwned=()=>{
        btn.dataset.owned='true';btn.disabled=false;
        btn.querySelector('small').textContent='30 min · On My Shelf';
        btn.querySelector('strong').textContent='Listen →';
        btn.onclick=()=>location.assign(new URL('read.html?book='+item.id,document.baseURI));
      };
      btn.onclick=async()=>{
        if(!B.AuthStore.get()){B.Api.orders.signIn();return;}
        btn.disabled=true;
        try{
          if(await B.Api.orders.owns(item.id)){showOwned();btn.onclick();return;}
          await B.Checkout.open(item,{series:true});
        }catch(e){B.Toast.show(e.message,'error');}
        finally{btn.disabled=false;}
      };
      if(B.AuthStore.get() && await B.Api.orders.owns(item.id).catch(()=>false))showOwned();
    }
  };
  const words=value=>value.toLowerCase().replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
  function ranked(items,q){
    const query=words(q).filter(t=>!['for','the','to','how','a','an','of','book','books','about','i','me','want','on','please'].includes(t));
    if(!query.length)return /book/i.test(q)?items:[];
    return items.map(book=>{
      const title=words(book.title), keys=words([book.subtitle,book.category,book.author,...book.tags].join(' '));
      const score=query.reduce((n,t)=>n+(title.includes(t)?9:keys.includes(t)?5:t.length>=3&&[...title,...keys].some(k=>k.startsWith(t))?2:0),0);
      return {book,score};
    }).filter(x=>x.score).sort((a,b)=>b.score-a.score).map(x=>x.book);
  }
  w.Bookivo.Api.books = {
    async categories() { return w.Bookivo.Data.categories.slice(); },
    async list(filters) { let list = books.filter(book => book.catalog !== false); const f = filters || {}; if (f.category) list = list.filter(b => (b.id==="book-5" && w.Bookivo.Dom.slug(f.category)==="self-care") || b.category.toLowerCase() === f.category.toLowerCase() || w.Bookivo.Dom.slug(b.category) === f.category); if (f.badge) list = list.filter(b => b.badges.includes(f.badge)); if (f.q) list = ranked(list,f.q); if (f.maxPrice) list = list.filter(b => b.price <= Number(f.maxPrice)); if (f.sort === 'price-low') list.sort((a,b) => a.price-b.price); if (f.sort === 'price-high') list.sort((a,b) => b.price-a.price); if (f.sort === 'newest') list.sort((a,b) => new Date(b.releasedAt)-new Date(a.releasedAt)); if (f.sort === 'popular') list.sort((a,b) => Number(b.badges.includes('bestseller'))-Number(a.badges.includes('bestseller'))); return list; },
    async get(slug) { return books.find(b => b.slug === slug || b.id === slug) || audioBooks.find(b=>b.id===slug) || null; },
    async search(query) { const q = String(query || '').trim(); return q ? ranked(books.filter(b=>b.catalog!==false),q).slice(0, 6) : []; }
  };
})(window);

