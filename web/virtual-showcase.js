(() => {
  const en = document.documentElement.lang === 'en';
  const cards = document.querySelectorAll('#virtual-home .film');
  let current;
  function stop(reason = '') {
    if (!current) return;
    const {card,video,state,label,controller} = current;
    current = null;
    controller.abort();
    video.pause();
    video.removeAttribute('src');
    video.load();
    card.style.removeProperty('--played');
    card.classList.remove('is-playing');
    card.setAttribute('aria-pressed','false');
    state.textContent = reason || label;
  }
  const observer = new IntersectionObserver(entries=>{
    for (const e of entries) if (current?.card===e.target && !e.isIntersecting && e.time>=current.time) stop();
  });
  for (const card of cards) {
    const video=card.querySelector('video'), state=card.querySelector('.film-state');
    const label=state.textContent;
    function play() {
      if(current?.card===card || document.hidden) return;
      stop();
      const controller=new AbortController(), {signal}=controller;
      current={card,video,state,label,controller,time:performance.now()};
      const fail=()=>{if(!signal.aborted) stop(en?'Retry':'重试')};
      state.textContent=en?'Loading':'加载中';
      video.addEventListener('error',fail,{signal});
      video.addEventListener('loadedmetadata',()=>{
        if(!(video.duration>0 && video.duration<=30)) fail();
      },{signal});
      video.addEventListener('playing',()=>{
        card.classList.add('is-playing');
        card.setAttribute('aria-pressed','true');
        state.textContent=label;
      },{signal,once:true});
      video.addEventListener('timeupdate',()=>{
        if(video.currentTime>=30) return stop();
        if(video.duration)card.style.setProperty('--played',video.currentTime/video.duration);
      },{signal});
      video.addEventListener('ended',()=>stop(),{signal});
      video.muted=true;
      video.src=video.dataset.src;
      video.play().catch(fail);
    }
    const leave=()=>{if(current?.card===card) stop()};
    {
      card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')play()});
      card.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')leave()});
    }
    card.addEventListener('click',()=>current?.card===card ? stop() : play());
    card.addEventListener('blur',()=>{if(!card.matches(':hover'))leave()});
    observer.observe(card);
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')stop()});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
  window.addEventListener('pagehide',()=>stop());
  document.getElementById('download').addEventListener('click',()=>stop());
})();
