(() => {
 const back=document.querySelector('.room-back');
 const updateBack=()=>{back.href='index.html'+(document.documentElement.lang==='en'?'?lang=en':'')+'#featured';};
 updateBack();
 new MutationObserver(updateBack).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 const entries={works:'.workspace-launch',eidos:'.eidos-launch',about:'.spot.self'};
 window.addEventListener('load',()=>{
  const entry=location.hash.slice(1);
  if(!Object.hasOwn(entries,entry))return;
  requestAnimationFrame(()=>document.querySelector(entries[entry])?.click());
 },{once:true});
})();