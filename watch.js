/* shows you are part-way through. S.watch holds, for each show, the last episode seen: {s:season, e:episode, at, tv}.
   Seeing one episode means having seen the ones before it. Episode lists come from TVmaze and are kept on the phone */
const EKEY=DEMO?'samerow.demo.eps':'samerow.eps',EPS=new Map(get(EKEY)||[]),HR=36e5;
const TV='https://static.tvmaze.com/uploads/images/';
const watchOf=id=>(S.watch||{})[id];
const tvid=i=>/^s\d+$/.test(i.id)?i.id.slice(1):String(i.tv||watchOf(i.id)?.tv||'');
const eps=i=>EPS.get(tvid(i));
const EP={
  busy:new Map(),
  /* [season, number, name, minutes, picture, time it is out] */
  load(i){
    if(this.busy.has(i.id))return this.busy.get(i.id);
    const p=(async()=>{
      if(!tvid(i))await learn(i);const tv=tvid(i);if(!tv)throw Error('unknown');
      const d=await J(`https://api.tvmaze.com/shows/${tv}?embed=episodes`),l=(d._embedded?.episodes||[]).filter(x=>x.number&&x.season).map(x=>[x.season,x.number,x.name||'',x.runtime||0,(x.image?.original||'').replace(TV+'original_untouched/',''),Date.parse(x.airstamp||'')||(x.airdate?Date.parse(x.airdate+'T18:00'):0)]);
      l.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);EPS.set(tv,{t:Date.now(),end:d.status==='Ended',l});this.keep();return EPS.get(tv)})();
    this.busy.set(i.id,p);return p.finally(()=>this.busy.delete(i.id));
  },
  /* only shows being watched stay on the phone */
  keep(){const w=new Set(Object.keys(S.watch||{}).map(id=>it(id)&&tvid(it(id))));try{localStorage.setItem(EKEY,JSON.stringify([...EPS].filter(([k])=>w.has(k))))}catch{}},
  old(i){const x=eps(i);return!x||Date.now()-x.t>(x.end?720:12)*HR},
  /* new episodes for the shows being watched */
  async fresh(){for(const id of Object.keys(S.watch||{})){const i=it(id);if(!i||!this.old(i))continue;try{await this.load(i)}catch{continue}if(L.length){later1=true;refresh()}else if(tab==='home')draw()}}
};
const seenN=(l,w)=>{let n=0;if(w)while(n<l.length&&(l[n][0]<w.s||l[n][0]===w.s&&l[n][1]<=w.e))n++;return n};
const isOut=x=>!!x[5]&&x[5]<=Date.now(),day1=x=>short(iso(new Date(x[5]))).replace('Today','today');
const seasons=i=>{const n=new Set((eps(i)?.l||[]).map(e=>e[0])).size;return n?plural(n,'season'):''};
const pic1=(x,big)=>`<span class="cv" aria-hidden="true"><b>${esc(x[2])}</b>${x[4]?`<img src="${TV}${big?'original_untouched':'medium_landscape'}/${esc(x[4])}" alt="" loading="lazy" decoding="async" onerror="this.remove()">`:''}</span>`;
/* one seat for each episode of a season; none for very long seasons */
function aisle(l,n){
  if(!l.length||l.length>40)return'';const c=l.length>14?Math.ceil(l.length/Math.ceil(l.length/14)):l.length;
  return`<div class="aisle" style="--n:${c}" role="img" aria-label="${n} of ${l.length} episodes seen">${l.map((_,k)=>`<i class="seat${k<n?' me':''}"></i>`).join('')}</div>`;
}
/* a season is over when every episode is out. Weekly shows are often listed one at a time, so the last one has to have settled */
function whole(x,s){
  const l=x.l.filter(e=>e[0]===s);if(!l.length||!l.every(isOut))return false;if(x.end||x.l.some(e=>e[0]>s))return true;
  const z=l.at(-1);return Date.now()-z[5]>10*24*HR||l.length>3&&l[0][5]===z[5];
}

/* Home. The order holds still while the app is open, so a tap never moves a card away */
let line1=null;
function watchCards(){
  const w=S.watch||{},ids=Object.keys(w).filter(it);
  line1=line1?[...ids.filter(x=>!line1.includes(x)),...line1.filter(x=>ids.includes(x))]:ids.sort((a,b)=>w[b].at-w[a].at);
  return line1.map(id=>{
    const i=it(id),x=eps(i),e=x?.l[seenN(x.l,w[id])],out=e&&isOut(e);
    if(x&&(!e||!out&&(!e[5]||e[5]>Date.now()+14*24*HR)))return null;
    const season=e?x.l.filter(q=>q[0]===e[0]):[],seen=season.indexOf(e);
    const label=e?`S${e[0]} E${e[1]}${out?(e[2]?' · '+esc(e[2]):''):' · Out '+day1(e)}`:'Open for episodes';
    const photo=e?.[4]?pic1(e):`<span class="cv" aria-hidden="true"><b>${esc(i.t)}</b>${still(i)||i.img?`<img src="${esc(still(i)||i.img)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span>`;
    const progress=e?`<span class="progress" role="img" aria-label="${seen} of ${season.length} episodes seen"><i style="width:${100*seen/season.length}%"></i></span>`:'';
    const tick=out?`<button class="seenit" data-seen="${esc(id)}" aria-label="Mark ${esc(i.t)} season ${e[0]} episode ${e[1]} as seen">${check}</button>`:'';
    return {out,html:`<div class="now">
      <button class="pic" data-want="${esc(id)}"><span class="scene">${photo}${progress}</span><strong>${esc(i.t)}</strong><span class="sm">${label}</span></button>
      ${tick}</div>`};
  }).filter(Boolean).sort((a,b)=>Number(!!b.out)-Number(!!a.out)).map(c=>c.html);
}
const watchTitle='Continue watching';
function watching(){
  const cards=watchCards();
  return cards.length?block(watchTitle,'data-watching',`<div class="shelf nows">${cards.join('')}</div>`):'';
}
function allWatching(){
  const el=sheet(`${bar(watchTitle)}<div class="scroll watch-list"></div>`,watchTitle);
  el.eps=()=>{const cards=watchCards();$('.watch-list',el).innerHTML=cards.join('')||'<p class="sm">You are all caught up.</p>'};
  el.eps();
}

/* the episode list on a show's page, and the buttons under it */
function episodes(el,i,entry){
  const box=$('.eps',el),foot=$('[data-ft]',el);if(!box)return;let x=eps(i),bad=false,season=0,all=false,shown='';
  const pos=()=>x?seenN(x.l,watchOf(i.id)):0;
  const feet=()=>{
    const w=watchOf(i.id),id=esc(i.id);let h='';
    if(!w)h=entry?'':`<button class="btn" data-watch="${id}">I'm watching it</button><button class="btn soft" data-log="${id}">${mine(i.id)?'Log it again':"I've finished it"}</button>`;
    else if(x){const e=x.l[pos()],z=x.l[pos()-1];
      if(e&&isOut(e))h=`<button class="btn" data-seen="${id}">Seen S${e[0]} E${e[1]}</button>`;
      else if(z&&e?.[0]!==z[0]&&!S.log.some(q=>q.id===i.id&&q.se===z[0]))h=`<button class="btn" data-rse="${id},${z[0]}">Rate season ${z[0]}</button>`;
      else h=`<p class="caught">${e?.[5]?`The next episode is out ${day1(e)}`:e?'You are all caught up':'You have seen every episode'}</p>`}
    if(foot.innerHTML!==h)foot.innerHTML=h;foot.hidden=!h;
  };
  const paint=()=>{
    const w=watchOf(i.id),un=$('[data-un]',el);feet();
    const head=`<div class="head"><h2 class="h2">Episodes</h2>${w?`<button class="txt" data-unwatch="${esc(i.id)}">Stop watching</button>`:entry?`<button class="txt" data-watch="${esc(i.id)}">I'm watching it</button>`:''}</div>`;
    if(!x){shown='';box.innerHTML=`<section class="block">${head}${bad?words('The episodes did not load.')+'<button class="txt none" data-eagain>Try again</button>':'<div class="sk" style="margin:0 var(--m)"></div>'}</section>`;return}
    if(!x.l.length){box.innerHTML='';return}
    const ss=[...new Set(x.l.map(e=>e[0]))],n=pos();if(un)un.textContent=under(i);
    if(!season)season=w?(x.l[n]&&isOut(x.l[n])?x.l[n]:x.l[Math.max(0,n-1)])[0]:entry?.se||ss[0];if(!ss.includes(season))season=ss[0];
    const from=x.l.findIndex(e=>e[0]===season),l=x.l.filter(e=>e[0]===season),got=w?Math.max(0,Math.min(l.length,n-from)):0,key=[season,!!w,all,x.t].join();
    const said=got===l.length?'All seen':got?`${got} of ${l.length} seen`:plural(l.length,'episode');
    if(key===shown){ /* same list: change only the ticks, so nothing jumps */
      $$('.ep',box).forEach((r,k)=>{r.classList.toggle('done',k<got);$('.tick',r)?.setAttribute('aria-pressed',k<got)});$$('.seat',box).forEach((s,k)=>s.classList.toggle('me',k<got));const p=$('[data-said]',box);if(p)p.textContent=said;return}
    shown=key;const cut=!w&&!all&&l.length>4,old=$('.sea',box)?.scrollLeft;
    box.innerHTML=`<section class="block">${head}${ss.length>1?`<div class="kinds sea" role="group" aria-label="Season">${ss.map(s=>`<button data-sea="${s}" aria-pressed="${s===season}">${s>1900?s:'Season '+s}</button>`).join('')}</div>`:''}${w?`<div class="prog">${aisle(l,got)}<p class="sm" data-said>${said}</p></div>`:''}${(cut?l.slice(0,3):l).map((e,k)=>`<div class="ep${k<got?' done':''}">${pic1(e)}<div><strong>${e[1]}. ${esc(e[2])}</strong><p class="sm">${isOut(e)?e[3]?e[3]+' min':'':e[5]?'Out '+day1(e):'No date yet'}</p></div>${w&&isOut(e)?`<button class="tick" data-tick="${from+k}" aria-pressed="${k<got}" aria-label="Seen episode ${e[1]}"><i>${ico('<path d="M5 12.500l4.500 4.500L19 7.500"/>')}</i></button>`:''}</div>`).join('')}${cut?`<button class="btn soft next" data-eall>All ${l.length} episodes</button>`:''}</section>`;
    const s=$('.sea',box),b=s&&$('[aria-pressed=true]',s);if(b){if(old!=null)s.scrollLeft=old;const r=b.offsetLeft-s.offsetLeft;if(r<s.scrollLeft||r+b.offsetWidth>s.scrollLeft+s.clientWidth)s.scrollLeft=r-20}
  };
  const load=()=>{bad=false;if(!x)paint();EP.load(i).then(d=>{x=d;if(el.isConnected)paint()}).catch(()=>{bad=true;if(el.isConnected&&!x)paint()})};
  el.eps=s=>{x=eps(i)||x;if(s)season=s;paint()};
  box.addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;const d=b.dataset;
    if(d.sea){season=+d.sea;paint()}else if('eall'in d){all=true;paint()}else if('eagain'in d)load();
    else if(d.tick){const k=+d.tick;mark(i,k<pos()?k:k+1)}});
  if(x)paint();if(!x||EP.old(i))load();
}

/* the first n episodes are seen now */
function put1(i,n){const l=eps(i).l,z=l[n-1];S.watch={...S.watch,[i.id]:{s:z?z[0]:0,e:z?z[1]:0,at:Date.now(),tv:tvid(i)}}}
const show1=s=>{const v=$('.nows'),x=v?.scrollLeft||0;draw();const o=$('.nows');if(o)o.scrollLeft=x;L.forEach(l=>l.el.eps?.(s))};
function mark(i,n){
  const x=eps(i),was=watchOf(i.id);if(!x||!was)return;const a=seenN(x.l,was);if(n===a)return;put1(i,n);save();
  const z=x.l[n-1],nx=x.l[n],back=()=>{S.watch={...S.watch,[i.id]:{...was,at:Date.now()}};save();show1()};
  show1(n>a?z[0]:0);if(n<a)return;
  if((!nx||nx[0]!==z[0])&&whole(x,z[0])&&!S.log.some(e=>e.id===i.id&&e.se===z[0]))return compose(i.id,null,z[0]);
  toast(nx?isOut(nx)?`Next is ${nx[2]||'episode '+nx[1]}`:`Next one is out ${nx[5]?day1(nx):'later'}`:'You are all caught up','Undo',back);
}
/* start where the diary says this person already is, or at the beginning */
async function follow(i){
  by[i.id]=i;const e=mine(i.id);S.watch={...S.watch,[i.id]:{s:e?.se||0,e:e?.se?9999:0,at:Date.now(),tv:tvid(i)}};S.later=S.later.filter(x=>x!==i.id);save();show1();
  try{const x=eps(i)||await EP.load(i),w=watchOf(i.id);if(!w)return;
    if(e&&!e.se&&!w.s){const n=x.l.filter(q=>q[5]&&iso(new Date(q[5]))<=e.date).length;if(n<x.l.filter(isOut).length)put1(i,n)}else if(w.e===9999)put1(i,seenN(x.l,w));
    w.tv||=tvid(i);EP.keep();save();show1()}catch{}
}
document.addEventListener('click',v=>{
  const b=v.target.closest('button');if(!b)return;const d=b.dataset;
  if('watching'in d)allWatching();
  else if(d.seen){const i=it(d.seen),x=eps(i);if(x)mark(i,seenN(x.l,watchOf(i.id))+1)}
  else if(d.watch){const i=it(d.watch);if(b.closest('.sheet')){follow(i);shut(L.length,()=>{want(i.id);toast('Tick the last episode you saw')})}else{follow(i);toast('It is on your Home now')}}
  else if(d.unwatch){const i=it(d.unwatch),was=watchOf(i.id),set=w=>{const o={...S.watch};if(w)o[i.id]=w;else delete o[i.id];S.watch=o;save();show1()};set();toast('Taken off your Home','Undo',()=>set({...was,at:Date.now()}))}
  else if(d.rse){const k=d.rse.lastIndexOf(',');compose(d.rse.slice(0,k),null,+d.rse.slice(k+1))}
});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)EP.fresh()});addEventListener('online',()=>EP.fresh());
