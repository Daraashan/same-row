/* only in the Android app: screen edges and status bar colours */
(()=>{
  const put=()=>{const[t,b]=Android.insets().split(','),s=document.documentElement.style;s.setProperty('--sat',t+'px');s.setProperty('--sab',b+'px')};
  window.nativeInsets=put;put();
  addEventListener('DOMContentLoaded',()=>{
    const $1=s=>document.querySelector(s),box=$1('#layers'),night=matchMedia('(prefers-color-scheme:dark)');let was='';
    /* true means dark behind, so the clock and buttons turn white */
    const bars=()=>{
      const g=$1('#gate'),n=night.matches,l=box.lastElementChild;let top,low=n;
      if(!g.hidden){const red=!!g.querySelector('.hi');top=low=red||n}
      else if(l?.matches('.story'))top=low=true;
      else if(l?.matches('.page'))top=n||!l.matches('.plain')&&!l.querySelector('.cap.on');
      else if(l)top=true; /* a sheet dims what is behind it */
      else top=n||!!$1('#v-home:not([hidden]) .hero')&&!$1('#strip.on');
      const k=top+','+low;if(k!==was){was=k;Android.bars(top,low)}};
    new MutationObserver(bars).observe(box,{childList:true});new MutationObserver(bars).observe($1('#gate'),{childList:true,attributes:true});night.addEventListener('change',bars);addEventListener('bars',bars);bars();
  });
})();
