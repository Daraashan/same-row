/* Letterboxd import: everything is read on this device, only film titles go out (to find posters) */
const ents=n=>n===1?'1 entry':`${n} entries`;
const LB={
  async unzip(buf){
    const v=new DataView(buf),u=new Uint8Array(buf),out={};let e=buf.byteLength-22;
    while(e>=0&&v.getUint32(e,true)!==0x06054b50)e--;
    if(e<0)throw Error('zip');
    let p=v.getUint32(e+16,true);
    for(let n=v.getUint16(e+10,true);n--;){
      if(v.getUint32(p,true)!==0x02014b50)throw Error('zip');
      const how=v.getUint16(p+10,true),size=v.getUint32(p+20,true),a=v.getUint16(p+28,true),b=v.getUint16(p+30,true),c=v.getUint16(p+32,true),at=v.getUint32(p+42,true),name=new TextDecoder().decode(u.subarray(p+46,p+46+a));
      p+=46+a+b+c;
      const m=/^(?:[^/]+\/)?(diary|reviews|ratings|watched|watchlist)\.csv$/i.exec(name);
      if(!m||/^(deleted|orphaned|likes|lists|__MACOSX)\//i.test(name))continue;
      const s=at+30+v.getUint16(at+26,true)+v.getUint16(at+28,true),raw=u.subarray(s,s+size);
      out[m[1].toLowerCase()]=how===0?new TextDecoder().decode(raw):await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
    }
    return out;
  },
  csv(text){
    const rows=[];let row=[],f='',q=false;text=text.replace(/^\uFEFF/,'');
    for(let k=0;k<text.length;k++){const c=text[k];
      if(q){if(c==='"'){if(text[k+1]==='"'){f+='"';k++}else q=false}else f+=c}
      else if(c==='"')q=true;else if(c===','){row.push(f);f=''}
      else if(c==='\n'||c==='\r'){if(c==='\r'&&text[k+1]==='\n')k++;row.push(f);f='';if(row.length>1||row[0])rows.push(row);row=[]}
      else f+=c}
    if(f||row.length){row.push(f);rows.push(row)}
    const h=(rows.shift()||[]).map(x=>x.trim().toLowerCase());
    return rows.map(r=>Object.fromEntries(h.map((x,k)=>[x,(r[k]||'').trim()])));
  },
  text(html){return new DOMParser().parseFromString(html.replace(/<br\s*\/?>|<\/p>/gi,'\n'),'text/html').body.textContent.replace(/[ \t]+/g,' ').replace(/\s*\n\s*/g,'\n').trim()},
  parts(t){
    const s=window.Intl?.Segmenter?[...new Intl.Segmenter('en',{granularity:'sentence'}).segment(t)].map(x=>x.segment):t.match(/[^.!?\n]+[.!?]*\s*/g)||[t];
    return s.flatMap(x=>x.split('\n')).map(x=>x.trim()).filter(Boolean);
  },
  line(t){const one=t.replace(/\s+/g,' ');if(one.length<=90)return one;const p=LB.parts(t).find(x=>x.length>3&&x.length<=90);return p||one.slice(0,86).replace(/\s+\S*$/,'')+'…'},
  read(files){
    const day=s=>/^\d{4}-\d\d-\d\d$/.test(s||'')?(s>TODAY?TODAY:s):'',num=s=>Math.min(5,Math.max(0,Math.round(parseFloat(s)*2)/2||0)),key=r=>r.name+'|'+r.year;
    const get=k=>files[k]?LB.csv(files[k]).filter(r=>r.name):[];
    const films=[],byUri={},byDay={};
    const add=(r,date)=>{const f={t:r.name,y:+r.year||0,date,stars:num(r.rating),full:''};films.push(f);if(r['letterboxd uri'])byUri[r['letterboxd uri']]=f;byDay[key(r)+date]=f;return f};
    get('diary').forEach(r=>{const d=day(r['watched date'])||day(r.date);if(d)add(r,d)});
    get('reviews').forEach(r=>{const d=day(r['watched date'])||day(r.date);if(!d)return;const f=byUri[r['letterboxd uri']]||byDay[key(r)+d]||add(r,d);f.full=LB.text(r.review||'');f.stars=f.stars||num(r.rating)});
    const has=new Set(films.map(f=>f.t+'|'+(f.y||''))),rate=Object.fromEntries(get('ratings').map(r=>[key(r),r.rating])),loose=[];
    [...get('watched'),...get('ratings')].forEach(r=>{const d=day(r.date);if(!d||has.has(key(r)))return;has.add(key(r));loose.push({t:r.name,y:+r.year||0,date:d,stars:num(rate[key(r)]),full:''})});
    return{films,loose,later:get('watchlist').map(r=>({t:r.name,y:+r.year||0}))};
  },
  item(f,index){const k=norm(f.t)+'|'+f.y;let i=index.get(k);if(!i){i={id:'l'+(norm(f.t)||encodeURIComponent(f.t))+f.y,t:f.t,k:'film',by:'',y:f.y,img:'',q:1};index.set(k,i)}return i},
  index(){return new Map(Object.values(by).filter(i=>i.k==='film').map(i=>[norm(i.t)+'|'+(i.y||0),i]))},
  /* posters */
  async poster(i){
    const m=(await J(`https://v3-cinemeta.strem.io/catalog/movie/top/search=${encodeURIComponent(i.t)}.json`)).metas||[],n=norm(i.t),y=x=>+(x.releaseInfo||'').slice(0,4)||0,near=x=>!i.y||Math.abs(y(x)-i.y)<2;
    const hit=m.find(x=>norm(x.name)===n&&y(x)===i.y)||m.find(x=>norm(x.name)===n&&near(x))||m.find(x=>y(x)===i.y&&(norm(x.name).includes(n)||n.includes(norm(x.name)))&&norm(x.name).length>3)
      ||(i.y&&m[0]&&y(m[0])===i.y?m[0]:null); /* the top result, same year, listed under its English name: Pyaasa is "Thirsty" */
    i.q=0;if(hit?.poster?.startsWith('https://'))i.img=hit.poster.replace('poster/small','poster/medium');
    if(i.img)$$('.cv[data-i]').filter(c=>c.dataset.i===i.id&&!$('img',c)).forEach(c=>c.insertAdjacentHTML('beforeend',`<img src="${esc(small(i.img))}" alt="" loading="lazy" onerror="this.remove()">`));
  },
  busy:false,
  async posters(list){
    let bad=0,done=0;const todo=list||(LB.busy?[]:[...new Set([...sorted().map(e=>e.id),...S.later])].map(id=>by[id]).filter(i=>i?.q===1));
    if(!todo.length)return;if(!list)LB.busy=true;
    await Promise.all([0,1,2].map(async()=>{while(todo.length&&bad<4){const i=todo.shift();if(!i.q)continue;try{await LB.poster(i);bad=0;if(!list&&++done%20===0)save()}catch{bad++}}}));
    if(!list){LB.busy=false;if(done)save()}
  }
};

function letterboxd(){
  const el=sheet(bar('Letterboxd')+'<div class="scroll" id="lbb"></div><div class="foot" id="lbf"></div>','Bring in your Letterboxd diary'),B=$('#lbb',el),F=$('#lbf',el);
  const start=msg=>{
    B.innerHTML=`<div class="lb"><h1 class="h1">Bring your Letterboxd diary</h1><p class="lead">Your films, stars and reviews come with you. Nothing changes on Letterboxd.</p><ol class="steps"><li><span>1</span><div>Get your file from Letterboxd<br><a href="https://letterboxd.com/settings/data/" target="_blank" rel="noopener">Open my data page</a></div></li><li><span>2</span><div>Tap Export Your Data<small>A ZIP file downloads. No need to open it.</small></div></li><li><span>3</span><div>Come back and choose that file</div></li></ol>${msg?`<p class="warn" role="alert">${msg}</p>`:''}</div>`;
    F.innerHTML='<label class="btn red file">Choose the file<input type="file" accept=".zip,.csv,application/zip,application/x-zip-compressed,text/csv,text/comma-separated-values"></label>';
    $('input',F).onchange=async v=>{const f=v.target.files[0];if(!f)return;$('.file',F).firstChild.data='Reading…';
      try{const buf=await f.arrayBuffer(),zip=new Uint8Array(buf,0,Math.min(2,buf.byteLength)).join()==='80,75';let files;
        if(zip)files=await LB.unzip(buf);else{const t=new TextDecoder().decode(buf),h=t.slice(0,300).split(/\r?\n/)[0].toLowerCase();if(!h.includes('name')||!h.includes('letterboxd uri'))throw Error('csv');files={[/\breview\b/.test(h)?'reviews':h.includes('watched date')?'diary':/watchlist/i.test(f.name)?'watchlist':h.includes('rating')?'ratings':'watched']:t}}
        const r=LB.read(files);if(!r.films.length&&!r.loose.length&&!r.later.length)throw Error('none');if(el.isConnected)found(r)}
      catch(e){if(el.isConnected)start(e.message==='none'?'That file has no films in it. Choose the ZIP that Letterboxd gave you.':'That does not look like a Letterboxd export. Choose the ZIP that Letterboxd gave you.')}};
  };
  const found=r=>{
    const ix=LB.index(),own=S.log.filter(e=>e.at),have=new Set(own.map(e=>e.id+e.date)),film=n=>plural(n,'film');
    const prep=l=>l.map(f=>({f,i:LB.item(f,ix)})),seen=new Set(),fresh=l=>l.filter(({f,i})=>{const k=i.id+f.date;if(have.has(k)||seen.has(k))return false;seen.add(k);return true});
    const dated=prep(r.films),A=fresh(dated),loose=fresh(prep(r.loose)).filter(x=>!own.some(e=>e.id===x.i.id)),W=prep(r.later).map(x=>x.i).filter((i,k,l)=>l.indexOf(i)===k&&!S.later.includes(i.id)),skip=dated.length-A.length;
    let all=!A.length;
    const list=()=>all?[...A,...loose]:A;
    const paint=()=>{
      const l=list().sort((a,b)=>b.f.date.localeCompare(a.f.date)),n=l.length,wrote=l.filter(x=>x.f.full).length,wall=[...new Set(l.map(x=>x.i))].slice(0,24);
      B.innerHTML=`<div class="lb"><h1 class="h1">${n?`${ents(n)}, back to ${l.at(-1).f.date.slice(0,4)}`:W.length?`${film(W.length)} to watch later`:'You already have all of these'}</h1><div class="lbw">${wall.map(i=>cv(i,1)).join('')}</div>
      ${n?`<div class="line"><span>With something you wrote</span><b>${wrote}</b></div>`:''}${W.length?`<div class="line"><span>Saved for later</span><b>${W.length}</b></div>`:''}${skip?`<div class="line"><span>Already here, skipped</span><b>${skip}</b></div>`:''}
      ${loose.length?`<button class="line" id="lba" role="switch" aria-checked="${all}"><span>Add ${loose.length} more without a date<small>Filed under the day you marked them</small></span><span class="sw"></span></button>`:''}
      ${S.demo?'<p class="lead" style="font-size:15px">The sample entries and made-up friends will be cleared.</p>':''}</div>`;
      F.innerHTML=n||W.length?'<button class="btn red" id="lbgo">Bring them in</button>':'<button class="btn" data-shut>Done</button>';
      const a=$('#lba',B),g=$('#lbgo',F);if(a)a.onclick=()=>{const y=B.scrollTop;all=!all;paint();B.scrollTop=y;$('#lba',B).focus({preventScroll:true})};if(g)g.onclick=()=>commit(l,W);
      LB.posters(wall.filter(i=>i.q===1));
    };paint();
  };
  const commit=(l,W)=>{
    const old=S,own=S.log.filter(e=>e.at),base=S.demo?{log:own,later:S.later.filter(x=>!LATER.includes(x)),four:S.four.filter(x=>own.some(e=>e.id===x)),items:[],demo:false}:{...S,log:[...S.log],later:[...S.later]};
    let n=Math.max(0,...S.log.map(e=>e.n)),at=Date.now()-l.length;const add=[];
    [...l].reverse().forEach(({f,i})=>{by[i.id]=i;const line=f.full?LB.line(f.full):'';add.push({n:++n,id:i.id,at:at++,date:f.date,stars:f.stars,line,priv:true,lb:1,...(f.full&&f.full!==line&&{full:f.full})})});
    W.forEach(i=>{by[i.id]=i});const done=new Set([...base.log,...add].map(e=>e.id)),w=W.map(i=>i.id).filter(id=>!done.has(id));
    S={...base,log:[...base.log,...add],later:[...base.later.filter(id=>!add.some(e=>e.id===id)),...w],lbLater:[...(base.lbLater||[]),...w]};delete S.game;
    save();
    let kept=false;try{kept=JSON.parse(localStorage.getItem(KEY)).log.length===S.log.length}catch{}
    if(!kept){S=old;save();return start('There was not enough space on this device to save it. Nothing was changed.')}
    tab='home';tops={};draw(1);LB.posters();
    const msg=add.length?`${ents(add.length)} added`:`${plural(w.length,'film')} saved for later`,end=()=>{draw(1);shut(L.length,()=>toast(msg,'Undo',()=>{S=old;save();draw(1)}))};
    const long=add.filter(e=>e.full&&LB.parts(e.full).filter(x=>x.length<=140).length>1).sort((a,b)=>b.stars-a.stars||b.date.localeCompare(a.date)).slice(0,5);
    let k=0;const next=()=>{if(k>=long.length)return end();const e=long[k++];choose(e,B,F,`${k} of ${long.length}`,next,end)};next();
  };
  start();
}
/* pick one line out of a long review */
function choose(e,B,F,count,next,end){
  const i=by[e.id],P=LB.parts(e.full);let p=P.indexOf(e.line);
  B.scrollTop=0;B.innerHTML=`<div class="lb"><h1 class="h1">Which line still feels true?</h1><p class="lead">Tap one line to show in your diary. The rest stays saved with it.</p><div class="it">${cv(i,1)}<div><h2 class="h2">${esc(i.t)}</h2><p class="sm">${MON[+e.date.slice(5,7)-1]} ${e.date.slice(0,4)}</p></div></div><div class="rev on">${P.map((s,k)=>s.length>140?`<span>${esc(s)}</span>`:`<button data-s="${k}" aria-pressed="${k===p}">${esc(s)}</button>`).join(' ')}</div></div>`;
  F.innerHTML=`<button class="btn red">Use this line${count?`<span class="cnt">${count}</span>`:''}</button>${end?'<button class="btn bare alt">Skip the rest</button>':''}`;
  $$('[data-s]',B).forEach(b=>b.onclick=()=>{p=+b.dataset.s;$$('[data-s]',B).forEach(x=>x.setAttribute('aria-pressed',x===b))});
  $('.btn',F).onclick=()=>{if(p>=0){SHARE.touch([e]);e.line=P[p];save()}next()};if(end)$('.alt',F).onclick=end;
}
function repick(e){
  const el=sheet(bar('Your review')+'<div class="scroll" id="lbb"></div><div class="foot" id="lbf"></div>','Pick a line');
  choose(e,$('#lbb',el),$('#lbf',el),'',()=>{draw();shut(2,()=>detail(e))});
}
function unbox(){
  const n=S.log.filter(e=>e.lb).length,el=sheet(`${bar('Remove the import?')}<div class="ask"><p>This removes the ${ents(n)} from Letterboxd, with any changes you made to them. Anything you added here stays.</p><button class="btn red" id="yes">Remove the import</button><button class="btn soft" data-shut>Keep it</button></div>`,'Remove the import',1);
  $('#yes',el).onclick=()=>{SHARE.touch(S.log.filter(e=>e.lb));const old=S,log=S.log.filter(e=>!e.lb),w=new Set(S.lbLater||[]);S={...S,log,later:S.later.filter(x=>!w.has(x)),four:S.four.filter(x=>log.some(e=>e.id===x)),lbLater:[]};delete S.game;save();draw(1);shut(1,()=>toast('Import removed','Undo',()=>{S=old;save();draw(1)}))};
}
document.addEventListener('click',v=>{const b=v.target.closest('[data-lb]');if(!b)return;if(b.dataset.lb==='in')letterboxd();else if(b.dataset.lb==='out')unbox();else repick(S.log.find(e=>e.n==b.dataset.lb))});
addEventListener('online',()=>LB.posters());
/* the poster search got better: look once more for films it missed before */
if(localStorage.getItem('samerow.covers')!=='2'){Object.values(by).forEach(i=>{if(i.id[0]==='l'&&!i.img&&i.q===0)i.q=1});try{localStorage.setItem('samerow.covers','2')}catch{}}
