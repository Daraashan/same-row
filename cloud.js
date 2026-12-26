/* accounts, and keeping the diary safe online */
const AKEY='samerow.account',BKEY='samerow.synced',OKEY='samerow.owner';
const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch{}};
class Oops extends Error{constructor(code){super(code);this.code=code}}
const CLOUD={
  on:!DEMO&&!!(FB.key&&FB.project),me:get(AKEY),state:'',busy:null,timer:0,
  /* one request; throws Oops('OFFLINE') or Oops('<Firebase code>') */
  async ask(url,opt={}){
    let r;const c=new AbortController(),t=setTimeout(()=>c.abort(),15000);
    try{r=await fetch(url,{...opt,signal:c.signal});const d=await r.json().catch(()=>({}));if(r.ok)return d;
      const e=[].concat(d)[0]?.error||{},m=new Oops(String(e.message||'').split(/[ :]/)[0]||'HTTP_'+r.status);m.http=r.status;m.status=e.status;throw m}
    catch(e){throw e instanceof Oops?e:new Oops('OFFLINE')}finally{clearTimeout(t)}
  },
  api(what,body){return this.ask(FB.auth+what+'?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})},
  join(email,password){return this.api('signUp',{email,password,returnSecureToken:true})},
  enter(email,password){return this.api('signInWithPassword',{email,password,returnSecureToken:true})},
  google(token){return this.api('signInWithIdp',{postBody:'id_token='+encodeURIComponent(token)+'&providerId=google.com',requestUri:'http://localhost',returnSecureToken:true})},
  forgot(email){return this.api('sendOobCode',{requestType:'PASSWORD_RESET',email}).catch(e=>{if(e.code!=='EMAIL_NOT_FOUND')throw e})},
  keep(d,how){this.me={uid:d.localId,email:d.email||'',how,refresh:d.refreshToken,id:d.idToken,exp:Date.now()+(d.expiresIn-120)*1000};put(AKEY,this.me)},
  async id(){
    const m=this.me;if(!m)throw new Oops('SIGNED_OUT');if(Date.now()<m.exp)return m.id;
    try{const d=await this.ask(FB.token+'?key='+FB.key,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:new URLSearchParams({grant_type:'refresh_token',refresh_token:m.refresh})});
      if(this.me!==m)throw new Oops('SIGNED_OUT');
      Object.assign(m,{id:d.id_token,refresh:d.refresh_token,exp:Date.now()+(d.expires_in-120)*1000});put(AKEY,m);return m.id}
    catch(e){if(/^(TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN)$/.test(e.code)&&this.me===m){if(e.code==='USER_NOT_FOUND'){this.leave();location.reload()}else{this.me=null;put(AKEY,null);gate('back')}}throw e}
  },
  /* one signed-in request to the database */
  async at(path,method='GET',body,again){
    const id=await this.id();
    return this.ask(FB.store+FB.project+'/databases/(default)/documents'+path,{method,headers:{Authorization:'Bearer '+id,...(body&&{'Content-Type':'application/json'})},body:body&&JSON.stringify(body)}).catch(e=>{if(e.http!==401||again||!this.me)throw e;this.me.exp=0;return this.at(path,method,body,true)});
  },
  async doc(method,query='',body){await this.id();return this.at('/diaries/'+this.me.uid+query,method,body)},

  /* what is in the diary, as short fingerprints, to tell which side changed */
  key(x){return hash(JSON.stringify(Object.keys(x).filter(k=>k!=='n'&&k!=='u').sort().map(k=>[k,x[k]])))},
  marks(s){const m={};s.log.forEach(e=>m['e'+e.u]=this.key(e));s.later.forEach(i=>m['l'+i]=1);(s.lbLater||[]).forEach(i=>m['b'+i]=1);if(s.four.length)m.f=hash(s.four.join());if(s.name)m.n=hash(s.name);(s.hide||[]).forEach(i=>m['h'+i]=1);for(const[i,w]of Object.entries(s.watch||{}))m['w'+i]=hash([w.s,w.e].join());m.p=(s.items||[]).filter(i=>i.img).length;return m},
  dirty(){const a=this.marks(S),b=get(BKEY)||{p:0},k=new Set([...Object.keys(a),...Object.keys(b)]);for(const x of k)if(a[x]!==b[x])return true;return false},
  name(){S.log.forEach(e=>{if(!e.u)e.u=crypto.getRandomValues(new Uint32Array(2)).reduce((s,n)=>s+n.toString(36),'')})},
  /* both sides may have changed since the last save: keep every addition, edit and removal */
  merge(mine,far,base){
    const same=e=>[e.id,e.date,e.stars,e.line,e.se].join('|'),spare=new Map(far.log.map(e=>[same(e),e])),fu=new Set(far.log.map(e=>e.u)),mu=new Set(mine.log.map(e=>e.u));
    mine.log.forEach(e=>{const t=spare.get(same(e));if(!fu.has(e.u)&&!('e'+e.u in base)&&t&&!mu.has(t.u)){e.u=t.u;mu.add(t.u);spare.delete(same(e))}});
    const A=this.marks(mine),B=this.marks(far),pick=k=>A[k]===base[k]?'far':'mine',log=[],seen=new Set();
    const ma=new Map(mine.log.map(e=>[e.u,e])),fa=new Map(far.log.map(e=>[e.u,e]));
    for(const u of[...ma.keys(),...fa.keys()]){if(seen.has(u))continue;seen.add(u);let e=pick('e'+u)==='far'?fa.get(u):ma.get(u);
      if(!e&&B['e'+u]!==base['e'+u]&&A['e'+u]!==base['e'+u])e=ma.get(u)||fa.get(u); /* removed on one side, edited on the other: keep it */
      const m=ma.get(u);if(e&&m&&e!==m){Object.keys(m).forEach(k=>{if(!(k in e)&&k!=='n')delete m[k]});Object.assign(m,e,{n:m.n});e=m} /* keep the same object: an open page may hold it */
      if(e)log.push(e)}
    const set=(p,a,b)=>[...new Set([...a,...b])].filter(i=>(pick(p+i)==='far'?B:A)[p+i]);
    /* where each show is up to: whichever side moved, and the later one if both did. An older version of the app doesn't send this at all */
    const watch={},mw=mine.watch||{},fw=far.watch;if(!fw)Object.assign(watch,mw);else for(const i of new Set([...Object.keys(mw),...Object.keys(fw)])){const a=mw[i],b=fw[i],k='w'+i,w=A[k]===base[k]?b:B[k]===base[k]?a:!a||b&&b.at>a.at?b:a;if(w)watch[i]=w}
    const items=new Map((far.items||[]).map(i=>[i.id,i]));(mine.items||[]).forEach(i=>{const o=items.get(i.id);if(!o||(i.img&&!o.img))items.set(i.id,i)});
    const used=new Set();let top=Math.max(0,...log.map(e=>e.n||0));log.forEach(e=>{if(!e.n||used.has(e.n))e.n=++top;used.add(e.n)});
    return{...mine,log,later:set('l',mine.later,far.later),lbLater:set('b',mine.lbLater||[],far.lbLater||[]),four:[...(pick('f')==='far'?far:mine).four],name:(pick('n')==='far'?far:mine).name,hide:set('h',mine.hide||[],far.hide||[]),watch,items:[...items.values()],demo:false};
  },
  async pack(s){const{game,demo,...d}=s,b=new Uint8Array(await new Response(new Blob([JSON.stringify(d)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());let t='';for(let k=0;k<b.length;k+=32768)t+=String.fromCharCode(...b.subarray(k,k+32768));return btoa(t)},
  async open(z){const s=await new Response(new Blob([Uint8Array.from(atob(z),c=>c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).json();if(!Array.isArray(s.log)||!Array.isArray(s.later))throw new Oops('BAD_DIARY');return{four:[],items:[],lbLater:[],...s}},

  soon(ms=1500){if(!this.on||!this.me)return;clearTimeout(this.timer);this.timer=setTimeout(()=>this.sync(),ms)},
  sync(){return this.busy||=this.run().finally(()=>{this.busy=null;if(this.again){this.again=false;this.soon(300)}const el=$('#online');if(el)el.textContent=this.said();refresh();EP.fresh()})},
  async run(tries=0){
    if(!this.on||!this.me)return false;const me=this.me;
    try{
      const d=await this.doc('GET').catch(e=>{if(e.http===404)return null;throw e});
      if(!d&&get(BKEY)&&!tries){me.exp=0;await this.id()} /* it was saved before and is gone: make sure the account still exists */
      const far=d&&await this.open(d.fields.z.stringValue);if(this.me!==me)return false;
      const base=get(BKEY)||{};
      if(far){
        const was=JSON.stringify(this.marks(S)),next=this.merge(S,far,base);
        if(JSON.stringify(this.marks(next))!==was){S=next;S.items.forEach(i=>{if(!by[i.id])by[i.id]=i;else if(i.img&&!by[i.id].img)Object.assign(by[i.id],i)});this.quiet=true;save();this.quiet=false;if(!L.length)draw();else this.stale=true;LB.posters()}
        else S=next;
      }
      this.name();const now=this.marks(S),there=far?this.marks(far):{};
      if(!far||JSON.stringify(Object.entries(now).sort())!==JSON.stringify(Object.entries(there).sort())){
        const z=await this.pack(S);if(z.length>1e6)throw new Oops('TOO_BIG');
        await this.doc('PATCH',d?'?currentDocument.updateTime='+encodeURIComponent(d.updateTime):'?currentDocument.exists=false',{fields:{z:{stringValue:z},n:{integerValue:String(S.log.length)},v:{integerValue:'1'}}});
      }
      if(this.me!==me)return false;
      put(BKEY,now);put(OKEY,me.uid);this.quiet=true;save();this.quiet=false;this.state='ok';if(this.dirty())this.again=true;SHARE.sync();return true;
    }catch(e){
      if((e.status==='FAILED_PRECONDITION'||e.status==='ALREADY_EXISTS'||e.http===409)&&tries<4)return this.run(tries+1);
      this.state=e.code==='OFFLINE'?'offline':e.code==='TOO_BIG'?'big':'error';return false;
    }
  },
  said(){return this.busy||this.state===''?'Saving…':this.state==='ok'?(this.dirty()?'Saving…':'Yes'):this.state==='offline'?'When you are back online':this.state==='big'?'Your diary is too big':'Not yet, we will keep trying'},
  /* right after signing in */
  async start(d,how){
    if(this.busy)await this.busy;const owner=get(OKEY);
    if(owner&&owner!==d.localId){if(S.log.length||S.later.length||Object.keys(S.watch||{}).length)put('samerow.left.'+owner,S);this.blank()}
    const lk='samerow.left.'+d.localId,left=get(lk);if(left&&!S.log.length&&!S.later.length){S={...S,...left};S.items.forEach(i=>by[i.id]||=i);this.quiet=true;save();this.quiet=false;put(lk,null)} /* something of theirs that never got saved online */
    this.keep(d,how);const had=S.log.length;put(OKEY,d.localId);const ok=await this.sync();return{ok,had};
  },
  blank(){SHARE.clear();EPS.clear();put(EKEY,null);S={log:[],later:[],four:[],items:[],demo:false};put(KEY,null);put(BKEY,null);put(OKEY,null)},
  leave(){clearTimeout(this.timer);this.me=null;this.state='';put(AKEY,null);put('tagline.before-clear',null);this.blank()},
  async erase(d,how){this.keep(d,how);if(this.busy)await this.busy;const me=this.me;
    await SHARE.wipe();await this.doc('DELETE');await this.api('delete',{idToken:me.id});put('samerow.left.'+me.uid,null);this.leave()}
};
const saveHere=save;save=()=>{if(CLOUD.on)CLOUD.name();saveHere();if(!CLOUD.quiet)CLOUD.soon()};
