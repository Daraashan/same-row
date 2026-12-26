/* the sign-in screens and the account sheet */
const rr=(x,y,w,h,r)=>`M${x+r},${y}h${w-2*r}a${r},${r} 0 0 1 ${r},${r}v${h-2*r}a${r},${r} 0 0 1 -${r},${r}h-${w-2*r}a${r},${r} 0 0 1 -${r},-${r}v-${h-2*r}a${r},${r} 0 0 1 ${r},-${r}z`;
const seat=x=>rr(x,0,368,478,108)+rr(x-16,506,400,184,68),arm=x=>rr(x,322,68,414,34);
const rowOf=(k,y,shift,fill,arms,lit)=>{let s='',a='';for(let i=-4;i<5;i++){const x=i*488+shift;s+=`<path d="${seat(x-184)}" fill="${i===lit?'#FFE9CF':fill}"${i===lit?' id="lit"':''}/>`;a+=arm(x-278)}return`<g transform="translate(195 ${y}) scale(${k})">${s}<path d="${a}" fill="${arms}"/></g>`};
const seats=()=>`<svg class="seats" viewBox="0 0 390 466" preserveAspectRatio="xMidYMax slice" aria-hidden="true">${rowOf(.15,40,244,'#951b16','#84150f',99)}${rowOf(.19,150,0,'#87160f','#6a0d09',99)}${rowOf(.25,290,244,'#7A120E','#4A0806',0)}</svg>`;
const G='<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z"/><path fill="#4285F4" d="M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z"/><path fill="#FBBC05" d="M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z"/><path fill="#34A853" d="M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z"/></svg>';
const canGoogle=()=>!!(FB.web&&window.Android&&Android.google);
const SAY={OFFLINE:'You seem to be offline. Try again when you have internet.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes, or reset your password.',USER_DISABLED:'This account has been turned off.',EMAIL_EXISTS:'That email already has an account. Sign in instead.',WEAK_PASSWORD:'Choose a stronger password.',INVALID_EMAIL:'That email looks incomplete',NO_GOOGLE:'No Google account found on this phone. You can use your email instead.',GOOGLE_FAILED:'Google login did not work. Try again, or use your email.'};
const WRONG=/^(INVALID_LOGIN_CREDENTIALS|INVALID_PASSWORD|EMAIL_NOT_FOUND)$/;
const says=c=>SAY[c]||'Something went wrong. Please try again.';
let mail='',gv='';
const gback=f=>`<div class="bk"><button data-g="${f}" aria-label="Back" class="ic">${ico(I.back)}</button></div>`;
const fEmail=`<label class="f" id="fe">Email<span class="box"><input id="ge" type="email" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false"></span><span class="hint" role="alert"></span></label>`;
const fPass=(n,h)=>`<label class="f" id="fp" style="margin-top:14px">Password<span class="box"><input id="gp" type="password" autocomplete="${n}"><button type="button" data-eye>Show</button></span><span class="hint" role="alert" data-h="${h}">${h}</span></label>`;
const oh='<p class="oh" role="alert"></p>';
const GV={
hi:()=>`<section class="v hi">${seats()}<div class="msg"><h1>We saved you a seat.</h1><p>Sign in so your diary is safe, even if you change phones.</p>${oh}</div><div class="do">${canGoogle()?`<button class="go2 goog" data-google>${G}<span>Continue with Google</span></button>`:''}<button class="go2 mail" data-g="join">Continue with email</button></div></section>`,
join:()=>`<section class="v">${gback('hi')}<form class="in" novalidate><h1 class="h1">Create your account</h1>${fEmail}${fPass('new-password','At least 8 characters')}${oh}<button class="btn red">Create account</button><button type="button" class="btn bare" data-g="in">I already have an account</button></form></section>`,
in:()=>`<section class="v">${gback('hi')}<form class="in" novalidate><h1 class="h1">Welcome back</h1>${fEmail}${fPass('current-password','')}${oh}<button class="btn red">Sign in</button><button type="button" class="btn bare" data-g="forgot">Forgot your password?</button></form></section>`,
forgot:()=>`<section class="v">${gback('in')}<form class="in" novalidate><h1 class="h1">Reset your password</h1><p>We'll email you a link to choose a new one.</p>${fEmail}${oh}<button class="btn red">Email me the link</button></form></section>`,
sent:()=>`<section class="v">${gback('in')}<div class="in"><h1 class="h1">Check your email</h1><p>If ${esc(mail)} has an account, a link is on its way. Look in spam too.</p><button class="btn" data-g="in">Back to sign in</button></div></section>`};
function gate(v,msg){
  const el=$('#gate');gv=v||'';if(!v){el.hidden=true;el.innerHTML='';$('#base').inert=L.length>0;$('#layers').inert=false;return}
  if(v==='back'){v=gv='hi';msg='Please sign in again. Your diary is still here.'}
  el.className='gt';el.hidden=false;el.innerHTML=GV[v]();$('#base').inert=$('#layers').inert=true;
  const e=$('#ge',el);if(e)e.value=mail;if(msg)$('.oh',el).textContent=msg;
}
/* the phone's back button, while signing in */
const gateBack=()=>{if(!gv)return 0;if(gv==='hi')return 2;gate({join:'hi',in:'hi',forgot:'in',sent:'in'}[gv]);return 1};
const ferr=(f,m)=>{const n=$('.hint',f);f.classList.toggle('bad',!!m);n.textContent=m||n.dataset.h||'';$('input',f).setAttribute('aria-invalid',!!m);return!!m};
const doing=(b,t)=>{const w=b.lastElementChild||b,old=w.textContent;w.textContent=t;b.disabled=true;return()=>{w.textContent=old;b.disabled=false}};
async function welcome(d,how){
  const{ok,had}=await CLOUD.start(d,how);tab='home';gate('');draw(1);LB.posters();
  toast(!ok?'Signed in. Your diary will save online soon.':had?`${ents(S.log.length)} safe in your account`:S.log.length?'Welcome back':'You are in');
}
/* Google's own sheet, shown by the Android app */
let gDone=null;const askGoogle=()=>new Promise((yes,no)=>{gDone=(t,e)=>{gDone=null;t?yes(t):no(new Oops(e||'CANCELLED'))};Android.google(FB.web)});
window.googleDone=(t,e)=>gDone?.(t,e);

$('#gate').addEventListener('submit',async ev=>{ev.preventDefault();const g=$('#gate'),v=gv,b=$('.btn.red',g);if(b.disabled)return;
  mail=$('#ge').value.trim();const p=$('#gp'),pw=p?.value||'';
  const a=ferr($('#fe'),/^\S+@\S+\.\S+$/.test(mail)?'':mail?'That email looks incomplete':'Type your email'),c=p&&ferr($('#fp'),v==='join'&&pw.length<8?'Use at least 8 characters':pw?'':'Type your password');
  if(a||c)return $('.bad input',g).focus();
  $('.oh',g).textContent='';const undo=doing(b,v==='join'?'Creating your account…':v==='in'?'Signing in…':'Sending…');
  try{if(v==='forgot'){await CLOUD.forgot(mail);if(gv===v)gate('sent');return}
    const d=await(v==='join'?CLOUD.join(mail,pw):CLOUD.enter(mail,pw));if(gv===v)await welcome(d,'email')}
  catch(e){if(gv!==v)return;undo();if(WRONG.test(e.code))$('.oh',g).textContent='That email and password don\'t match.';else if(e.code==='EMAIL_EXISTS'||e.code==='INVALID_EMAIL')ferr($('#fe'),says(e.code));else $('.oh',g).textContent=says(e.code)}
});
document.addEventListener('input',ev=>{const f=ev.target.closest('.gt .bad');if(f)ferr(f,'')});
document.addEventListener('click',async ev=>{const b=ev.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.g){if($('#ge'))mail=$('#ge').value.trim();gate(d.g)}
  else if('eye'in d){const p=b.previousElementSibling,on=p.type==='password';p.type=on?'text':'password';b.textContent=on?'Hide':'Show';p.focus()}
  else if('google'in d){const undo=doing(b,'Opening Google…');try{await welcome(await CLOUD.google(await askGoogle()),'google')}catch(e){undo();if(gv)$('.oh',$('#gate')).textContent=e.code==='CANCELLED'?'':says(e.code)}}
  else if('acct'in d)account();
});

function account(){
  const m=CLOUD.me;if(!m)return;
  const el=sheet(bar('Account')+'<div id="acb"></div>','Account',1),B=$('#acb',el);
  const main=()=>{B.innerHTML=`<div class="acc">${m.how==='google'?'<div class="r"><span>Signed in with</span><span>Google</span></div>':''}<div class="r"><span>Email</span><span>${esc(m.email)}</span></div><div class="r"><span>Saved online</span><span id="online">${CLOUD.said()}</span></div><button class="r" id="nm2"><span>Name on reviews</span><span>${S.name?esc(S.name):'Not set'}</span></button>${S.hide?.length?`<button class="r" id="unhide"><span>Show hidden reviews again</span><span>${S.hide.length}</span></button>`:''}<button class="r" id="out">Sign out</button><button class="r warn" id="del2">Delete my account</button></div>`;
    $('#out',B).onclick=async ev=>{const b0=ev.currentTarget,undo=doing(b0,'Signing out…');clearTimeout(CLOUD.timer);const safe=async()=>{if(CLOUD.busy)await CLOUD.busy;if(!(!CLOUD.dirty()&&CLOUD.state==='ok'||await CLOUD.sync()&&!CLOUD.dirty()))return false;if(SHARE.jobs().length)await SHARE.sync();return!SHARE.jobs().length};const ok=await Promise.race([safe(),new Promise(r=>setTimeout(r,8000))]);if(!b0.isConnected)return;if(ok)return bye();undo();warn()};
    $('#nm2',B).onclick=naming;const u=$('#unhide',B);if(u)u.onclick=()=>{S.hide=[];save();refresh();main()};
    $('#del2',B).onclick=gone;if(CLOUD.dirty()||CLOUD.state!=='ok')CLOUD.sync()};
  const naming=()=>{B.innerHTML=`<form class="ask gt" novalidate><p>People see this next to the reviews you share.${Object.keys(SHARE.sent).length?' It changes on the ones you already shared too.':''}</p><label class="f" id="fn" style="margin-top:0">Name<span class="box"><input id="gn" maxlength="30" autocomplete="nickname" autocapitalize="words" spellcheck="false" value="${esc(S.name||'')}"></span><span class="hint" role="alert"></span></label><button class="btn red" style="margin-top:8px">Save</button><button type="button" class="btn soft" id="back2">Back</button></form>`;
    $('#gn',B).focus();$('#back2',B).onclick=main;$('form',B).onsubmit=ev=>{ev.preventDefault();const v=$('#gn',B).value;if(ferr($('#fn',B),nameOk(v)))return;S.name=v.replace(/\s+/g,' ').trim();save();main()}};
  const warn=()=>{const d=CLOUD.dirty()||CLOUD.state!=='ok';B.innerHTML=`<div class="ask"><p>${d?'Some of your diary is not saved online yet. If you sign out now, you lose that part.':'A change to your shared reviews has not gone through yet. If you sign out now, the old version may stay visible.'}</p><button class="btn" data-shut>Stay signed in</button><button class="btn soft" id="yes">Sign out anyway</button></div>`;$('#yes',B).onclick=bye};
  const gone=()=>{const pw=m.how!=='google';
    B.innerHTML=`<form class="ask gt" novalidate><p>This deletes your account, your whole diary and the reviews you shared. It can't be undone.</p>${pw?fPass('current-password',''):''}<p class="oh" role="alert"></p><button class="btn red" style="margin-top:12px">${pw?'Delete everything':'Confirm with Google and delete'}</button><button type="button" class="btn soft" data-shut>Keep my account</button></form>`;
    $('form',B).onsubmit=async ev=>{ev.preventDefault();const f=ev.target,b=$('.btn.red',f),p=$('#gp',f);if(b.disabled)return;if(pw&&ferr($('#fp',f),p.value?'':'Type your password'))return;
      const undo=doing(b,'Deleting…');$('.oh',f).textContent='';
      try{const d=pw?await CLOUD.enter(m.email,p.value):await CLOUD.google(await askGoogle());if(d.localId!==m.uid)throw new Oops('OTHER');await CLOUD.erase(d,m.how);location.reload()}
      catch(e){undo();if(e.code!=='CANCELLED')$('.oh',f).textContent=WRONG.test(e.code)?'That password is not right.':e.code==='OTHER'?'That is a different Google account.':says(e.code)}}};
  main();
}
const bye=()=>{CLOUD.leave();location.reload()};

new MutationObserver(()=>{if(CLOUD.stale&&!L.length){CLOUD.stale=false;draw()}}).observe($('#layers'),{childList:true});
addEventListener('online',()=>CLOUD.soon(0));
document.addEventListener('visibilitychange',()=>{if(!CLOUD.on||!CLOUD.me)return;if(!document.hidden||CLOUD.dirty())CLOUD.soon(0)});
draw();if(CLOUD.on&&!CLOUD.me)gate('hi');LB.posters();CLOUD.soon(0);TREND.load();EP.fresh();
