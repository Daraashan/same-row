/* stars and reviews from other people. Only entries marked "Everyone" leave the phone, and only as name, stars and one line.
   Online, each person has at most one review for each title: titles/<title>/reviews/<person> */
const SKEY='samerow.shared',PAGE=50;
/* the same title has to get the same key on every phone. Empty when it can't be told apart yet */
const rkey=i=>{
  if(!i)return'';if(i.k==='film')return tt(i)?'f'+tt(i):'';
  if(i.k==='show')return/^s\d+$/.test(i.id)?i.id:i.tv?'s'+i.tv:'';
  const t=norm(i.t.replace(/\s*[([].*?[)\]]/g,''))||norm(i.t),b=norm(i.by||'');return t&&b?`${i.k[0]}-${t.slice(0,100)}-${b.slice(0,60)}`:'';
};
const alike=(a,b)=>!!a&&!!b&&a.name===b.name&&a.half===b.half&&a.line===b.line;
const SHARE={
  sent:get(SKEY)||{},busy:null,again:false,state:'',seen:new Map(),
  get on(){return CLOUD.on&&!!CLOUD.me},
  ref(p){return`projects/${FB.project}/databases/(default)/documents${p}`},
  url(k){return'/titles/'+encodeURIComponent(k)+'/reviews'},
  keep(){put(SKEY,this.sent)},
  clear(){this.sent={};put(SKEY,null);this.seen.clear();this.state=''},

  /* what should be online right now: the newest shared entry for each title */
  want(){const m={};if(S.name)for(const e of sorted().reverse())if(e.pub&&(e.stars||e.line)){const k=e.rk||rkey(by[e.id]);if(k)m[k]={name:S.name,half:Math.round(e.stars*2),line:(e.line||'').slice(0,200),n:e.n}}return m},
  /* call before a shared entry is changed or removed, so its online copy is always looked at again */
  touch(l){const k=l.filter(e=>e.pub).map(e=>e.rk||rkey(by[e.id])).filter(Boolean);if(k.length)S.unsh=[...new Set([...(S.unsh||[]),...k])]},
  jobs(){const w=this.want(),t=S.unsh||[];return[...new Set([...t,...Object.keys(w),...Object.keys(this.sent)])].filter(k=>t.includes(k)||!alike(w[k],this.sent[k]))},
  /* how one entry stands, in a few words */
  says(e){
    if(!e.pub)return'Only you';const k=e.rk||rkey(by[e.id]),w=k&&this.want()[k];if(!k)return'Not shared yet';if(w&&w.n!==e.n)return'Your newer one is shared';
    return alike(w,this.sent[k])&&!(S.unsh||[]).includes(k)?'Everyone':this.state==='offline'||CLOUD.state==='offline'?'Everyone, once online':this.state==='no'?'Not shared yet':'Sharing…';
  },
  sync(){if(this.busy){this.again=true;return this.busy}return this.busy=this.run().catch(()=>{this.state='no'}).finally(()=>{this.busy=null;refresh();if(this.again){this.again=false;this.sync()}})},
  async run(){
    const me=CLOUD.me;if(!this.on||CLOUD.state!=='ok'||get(OKEY)!==me.uid)return;const gone=()=>CLOUD.me!==me;let state='ok',named=false;
    for(const e of S.log)if(e.pub&&!e.rk){const i=by[e.id];if(!rkey(i))await learn(i).catch(()=>null);if(gone())return;const k=rkey(i);if(k){e.rk=k;named=true}}
    if(named)save();
    for(const k of this.jobs()){
      const a=this.want()[k],path=this.url(k)+'/'+me.uid;
      try{
        if(a){
          const g=await CLOUD.at(path).then(d=>this.row(d)).catch(e=>{if(e.http===404)return null;throw e});if(gone())return;
          if(!alike(a,g))await this.write(`/titles/${k}/reviews/${me.uid}`,{name:{stringValue:a.name},half:{integerValue:String(a.half)},line:{stringValue:a.line}},!g||g.half!==a.half||g.line!==a.line);
        }else await CLOUD.at(path,'DELETE');
        if(gone())return;
        if(a)this.sent[k]={name:a.name,half:a.half,line:a.line};else delete this.sent[k];this.keep();this.seen.delete(k);
        /* changed again while this was on its way: leave it for the next round */
        const now=this.want()[k];if(a?alike(a,now):!now){if((S.unsh||[]).includes(k)){S.unsh=S.unsh.filter(x=>x!==k);CLOUD.quiet=true;save();CLOUD.quiet=false}}else this.again=true;
      }catch(e){if(gone())return;if(e.code==='OFFLINE'){state='offline';break}state='no'}
    }
    this.state=state;
  },
  /* one write; the time is always the server's */
  write(path,fields,stamp,fresh){
    const w={update:{name:this.ref(path),fields},updateMask:{fieldPaths:Object.keys(fields)}};if(stamp)w.updateTransforms=[{fieldPath:'at',setToServerValue:'REQUEST_TIME'}];if(fresh){delete w.updateMask;w.currentDocument={exists:false}}
    return CLOUD.at(':commit','POST',{writes:[w]});
  },
  row(d){const f=d.fields||{};return{uid:d.name.split('/').pop(),name:f.name?.stringValue||'',half:+(f.half?.integerValue||0),line:f.line?.stringValue||'',at:f.at?.timestampValue||'',ref:d.name}},

  /* reading. Newest, highest or lowest first, a page at a time */
  async list(k,sort='Newest',last){
    const f=sort==='Newest'?'at':'half',dir=sort==='Lowest'?'ASCENDING':'DESCENDING',q={from:[{collectionId:'reviews'}],orderBy:[{field:{fieldPath:f},direction:dir},{field:{fieldPath:'__name__'},direction:dir}],limit:PAGE};
    if(last)q.startAt={before:false,values:[f==='at'?{timestampValue:last.at}:{integerValue:String(last.half)},{referenceValue:last.ref}]};
    return[].concat(await CLOUD.at('/titles/'+encodeURIComponent(k)+':runQuery','POST',{structuredQuery:q})).filter(x=>x.document).map(x=>this.row(x.document));
  },
  async count(k,h){
    const r=[].concat(await CLOUD.at('/titles/'+encodeURIComponent(k)+':runAggregationQuery','POST',{structuredAggregationQuery:{aggregations:[{alias:'n',count:{}}],structuredQuery:{from:[{collectionId:'reviews'}],where:{fieldFilter:{field:{fieldPath:'half'},op:'EQUAL',value:{integerValue:String(h)}}}}}}));
    return+(r.find(x=>x.result)?.result.aggregateFields.n.integerValue||0);
  },
  async title(k){
    const c=this.seen.get(k);if(c&&Date.now()-c.t<18e4)return c;
    const had=this.sent[k]?.half||0,l=await this.list(k),more=l.length===PAGE,ten=[1,2,3,4,5,6,7,8,9,10];
    const n=more?await Promise.all(ten.map(h=>this.count(k,h))):ten.map(h=>l.filter(r=>r.half===h).length);
    const o={t:Date.now(),l,more,n,had:l.find(r=>r.uid===CLOUD.me?.uid)?.half??(more?had:0)};this.seen.set(k,o);return o;
  },
  hidden(k,uid){const h=S.hide||[];return h.includes(uid)||h.includes(k+'/'+uid)},
  report(k,r,i){
    const me=CLOUD.me.uid,s=x=>({stringValue:x});
    return this.write(`/reports/${k}~${r.uid}~${me}`,{title:s(k),about:s(r.uid),from:s(me),film:s(i.t.slice(0,300)),name:s(r.name),line:s(r.line)},true,true).catch(e=>{if(e.http!==409)throw e});
  },
  /* everything this person shared, taken down before the account goes */
  async wipe(){const me=CLOUD.me.uid;if(this.busy)await this.busy;for(const k of new Set([...Object.keys(this.sent),...Object.keys(this.want()),...(S.unsh||[])])){await CLOUD.at(this.url(k)+'/'+me,'DELETE').catch(e=>{if(e.http!==403)throw e});delete this.sent[k];this.keep()}}
};
/* pages already open pick up what has changed */
function refresh(){$$('[data-ps]').forEach(x=>{const e=S.log.find(e=>e.n==x.dataset.ps);if(e)x.textContent=x.dataset.w?tells(e):SHARE.says(e)});L.forEach(l=>{l.el.again?.();l.el.eps?.()})}
const tells=e=>{const s=SHARE.says(e);return s==='Only you'||s==='Everyone'?s+' can see this':s};
const nameOk=v=>{v=v.replace(/\s+/g,' ').trim();return!v?'Choose a name for people to see':v.includes('@')?'Use a name, not your email':v.length>30?'Use 30 letters or fewer':''};

/* the stars as a cinema: one seat for each person */
function house(n,mine){
  const all=n.reduce((a,b)=>a+b),av=(n.reduce((a,b,k)=>a+b*(k+1)/2,0)/all).toFixed(1),top=Math.max(...n),per=top>10?Math.ceil(top/10):1;
  return`<section class="block"><div class="head"><h2 class="h2">Stars</h2></div><div class="avg"><b>${av}</b><span>out of 5, from ${all===1?'1 person':all.toLocaleString('en-IN')+' people'}</span></div>
  <div class="house" aria-hidden="true">${n.map((c,k)=>`<div>${Array.from({length:c?Math.max(1,Math.round(c/per)):0},(_,j)=>`<i class="seat${mine===k+1&&!j?' me':''}"></i>`).join('')}</div>`).join('')}</div>
  <div class="nums" aria-hidden="true">${n.map((_,k)=>`<span>${k%2?(k+1)/2:''}</span>`).join('')}</div><p class="key"><i class="seat${mine?' me':''}"></i>${mine?per>1?`Yours is red. Each seat is about ${per} people`:'This seat is yours':per>1?`Each seat is about ${per} people`:'Each seat is one person'}</p></section>`;
}
const REV=new Map(),posted=a=>a?short(iso(new Date(a))):'Today';
const ownRow=e=>`<button class="rv" data-e="${e.n}"><span><b>You</b> <span class="sm">${short(e.date)}</span></span>${stars(e.stars)}${e.line?`<p>${esc(e.line)}</p>`:''}${SHARE.on?`<span class="sm" data-ps="${e.n}" data-w="1">${tells(e)}</span>`:''}</button>`;
const theirRow=(k,r)=>{REV.set(k+'/'+r.uid,r);return`<button class="rv" data-rev="${esc(k+'/'+r.uid)}"><span><b>${esc(r.name)}</b> <span class="sm">${posted(r.at)}</span></span>${stars(r.half/2)}<p>${esc(r.line)}</p></button>`};
const words=(t,s)=>`<p class="none">${t}</p>${s?`<p class="sm none">${s}</p>`:''}`;

/* stars and reviews at the end of a page. "not" is the entry the page itself is about */
function crowd(el,i,not){
  const box=$('.crowd',el);if(!box)return;let c=null,bad=false,k='';
  const paint=()=>{
    const me=sorted().filter(e=>e.id===i.id&&e!==not),own=me.map(ownRow).join(''),block=(t,b,all)=>`<section class="block"><div class="head"><h2 class="h2">${t}</h2>${all?`<button class="txt" data-crowd="${esc(i.id)}">See all</button>`:''}</div>${b}</section>`;
    if(!SHARE.on||c===false)return box.innerHTML=me.length||!not?block(not?'You also logged it':'Reviews',own||words('You have not logged this yet.','Your stars and line will show here.')):'';
    if(bad)return box.innerHTML=block('Reviews',own+words('Other people\'s reviews did not load.')+'<button class="txt none" data-retry>Try again</button>');
    if(!c)return box.innerHTML=block('Reviews',own+'<div class="sk" style="margin:0 var(--m)"></div>');
    const w=SHARE.want()[k],n=[...c.n];if(c.had)n[c.had-1]--;if(w?.half)n[w.half-1]++;const some=n.some(x=>x>0);
    const o=c.l.filter(r=>r.uid!==CLOUD.me.uid&&r.line&&!SHARE.hidden(k,r.uid));
    box.innerHTML=(some?house(n.map(x=>Math.max(0,x)),w?.half):'')+block(o.length?'Recent reviews':'Reviews',own+o.slice(0,3).map(r=>theirRow(k,r)).join('')||(not?words('No one else has reviewed this yet.'):some?words('No written reviews yet.'):words('No one has reviewed this yet.','Be the first in the row.')),o.length>3||c.more);
  };
  const load=async()=>{
    c=null;bad=false;paint();if(!SHARE.on)return;
    try{k=mine(i.id)?.rk||rkey(i);if(!k&&i.k==='show'){await learn(i);k=rkey(i)}c=k?await SHARE.title(k):false}catch{bad=true}
    if(el.isConnected)paint();
  };
  el.again=()=>{if(c&&k&&!SHARE.seen.has(k))SHARE.title(k).then(x=>{c=x;if(el.isConnected)paint()}).catch(()=>{});paint()};
  box.addEventListener('click',v=>{if(v.target.closest('[data-retry]'))load()});load();
}
/* every review of one title */
function everyone(i){
  const k=mine(i.id)?.rk||rkey(i),c=SHARE.seen.get(k)||{l:[],more:true},me=CLOUD.me.uid;let sort='Newest',l=c.l,more=c.more,busy=false,bad=false,turn=0;
  const el=push('page plain list',`<div class="cap on"><button class="ic" data-shut aria-label="Back">${ico(I.back)}</button><b aria-hidden="true">${esc(i.t)}</b></div><div class="scroll"><h1 class="h1">Reviews</h1><div class="kinds" role="group" aria-label="Sort">${['Newest','Highest','Lowest'].map(s=>`<button data-by2="${s}" aria-pressed="${s===sort}">${s}</button>`).join('')}</div><div class="all"></div></div>`,'','Reviews of '+i.t),A=$('.all',el);
  const paint=()=>{
    const w=SHARE.want()[k],e=w&&S.log.find(x=>x.n===w.n);let r=l.filter(x=>x.uid===me?!!e:x.line&&!SHARE.hidden(k,x.uid));
    if(e&&!more&&!r.some(x=>x.uid===me))r=[{uid:me,half:w.half},...r];
    if(!c.more&&sort!=='Newest'){const d=sort==='Highest'?-1:1;r=[...r].sort((a,b)=>d*((a.uid===me?w.half:a.half)-(b.uid===me?w.half:b.half)))}
    A.innerHTML=r.map(x=>x.uid===me?ownRow(e):theirRow(k,x)).join('')+(busy?'<div class="sk" style="margin:12px var(--m)"></div>':bad?words('These did not load. Check your connection.')+'<button class="txt none" data-next>Try again</button>':more?'<button class="btn soft next" data-next>Show more</button>':r.length?'':words('Nothing to show here.'));
  };
  const next=async()=>{if(busy)return;const t=++turn;busy=true;bad=false;paint();try{const x=await SHARE.list(k,sort,l.at(-1));if(t!==turn)return;l=[...l,...x];more=x.length===PAGE}catch{if(t!==turn)return;bad=true}busy=false;if(el.isConnected)paint()};
  el.again=paint;
  el.addEventListener('click',v=>{const b=v.target.closest('button');if(!b)return;if('next'in b.dataset)next();else if(b.dataset.by2){sort=b.dataset.by2;$$('[data-by2]',el).forEach(x=>x.setAttribute('aria-pressed',x===b));turn++;busy=false;bad=false;if(c.more){l=[];more=true;next()}else paint();$('.scroll',el).scrollTop=0}});
  if(c.l.length||!c.more)paint();else next();
}
/* what to do about someone's review */
function about1(key,i){
  const r=REV.get(key);if(!r)return;const k=key.slice(0,key.lastIndexOf('/'));
  const el=sheet(`${bar(esc(r.name))}<div class="acts">${stars(r.half/2)}<p class="quote">${esc(r.line)}</p><button class="act" data-do="one">Hide this review</button><button class="act" data-do="all">Hide everything from ${esc(r.name)}</button><button class="act warn" data-do="report">Report this review</button></div>`,'Review by '+r.name,1);
  const hide=x=>{const was=S.hide||[];S.hide=[...new Set([...was,x])];save();return()=>{S.hide=(S.hide||[]).filter(y=>y!==x);save();refresh()}};
  $$('[data-do]',el).forEach(b=>b.onclick=()=>{const d=b.dataset.do,back=hide(d==='all'?r.uid:key);
    shut(1,()=>{refresh();if(d!=='report')return toast(d==='all'?`You won't see ${r.name} again`:'Review hidden','Undo',back);
      SHARE.report(k,r,i).then(()=>toast('Reported, and hidden for you'),()=>toast('The report did not send. It is hidden for you.'))})});
}
document.addEventListener('click',v=>{const b=v.target.closest('[data-crowd],[data-rev]');if(!b)return;b.focus({preventScroll:true});
  if(b.dataset.crowd)everyone(it(b.dataset.crowd));else about1(b.dataset.rev,L.map(l=>l.el.item).filter(Boolean).at(-1)||{t:''})});
