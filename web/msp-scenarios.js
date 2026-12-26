// One active muted preview per page. Camera and broadcast controls are independent.
(() => {
  let active;
  const en=document.documentElement.lang.startsWith('en');
  function stop(owner) {
    if(!active || (owner && active.owner!==owner))return;
    const {video,owner:target,release,controller}=active;
    active=null;
    controller.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    target.setAttribute('aria-pressed','false');
    release();
  }
  function start(owner,video,url,release,failed) {
    if(document.hidden || (active?.owner===owner && active.url===url)) return;
    stop();
    const controller=new AbortController(), {signal}=controller;
    active={owner,video,url,release,controller,time:performance.now()};
    const fail=()=>{if(!signal.aborted){stop(owner);failed()}};
    video.addEventListener('error',fail,{signal});
    video.addEventListener('playing',()=>owner.setAttribute('aria-pressed','true'),{signal});
    video.addEventListener('ended',()=>stop(owner),{signal});
    video.muted=true;
    video.playsInline=true;
    video.src=url;
    video.play().catch(fail);
  }
  const observer=new IntersectionObserver(entries=>{
    for(const e of entries)if(!e.isIntersecting && e.target===active?.owner && e.time>=active.time)stop(e.target);
  });
  function bind(owner,play) {
    observer.observe(owner);
    owner.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play()});
    owner.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')stop(owner)});
    owner.addEventListener('click',()=>active?.owner===owner?stop(owner):play());
    owner.addEventListener('blur',()=>stop(owner));
  }
  for(const card of document.querySelectorAll('button.scenario-media[data-clip]')){
    const note=card.querySelector('.preview-control');
    bind(card,()=>{
      stop();
      const video=document.createElement('video');
      video.setAttribute('aria-hidden','true');
      note.textContent='';
      card.insertBefore(video,note);
      start(card,video,card.dataset.clip,()=>video.remove(),()=>note.textContent=en?'Retry':'重试');
    });
  }
  window.mspPreview={bind,start,stop};
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  document.getElementById('download')?.addEventListener('click',()=>stop());
  window.addEventListener('pagehide',()=>stop());
})();
