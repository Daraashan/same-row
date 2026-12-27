/* films people around you are looking up: Wikipedia's most read pages in this country over seven days, kept to new films */
const TKEY='samerow.trend';
const TREND={
  list:[],cc:'IN',at:0,busy:null,bad:false,
  /* the country comes from the phone's clock and language, never from its location */
  here(){const z=Intl.DateTimeFormat().resolvedOptions().timeZone||'';if(/Kolkata|Calcutta/.test(z))return'IN';const r=(navigator.language||'').split('-').pop();return/^[A-Z]{2}$/.test(r)?r:'IN'},
  place(){try{return new Intl.DisplayNames('en',{type:'region'}).of(this.cc)}catch{return'your country'}},
  open(){
    if(DEMO){this.list=ITEMS.filter(i=>i.k==='film');return}
    try{const d=JSON.parse(localStorage.getItem(TKEY));if(d&&d.v===1&&d.cc===this.here()&&Array.isArray(d.list)){this.list=d.list;this.at=d.at}}catch{}this.cc=this.here()},
  /* what the page is, in its own few words: "2026 Marvel Studios film" ends in film, "Indian film actor" and "film series" do not */
  isFilm(t,d){const w=d.split(/,? (?:by|produced|directed|co-directed|based|starring|from|written|of|in|about|set|featuring|with|scheduled) /i)[0].trim();return/\bfilm$/i.test(w)&&!/^(blue|adult) film/i.test(t)&&!/porn|erotic|adult/i.test(d)&&Math.max(...(`${d} ${t}`.match(/\b20\d\d\b/g)||[0]))>=new Date().getFullYear()-1},
  async ask(u){for(let n=0;;n++){try{return await J(u)}catch(e){if(n>2)throw e;await new Promise(r=>setTimeout(r,1500*2**n))}}},
  async fetch(cc){
    const day=n=>new Date(Date.now()-n*864e5).toISOString().slice(0,10).replaceAll('-','/');
    const days=(await Promise.all([1,2,3,4,5,6,7,8,9].map(n=>J(`https://wikimedia.org/api/rest_v1/metrics/pageviews/top-per-country/${cc}/all-access/${day(n)}`).then(d=>d.items[0].articles).catch(()=>null)))).filter(Boolean).slice(0,7);
    if(days.length<3)throw Error('days');
    const sum=new Map();days.flat().forEach(a=>{if(a.project==='en.wikipedia'&&!/^(Special|File|Portal|Wikipedia|Help|Category|Template|Main_Page|List_of)/.test(a.article))sum.set(a.article,(sum.get(a.article)||0)+(a.views_ceil||0))});
    const top=[...sum].sort((a,b)=>b[1]-a[1]).slice(0,400).map(x=>x[0].replaceAll('_',' ')),wd=[];
    /* one request at a time, and only until there are enough films: Wikipedia turns away bursts */
    for(let k=0;k<top.length&&wd.length<20;k+=50){
      const s=top.slice(k,k+50),q={},was={},d=(await this.ask('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({action:'query',format:'json',prop:'description|pageprops',ppprop:'wikibase_item',redirects:1,titles:s.join('|'),origin:'*'}))).query;
      [...(d.normalized||[]),...(d.redirects||[])].forEach(r=>was[r.to]=was[r.from]||r.from);
      Object.values(d.pages||{}).forEach(p=>{if(p.pageprops?.wikibase_item&&this.isFilm(p.title,p.description||''))q[was[p.title]||p.title]=p.pageprops.wikibase_item});
      s.forEach(t=>{if(q[t]&&!wd.includes(q[t]))wd.push(q[t])});
    }
    if(!wd.length)throw Error('none');
    /* the film's exact IMDb number, for all of them in one question */
    const r=await this.ask('https://query.wikidata.org/sparql?'+new URLSearchParams({format:'json',query:`SELECT ?i ?t WHERE { VALUES ?i { ${wd.map(w=>'wd:'+w).join(' ')} } ?i wdt:P345 ?t }`})),im={};
    r.results.bindings.forEach(b=>{if(/^tt\d+$/.test(b.t.value))im[b.i.value.split('/').pop()]??=b.t.value});const tt=[...new Set(wd.map(w=>im[w]).filter(Boolean))];
    const old=iso(new Date(Date.now()-240*864e5)),yr=new Date().getFullYear();
    const got=await Promise.all(tt.map(id=>J(`https://v3-cinemeta.strem.io/meta/movie/${id}.json`).then(({meta:m})=>{
      if(!m?.name||!m.poster)return null;const rel=(m.released||'').slice(0,10),y=+(m.releaseInfo||m.year||rel).toString().slice(0,4)||0;
      if(rel?rel<old:y<yr)return null;
      return{id:'f'+id,t:m.name.replace(/\s+/g,' ').trim(),k:'film',by:[].concat(m.director||[])[0]||'',y,rel,minutes:parseInt(m.runtime)||0,img:`https://images.metahub.space/poster/medium/${id}/img`}}).catch(()=>null)));
    return got.filter(Boolean).slice(0,12);
  },
  /* once every 12 hours; what was there before stays on screen meanwhile */
  load(){
    if(DEMO&&this.list.length||Date.now()-this.at<432e5&&this.list.length)return;
    return this.busy||=this.fetch(this.cc).then(l=>{if(l.length<4)throw Error('few');this.list=l;this.at=Date.now();this.bad=false;try{localStorage.setItem(TKEY,JSON.stringify({v:1,cc:this.cc,at:this.at,list:l}))}catch{}}).catch(()=>{this.bad=true}).finally(()=>{this.busy=null;if(!L.length)draw();else later1=true});
  }
};
TREND.open();
