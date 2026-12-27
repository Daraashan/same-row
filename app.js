const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
/* made-up entries and friends only show at ?demo, for looking at designs */
const DEMO=/[?&]demo\b/.test(location.search),KEY=DEMO?'samerow.demo':'tagline.v2',MON=['January','February','March','April','May','June','July','August','September','October','November','December'];
const KIND={film:'Film',show:'Show',album:'Album',book:'Book'},ALL=[['all','All'],['film','Films'],['show','Shows'],['album','Albums'],['book','Books']];
const pad=n=>String(n).padStart(2,'0'),iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const TODAY=iso(new Date()),YDAY=iso(new Date(Date.now()-864e5)),YEAR=TODAY.slice(0,4);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const samples=()=>({log:LOG.map(([id,date,stars,line],n)=>({n:n+1,id,date,stars,line})),later:[...LATER],four:[...FOUR],items:[],demo:true,
  watch:{sev:{s:1,e:9,at:3,tv:'44933'},bear:{s:2,e:2,at:2,tv:'54198'},succ:{s:4,e:1,at:1,tv:'23470'}}});
let S;try{S=JSON.parse(localStorage.getItem(KEY))}catch{}
if(!S||!Array.isArray(S.log))S=DEMO?samples():{log:[],later:[],four:[],items:[],demo:false};
if(S.demo&&!DEMO){ /* older versions started with samples: take them out, keep what the person added */
  try{localStorage.setItem('tagline.before-clear',JSON.stringify(S))}catch{}
  const log=S.log.filter(e=>e.at),has=new Set(log.map(e=>e.id));
  S={...S,log,later:S.later.filter(id=>!LATER.includes(id)),four:S.four.filter(id=>has.has(id)),demo:false};delete S.game;
  try{localStorage.setItem(KEY,JSON.stringify(S))}catch{}
}
if(!DEMO)ITEMS.forEach(i=>{if(i.k==='show')i.by=''});
const by=Object.fromEntries([...ITEMS,...S.items].map(i=>[i.id,i]));
let save=()=>{const used=new Set([...S.log.map(e=>e.id),...S.later,...Object.keys(S.watch||={})]);S.items=Object.values(by).filter(i=>used.has(i.id)&&!ITEMS.includes(i));try{localStorage.setItem(KEY,JSON.stringify(S))}catch{toast('Could not save on this device')}};
let tab='home',filter='all',look='list',tops={},drafts={},found={},later1=false;
try{look=localStorage.getItem('samerow.look')||look}catch{}
const it=id=>by[id]||found[id];
/* the screen's full height, kept still while the keyboard is up */
let sizeW=0;const size=()=>{const w=innerWidth,h=$('#phone').clientHeight;if(w!==sizeW||h>size.h){sizeW=w;size.h=h;document.documentElement.style.setProperty('--h',h+'px')}};size();addEventListener('resize',size);

const vars=i=>`${i.c?`--c:${i.c};--f:${i.f||'#222'};`:''}--r:${i.r||(i.k==='album'?1:.667)}`;
const small=u=>u.replace('original_untouched','medium_portrait').replace('800x800bb','300x300bb').replace('poster/medium','poster/small');
const cv=(i,s)=>`<span class="cv" aria-hidden="true"${i.img?'':` data-i="${esc(i.id)}"`} style="${vars(i)}"><b>${esc(i.t)}</b>${i.img?`<img src="${esc(s?small(i.img):i.img)}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:''}</span>`;
const stars=n=>n?`<span class="st" role="img" aria-label="${n} out of 5 stars">${[1,2,3,4,5].map(k=>`<i${n>=k?' class="f"':n===k-.5?' class="h"':''}></i>`).join('')}</span>`:'';
const I={x:'<path d="M6 6l12 12M18 6L6 18"/>',back:'<path d="M15 5l-7 7 7 7"/>',go:'<path d="M9 5l7 7-7 7"/>',mark:'<path d="M6.500 4h11v16L12 16l-5.500 4z"/>',find:'<circle cx="11" cy="11" r="6.500"/><path d="M16 16l4.500 4.500"/>',list:'<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',grid:'<path d="M4 4h6.500v6.500H4zM13.500 4H20v6.500h-6.500zM4 13.500h6.500V20H4zM13.500 13.500H20V20h-6.500z"/>'};
const ico=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`;
const d8=d=>new Date(d+'T12:00'),fmt=(d,o)=>d8(d).toLocaleDateString('en-IN',{...o,...(d.slice(0,4)!==YEAR&&{year:'numeric'})});
const short=d=>d===TODAY?'Today':d===YDAY?'Yesterday':fmt(d,{day:'numeric',month:'short'});
const long=d=>d===TODAY?'Today':d===YDAY?'Yesterday':fmt(d,{weekday:'long',day:'numeric',month:'long'});
const plural=(n,w)=>`${n} ${w}${n===1?'':'s'}`;
const what=i=>[KIND[i.k],i.by||i.y].filter(Boolean).join(', '),who=i=>String(i.by||i.y||KIND[i.k]);
const DID={film:"I've seen it",show:'I finished it',album:'I heard it',book:'I read it'},WHEN={film:'Watched',show:'Finished',album:'Listened',book:'Finished'};
const sorted=()=>[...S.log].sort((a,b)=>b.date.localeCompare(a.date)||(b.at||0)-(a.at||0)||a.n-b.n);
const mine=id=>sorted().find(e=>e.id===id);
/* a film's IMDb number, which also names its pictures */
const tt=i=>i.k!=='film'?'':/^ftt\d+$/.test(i.id)?i.id.slice(1):(/\/(tt\d+)\/img/.exec(i.img||'')||[])[1]||'';
const still=i=>i.bg||(tt(i)?`https://images.metahub.space/background/medium/${tt(i)}/img`:'');

/* layers: opened pages and sheets, closed by the phone's back button */
const L=[];let skip=0,after=null;
const inert=()=>{$('#base').inert=L.length>0;L.forEach((l,n)=>l.el.inert=n<L.length-1)};
const look2=()=>dispatchEvent(new Event('bars'));
function push(cls,html,style,label,opt={}){
  $('#toast').classList.remove('on');
  const el=document.createElement('div');el.className='layer '+cls;el.style.cssText=style||'';el.setAttribute('role','dialog');el.setAttribute('aria-modal','true');el.setAttribute('aria-label',label);el.innerHTML=html;
  $('#layers').append(el);L.push({el,back:document.activeElement,...opt});inert();marks(el);history.pushState({n:L.length},'');return el;
}
function drop(){
  const l=L.pop();if(!l)return;l.gone?.();
  const s=$('.sheet',l.el),o={duration:s?220:180,easing:'ease-in',fill:'forwards'};l.el.inert=true;
  if(calm)l.el.remove();
  else{if(s){$('.dim',l.el).animate([{opacity:1},{opacity:0}],o);s.animate([{transform:s.style.transform||'none'},{transform:'translateY(100%)'}],o)}else l.el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY(16px)'}],o);setTimeout(()=>{l.el.remove();look2()},o.duration)}
  inert();if(l.back?.isConnected)l.back.focus({preventScroll:true});
  if(!L.length&&later1){later1=false;draw()}
}
function shut(n=1,then){for(let k=0;k<n;k++)drop();skip++;after=then;history.go(-n)}
addEventListener('popstate',()=>{if(skip){skip--;const f=after;after=null;f?.()}else if(L.length)drop()});
let tm;function toast(msg,act,fn){const t=$('#toast');t.innerHTML=`<span>${esc(msg)}</span>${act?`<button>${esc(act)}</button>`:''}`;if(act)$('button',t).onclick=()=>{t.classList.remove('on');fn()};t.classList.add('on');clearTimeout(tm);tm=setTimeout(()=>t.classList.remove('on'),act?6000:2600)}
/* the phone's back button: 1 when something was closed, 0 to leave the app */
window.phoneBack=()=>{const g=gateBack();if(g)return g===1?1:0;if(L.length){history.back();return 1}if(tab!=='home'){go('home');return 1}return 0};

/* the four tabs. Each keeps its own screen, and only the parts that changed are drawn again */
const drawn={};
function patch(el,next){
  const old=drawn[el.id]||[],put=(h,ref)=>{const t=document.createElement('template');t.innerHTML=h;el.insertBefore(t.content.firstElementChild,ref)};let a=0,z=0;
  if(old.length===next.length)next.forEach((h,k)=>{if(h!==old[k]){const o=el.children[k];put(h,o);o.remove()}});
  else{while(a<old.length&&a<next.length&&old[a]===next[a])a++;while(z<old.length-a&&z<next.length-a&&old[old.length-1-z]===next[next.length-1-z])z++;
    [...el.children].slice(a,old.length-z).forEach(x=>x.remove());const ref=el.children[a]||null;next.slice(a,next.length-z).forEach(h=>put(h,ref))}
  drawn[el.id]=next;
}
function draw(top){
  $$('nav [data-tab]').forEach(b=>b.dataset.tab===tab?b.setAttribute('aria-current','page'):b.removeAttribute('aria-current'));
  const el=$('#v-'+tab),parts=({home,diary,later,you})[tab](),was=el.hidden?tops[tab]||0:el.scrollTop;
  $$('.view').forEach(v=>v.hidden=v!==el);
  el.classList.toggle('long',S.log.length>250);
  patch(el,parts);el.scrollTop=top?0:was;marks(el);look2();
}
const go=t=>{tops[tab]=$('#v-'+tab).scrollTop;const same=t===tab;if(same&&t==='diary')selectDay();tab=t;draw(same)};
/* bookmarks show the same state everywhere */
const marks=el=>$$('[data-save]',el).forEach(b=>{const on=S.later.includes(b.dataset.save),w=$('span',b);b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);if(w)w.textContent=on?'Saved':'Save'});
const saveBtn=(i,c='')=>`<button class="btn ${c}" data-save="${esc(i.id)}">${ico(I.mark)}<span>Save</span></button>`;

/* home: guess what a line was about */
const hash=s=>{let h=2166136261;for(const c of s)h=Math.imul(h^c.codePointAt(0),16777619);h^=h>>>13;h=Math.imul(h,1540483477);return(h^h>>>15)>>>0};
const OLD=iso(new Date(Date.now()-14*864e5));
const lines=()=>S.log.filter(e=>e.line&&e.date<OLD).map(e=>({k:'e'+e.n,...e})).filter(x=>!norm(x.line).includes(norm(by[x.id].t))).sort((a,b)=>hash(a.k+TODAY)-hash(b.k+TODAY));
function round(more){
  const l=lines();let g=S.game;if(!l.length)return null;
  if(!g||g.day!==TODAY){g=S.game={day:TODAY,k:l[0].k,no:[],won:false}}
  else if(more||!l.some(x=>x.k===g.k)){const n=l.findIndex(x=>x.k===g.k);g=S.game={day:TODAY,k:l[(n+1)%l.length].k,no:[],won:false}}
  return{g,x:l.find(z=>z.k===g.k)};
}
const options=x=>{const own=new Set([...S.log.map(e=>e.id),...S.later]),rk=i=>S.demo||own.has(i.id)?0:1;return[...Object.values(by).filter(i=>i.k===by[x.id].k&&i.id!==x.id&&i.img).sort((a,b)=>rk(a)-rk(b)||hash(a.id+x.k)-hash(b.id+x.k)).slice(0,3),by[x.id]].sort((a,b)=>hash(x.k+a.id)-hash(x.k+b.id))};
function memory(){
  const r=round();if(!r)return'';const{g,x}=r,i=by[x.id];
  const date=d8(x.date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
  const book=ico('<path d="M12 6c-3-2-6-2-10-1v14c4-1 7-1 10 1 3-2 6-2 10-1V5c-4-1-7-1-10 1v14"/>');
  const prompt=`${g.no.length?'Try again. ':''}Which ${KIND[i.k].toLowerCase()} were you writing about?`;
  return`<section class="memory" aria-label="Guess what this was about">
    <div class="diary-date"><h2>${book}Guess the title</h2><time datetime="${esc(x.date)}">${date}</time></div>
    <p class="q">“${esc(x.line)}”</p>${g.won
    ?`<div class="sol">${cv(i,1)}<div><h2 class="h2">${esc(i.t)}</h2><p class="sm">${esc(who(i))}</p>${stars(x.stars)}</div></div><p class="say" role="status">${['You got it first time.','Got it on the second go.'][g.no.length]||'Found it.'}</p><div class="two" style="margin-top:12px"><button class="btn soft" data-e="${x.n}">Open</button><button class="btn soft" data-more>One more</button></div>`
    :`<p class="prompt" role="status">${prompt}</p><div class="four">${options(x).map(o=>`<button data-guess="${esc(o.id)}" aria-label="${esc(o.t)}"${g.no.includes(o.id)?' class="no" aria-disabled="true"':''}>${cv(o,1)}</button>`).join('')}</div>`}</section>`;
}
function guess(b){
  const{g,x}=round(),id=b.dataset.guess;if(g.no.includes(id)||g.won)return;
  if(id===x.id)g.won=true;else g.no.push(id);save();draw();
}
/* trending: the same film may already be in the diary under another id */
let tr={k:'',l:[]};
function trending(){const k=[TREND.at,S.log.length,S.later.length].join();if(tr.k!==k)tr={k,l:TREND.list.map(t=>{const i=known(t);if(i!==t){if(!i.rel)i.rel=t.rel}else found[t.id]=t;return i})};return tr.l}
const soon=i=>!!i.rel&&i.rel>iso(new Date(Date.now()+3*864e5));
const outs=i=>i.rel?(i.rel>TODAY?'Coming ':'Out ')+fmt(i.rel,{day:'numeric',month:'short'}):String(i.y||'');
const check=ico('<path d="M4.5 12.5 9.5 17 20 6.5"/>');
const journalIcon=ico('<path d="M5 4h13v16H5zM8 4v16m3-12h4"/>');
const sun=ico('<circle cx="12" cy="12" r="5"/><path d="M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.6 1.6M18.4 18.4 20 20M4 20l1.6-1.6M18.4 5.6 20 4"/>');
const moon=ico('<path d="M21 14A9 9 0 0 1 10 3a9.5 9.5 0 1 0 11 11z"/>');
const homeBar=`<header class="home-bar">
  <h1 class="brand"><span class="seats-mark" aria-hidden="true"><i></i><i></i><i></i></span>Same Row</h1>
  <button class="ic" data-switch aria-label="Switch light and dark mode">${sun}${moon}</button>
  <button class="ic" data-search aria-label="Search">${ico(I.find)}</button>
</header>`;
const shelf=(l,sub)=>`<div class="shelf">${l.map(i=>`<button data-want="${esc(i.id)}" style="--r:${i.r||(i.k==='album'?1:.667)}">${cv(i,1)}<b>${esc(i.t)}</b>${sub?`<span class="sm">${esc(outs(i))}</span>`:''}</button>`).join('')}</div>`;
const block=(t,action,body)=>`<section class="block"><div class="head"><h2 class="h2">${t}</h2>${action?`<button class="txt" ${action}>See all${ico(I.go)}</button>`:''}</div>${body}</section>`;
const trendTitle=()=>DEMO?'Featured films':`Trending in ${esc(TREND.place())}`;
function allTrending(){
  const title=trendTitle(),items=trending().map(i=>`<button data-want="${esc(i.id)}">${cv(i,1)}<b>${esc(i.t)}</b><span class="sm">${esc(outs(i))}</span></button>`);
  sheet(`${bar(title)}<div class="scroll"><div class="wall">${items.join('')}</div></div>`,title);
}
const start=`<h2 class="h2">What did you finish last?</h2><p>A film, a show, an album or a book. Add it and write one line about how it was.</p><button class="btn red" data-add>Add it</button><button class="btn soft" data-lb="in">Bring in Letterboxd</button>`;
/* The spotlight and journal share artwork and open the original entry. */
function entryArt(i){
  const wide=still(i);
  if(wide)return `<span class="land">${cv(i,1)}<img src="${esc(wide)}" alt="" onerror="this.remove()"></span>`;
  return `<span class="${i.k==='album'?'record':'book-cover'}">${cv(i)}</span>`;
}
const entryNote=e=>e.line?`<span class="entry-note">“${esc(e.line)}”</span>`:'';
function entryTitle(e,large){
  const i=by[e.id],credit=e.se?`Season ${e.se}`:large&&(i.k==='album'||i.k==='book')?i.by:'';
  return `<span class="entry-title">${esc(i.t)}${credit?`<span class="sm">${esc(credit)}</span>`:''}</span>`;
}
function featured(e,home=false){
  const date=d8(e.date).toLocaleDateString('en-GB',home?{day:'numeric',month:'short',year:'numeric'}:{weekday:'long',day:'numeric',month:'long'});
  return `<article class="feature-entry">
    <div class="entry-date">${home?`<button data-visit="${e.n}">${journalIcon}From your diary</button>`:''}<time datetime="${esc(e.date)}">${date}</time></div>
    <button data-e="${e.n}">${entryArt(by[e.id])}<span class="entry-heading${by[e.id].t.length>18?' long-title':''}">${entryTitle(e,true)}${stars(e.stars)}</span>${entryNote(e)}</button>
  </article>`;
}
function compactEntry(e){
  const i=by[e.id],date=`${+e.date.slice(8)} ${MON[+e.date.slice(5,7)-1]}`;
  return `<button class="compact-entry" data-e="${e.n}">
    <time class="entry-date" datetime="${esc(e.date)}">${date}</time>
    <span class="mini">${cv(i,1)}<span>${entryTitle(e,false)}${stars(e.stars)}${entryNote(e)}</span></span>
  </button>`;
}
function home(){
  const p=[homeBar],log=sorted(),t=trending(),sv=S.later.map(it).filter(Boolean).slice(0,10);
  const spotlight=log.find(e=>e.line&&still(by[e.id]))||log.find(e=>e.line)||log[0];
  const films=log.filter(e=>by[e.id].k==='film');
  if(films.length){
    const seen=new Set(),posters=[];
    for(const e of films){
      if(seen.has(e.id)||e.id===spotlight.id)continue;
      seen.add(e.id);posters.push(e);
      if(posters.length===3)break;
    }
    if(posters.length<3&&by[spotlight.id].k==='film')posters.push(spotlight);
    const covers=posters.map(e=>`<button data-e="${e.n}">${cv(by[e.id],1)}<span class="sr">${esc(by[e.id].t)}</span>${stars(e.stars)}</button>`);
    p.push(block('Your films','data-films',`<div class="poster-row">${covers.join('')}</div>`));
  }
  if(spotlight)p.push(featured(spotlight,true));
  else p.push(`<section class="block"><div class="empty">${start}</div></section>`);
  const w=watching();if(w)p.push(w);
  const m=memory();if(m)p.push(m);
  if(log.length){
    const covers=log.slice(0,8).map(e=>{const i=by[e.id];return`<button data-e="${e.n}"><span class="box">${cv(i,1)}</span><b>${esc(i.t)}</b>${stars(e.stars)}</button>`});
    p.push(block('Recently logged','data-tab="diary"',`<div class="shelf recent">${covers.join('')}</div>`));
  }
  if(t.length)p.push(block(trendTitle(),'data-trends',shelf(t,1)));
  if(sv.length)p.push(block('Saved for later','data-tab="later"',shelf(sv)));
  p.push('<div style="height:28px"></div>');return p;
}

/* The selected day is local to the view. The full diary stays in chronological order below it. */
let diaryDay='',pinnedEntry=null;
function selectDay(date='',entry=null){
  diaryDay=date;pinnedEntry=entry;
}
const tuning=ico('<path d="M3 7h5m4 0h9M3 17h9m4 0h5"/><circle cx="10" cy="7" r="2"/><circle cx="14" cy="17" r="2"/>');
function diarySettings(){
  const choices=ALL.map(([k,w])=>`<button data-fil="${k}" aria-pressed="${filter===k}">${w}${filter===k?check:''}</button>`);
  const views=[['list','Journal'],['grid','Covers']].map(([k,w])=>`<button data-look="${k}" aria-pressed="${look===k}">${ico(I[k])}${w}</button>`);
  const jump=look==='grid'?'':`<label class="jump-day">Go to date<input type="date" value="${esc(diaryDay||sorted()[0].date)}" max="${TODAY}"></label>`;
  const el=sheet(`${bar('Diary view')}<div class="scroll"><div class="seg">${views.join('')}</div>${jump}<div class="opts">${choices.join('')}</div></div>`,'Diary view',1);
  if(jump)$('input',el).onchange=ev=>{
    const date=ev.target.value;
    if(date&&date<=TODAY){selectDay(date);draw(true);shut()}
  };

}
function week(day,dates){
  const start=d8(day);start.setDate(start.getDate()-(start.getDay()+6)%7);
  const days=Array.from({length:7},(_,n)=>{
    const date=new Date(start);date.setDate(start.getDate()+n);
    const key=iso(date),name=date.toLocaleDateString('en-GB',{weekday:'short'});
    return `<button data-day="${key}" class="${dates.has(key)?'has':''}" aria-pressed="${day===key}" aria-label="${name} ${date.getDate()} ${MON[date.getMonth()]}${dates.has(key)?', logged':''}"><span>${name}</span><b>${date.getDate()}</b></button>`;
  });
  return `<div class="week">${days.join('')}</div>`;
}
function diary(){
  const p=[homeBar];
  if(!S.log.length)return[...p,`<div class="empty">${start}</div>`];
  const list=sorted().filter(e=>filter==='all'||by[e.id].k===filter);
  const day=diaryDay||list[0]?.date||TODAY,month=day.slice(0,7),grid=look==='grid';
  const label=filter==='all'?'':ALL.find(([k])=>k===filter)[1];
  p.push(`<div class="journal-month"><h2>${MON[+month.slice(5)-1]}</h2><span>${month.slice(0,4)}</span><button class="ic" data-diary-settings aria-label="Diary view and filters">${tuning}</button></div>`);
  if(label)p.push(`<button class="reset-filter" data-reset>${label} ${ico(I.x)}</button>`);
  if(!list.length)return [...p,'<div class="empty"><h2 class="h2">None of these yet</h2><button class="btn red" data-add>Add something</button></div>'];
  if(!grid){
    p.push(week(day,new Set(list.map(e=>e.date))));
    const selected=list.filter(e=>e.date===day);
    const first=selected.find(e=>e.n===pinnedEntry)||selected[0];
    if(first)p.push(featured(first),...selected.filter(e=>e!==first).map(compactEntry));
    else p.push('<p class="no-entry">No entries for this day.</p>');
  }
  const groups=new Map();
  for(const e of list){
    if(!grid&&e.date===day)continue;
    const k=e.date.slice(0,7);
    if(!groups.has(k))groups.set(k,[]);
    groups.get(k).push(e);
  }
  for(const [k,l] of groups){
    const heading=k===month&&k===list[0].date.slice(0,7)?'':`<div class="mon"><h2>${MON[+k.slice(5)-1]} ${k.slice(0,4)}</h2><span class="sm">${l.length}</span></div>`;
    const items=grid?`<div class="wall tight">${l.map(e=>`<button data-e="${e.n}" aria-label="${esc(by[e.id].t)}">${cv(by[e.id],1)}</button>`).join('')}</div>`:l.map(compactEntry).join('');
    p.push(`<section class="month" data-m="${esc(k)}">${heading}${items}</section>`);
  }
  return p;
}
function later(){
  const l=S.later.map(it).filter(Boolean);
  return[`<div class="title"><h1 class="h1">Later</h1>${l.length>1?'<button class="txt" id="pick">Pick for me</button>':''}</div>`,l.length?`<div class="wall" id="lt">${l.map(i=>`<button data-want="${esc(i.id)}"><span class="box">${cv(i,1)}</span><b>${esc(i.t)}</b><span class="sm">${esc(who(i))}</span></button>`).join('')}</div>`:'<div class="empty"><h2 class="h2">Nothing saved</h2><p>Heard about something good? Search for it and tap the bookmark.</p><button class="btn red" data-search>Find something</button></div>'];
}
const thisYear=()=>sorted().filter(e=>e.date.startsWith(YEAR));
/* Follow the device unless the reader chooses a theme on this phone. */
const nightMode=matchMedia('(prefers-color-scheme:dark)');
const themes={system:'System',light:'Light',dark:'Dark'};
let theme='system';
try{const saved=localStorage.getItem('samerow.theme');if(Object.hasOwn(themes,saved))theme=saved}catch{}
function paintTheme(){
  document.documentElement.dataset.theme=theme==='system'?(nightMode.matches?'dark':'light'):theme;
  look2();
}
nightMode.addEventListener('change',paintTheme);
paintTheme();
function setTheme(value){
  theme=value;try{localStorage.setItem('samerow.theme',theme)}catch{}
  paintTheme();draw();
}
function chooseTheme(){
  const choices=Object.entries(themes).map(([key,name])=>`<button data-theme-choice="${key}" aria-pressed="${theme===key}">${name}${theme===key?check:''}</button>`);
  sheet(`${bar('Appearance')}<div class="opts">${choices.join('')}</div>`,'Appearance',1);
}
function you(){
  const y=thisYear(),four=S.four.filter(id=>by[id]&&mine(id)),c=MON.map((m,k)=>[k,y.filter(e=>+e.date.slice(5,7)===k+1)]).filter(x=>x[1].length).reverse(),p=['<div class="title"><h1 class="h1">You</h1></div>'];
  p.push(S.log.length?`<section style="margin-top:12px"><div class="head"><h2 class="h2">Favourites</h2><button class="txt" id="four">${four.length?'Change':'Choose'}</button></div>${four.length?`<div class="four" style="padding:4px var(--m) 0">${four.map(id=>`<button data-e="${mine(id).n}" aria-label="${esc(by[id].t)}">${cv(by[id],1)}</button>`).join('')}</div>`:'<p class="sm" style="padding:0 var(--m)">Up to four things you would tell anyone to try.</p>'}</section>`:'<div class="empty"><p style="margin-top:0">Your favourites and your year show up here once you add a few things.</p><button class="btn red" data-add>Add something</button></div>');
  if(y.length)p.push(`<section class="block"><div class="head"><h2 class="h2">Your ${YEAR}</h2>${y.length>2?'<button class="txt" id="play">Play</button>':''}</div><div class="months">${c.map(([k,l])=>`<button data-go="${YEAR}-${pad(k+1)}" aria-label="${MON[k]}, ${plural(l.length,'thing')}"><span>${MON[k].slice(0,3)}</span><span class="m">${l.map(e=>cv(by[e.id],1)).join('')}</span></button>`).join('')}</div></section>`);
  p.push(`<section class="opts"><button data-appearance><span>Appearance</span><span class="sm">${themes[theme]}</span>${ico(I.go)}</button><button data-lb="in"><span>Bring in Letterboxd</span>${ico(I.go)}</button>${S.log.some(e=>e.lb)?`<button data-lb="out"><span>Remove the Letterboxd import</span>${ico(I.go)}</button>`:''}${CLOUD.on?`<button data-acct><span>Account</span>${ico(I.go)}</button>`:''}</section>`);
  return p;
}

/* what it is about: a short description, running time and rating, kept on the phone once seen */
const AKY='samerow.about',ABOUT=new Map((()=>{try{return JSON.parse(localStorage.getItem(AKY))||[]}catch{return[]}})());
async function learn(i){
  if(ABOUT.has(i.id)&&(i.k!=='show'||/^s\d+$/.test(i.id)||i.tv))return ABOUT.get(i.id);let a=null;
  if(tt(i)){const m=(await J(`https://v3-cinemeta.strem.io/meta/movie/${tt(i)}.json`)).meta||{};a={d:m.description||'',t:parseInt(m.runtime)||0,r:+m.imdbRating||0};const w=[].concat(m.director||[]).slice(0,2).join(', ');if(w&&!i.by){i.by=w;if(by[i.id]===i)save()}}
  else if(i.k==='show'){const m=await J(/^s\d+$/.test(i.id)?'https://api.tvmaze.com/shows/'+i.id.slice(1):'https://api.tvmaze.com/singlesearch/shows?q='+encodeURIComponent(i.t)),p=await J(`https://api.tvmaze.com/shows/${m.id}/images`).catch(()=>[]);a={d:LB.text(m.summary||''),t:0,r:0};if(!/^s\d+$/.test(i.id))i.tv=m.id;const b=p.find(x=>x.type==='background')?.resolutions?.original?.url;if(b)a.bg=b;if(b&&!i.bg){i.bg=b;if(by[i.id]===i)save()}}
  if(!a)return null;
  if(a.d||a.t){ABOUT.set(i.id,a);while(ABOUT.size>200)ABOUT.delete(ABOUT.keys().next().value);try{localStorage.setItem(AKY,JSON.stringify([...ABOUT]))}catch{}}
  return a;
}
const mins=n=>n?(n>=60?Math.floor(n/60)+'h ':'')+(n%60?n%60+'m':''):'';
const under=(i,a)=>[i.y,mins(a?.t).trim(),i.k==='show'&&seasons(i)].filter(Boolean).join(', ');
const knows=i=>tt(i)||i.k==='show';
const about=(i,a)=>a?.d?`<b>About</b><p class="clamp">${esc(a.d)}</p><button class="txt" data-all hidden>More</button>`:'';
/* long descriptions stop at four lines, with More to read on */
const cut=el=>{const p=$('.clamp',el);if(p&&p.scrollHeight>p.clientHeight+2)$('[data-all]',el).hidden=false};
const fact=(k,v)=>v?`<div><span>${k}</span><span>${esc(v)}</span></div>`:'';
const rated=a=>a?.r?fact('IMDb rating',`${a.r} out of 10`):'';
/* one page for anything you open */
function page(i,{top='',facts='',extra='',foot='',edit=''},opt){
  const a=ABOUT.get(i.id),wait=!a&&knows(i);if(a?.bg&&!i.bg)i.bg=a.bg;const bg=still(i),hope=!bg&&wait&&i.k==='show'; /* a show's wide picture arrives with its description: keep its place */
  const el=push('page'+(bg||hope?'':' plain'),`<div class="cap"><button class="ic" data-shut aria-label="Back">${ico(I.back)}</button><b aria-hidden="true">${esc(i.t)}</b>${edit}</div><div class="scroll"><div class="still">${bg?`<img src="${esc(bg)}" alt="" onerror="this.closest('.page').classList.add('plain');look2()">`:''}</div><div class="who">${cv(i)}<div><h1 class="h1">${esc(i.t)}</h1><p class="sm" data-by>${esc(i.by||KIND[i.k])}</p><p class="sm" style="margin-top:2px" data-un>${esc(under(i,a))}</p></div></div>${top}<div class="desc" data-ab${wait||a?.d?'':' hidden'}>${wait?'<div class="sk" style="margin:0;height:96px"></div>':about(i,a)}</div>${facts||a?.r||wait?`<div class="fact" data-fa>${facts}${rated(a)}</div>`:''}${extra}</div>${foot}`,'',i.t,opt);
  el.item=i;const s=$('.scroll',el),c=$('.cap',el);s.addEventListener('scroll',()=>{const on=s.scrollTop>($('.who .h1',el).offsetTop+$('.who',el).offsetTop-c.offsetHeight);if(on!==c.classList.contains('on')){c.classList.toggle('on',on);look2()}},{passive:true});
  cut(el);if(wait)learn(i).catch(()=>null).then(a=>{if(!el.isConnected)return;if(hope){const u=still(i),m=new Image;if(u){m.alt='';m.onerror=()=>{el.classList.add('plain');look2()};m.src=u;$('.still',el).append(m)}else{el.classList.add('plain');look2()}}const d=$('[data-ab]',el),f=$('[data-fa]',el);d.innerHTML=about(i,a);d.hidden=!a?.d;cut(d);$('[data-by]',el).textContent=i.by||KIND[i.k];$('[data-un]',el).textContent=under(i,a);if(f){f.insertAdjacentHTML('beforeend',rated(a));if(!f.children.length)f.remove()}});
  return el;
}
/* an entry in the diary, or something not logged yet. Stars and reviews are filled in by crowd(), in share.js */
const CROWD='<div class="crowd"></div>',EPISODES='<div class="eps"></div>';
const detail=e=>{const i=by[e.id],el=page(i,{edit:`<button class="txt" data-edit="${e.n}">Edit</button>`,top:e.stars||e.line?`<div class="said">${stars(e.stars)}${e.line?`<p class="q">${esc(e.line)}</p>`:''}</div>`:'',facts:(e.se?fact('Season',e.se):'')+fact(WHEN[i.k],long(e.date))+(SHARE.on?`<div><span>Who can see this</span><span data-ps="${e.n}">${SHARE.says(e)}</span></div>`:''),extra:(e.full?`<div class="desc"><b>Your full review</b>${esc(e.full).split('\n').map(x=>`<p>${x}</p>`).join('')}<button class="txt" data-lb="${e.n}">Pick another line</button></div>`:'')+(i.k==='show'?EPISODES:'')+CROWD,foot:i.k==='show'?'<div class="foot duo" data-ft hidden></div>':''});episodes(el,i,e);crowd(el,i,e);return el};
const want=id=>{const i=it(id),s=soon(i),tv=i.k==='show',el=page(i,{edit:tv?`<button class="ic" data-save="${esc(id)}" aria-label="Save ${esc(i.t)} for later">${ico(I.mark)}</button>`:'',facts:i.rel?fact(i.rel>TODAY?'Coming':'Released',fmt(i.rel,{day:'numeric',month:'long'})):'',extra:(tv?EPISODES:'')+CROWD,foot:tv?'<div class="foot duo" data-ft></div>':`<div class="foot duo">${saveBtn(i,s?'':'soft')}${s?'':`<button class="btn" data-log="${esc(id)}">${mine(id)?'Log it again':DID[i.k]}</button>`}</div>`});episodes(el,i);crowd(el,i);return el};

/* sheets */
const bar=(t,b)=>`<div class="sb grab"><h1 class="h2">${t}</h1>${b||`<button class="ic" data-shut aria-label="Close">${ico(I.x)}</button>`}</div>`;
function sheet(html,label,low,opt){
  const el=push('',`<div class="dim" data-shut></div><div class="sheet ${low?'':'full'}">${html}</div>`,'',label,opt),s=$('.sheet',el);let y0=null,dy=0;
  el.addEventListener('pointerdown',e=>{if(e.target.closest('.grab')&&!e.target.closest('button')){y0=e.clientY;dy=0;s.setPointerCapture(e.pointerId);s.style.transition='none'}});
  el.addEventListener('pointermove',e=>{if(y0!==null){dy=Math.max(0,e.clientY-y0);s.style.transform=`translateY(${dy}px)`}});
  const end=()=>{if(y0===null)return;y0=null;if(dy>110)shut();else{s.style.transition='transform .2s';s.style.transform=''}};
  el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);return el;
}
const norm=s=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,'');
const known=i=>Object.values(by).find(b=>b.k===i.k&&(norm(b.t)===norm(i.t)||norm(i.t).endsWith(norm(b.t))&&norm(b.t).length>12)&&(i.k!=='film'||Math.abs((b.y||0)-(i.y||0))<2)&&(i.k==='film'||i.k==='show'||norm(b.by)===norm(i.by)))||i;
const POP=new Set(),cache=new Map(),J=(u,signal)=>fetch(u,{signal}).then(r=>{if(!r.ok)throw Error(r.status);return r.json()});
const SRC={
 film:async(q,s)=>((await J(`https://v3-cinemeta.strem.io/catalog/movie/top/search=${encodeURIComponent(q)}.json`,s)).metas||[]).slice(0,8).map(m=>({id:'f'+m.id,t:m.name,k:'film',by:'',y:+(m.releaseInfo||'').slice(0,4)||0,img:(m.poster||'').replace('poster/small','poster/medium')})),
 show:async(q,s)=>(await J('https://api.tvmaze.com/search/shows?q='+encodeURIComponent(q),s)).slice(0,8).map(({show:m})=>(m.weight>=80&&POP.add(norm(m.name)),{id:'s'+m.id,t:m.name,k:'show',by:'',y:+(m.premiered||'').slice(0,4)||0,img:m.image?.original||''})),
 album:async(q,s)=>(await J('https://itunes.apple.com/search?entity=album&limit=14&term='+encodeURIComponent(q),s)).results.filter(m=>m.collectionName&&!/ - (Single|EP)$/.test(m.collectionName)).slice(0,8).map(m=>({id:'a'+m.collectionId,t:m.collectionName,k:'album',by:m.artistName,y:+(m.releaseDate||'').slice(0,4)||0,img:(m.artworkUrl100||'').replace('100x100bb','800x800bb')})),
 book:async(q,s)=>(await J('https://itunes.apple.com/search?entity=ebook&limit=16&term='+encodeURIComponent(q),s)).results.filter(m=>m.trackName&&!/summary|study guide|conversation starters|analysis|workbook|discussion|dicussion/i.test(m.trackName+m.artistName)).slice(0,8).map(m=>({id:'b'+m.trackId,t:m.trackName,k:'book',by:m.artistName,y:+(m.releaseDate||'').slice(0,4)||0,img:(m.artworkUrl100||'').replace('100x100bb','800x800bb')}))
};
function finder(search=false){
  let kind='all',ctl,tm,run=0;
  const title=search?(tab==='later'?'Find something to save':'Find a title'):'What did you finish?';
  const el=sheet(`${bar(title)}<div class="find">${ico(I.find)}<label class="sr" for="q">Search films, shows, albums and books</label><input id="q" type="search" enterkeyhint="search" autocomplete="off" autocorrect="off" placeholder="Film, show, album or book"></div><div class="kinds" role="group" aria-label="Search in" hidden>${ALL.map(([k,w])=>`<button data-kind="${k}" aria-pressed="${k==='all'}">${w}</button>`).join('')}</div><div class="scroll" id="res" aria-live="polite"></div>`,title,0,{gone:()=>{clearTimeout(tm);ctl?.abort()}});
  const res=$('#res',el),q=$('#q',el),tabs=$('.kinds',el),show=h=>{res.innerHTML=h;marks(res)};
  const hit=i=>{if(!by[i.id])found[i.id]=i;const me=mine(i.id);return`<div class="hit"><button class="go" ${search?'data-want':'data-log'}="${esc(i.id)}">${cv(i,1)}<span><strong>${esc(i.t)}</strong><span class="sm">${esc(i.k==='film'?i.by||i.y||'Film':what(i))}${me?', in your diary':''}</span></span></button><button class="ic" data-save="${esc(i.id)}" aria-label="Save ${esc(i.t)} for later">${ico(I.mark)}</button></div>`};
  const idle=()=>{const t=trending().filter(i=>!soon(i)),l=S.later.map(it).filter(i=>i&&!t.includes(i)).slice(0,30);tabs.hidden=true;show((t.length?`<div class="lab"><span>${trendTitle()}</span></div>${t.map(hit).join('')}`:'')+(l.length?`<div class="lab"><span>Saved for later</span></div>${l.map(hit).join('')}`:'')||'<p class="note">Type a title, an artist or an author.</p>')};
  async function look(){
    const v=q.value.trim(),me=++run;ctl?.abort();if(v.length<2)return idle();tabs.hidden=false;
    const kinds=kind==='all'?Object.keys(SRC):[kind],got={};let bad=0;ctl=new AbortController();const{signal}=ctl;
    const list=done=>{if(me!==run)return;const n=norm(v),rank=i=>{const t=norm(i.t);if(i.by&&norm(i.by)===n)return -1;return t===n?(i.k==='show'&&POP.has(t)?-1:0):t.startsWith(n)?1:t.includes(n)||norm(i.by||'').includes(n)?2:3};
      const seen=new Set(),all=[];for(let r=0;r<8;r++)for(const k of kinds){const i=got[k]?.[r];if(i&&!seen.has(i.id)){seen.add(i.id);all.push([rank(i),all.length,i])}}
      all.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
      show(all.map(x=>hit(x[2])).join('')+(done?all.length?'':bad===kinds.length?'<p class="note">Search is not working right now. Check your connection and try again.</p>':`<p class="note">Nothing found for “${esc(v)}”. Check the spelling or try the artist or author.</p>`:all.length?'':'<div class="sk"></div>'.repeat(4)))};
    list();
    await Promise.all(kinds.map(async k=>{const c=k+v.toLowerCase();try{if(!cache.has(c))cache.set(c,(await SRC[k](v,signal)).filter(i=>!i.img||i.img.startsWith('https://')).map(known));got[k]=cache.get(c)}catch(e){if(e.name==='AbortError')return;bad++}list()}));list(true);
  }
  q.oninput=()=>{clearTimeout(tm);tm=setTimeout(look,280)};q.onkeydown=e=>{if(e.key==='Enter'){clearTimeout(tm);look();q.blur()}};
  $$('[data-kind]',el).forEach(b=>b.onclick=()=>{kind=b.dataset.kind;$$('[data-kind]',el).forEach(x=>x.setAttribute('aria-pressed',x===b));look()});
  idle();if(search)q.focus();
}
function compose(id,e,sea){
  const i=it(id);by[id]=i;
  /* a whole show, or one season of it */
  const se=e?e.se:sea,dk=id+(se?' '+se:''),tv=i.k==='show',run=!e&&se?eps(i)?.l.filter(x=>x[0]===se)||[]:[];
  const d=e||drafts[dk]||{},can=SHARE.on;let n=d.stars||0,date=d.date||TODAY,kept=false,open=!!d.pub;
  const el=sheet(`<div class="form"><div class="film grab">${cv(i,1)}<div><h1 class="h2">${esc(i.t)}</h1><p class="sm" id="cb">${se?`Season ${se}`:esc(who(i))}</p></div><button class="ic" data-shut aria-label="Close">${ico(I.x)}</button></div>${!e&&se?`<p class="fin">That's the whole season.</p>${aisle(run,run.length)}`:''}
  <div class="lab"><span>Your rating</span><span id="nv"></span></div><div class="rate" role="slider" tabindex="0" aria-label="Your rating" aria-valuemin="0" aria-valuemax="5">${'<i></i>'.repeat(5)}</div>
  <div class="lab"><label for="ln">In one line</label><span id="ct"></span></div><textarea id="ln" maxlength="90" enterkeyhint="done" placeholder="How was it?">${esc(d.line||'')}</textarea>
  <div class="lab"><span>When</span></div><div class="days"><button data-d="${TODAY}">Today</button><button data-d="${YDAY}">Yesterday</button><label id="od"><span></span><input id="dt" type="date" max="${TODAY}" aria-label="Another day"></label></div>
  ${can?`<div class="lab"><span>Who can see this</span></div><div class="days whos"><button data-w="0">Only me</button><button data-w="1">Everyone</button></div><input id="nm" class="nm" maxlength="30" autocomplete="nickname" autocapitalize="words" spellcheck="false" enterkeyhint="done" aria-label="Your name on reviews" placeholder="Your name on reviews" hidden><p class="seen" role="status"></p>`:''}
  <button class="btn red" id="ok">${e?'Save changes':'Add to my diary'}</button>${e?'<button class="btn bare" id="del">Delete from my diary</button>':se?'<button class="btn bare calm" data-shut>Not now</button>':tv&&!watchOf(id)?`<button class="btn bare calm" data-watch="${esc(id)}">I'm still watching it</button>`:''}</div>`,e?'Edit':'Add to my diary',1,{gone:()=>{if(!e&&!kept)drafts[dk]={stars:n,line:$('#ln',el).value,date,pub:open}}});
  const r=$('.rate',el),ta=$('#ln',el),dt=$('#dt',el),S5=$$('i',r);
  const paint=()=>{S5.forEach((s,k)=>s.style.setProperty('--v',Math.max(0,Math.min(1,n-k))*100+'%'));$('#nv',el).textContent=n?`${n} of 5`:'Tap or slide';r.setAttribute('aria-valuenow',n)};
  const days=()=>{$$('[data-d]',el).forEach(b=>b.setAttribute('aria-pressed',b.dataset.d===date));const o=date!==TODAY&&date!==YDAY;$('#od',el).setAttribute('aria-pressed',o);$('#od span',el).textContent=o?short(date):'Other day';dt.value=date};
  const count=()=>$('#ct',el).textContent=ta.value?`${90-ta.value.length} left`:'';paint();days();count();
  let was=0,moved=false;const at=v=>{const b=r.getBoundingClientRect(),step=(b.width-42)/4,x=v.clientX-b.left;if(x<-6)return 0;const k=Math.max(0,Math.min(4,Math.floor((x+(step-42)/2)/step)));return k+(x-k*step<21?.5:1)};
  r.onpointerdown=v=>{r.setPointerCapture(v.pointerId);was=n;moved=false;n=at(v);paint();r.onpointermove=m=>{const z=at(m);if(z!==n){n=z;moved=true;paint()}}};
  r.onpointerup=()=>{r.onpointermove=null;if(!moved&&n===was&&n){n=0;paint()}};r.onpointercancel=()=>{r.onpointermove=null;n=was;paint()};
  r.onkeydown=v=>{const s={ArrowRight:.5,ArrowUp:.5,ArrowLeft:-.5,ArrowDown:-.5}[v.key];if(s){n=Math.max(0,Math.min(5,n+s));paint();v.preventDefault()}};
  ta.oninput=count;ta.onkeydown=v=>{if(v.key==='Enter'){v.preventDefault();ta.blur()}};
  $$('[data-d]',el).forEach(b=>b.onclick=()=>{date=b.dataset.d;days()});
  dt.onclick=()=>{try{dt.showPicker()}catch{}};dt.onchange=()=>{if(dt.value&&dt.value<=TODAY)date=dt.value;days()};
  if(!i.by&&!se&&knows(i))learn(i).then(()=>{if(el.isConnected)$('#cb',el).textContent=who(i)}).catch(()=>{});
  const nm=$('#nm',el),note=(t,bad)=>{const p=$('.seen',el);p.textContent=t;p.classList.toggle('bad',!!bad)};
  const whos=()=>{if(!can)return;$$('[data-w]',el).forEach(b=>b.setAttribute('aria-pressed',+b.dataset.w===+open));nm.hidden=!open||!!S.name;note(!open?'Stays in your diary. Nobody else sees it.':S.name?`People see your stars, your line and the name ${S.name}.`:'People see this name, your stars and your line.')};whos();
  $$('[data-w]',el).forEach(b=>b.onclick=()=>{open=b.dataset.w==='1';whos();if(!nm.hidden)nm.focus()});
  if(nm){nm.oninput=whos;nm.onkeydown=v=>{if(v.key==='Enter'){v.preventDefault();nm.blur()}};nm.onfocus=()=>setTimeout(()=>nm.scrollIntoView({block:'center'}),250)}
  if(can&&!rkey(i))learn(i).catch(()=>{});
  $('#ok',el).onclick=()=>{
    if(kept)return;
    if(can&&open){
      if(!n&&!ta.value.trim()){note('Add stars or a line first, so there is something to share.',1);return}
      if(!S.name){const m=nameOk(nm.value);if(m){note(m,1);nm.focus();return}S.name=nm.value.replace(/\s+/g,' ').trim()}
    }
    kept=true;delete drafts[dk];if(e)SHARE.touch([e]);
    /* private unless Everyone was chosen for this very entry */
    const v={stars:n,line:ta.value.replace(/\s+/g,' ').trim(),date};
    if(e){if(diaryDay===e.date)selectDay(date,e.n);Object.assign(e,v);if(can){e.priv=!open;if(open){e.pub=true;if(rkey(i))e.rk||=rkey(i)}else{delete e.pub;delete e.rk}}save();draw();shut(2,()=>detail(e))}
    else{const ne={n:Math.max(0,...S.log.map(x=>x.n))+1,id,at:Date.now(),priv:true,...v,...(se&&{se})};if(tv&&!se&&watchOf(id)){S.watch={...S.watch};delete S.watch[id]}if(can&&open)Object.assign(ne,{pub:true,priv:false},rkey(i)&&{rk:rkey(i)});S.log.push(ne);S.later=S.later.filter(x=>x!==id);save();tops[tab]=$('#v-'+tab).scrollTop;tab='diary';filter='all';selectDay(look==='list'?date:'',ne.n);draw(true);
      shut(L.length,()=>toast('Added to your diary','Open',()=>detail(ne)))}
  };
  if(e)$('#del',el).onclick=()=>{kept=true;SHARE.touch([e]);const at=S.log.indexOf(e);S.log.splice(at,1);if(diaryDay===e.date)selectDay();save();draw();shut(L.length,()=>toast('Deleted from your diary','Undo',()=>{S.log.splice(at,0,e);save();draw()}))};
}
function favourites(){
  const seen=[...new Set(sorted().map(e=>e.id))];
  const el=sheet(`${bar('Choose up to four','<button class="txt" data-shut>Done</button>')}<div class="scroll"><div class="ch">${seen.map(id=>`<button data-f4="${esc(id)}" aria-pressed="${S.four.includes(id)}" aria-label="${esc(by[id].t)}">${cv(by[id],1)}</button>`).join('')}</div></div>`,'Choose favourites');
  $$('[data-f4]',el).forEach(b=>b.onclick=()=>{const id=b.dataset.f4;S.four=S.four.filter(x=>seen.includes(x));if(S.four.includes(id))S.four=S.four.filter(x=>x!==id);else if(S.four.length<4)S.four.push(id);else return toast('That is four. Tap one to remove it first.');b.setAttribute('aria-pressed',S.four.includes(id));save();draw()});
}

/* year in review */
function story(){
  const y=thisYear(),c=MON.map((_,q)=>y.filter(e=>+e.date.slice(5,7)===q+1)),b=c.reduce((a,l,q)=>l.length>=c[a].length?q:a,0),five=y.filter(e=>e.stars===5&&e.line).slice(0,6);
  const even=l=>{const n=Math.ceil(l.length/4),o=[];let p=0;for(let q=0;q<n;q++){const t=Math.ceil((l.length-p)/(n-q));o.push(l.slice(p,p+t));p+=t}return o};
  const jr=l=>`<div class="jr"${l.length<3?` style="max-width:${l.length*34}%"`:''}>${l.map(e=>`<div style="--r:${by[e.id].r||(by[e.id].k==='album'?1:.667)}">${cv(by[e.id],1)}</div>`).join('')}</div>`;
  const kinds=Object.keys(KIND).map(q=>[q,y.filter(e=>by[e.id].k===q).length]).filter(q=>q[1]),best=[...c[b]].sort((a,z)=>z.stars-a.stars).map(e=>by[e.id]).find(still);
  const P=[`<div class="fill">${even(y.slice(0,20)).map(jr).join('')}</div><h1 class="h1">${kinds.length===1?plural(y.length,KIND[kinds[0][0]].toLowerCase()):plural(y.length,'thing')} in ${YEAR}</h1>${kinds.length>1?`<p class="sm">${kinds.map(([q,n])=>plural(n,KIND[q].toLowerCase())).join(', ')}</p>`:''}`,
   `${best?`<div class="bg"><img src="${esc(still(best))}" alt="" onerror="this.remove()"></div>`:''}<div style="margin-top:auto"><h1 class="h1">${MON[b]} was your biggest month</h1><p class="sm" style="margin-bottom:20px">${plural(c[b].length,'entry').replace('entrys','entries')}</p>${jr(c[b].slice(0,4))}</div>`];
  if(five.length>1)P.push(`<h1 class="h1" style="margin-bottom:20px">What you gave five stars</h1><div class="fill" style="margin:0">${five.map(e=>`<div class="best">${cv(by[e.id],1)}<span>${esc(e.line)}</span></div>`).join('')}</div>`);
  let k=0;const el=push('story','','','Your '+YEAR);
  const show=()=>{el.innerHTML=`<div class="pg" aria-hidden="true">${P.map((_,q)=>`<i class="${q<=k?'on':''}"></i>`).join('')}</div><button class="ic x" data-shut aria-label="Close">${ico(I.x)}</button><div class="sty">${P[k]}</div><div class="tap"><button aria-label="Previous"></button><button aria-label="Next"></button></div>`;const[a,z]=$$('.tap button',el);a.onclick=()=>{k=Math.max(0,k-1);show()};z.onclick=()=>{if(++k<P.length)show();else shut()}};show();
}
function pick(){
  const w=$('#lt'),b=$$('[data-want]',w),end=Math.floor(Math.random()*b.length),open=()=>{b[end].focus({preventScroll:true});want(b[end].dataset.want)};
  if(calm)return open();const near=Math.min(b.length,9),v=$('#v-later');v.scrollTop=0;w.classList.add('picking');let k=0;const total=near*2;
  (function step(){b.forEach(x=>x.classList.remove('hot'));const h=k<total?b[k%near]:b[end];h.classList.add('hot');if(k++<total)setTimeout(step,70+k*8);else{h.scrollIntoView({block:'nearest'});setTimeout(()=>{w.classList.remove('picking');h.classList.remove('hot');open()},420)}})();
}

document.addEventListener('click',v=>{
  const b=v.target.closest('button,[data-shut]');if(!b)return;const d=b.dataset;
  if('shut'in d)shut();
  else if(d.tab)go(d.tab);
  else if('appearance'in d)chooseTheme();
  else if(d.themeChoice){setTheme(d.themeChoice);shut()}
  else if('switch'in d)setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark');
  else if('diarySettings'in d)diarySettings();
  else if('reset'in d){filter='all';selectDay();draw(true)}
  else if('films'in d){
    const covers=sorted().filter(e=>by[e.id].k==='film').map(e=>`<button data-e="${e.n}">${cv(by[e.id],1)}<b>${esc(by[e.id].t)}</b>${stars(e.stars)}</button>`);
    sheet(`${bar('Your films')}<div class="scroll"><div class="wall">${covers.join('')}</div></div>`,'Your films');
  }
  else if(d.visit){
    const e=S.log.find(e=>e.n==d.visit);if(!e)return;
    filter='all';look='list';selectDay(e.date,e.n);tops.diary=0;go('diary');
  }
  else if(d.day){selectDay(d.day);draw(true)}
  else if('search'in d)finder(true);
  else if('trends'in d)allTrending();
  else if(b.id==='plus'||'add'in d)finder();
  else if(d.fil){filter=d.fil;selectDay();draw(true);shut()}
  else if(d.look){look=d.look;selectDay();try{localStorage.setItem('samerow.look',look)}catch{}draw(true);shut()}
  else if(d.e){b.focus({preventScroll:true});detail(S.log.find(x=>x.n==d.e))}
  else if(d.want){b.focus({preventScroll:true});want(d.want)}
  else if('all'in d){b.previousElementSibling.classList.remove('clamp');b.remove()}
  else if(d.guess)guess(b);
  else if('more'in d){round(true);save();draw()}
  else if(d.edit){const e=S.log.find(x=>x.n==d.edit);compose(e.id,e)}
  else if(d.log)compose(d.log);
  else if(d.save){const id=d.save,on=!S.later.includes(id);by[id]=it(id);S.later=on?[id,...S.later]:S.later.filter(x=>x!==id);save();draw();marks(document);if(!b.closest('.hit'))toast(on?'Saved for later':'Removed from Later')}
  else if(d.go){tops.you=$('#v-you').scrollTop;tab='diary';filter='all';selectDay();draw(1);const h=$(`[data-m="${d.go}"]`);if(h&&d.go!==sorted()[0]?.date.slice(0,7)){$('#v-diary').scrollTop=h.offsetTop;requestAnimationFrame(()=>$('#v-diary').scrollTop=h.offsetTop)}}
  else if(b.id==='play')story();else if(b.id==='pick')pick();else if(b.id==='four')favourites();
});
addEventListener('keydown',e=>{if(e.key==='Escape'&&L.length)shut()});
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;if(iso(new Date())!==TODAY&&!L.length&&$('#gate').hidden)return location.reload();TREND.load()});
addEventListener('online',()=>TREND.load());
history.replaceState({n:0},'');
