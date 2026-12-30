(()=>{
'use strict'
const $=id=>document.getElementById(id),real=document.documentElement.dataset.theme==='real'
const q=new URLSearchParams(location.search),en=q.get('lang')==='en',t=(a,b)=>en?b:a
const home=real?t('intro-real-zh.html','intro-real-en.html'):t('index.html','intro-virtual-en.html')
const shared=!['localhost','127.0.0.1'].includes(location.hostname)
const title=real?t('AI 真人直播工作台','Live Studio'):t('AI 虚拟直播工作台','Virtual Studio')
document.title=title+' · MySoulPulse'
document.documentElement.lang=t('zh-CN','en')
try{sessionStorage.setItem('msp-theme',real?'real':'virtual')}catch{}
const main=document.querySelector('main')
const icon=path=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="'+path+'"/></svg>'
const signal=icon('M4 10v4m4-8v12m4-15v18m4-14v10m4-8v6')
const camera=icon('M5 5h8q2 0 2 2v10q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM15 10l6-3v10l-6-3')
function virtualDesk(){
 const defaults=[
 ['玫瑰','Rose','微笑比心','Smile and make a heart'],
 ['星星','Star','惊喜挥手','Wave in surprise'],
 ['爱心','Heart','双手比心','Make a two-hand heart'],
 ['鲜花','Flowers','捧花致谢','Thank with flowers'],
 ['棒棒糖','Lollipop','俏皮眨眼','Playful wink'],
 ['咖啡','Coffee','举杯致意','Raise a cup'],
 ['蛋糕','Cake','拍手庆祝','Clap to celebrate'],
 ['气球','Balloon','开心招手','Cheerful wave'],
 ['彩虹','Rainbow','画一道彩虹','Draw a rainbow'],
 ['小熊','Teddy bear','隔空拥抱','Send a hug'],
 ['皇冠','Crown','戴冠行礼','Bow with a crown'],
 ['钻石','Diamond','闪耀转身','Sparkling turn'],
 ['火箭','Rocket','倒数起飞','Count down to launch'],
 ['跑车','Sports car','模拟驾驶','Mime driving'],
 ['游艇','Yacht','乘风敬礼','Sailor salute'],
 ['烟花','Fireworks','抬头看烟花','Watch fireworks'],
 ['城堡','Castle','优雅提裙礼','Graceful curtsy'],
 ['热气球','Hot air balloon','远眺挥手','Wave from afar'],
 ['嘉年华','Carnival','庆祝舞蹈','Victory dance'],
 ['宇宙飞船','Spaceship','太空漫步','Space walk']
 ]
 // The first 22 positions keep the order used in previously exported setups.
 const labels={idle:t('待机循环','Idle loops'),prompt:t('弹幕关键词','Chat keywords'),gift:t('礼物回应','Gifts'),warm:t('定时暖场','Warm-ups')}
 const newClip=(kind,name,key='')=>({kind,name,key,loops:1,value:0,instant:false})
 const starter=[
  newClip('idle',t('待机 1','Idle 1')),
  newClip('prompt',t('打招呼','Greeting'),t('你好，欢迎，嗨','hello,hi,welcome')),
  ...defaults.map(([a,b,c,d])=>newClip('gift',t(c,d),t(a,b))),
  ...[2,3,4].map(i=>newClip('idle',t('待机 ','Idle ')+i)),
  ...[['商品介绍','Product','介绍，产品','product,details'],['价格说明','Pricing','多少钱，价格','price,cost'],['关注引导','Follow','关注','follow'],['配送说明','Shipping','快递，发货','shipping,delivery'],['告别','Goodbye','再见，拜拜','bye,goodbye']].map(([z,e,a,b])=>newClip('prompt',t(z,e),t(a,b))),
  ...[1,2,3,4].map(i=>newClip('warm',t('暖场 ','Warm-up ')+i))
 ]
 const items=starter.map((base,i)=>({...base,i})), kinds=Object.keys(labels)
 const group=k=>items.filter(r=>r.kind===k)
 const accept='video/mp4,video/webm,video/quicktime'
 const box=(id,list)=>'<select id="'+id+'">'+list.map(([v,s])=>'<option value="'+v+'">'+s+'</option>').join('')+'</select>'
 const seconds=n=>n?t(n+' 秒',n+'s'):t('关闭','Off')
 const opts=(arr)=>arr.map(n=>[n,seconds(n)])
 const guide={
  idle:t('至少上传一条。自动切换有多条素材时，不会连续重复同一条。','Add at least one loop. Automatic switching never repeats the same clip back to back when others are ready.'),
  prompt:t('中英文逗号分隔，优先匹配最长的关键词。','Separate keywords with commas. The longest matching phrase wins.'),
  gift:t('礼物优先于弹幕，价值高的先播，同价按收到顺序。勾选插播将在当前片段完整播完后第一个播出，不打断正在播放的内容。','Gifts outrank chat. Higher values go first, ties keep arrival order. Instant gifts play first right after the current clip ends in full, never mid-play.'),
  warm:t('无人互动达到设定时间后，下一次待机片段结束时自动暖场。','After a quiet interval, a warm-up starts at the next idle boundary.')
 }
 main.classList.add('deck','director')
 main.innerHTML=`<div class="pair heading"><h1>${title}</h1><a href="${home}">← ${t('返回介绍页','Overview')}</a></div>
 <div class="desk">
 <section class="panel monitor">
  <div class="pair"><h2>${signal}${t('直播后台','Live control room')}</h2><span id="badge" class="status"></span></div>
  <div class="screen" id="output">
   <div id="empty">${camera}<b>${t('先添加一段待机视频','Add your first idle loop')}</b><p>${t('其余片段可稍后配置','Add responses and warm-ups when ready')}</p><button id="pickIdle">${t('＋ 上传待机视频','＋ Add idle loop')}</button>
    <button id="sampleDeck">${t('试用示例方案','Try sample setup')}</button></div>
   <img id="still" alt="" hidden>
   <video playsinline hidden></video><video playsinline hidden></video>
  </div>
  <div class="pair now"><b id="now"></b><span id="clock"></span>${shared?'':'<button id="sourceWindow">'+t('画面窗口','Output window')+'</button>'}<button id="fullscreen">${t('全屏','Fullscreen')}</button></div>
  <div class="line"><i id="meter"></i></div>
  <div class="transport">
   <button class="primary" id="load"></button>
   <button id="pause"></button><button id="manual"></button>
   <button id="panic">${t('紧急待机','Emergency idle')}</button>
  </div>
  <div id="log" role="status"></div>
 </section>
 <aside class="panel">
  <div class="pair"><h2>${t('自动导播','Auto director')}</h2><span class="local">${t('本地预览','Local preview')}</span></div>
  <div class="policy">
   <label>${t('待机模式','Idle order')}${box('order',[['random',t('随机轮播','Shuffle')],['sequence',t('顺序轮播','In order')]])}</label>
   <label>${t('重复礼物合并','Merge gifts')}${box('merge',opts([5,10,20,30,0]))}</label>
   <label>${t('自动暖场间隔','Quiet interval')}${box('interval',opts([60,15,30,90,120,180,300,0]))}</label>
  </div>
  <div class="steps">
   <div class="pair"><b>${t('播放队列','Up next')} <span id="qCount"></span></b><button id="clear">${t('清空','Clear')}</button></div>
   <ol id="queue" aria-live="polite"></ol>
   <div class="field"><select id="take" aria-label="${t('手动选择视频','Choose a clip')}"></select><button id="cut">${t('立即插播','Cut in')}</button></div>
  </div>
  <form id="send" class="steps"><label for="prompt">${t('模拟弹幕','Simulate chat')}</label><div class="field"><input id="prompt" maxlength="160" placeholder="${t('输入「你好」试试','Try hello')}"><button>${t('发送','Send')}</button></div></form>
  <div><div class="pair"><b>${t('模拟礼物','Simulate a gift')}</b><a href="#giftSection" id="count"></a></div><div id="gifts"></div></div>
  ${shared?'<small>'+t('局域网预览仅支持模拟互动。','LAN preview supports simulated events only.')+'</small>':`
  <div id="receiver" class="steps">
   <div class="pair"><b>${t('直播互动','Live events')}</b><button id="connectFeed"></button></div>
   <div id="feedStatus" role="status"></div><small id="feedStats"></small>
   <small>${t('先播放，再连接同机事件源。按礼物名称和弹幕关键词匹配，关注使用「关注」回应。仅本机预览，未推流。','Start playback, then connect the local source. Match gift names and chat keywords. Follows use the Follow cue. Local preview only.')}</small>
  </div>`}
 </aside>
 <section class="panel shelf" id="shelf">
  <div class="pair"><h2>${t('主播方案','Host setups')}</h2><small>${t('导出后可跨会话使用。导入多个方案可在本页切换。','Export to keep your setup. Import multiple setups to switch here.')}</small></div>
  <div class="profiles">
   <label>${t('切换方案','Switch setup')}<select id="profiles" aria-label="${t('切换主播方案','Switch host')}"></select></label>
   <label>${t('主播名称','Host name')}<input id="hostName" maxlength="42" aria-label="${t('主播名称','Host name')}" placeholder="${t('主播名称','Host name')}"></label>
   <button id="newDeck">${t('＋ 新建','＋ New')}</button>
   <button id="openDeck">${t('导入方案','Import setups')}</button><input type="file" hidden multiple id="pickDeck" accept=".mspclips">
   <button id="saveDeck">${t('导出方案','Export setup')}</button>
  </div>
  <small id="packageNote" role="status"></small>
  <div class="tabrow">${kinds.map(k=>'<button data-panel="'+k+'">'+labels[k]+' <span id="num-'+k+'"></span></button>').join('')}</div>
  <div class="pair hints"><span id="guide"></span><small>${t('首尾帧检测仅作提醒，建议上传同一机位的视频。','Loop checks are estimates. Match the camera framing across clips.')}</small></div>
  ${kinds.map(k=>'<div class="clipgrid" id="'+({gift:'clips',idle:'baseClips',prompt:'prompts',warm:'warms'})[k]+'" data-group="'+k+'"></div>').join('')}
 </section></div>${shared?'':'<footer><a href="msp-licenses.html" target="_blank" rel="noopener">'+t('许可与源码','Licenses and source')+'</a><span>'+t('联系方式：','Contact: ')+'15994756500</span><span>Copyright © 星造娱乐传媒（深圳）有限公司</span><a href="msp-terms.html?lang='+t('zh','en')+'">'+t('企业服务条款','Enterprise Terms')+'</a></footer>'}`
 const clean=s=>s.trim().normalize('NFKC').toLowerCase()
 const note=s=>$('log').textContent=s, info=s=>$('packageNote').textContent=s
 const output=$('output'),players=[...output.querySelectorAll('video')]
 let outputSound=false
 const ready=r=>!!r?.url&&!r.busy&&!r.error&&!r.failed
 const available=k=>group(k).filter(ready)
 const busy=()=>restoring||items.some(r=>r.busy)
 const phrase=s=>s.split(/[,，、]/).map(clean).filter(Boolean)
 const queue=[]
 let running=false,manual=false,paused=false,restoring=false,current=null,front=null,pending=null
 let turns=0,lastIdle=null,lastWarm=null,idlePlan=null,warmPlan=null,quiet=0,pauseTime=0,serial=0
 const elapsed=()=>paused?pauseTime:performance.now()
 const time=n=>Math.floor(n/60)+':'+String(Math.floor(n%60)).padStart(2,'0')
 function tab(k){
  main.querySelectorAll('[data-panel]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.panel===k)))
  main.querySelectorAll('[data-group]').forEach(g=>g.hidden=g.dataset.group!==k)
  $('guide').textContent=guide[k]
 }
 function route(){
  const k=location.hash==='#giftSection'?'gift':location.hash.slice(1)
  tab(kinds.includes(k)?k:'idle')
  if(kinds.includes(k))$('shelf').scrollIntoView({block:'start'})
 }
 main.querySelectorAll('[data-panel]').forEach(b=>b.onclick=()=>{tab(b.dataset.panel);history.replaceState(null,'','#'+b.dataset.panel)})
 $('count').onclick=e=>{e.preventDefault();history.replaceState(null,'','#giftSection');route()}
 window.addEventListener('hashchange',route)
 function controls(){
  const locked=running||busy(), canStart=available('idle').length>0
  for(const id of ['profiles','hostName','newDeck','openDeck','saveDeck','pickDeck','sampleDeck'])$(id).disabled=locked
  for(const id of ['order','merge','interval'])$(id).disabled=restoring
  $('pickIdle').disabled=busy()
  $('load').disabled=!running&&busy()
  $('load').toggleAttribute('data-running',running)
  $('load').textContent=running?t('停止播放','Stop'):t('开始直播','Start live session')
  $('pause').textContent=paused?t('继续播放','Resume'):t('暂停','Pause')
  $('manual').textContent=manual?t('恢复自动','Resume auto'):t('手动接管','Take over')
  $('manual').setAttribute('aria-pressed',String(manual))
  for(const id of ['manual','pause','panic'])$(id).disabled=!running
  for(const id of ['cut','take'])$(id).disabled=!running||!$('take').options.length
  if(!shared){$('sourceWindow').disabled=!running;$('connectFeed').disabled=!running}
  $('fullscreen').disabled=!canStart
  $('clear').disabled=!queue.length
  $('badge').textContent=!running?t('未开播','Standby'):paused?t('已暂停','Paused'):manual?t('手动接管','Manual'):t('自动导播中','Auto')
  $('now').textContent=running&&current?current.name+(current.loops>1?' · '+turns+'/'+current.loops:''):t('待机预览','Preview')
  $('qCount').textContent=queue.length+' / 40'
  $('queue').replaceChildren()
  for(const entry of queue){
   const li=document.createElement('li')
   li.textContent=entry.r.name+(entry.count>1?' × '+entry.count:'')
   $('queue').append(li)
  }
  if(!queue.length)$('queue').textContent=!running?t('开始直播后可测试互动','Start playback to test interactions'):manual?t('手动接管中，自动互动已挂起','Automatic cues are on hold'):t('暂无互动排队','No interactions waiting')
  for(const r of items){
   r.el.classList.toggle('selected',running&&r===current)
   for(const el of r.inputs)el.disabled=restoring||!!r.busy
   r.cue.disabled=!running||!ready(r)
   r.gen.disabled=restoring
   r.remove.hidden=!r.url
  }
 }
 function refresh(){
  const seen=new Map()
  for(const r of group('gift')){const k=clean(r.key);seen.set(k,(seen.get(k)||0)+1)}
  $('gifts').replaceChildren()
  for(const r of items){
   const {kind:k}=r
   r.error=!r.name.trim()||(['gift','prompt'].includes(k)&&!phrase(r.key).length)?t('请填写名称和触发词','Enter a name and trigger'):
    k==='gift'&&seen.get(clean(r.key))>1?t('礼物重名，请修改','Duplicate gift name'):''
   r.title.textContent=r.name||labels[k]
   r.file.setAttribute('aria-label',labels[k]+' · '+r.name)
   r.status.textContent=r.problem||r.error||(r.busy?t('检测首尾帧…','Checking loop…'):r.url?r.duration.toFixed(1)+'s · '+r.fileData.name:t('待上传','No clip'))
   r.status.classList.toggle('invalid',!!(r.problem||r.error))
   r.check.textContent=r.checkText||''
   r.check.classList.toggle('warn',!!r.warn)
   if(k==='gift'&&ready(r)){
    const b=document.createElement('button');b.textContent=r.key;b.title=r.name
    b.onclick=()=>receive('gift',r.key);$('gifts').append(b)
   }
  }
  if(!$('gifts').childElementCount)$('gifts').textContent=t('在礼物回应中添加视频后即可测试。','Add a gift clip to test it here.')
  for(const k of kinds)$('num-'+k).textContent=available(k).length+'/'+group(k).length
  $('count').textContent=$('num-gift').textContent+' ↗'
  const val=$('take').value
  $('take').replaceChildren(...kinds.flatMap(k=>available(k).map(r=>new Option(labels[k]+' · '+r.name,r.i))))
  if(ready(items[val]))$('take').value=val
  if(!running){
   const first=available('idle')[0]
   $('empty').hidden=!!first;$('still').hidden=!first
   if(first){if($('still').src!==first.poster)$('still').src=first.poster}else $('still').removeAttribute('src')
  }
  controls()
 }
 // One player stays visible until the other has a frame to display.
 const recent=new Map()
 let watchdog=0,activeEntry=null
 const randomFrom=(k,last)=>{
  const list=available(k)
  if(list.length<2)return list[0]
  if(k==='idle'&&$('order').value==='sequence')return list[(list.indexOf(last)+1)%list.length]
  const pool=list.filter(r=>r!==last)
  return pool[Math.floor(Math.random()*pool.length)]
 }
 function next(){
  if(manual)return ready(current)?current:available('idle')[0]
  if(ready(current)&&turns<current.loops)return current
  const cued=queue.filter(e=>ready(e.r))
  const alt=cued.find(e=>e.r!==current)
  if(alt)return alt.r
  if(cued.length&&!available('idle').length)return cued[0].r
  const gap=Number($('interval').value)*1000
  if(current?.kind==='idle'&&gap&&elapsed()-quiet>=gap&&available('warm').length){
   if(!ready(warmPlan))warmPlan=randomFrom('warm',lastWarm)
   return warmPlan
  }
  if(!ready(idlePlan))idlePlan=randomFrom('idle',lastIdle)
  return idlePlan
 }
 function unload(v){
  v.onended=v.onerror=v.ontimeupdate=v.onplaying=v.onwaiting=null
  v.pause();v.clip=null
  if(v.hasAttribute('src')){v.removeAttribute('src');v.load()}
  v.hidden=true
 }
 function prime(v,r){
  if(v.clip===r&&v.src===r.url&&!v.error)return
  unload(v);v.clip=r;v.muted=outputSound;v.preload='auto';v.src=r.url;v.load()
 }
 const back=()=>players.find(v=>v!==front)
 function preload(){
  if(!running||pending||paused||!front)return
  const r=next()
  if(r)prime(back(),r)
 }
 function progress(v){
  if(v!==front||!Number.isFinite(v.duration))return
  $('clock').textContent=time(v.currentTime)+' / '+time(v.duration)
  $('meter').style.width=(100*v.currentTime/v.duration)+'%'
  if(current?.kind==='idle'&&v.duration-v.currentTime<1.5)preload()
 }
 function stop(){
  if(!shared)disconnectFeed()
  serial++;clearTimeout(watchdog);running=paused=manual=false
  recent.clear();queue.length=0;pending=front=current=lastIdle=idlePlan=lastWarm=warmPlan=activeEntry=null
  players.forEach(unload)
  while(retired.length)URL.revokeObjectURL(retired.pop())
  $('clock').textContent='';$('meter').style.width='0%'
  refresh()
 }
 function fault(r,id){
  if(id!==serial||!running)return
  ++serial;clearTimeout(watchdog)
  recent.delete(r);r.failed=true;r.problem=t('播放失败，请更换视频','Playback failed. Replace this clip.')
  for(let i=queue.length-1;i>=0;i--)if(queue[i].r===r)queue.splice(i,1)
  if(pending&&pending!==front)unload(pending)
  pending=null;manual=false;paused=false;turns=99
  if(!available('idle').length){
   stop();note(t('没有可用的待机视频，已停止。','No usable idle loop. Stopped.'));return
  }
  refresh();note(t('已跳过失效视频 · ','Skipped broken clip · ')+r.name)
  advance()
 }
 function advance(){
  if(!running||paused)return
  while(queue.length&&!ready(queue[0].r))queue.shift()
  const r=next()
  if(!r){stop();return}
  if(manual||current===r&&turns<r.loops){play(r,null,true);return}
  let event=null
  const at=queue.findIndex(e=>e.r===r)
  if(at>=0)event=queue.splice(at,1)[0]
  play(r,event)
 }
 function play(r,entry=null,replay=false){
  if(!running||!ready(r))return
  clearTimeout(watchdog)
  const id=++serial,v=back()
  if(front){front.onended=front.onerror=front.ontimeupdate=front.onwaiting=null;front.pause()}
  if(!replay){
   turns=1;activeEntry=entry
  }
  else turns=turns%r.loops+1
  current=r;pending=v
  if(r.kind==='idle'){lastIdle=r;idlePlan=null}
  if(r.kind==='warm'){lastWarm=r;warmPlan=null}
  if(r.kind!=='idle')quiet=elapsed()
  controls()
  const fail=()=>fault(r,id)
  const watch=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>{if(!paused)fail()},8500)}
  try{
   prime(v,r)
   v.onerror=fail
   v.onwaiting=()=>{if(!paused&&id===serial)watch()}
   v.onplaying=()=>{if(id===serial&&!pending)clearTimeout(watchdog)}
   v.onended=()=>{
    if(id!==serial||paused)return
    if(r.kind!=='idle')quiet=elapsed()
    if(activeEntry?.r.kind==='gift'&&!manual&&turns>=r.loops)recent.set(r,activeEntry)
    advance()
   }
   v.ontimeupdate=()=>progress(v)
   const reveal=()=>{
    if(id!==serial||!running||pending!==v)return
    clearTimeout(watchdog)
    const previous=front
    v.hidden=false;front=v;pending=null
    $('still').hidden=true
    if(previous&&previous!==v)unload(previous)
    progress(v);preload()
   }
   watch()
   v.play().then(()=>{
    if(id!==serial)return
    if(v.requestVideoFrameCallback){v.requestVideoFrameCallback(reveal);setTimeout(reveal,120)}
    else reveal()
   }).catch(()=>{if(!paused&&id===serial)fail()})
  }catch{fail()}
 }
 function resume(){
  if(!paused)return
  quiet+=performance.now()-pauseTime
  paused=false
  const v=pending||front
  if(!v||v.ended){advance();return}
  if(pending){const n=turns;play(current,activeEntry);turns=n;controls();return}
  const id=serial
  v.play().then(preload).catch(()=>{if(!paused)fault(current,id)})
  controls()
 }
 function cut(r){
  if(!running||!ready(r))return
  paused=false;quiet=performance.now()
  play(r);note(t('已手动插播 · ','Cut to ')+r.name)
 }
 function schedule(r,amount=1){
  if(!running)return note(t('请先开始直播，启动本地预览。','Start local playback first.'))
  if(!ready(r))return note(r.error||t('请先上传对应视频。','Add its clip first.'))
  const now=performance.now(),gift=r.kind==='gift',span=Number($('merge').value)*1000
  if(gift&&span){
   const hit=[...queue,activeEntry,recent.get(r)].find(e=>e&&e.r===r&&now-e.at<=span)
   if(hit){
    hit.count+=amount;if(hit!==recent.get(r))hit.at=now;quiet=elapsed()
    controls();note(t('已合并 · ','Merged · ')+r.key+' × '+hit.count);return
   }
  }
  const entry={r,count:amount,at:now}
  quiet=elapsed()
  const instant=gift&&r.instant
  let displaced=false
  if(queue.length>=40){
   if(!instant)return note(t('队列已满，请稍候。','Queue full. Try later.'))
   queue.pop();displaced=true
  }
  if(instant){
   queue.unshift(entry)
   note((displaced?t('已替换末位回应 · ','Replaced last cue · '):t('本片段播完立即播出 · ','Plays first when this clip ends · '))+r.key)
  }else{
   const score=x=>x.kind==='gift'?1+x.value:0
   const pos=queue.findIndex(e=>score(e.r)<score(r))
   if(pos<0)queue.push(entry);else queue.splice(pos,0,entry)
   note((displaced?t('已替换末位回应 · ','Replaced last cue · '):t('已排队 · ','Queued · '))+r.name)
  }
  controls();preload()
 }
 function receive(kind,text,amount=1,external=false){
  if(typeof text!=='string'||!text.trim()||!['gift','prompt'].includes(kind))return
  const input=clean(text.slice(0,160))
  if(running)quiet=elapsed()
  let r
  if(kind==='gift')r=group(kind).find(x=>clean(x.key)===input)
  else{
   const matches=group(kind).flatMap(r=>phrase(r.key).map(w=>({r,w}))).filter(({w})=>{
    if(!/^[a-z0-9 ]+$/.test(w))return input.includes(w)
    return new RegExp('(?:^|[^a-z0-9])'+w+'(?:$|[^a-z0-9])').test(input)
   }).sort((a,b)=>b.w.length-a.w.length)
   r=(matches.find(m=>ready(m.r))||matches[0])?.r
  }
  if(r)schedule(r,amount);else if(!external||kind==='gift')note(t('没有匹配的触发规则。','No matching rule.'))
 }
 $('load').onclick=()=>{
  if(running){stop();note(t('已停止','Stopped'));return}
  if(busy())return
  const r=available('idle')[0]
  if(!r){tab('idle');note(t('请先上传待机视频。','Add an idle loop first.'));$('pickIdle').focus();return}
  running=true;quiet=performance.now();play(r);reopenOutput();note(t('正在本地自动导播。','Automatic playback started.'))
 }
 $('pause').onclick=()=>{
  if(paused){resume();note(t('已恢复播放','Resumed'));return}
  paused=true;pauseTime=performance.now();clearTimeout(watchdog)
  ;(pending||front)?.pause()
  controls();note(t('画面暂停，互动继续排队。','Paused. Interactions still queue.'))
 }
 $('manual').onclick=()=>{
  manual=!manual
  if(!manual)quiet=elapsed()
  controls();preload()
  note(manual?t('循环当前片段，互动排队。可选片立即插播。','Looping this clip. Incoming cues wait until auto resumes.'):t('当前片段结束后恢复自动切换。','Auto switching resumes at this clip’s end.'))
 }
 $('cut').onclick=()=>cut(items[$('take').value])
 $('panic').onclick=()=>{
  recent.clear();queue.length=0;manual=true;paused=false
  cut(available('idle')[0])
  note(t('已清空队列，锁定待机。点击「恢复自动」继续。','Queue cleared. Holding idle until you resume auto.'))
 }
 $('clear').onclick=()=>{recent.clear();queue.length=0;controls();preload();note(t('已清空队列','Queue cleared'))}
 $('send').onsubmit=e=>{e.preventDefault();receive('prompt',$('prompt').value);$('prompt').value=''}
 $('fullscreen').onclick=async()=>{try{await output.requestFullscreen()}catch{output.classList.toggle('wide');$('fullscreen').textContent=output.classList.contains('wide')?t('恢复','Restore'):t('全屏','Fullscreen')}}
 window.addEventListener('msp:interaction',e=>{if(running)receive(e.detail?.kind,e.detail?.text)})
 if(!shared&&'BroadcastChannel' in window){
  const channel=new BroadcastChannel('msp-local-interactions')
  channel.onmessage=e=>{if(running)receive(e.data?.kind,e.data?.text)}
 }
 // Decode at most one short probe per upload. Save only the small still for the grid.
 function until(v,event,action){
  return new Promise((ok,fail)=>{
   const finish=fn=>()=>{clearTimeout(timer);v.removeEventListener(event,yes);v.removeEventListener('error',no);fn()}
   const yes=finish(ok),no=finish(fail),timer=setTimeout(no,10000)
   v.addEventListener(event,yes);v.addEventListener('error',no)
   action()
  })
 }
 async function inspect(file){
  const v=document.createElement('video'),url=URL.createObjectURL(file)
  v.muted=true;v.playsInline=true;v.preload='auto'
  try{
   await until(v,'loadeddata',()=>v.src=url)
   const duration=v.duration
   if(!v.videoWidth||!v.videoHeight||!Number.isFinite(duration)||duration<=0)throw Error()
   const c=document.createElement('canvas'),g=c.getContext('2d',{willReadFrequently:true})
   const scale=Math.min(1,540/Math.max(v.videoWidth,v.videoHeight))
   c.width=Math.max(1,Math.round(v.videoWidth*scale));c.height=Math.max(1,Math.round(v.videoHeight*scale))
   g.drawImage(v,0,0,c.width,c.height)
   const poster=c.toDataURL('image/jpeg',.8)
   c.width=40;c.height=40
   const read=()=>{g.drawImage(v,0,0,40,40);return g.getImageData(0,0,40,40).data}
   const first=read()
   let warn=true,checkText=t('未检测到尾帧，请预览','Check the ending manually')
   if(duration>.08){
    try{
     await until(v,'seeked',()=>v.currentTime=duration-.025)
     if(v.readyState<2)await until(v,'loadeddata',()=>{})
     const last=read()
     let sum=0,large=0
     for(let j=0;j<last.length;j+=4){
      const d=(Math.abs(first[j]-last[j])+Math.abs(first[j+1]-last[j+1])+Math.abs(first[j+2]-last[j+2]))/3
      sum+=d;if(d>40)large++
     }
     warn=sum/1600>15||large>160
     checkText=warn?t('首尾差异较大，可能跳帧','Loop may jump'):t('首尾画面相近','Similar first and last frames')
    }catch{if(v.error)throw Error()}
   }
   return {fileData:file,duration,poster,warn,checkText,url}
  }catch(e){URL.revokeObjectURL(url);throw e}
  finally{v.removeAttribute('src');v.load()}
 }
 const retired=[]
 function release(r){
  if(r.url){
   if(players.some(v=>v.clip===r||v.src===r.url))retired.push(r.url)
   else URL.revokeObjectURL(r.url)
  }
  Object.assign(r,{fileData:null,duration:0,poster:'',checkText:'',url:'',failed:false,problem:'',warn:false})
  r.thumb.removeAttribute('src');r.thumb.hidden=true;r.caption.textContent=t('＋ 上传视频','＋ Add clip')
 }
 function attach(r,asset){
  release(r)
  if(!asset)return
  Object.assign(r,asset)
  r.thumb.src=r.poster;r.thumb.hidden=false;r.caption.textContent=t('更换视频','Replace clip')
 }
 async function upload(r,file){
  if(!file||r.busy||restoring)return
  r.busy=true;r.problem='';refresh()
  try{
   const asset=await inspect(file)
   attach(r,asset);dirty();note(t('已添加 · ','Added · ')+r.name)
  }catch{
   r.problem=t('视频无法读取。','Cannot read clip.')+(r.url?t('已保留原片。',' Previous clip kept.'):'')
   note(r.problem)
  }finally{r.busy=false;refresh()}
 }
 function sync(r){
  for(const k of ['name','key','loops','value','instant']){
   const el=r.el.querySelector('[data-key="'+k+'"]')
   if(!el)continue
   if(k==='instant')el.checked=r.instant
   else el.value=r[k]
  }
 }
 let nextSlot=items.length
const addCards=new Map()
function mount(r){
  const k=r.kind,isGift=k==='gift',trigger=isGift||k==='prompt'
  const a=r.el=document.createElement('article')
  a.dataset.kind=k;a.dataset.slot=r.i
  a.innerHTML=`<div class="pair"><b></b><button class="gen">${t('视频生成','Generate')}</button><button class="cue">${t('插播','Cut in')}</button></div>
   <label class="media"><img alt="" hidden><span>${t('＋ 上传视频','＋ Add clip')}</span><input type="file" accept="${accept}"></label>
   <div class="fileState"><small role="status"></small><button class="drop" hidden>${t('移除','Remove')}</button></div>
   <small class="check"></small>
   ${trigger?'<label>'+(isGift?t('礼物名称','Gift name'):t('关键词 · 逗号分隔','Keywords · commas'))+'<input class="rule" data-key="key" maxlength="64"></label>':''}
   <label>${trigger?t('回应名称','Response'):t('片段名称','Clip name')}<input class="response" data-key="name" maxlength="42"></label>
   ${isGift?'<div class="valueRow"><label>'+t('礼物价值','Gift value')+'<input type="number" data-key="value" min="0" max="999999" step="1"></label><label><input type="checkbox" data-key="instant">'+t('插播','Instant')+'</label></div>':''}
   ${k!=='idle'?'<label class="repeat">'+t('播放次数','Plays')+'<select data-key="loops">'+[1,2,3,4,5].map(n=>'<option>'+n+'</option>').join('')+'</select></label>':''}`
  const el=q=>a.querySelector(q)
  Object.assign(r,{thumb:el('img'),caption:el('.media span'),title:el('b'),file:el('[type=file]'),status:el('.fileState small'),check:el('.check'),remove:el('.drop'),cue:el('.cue'),gen:el('.gen'),inputs:a.querySelectorAll('input,select,.drop')})
  const grid=main.querySelector('[data-group="'+k+'"]')
  const plus=addCards.get(k)
  plus?grid.insertBefore(a,plus):grid.append(a)
  sync(r)
  for(const input of a.querySelectorAll('[data-key]')){
   const key=input.dataset.key
   input.oninput=()=>{
    r[key]=key==='instant'?input.checked:key==='loops'?Number(input.value):key==='value'?Math.max(0,Math.min(999999,Math.trunc(Number(input.value)||0))):input.value
    dirty();refresh()
   }
   if(key==='value')input.onchange=()=>input.value=r.value
  }
  r.file.onchange=()=>{const f=r.file.files[0];r.file.value='';upload(r,f)}
  r.cue.onclick=()=>cut(r)
  r.remove.onclick=()=>{if(!restoring&&!r.busy){release(r);dirty();refresh()}}
  r.gen.onclick=()=>openGen(r)
 }
 for(const r of items)mount(r)
 for(const k of kinds){
  const plus=document.createElement('article')
  plus.className='add-card'
  plus.innerHTML=`<div class="pair"><b>${t('新增','Add')}</b></div><button class="media" type="button" aria-label="${t('新增一条'+labels[k],'Add one '+labels[k])}">＋</button>`
  plus.querySelector('button').onclick=()=>addItem(k)
  main.querySelector('[data-group="'+k+'"]').append(plus)
  addCards.set(k,plus)
 }
 function addItem(kind){
  const prefix={idle:t('待机 ','Idle '),prompt:t('弹幕回应 ','Cue '),gift:t('礼物 ','Gift '),warm:t('暖场 ','Warm-up ')}[kind]
  const r=newClip(kind,prefix+(group(kind).length+1))
  r.i=nextSlot++
  items.push(r)
  mount(r)
  dirty();refresh()
  note(t('已新增空白卡片 · ','Added empty card · ')+r.name)
  r.el.querySelector('[data-key="name"]').focus()
  return r
 }
 // Video generation: a local helper (msp-gen.mjs) writes the script and storyboard. Keys and billing stay off this page.
 const genDialog=document.createElement('dialog')
 genDialog.id='genDialog'
 genDialog.style.cssText='border:1px solid #293849;border-radius:14px;background:#101925;color:#f2f3f6;padding:18px;width:min(92vw,560px)'
 genDialog.innerHTML=`<form method="dialog">
  <div class="pair"><b id="gen-title"></b><button value="close" aria-label="${t('关闭','Close')}">✕</button></div>
  <label>${t('想要什么样的视频','What kind of video do you want?')}<textarea id="gen-input" rows="3" maxlength="2000"></textarea></label>
  <p><small>${t('开头和结尾用同一张图，中间可以变，播完能接着循环。时长不限。','The video starts and ends on the same picture, so it can loop. Only the middle changes. Any length.')}</small></p>
  <div class="field"><button id="gen-optimize" type="button">${t('一键优化脚本','Optimize script')}</button></div>
  <label>${t('改好的脚本','Rewritten script')}<textarea id="gen-script" rows="5"></textarea></label>
  <label id="gen-hostRow">${t('生成所用主播','Host for generation')}<select id="gen-host">
   <option value="11">${t('小满','Xiaoman')}</option><option value="12">${t('阿棠','Atang')}</option><option value="13">${t('星野','Xingye')}</option><option value="14">${t('洛可','Luoke')}</option><option value="15">${t('晚风','Wanfeng')}</option>
   <option value="16">${t('米茶','Micha')}</option><option value="17">${t('温言','Wenyan')}</option><option value="18">${t('澄川','Chengchuan')}</option><option value="19">${t('苏芮','Surui')}</option><option value="20">${t('白露','Bailu')}</option>
  </select></label>
  <div class="field"><button id="gen-direct" class="primary" type="button">${t('直接生成','Generate directly')}</button></div>
  <div class="field"><button id="gen-upload" type="button">${t('上传到这张卡片','Upload to this card')}</button><input id="gen-file" type="file" accept="${accept}" hidden></div>
  <small id="gen-status" role="status"></small>
 </form>`
 main.append(genDialog)
 const GEN_API='http://127.0.0.1:8916/msp-gen'
 let genTarget=null,genBusy=false
 function openGen(r){
  if(genBusy&&genTarget!==r){
   genDialog.showModal()
   return
  }
  if(genTarget!==r){$('gen-input').value='';$('gen-script').value='';$('gen-host').dataset.changed=''}
  genTarget=r
  $('gen-title').textContent=labels[r.kind]+' · '+(r.name||t('未命名','Untitled'))
  $('gen-status').textContent=t('填写描述后可直接生成视频，也可以先一键优化。生成的视频会保存到这张卡片。','Write a description to generate a video directly, or optimize it first. The video will be saved to this card.')
  genDialog.showModal()
  $('gen-input').focus()
 }
 async function genCall(mode){
  if(genBusy)return null
  const text=$('gen-input').value.trim()
  if(!text){$('gen-status').textContent=t('请先写一句视频描述。','Write a short description first.');return null}
  genBusy=true
  $('gen-optimize').disabled=$('gen-direct').disabled=true
  $('gen-status').textContent=t('正在生成…','Working…')
  try{
   const res=await fetch(GEN_API,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({mode,text,lang:en?'en':'zh',script:''})})
   const data=await res.json().catch(()=>({}))
   if(!res.ok||!data.ok)throw Error(data.error||'HTTP '+res.status)
   return data.text
  }catch(e){
   const msg=String(e&&e.message||e)
   $('gen-status').textContent=t('生成失败：','Generation failed: ')+(/fetch failed|Failed to fetch/i.test(msg)?t('本机生成服务未启动，请在项目目录运行 node msp-gen.mjs。','the local helper is not running. Start it with node msp-gen.mjs in the project folder.'):msg)
   return null
  }finally{
   genBusy=false
   $('gen-optimize').disabled=$('gen-direct').disabled=restoring
  }
 }
 $('gen-optimize').onclick=async()=>{const out=await genCall('script');if(out){$('gen-script').value=out;$('gen-status').textContent=t('脚本已优化，可直接生成视频。','Script optimized. Generate a storyboard next.')}}
 let genPending=null
 $('gen-host').onchange=()=>{$('gen-host').dataset.changed='1'}
 $('gen-direct').onclick=async()=>{
  if(genBusy||!genTarget)return
  const r=genTarget,status=$('gen-status')
  const description=$('gen-input').value.trim()
  if(!description){status.textContent=t('请先写一句视频描述。','Write a short description first.');return}
  if(r.busy||restoring){status.textContent=t('这张卡片正在处理，请稍候。','This card is busy. Please wait.');return}
  if(window.MSPBilling&&!window.MSPBilling.canUse()){
   status.textContent=t('积分已用完，请购买加油包或升级套餐。','Credits are used up. Buy a booster or upgrade your plan.')
   genDialog.close();window.MSPBilling.remind();return
  }
  genBusy=true
  const locked=['gen-optimize','gen-direct','gen-upload','gen-host','gen-input','gen-script']
  for(const id of locked)$(id).disabled=true
  try{
   if(genPending&&genPending.r!==r)throw Error(t('另一张卡片仍有生成任务，请返回该卡片查看。','Another card still has a generation task. Return to that card.'))
   if(!genPending){
    status.textContent=t('正在准备生成…','Preparing to generate…')
    const lib=await fetch('/msp/roles/library',{credentials:'same-origin',cache:'no-store'})
    if(!lib.ok)throw Error(t('暂时无法连接生成服务。','Generation service is unavailable.'))
    const info=await lib.json()
    if(!info.enabled)throw Error(t('当前本地环境未开启视频生成，本次未提交生成任务。','Video generation is not enabled in this local environment. No task was submitted.'))
    if(!info.signed)throw Error(t('请先登录，再直接生成视频。','Please sign in before generating a video.'))
    const src=r.poster&&$('gen-host').dataset.changed!=='1'?r.poster:'assets/virtual-preview/'+$('gen-host').value+'.jpg'
    const img=new Image();img.src=src;await img.decode()
    const c=document.createElement('canvas')
    const scale=Math.min(1,1280/Math.max(img.naturalWidth,img.naturalHeight))
    c.width=Math.max(1,Math.round(img.naturalWidth*scale));c.height=Math.max(1,Math.round(img.naturalHeight*scale))
    const ctx=c.getContext('2d');ctx.fillStyle='#000';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height)
    const image=c.toDataURL('image/jpeg',.9)
    const prompt=($('gen-script').value.trim()||description)+String.fromCharCode(10)+(en?
      'The first and last frames must be exactly the same portrait. Only the middle may change.':
      '视频首帧与尾帧必须是完全相同的一张人物图，只允许中间段变化。')
    if(prompt.length>2800)throw Error(t('描述过长，请缩短后再生成。','The description is too long. Shorten it and try again.'))
    const deck=decks[index]
    r.busy=true;refresh()
    const res=await fetch('/msp/roles/generate',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','X-MSP-Scope':info.scope},
     body:JSON.stringify({kind:'video',name:r.name,prompt,ratio:'9:16',seconds:15,images:[image],request:crypto.randomUUID(),confirm:true})})
    const data=await res.json().catch(()=>({}))
    if(!res.ok||!data.id)throw Error(res.status===401||res.status===403?t('无法生成，请检查登录状态。','Cannot generate. Check your sign-in status.'):t('生成任务未能提交，请稍后检查状态。','The generation task could not be submitted.'))
    genPending={r,id:data.id,scope:info.scope,deck}
   }
   const pending=genPending
   r.busy=true;refresh()
   status.textContent=t('正在生成视频，完成后会自动保存到这张卡片。','Generating video. It will be saved to this card when ready.')
   let job=null
   for(let n=0;n<120;n++){
    await new Promise(resolve=>setTimeout(resolve,3000))
    const res=await fetch('/msp/roles/job/'+encodeURIComponent(pending.id),{credentials:'same-origin',headers:{'X-MSP-Scope':pending.scope},cache:'no-store'})
    if(!res.ok)throw Error(t('暂时无法读取生成状态，再次点击可继续查询。','Cannot read generation status. Click again to check again.'))
    job=await res.json()
    if(job.state==='ready')break
    if(job.state==='failed'){genPending=null;throw Error(t('视频生成失败，原有视频已保留。','Video generation failed. Existing video kept.'))}
    if(job.state==='unknown')throw Error(t('生成状态未知，请稍后再次查询。','Generation status is unknown. Check again later.'))
   }
   if(!job||job.state!=='ready')throw Error(t('视频仍在生成，再次点击可继续查询。','Video is still generating. Click again to check again.'))
   const res=await fetch('/msp/roles/asset/'+encodeURIComponent(job.item),{credentials:'same-origin'})
   if(!res.ok)throw Error(t('暂时无法读取生成的视频，请重试。','Cannot retrieve the generated video. Please retry.'))
   const blob=await res.blob()
   const file=new File([blob],(r.name||'video')+'.mp4',{type:blob.type||'video/mp4'})
   const asset=await inspect(file)
   r.busy=false
   if(decks[index]===pending.deck){attach(r,asset);dirty()}
   else{
    const row=pending.deck.rows[items.indexOf(r)]
    if(row){row.asset=asset;pending.deck.dirty=true}
    else throw Error(t('找不到原来的卡片。','The original card could not be found.'))
   }
   genPending=null
   status.textContent=t('视频已生成，并保存到这张卡片。','Video generated and saved to this card.')
   note(t('已生成 · ','Added · ')+r.name)
   if(genDialog.open)genDialog.close()
  }catch(e){
   status.textContent=String(e&&e.message||e)
  }finally{
   r.busy=false;genBusy=false;refresh()
   for(const id of locked)$(id).disabled=restoring
  }
 }
 $('gen-upload').onclick=()=>{if(genTarget)$('gen-file').click()}
 $('gen-file').onchange=()=>{const f=$('gen-file').files[0];$('gen-file').value='';if(f&&genTarget){const r=genTarget;genDialog.close();upload(r,f)}}
 $('pickIdle').onclick=()=>{tab('idle');items[0].file.click()}
 // Local receiver and clean output window. No platform session or microphone access.
 function disconnectFeed(){}
 function clearOutput(){}
 function reopenOutput(){}
 if(!shared){
  const compact=location.port==='8917'
  if(compact){
   const link=main.querySelector('.heading a')
   link.href=en?'?lang=zh':'?lang=en';link.textContent=t('English','简体中文')
  }
  let channel=null,received=0,total=0,state='off',guard
  const status=$('feedStatus'),btn=$('connectFeed')
  const labels={
   off:t('未连接 · 仅模拟','Offline · simulation'),
   starting:t('连接中…','Connecting…'),
   waiting:t('等待本机事件源 · 自动重试','Waiting for local source · retrying'),
   retry:t('本机接收服务不可用 · 重试中','Local receiver unavailable · retrying'),
   linked:t('接口已连接 · 等待互动','Source connected · awaiting events'),
   active:t('正在接收','Receiving')
  }
  const draw=()=>{
   btn.textContent=channel?t('断开','Disconnect'):t('连接互动','Connect')
   btn.setAttribute('aria-pressed',String(!!channel))
   status.dataset.phase=state
   status.textContent=labels[state]
   $('feedStats').textContent=received?t('收到 '+received+' 条互动 · 礼物 '+total+' 件',received+' events · '+total+' gifts'):''
  }
  disconnectFeed=()=>{
   channel?.close();channel=null
   clearTimeout(guard);state='off';draw()
  }
  function connect(){
   const s=channel=new EventSource('http://127.0.0.1:8917/feed')
   const touch=()=>{
    clearTimeout(guard)
    guard=setTimeout(()=>{if(channel===s){s.close();state='retry';draw();connect()}},35000)
   }
   touch()
   s.addEventListener('pulse',touch)
   s.addEventListener('state',ev=>{
    if(s!==channel)return
    touch()
    state=({connecting:'starting',waiting:'waiting',linked:'linked'})[JSON.parse(ev.data)]||'waiting'
    draw()
   })
   s.onerror=()=>{if(s===channel){state='retry';draw()}}
   s.addEventListener('cue',ev=>{
    if(s!==channel||!running)return
    let x
    try{x=JSON.parse(ev.data)}catch{return}
    if(!x||!['gift','prompt','follow'].includes(x.kind)||typeof x.text!=='string')return
    touch();state='active';received++
    const amount=Number.isSafeInteger(x.count)&&x.count>0?Math.min(999999,x.count):1
    if(x.kind==='gift')total+=amount
    draw()
    if(x.kind==='follow'){
     const target=available('prompt').find(r=>phrase(r.key).some(w=>['关注','follow'].includes(w)))
     if(target)schedule(target)
     return
    }
    receive(x.kind,x.text,amount,true)
   })
  }
  btn.onclick=()=>{
   if(channel){disconnectFeed();return}
   if(!running){note(t('请先开始本地播放，再连接互动。','Start local playback before connecting.'));return}
   received=total=0;state='starting';connect();draw()
  }
  draw()
  let win=null,paint,timer,outputWanted=false
  const source=$('sourceWindow')
  let closeRoute=()=>{}
  let mixCtx=null,mixDest=null,speaker=null
  const sources=new Map()
  const releaseStudioSound=()=>{
   closeRoute()
   outputSound=false
   for(const p of players)p.muted=false
  }
  clearOutput=()=>{
   if(win&&!win.closed)win.clearInterval(timer)
   if(win&&!win.closed)win.close()
   win=null;paint=null;releaseStudioSound();source.textContent=t('画面窗口','Output window')
  }
  const openOutput=()=>{
   if(win&&!win.closed)return
   if(!running){note(t('请先开始本地播放。','Start playback first.'));return}
   const child=window.open('','_blank','popup,width=480,height=820')
   if(!child){note(t('浏览器拦截了画面窗口，请允许弹窗。','Allow pop-ups to open the output window.'));return}
   clearOutput();win=child;outputWanted=true
   win.addEventListener('pagehide',()=>{if(win===child){win=null;paint=null;releaseStudioSound();source.textContent=t('画面窗口','Output window')}},{once:true})
   win.document.title=t('MSP · 直播画面','MSP · Output')
   win.document.body.style.cssText='margin:0;background:#000;overflow:hidden'
   const surface=win.document.createElement('canvas')
   surface.style.cssText='display:block;width:100vw;height:100vh;object-fit:contain'
   win.document.body.appendChild(surface)
   paint=surface.getContext('2d',{alpha:false})
   const AudioCtx=window.AudioContext||window.webkitAudioContext
   let voice=null
   const connectPlayers=()=>{
    if(!mixCtx||!mixDest||!speaker)return
    for(const p of players){
     if(sources.has(p))continue
     try{
      p.muted=false
      p.volume=1
      const node=mixCtx.createMediaElementSource(p)
      node.connect(mixDest)
      node.connect(speaker)
      sources.set(p,node)
     }catch{}
    }
   }
   closeRoute=()=>{
    if(voice){try{voice.pause()}catch{} try{voice.remove()}catch{} voice=null}
    if(speaker)speaker.gain.value=1
    outputSound=false
    for(const p of players){p.muted=false;p.volume=1}
   }
   if(AudioCtx){
    try{
     if(!mixCtx){
      mixCtx=new AudioCtx()
      mixDest=mixCtx.createMediaStreamDestination()
      speaker=mixCtx.createGain()
      speaker.gain.value=1
      speaker.connect(mixCtx.destination)
     }
     connectPlayers()
     const helper=document.createElement('video')
     helper.playsInline=true
     helper.muted=false
     helper.setAttribute('playsinline','')
     helper.srcObject=mixDest.stream
     helper.style.cssText='position:fixed;width:1px;height:1px;opacity:0;pointer-events:none'
     document.body.appendChild(helper)
     const started=helper.play()
     voice=win.document.adoptNode(helper)
     voice.style.cssText='position:absolute;width:1px;height:1px;opacity:0;pointer-events:none'
     win.document.body.appendChild(voice)
     if(started&&started.catch)started.catch(()=>{})
    }catch{
     closeRoute()
    }
   }
   source.textContent=t('关闭画面窗口','Close output')
   let last=null,stamp=-1
   const syncVoice=()=>{
    if(!win||win.closed)return
    connectPlayers()
    const routed=!!voice&&!voice.paused&&!voice.muted&&sources.size>0&&mixCtx&&mixCtx.state==='running'
    if(speaker)speaker.gain.value=routed?0:1
    outputSound=false
    for(const p of players){if(p.muted)p.muted=false}
   }
   const render=()=>{
    if(!win||win.closed){clearOutput();return}
    syncVoice()
    const v=front
    if(!v||v.readyState<2||!v.videoWidth||last===v&&stamp===v.currentTime)return
    if(surface.width!==v.videoWidth||surface.height!==v.videoHeight){surface.width=v.videoWidth;surface.height=v.videoHeight}
    paint.drawImage(v,0,0);last=v;stamp=v.currentTime
   }
   render();timer=win.setInterval(render,1000/30)
  }
  source.onclick=()=>{
   if(win&&!win.closed){outputWanted=false;clearOutput();return}
   openOutput()
  }
  reopenOutput=()=>{if(outputWanted&&(!win||win.closed))openOutput()}
 }
 // Portable setups are isolated in this tab. A switch never overwrites another host.
 const decks=[],keys=['order','interval','merge'],select=$('profiles'),pick=$('pickDeck')
 const policy=()=>Object.fromEntries(keys.map(k=>[k,$(k).value]))
 const baseline=policy()
 let index=-1
 const nameFor=i=>t('主播 ','Host ')+(i+1)
 function dirty(){
  if(index<0)return
  const d=decks[index]
  d.dirty=true
  d.name=$('hostName').value.trim()||nameFor(index)
  select.options[index].textContent=(index+1)+' · '+d.name+' *'
  info(t('修改仅保存在当前页面，刷新前请导出。','Changes stay in this tab. Export before reloading.'))
 }
 function record(r){
  const {key,name,loops,value,instant}=r
  return {key,name,loops,value,instant}
 }
 function remember(){
  if(index<0)return
  const d=decks[index]
  d.options=policy()
  d.rows=items.map(r=>{
   const {url,fileData,duration,poster,warn,checkText,failed,problem}=r
   return {fields:record(r),asset:url?{url,fileData,duration,poster,warn,checkText,failed,problem}:null}
  })
 }
 function switchTo(i){
  if(i===index||!decks[i])return
  remember()
  index=i;select.value=String(i)
  const d=decks[i]
  $('hostName').value=d.name
  for(const key of keys)$(key).value=d.options[key]
  items.forEach((r,j)=>{
   const row=d.rows[j]
   if(!row)return
   Object.assign(r,row.fields)
   r.url='' // the previous setup owns its URLs while inactive
   attach(r,row.asset)
   sync(r)
  })
  tab('idle');$('prompt').value='';$('take').replaceChildren()
  refresh()
  info(d.dirty?t('当前方案尚未导出。','This setup has unsaved changes.'):'')
  note(t('当前方案 · ','Current setup · ')+d.name)
 }
 function addDeck(name,rows=items.map(r=>({fields:record(r)})),options=baseline){
  const i=decks.length
  decks.push({name,rows,options,dirty:false})
  select.add(new Option((i+1)+' · '+name,i))
  return i
 }
 select.onchange=()=>{if(!running&&!busy())switchTo(Number(select.value))}
 $('hostName').oninput=dirty
 $('newDeck').onclick=()=>{if(!busy()&&!running)switchTo(addDeck(nameFor(decks.length)))}
 for(const k of keys)$(k).onchange=()=>{dirty();idlePlan=null;warmPlan=null;preload()}
 function encode(){
  const clips=items.map(r=>({...record(r),kind:r.kind,file:r.fileData?.name||'',size:r.fileData?.size||0,type:r.fileData?.type||''}))
  const meta=new TextEncoder().encode(JSON.stringify({format:'MSP-loops-2',name:decks[index].name,options:policy(),clips}))
  const head=new DataView(new ArrayBuffer(4));head.setUint32(0,meta.length)
  return new Blob([head,meta,...items.filter(r=>r.fileData).map(r=>r.fileData)],{type:'application/octet-stream'})
 }
 $('saveDeck').onclick=()=>{
  if(busy()||running)return
  const url=URL.createObjectURL(encode()),a=document.createElement('a'),d=decks[index]
  a.href=url;a.download='MSP-'+d.name.replace(/[^a-zA-Z0-9_\u3400-\u9fff-]/g,'_')+'.mspclips'
  a.click();setTimeout(()=>URL.revokeObjectURL(url),60000)
  d.dirty=false;select.options[index].textContent=(index+1)+' · '+d.name
  info(t('方案包含所有视频和规则，请妥善保管下载文件。','The download includes all clips and rules. Keep it private.'))
 }
 async function decode(file){
  const size=new DataView(await file.slice(0,4).arrayBuffer()).getUint32(0)
  if(!size||size>262144||file.size<size+4)throw Error()
  const meta=JSON.parse(await file.slice(4,4+size).text())
  const legacy=meta.format==='MSP-loops-1'
  if(!legacy&&meta.format!=='MSP-loops-2')throw Error()
  if(!Array.isArray(meta.clips)||meta.clips.length<(legacy?22:starter.length)||meta.clips.length>starter.length+40)throw Error()
  const options=legacy?baseline:meta.options
  for(const k of keys)if(!Array.from($(k).options).some(o=>o.value===options[k]))throw Error()
  let offset=size+4
  const extras=[]
  for(let i=starter.length;i<meta.clips.length;i++){
   if(!kinds.includes(meta.clips[i].kind))throw Error()
   const extra=newClip(meta.clips[i].kind,'')
   extra.i=nextSlot++
   extras.push(extra)
  }
  const rows=meta.clips.map((c,i)=>{
   const base=starter[i]||extras[i-starter.length]
   if(!Number.isSafeInteger(c.size)||c.size<0||c.size>file.size-offset||typeof c.file!=='string'||typeof c.type!=='string'||typeof c.key!=='string'||c.key.length>64||typeof c.name!=='string'||c.name.length>42||![1,2,3,4,5].includes(c.loops))throw Error()
   if(!legacy&&(c.kind!==base.kind||!Number.isInteger(c.value)||c.value<0||c.value>999999||typeof c.instant!=='boolean'))throw Error()
   const fields=record({...base,key:c.key,name:c.name,loops:base.kind==='idle'?1:c.loops,value:legacy?0:c.value,instant:!legacy&&c.instant})
   const start=offset;offset+=c.size
   const media=c.size?new File([file.slice(start,offset)],c.file,{type:accept.split(',').includes(c.type)?c.type:'video/mp4'}):null
   return {fields,media}
  })
  for(let i=rows.length;i<starter.length;i++)rows.push({fields:record(starter[i])})
  if(offset!==file.size)throw Error()
  const name=String(legacy?file.name.replace(/\.mspclips$/i,''):meta.name||'').trim().slice(0,42)||nameFor(decks.length)
  try{
   for(const row of rows)if(row.media){row.asset=await inspect(row.media);delete row.media}
   for(const extra of extras){items.push(extra);mount(extra)}
   return addDeck(name,rows,options)
  }catch(e){for(const row of rows)if(row.asset)URL.revokeObjectURL(row.asset.url);throw e}
 }
 $('sampleDeck').onclick=async()=>{
  if(busy()||running)return
  const sample=decks.findIndex(d=>d.sample)
  if(sample>=0){switchTo(sample);return}
  restoring=true;controls()
  const rows=starter.map(r=>({fields:record(r)}))
  note(t('正在准备示例视频…','Preparing sample clips…'))
  try{
   const files=await Promise.all(['idle','hi','rose','star'].map(async key=>{
    const response=await fetch('assets/virtual-preview/'+key+'.mp4')
    if(!response.ok)throw Error()
    return new File([await response.blob()],key+'.mp4',{type:'video/mp4'})
   }))
   for(const [i,n] of [[0,0],[22,3],[1,1],[2,2],[3,3],[30,1]])rows[i].asset=await inspect(files[n])
   Object.assign(rows[2].fields,{value:10,name:t('玫瑰回应','Rose response')})
   Object.assign(rows[3].fields,{value:100,instant:true,name:t('星星回应','Star response')})
   const idx=addDeck(t('示例主播','Sample host'),rows,{...baseline,interval:'15'})
   decks[idx].sample=true
   switchTo(idx)
   info(t('示例复用 4 条样片，仅用于测试播控。','Four sample videos are reused for testing.'))
   note(t('点击「开始直播」，试发「你好」、玫瑰或星星。星星插播会在当前片段完整播完后播出。','Start playback. Try hello, Rose or Star. Star plays first once the current clip ends in full.'))
  }catch{
   for(const r of rows)if(r.asset)URL.revokeObjectURL(r.asset.url)
   note(t('示例暂不可用，请上传自己的视频。','Sample unavailable. Upload your own clips.'))
  }finally{restoring=false;controls()}
 }
 $('openDeck').onclick=()=>{if(!busy()&&!running)pick.click()}
 pick.onchange=async()=>{
  const files=Array.from(pick.files);pick.value=''
  if(!files.length||busy()||running)return
  restoring=true;controls()
  let first=-1,failures=0
  try{
   for(const [i,f] of files.entries()){
    info(t('检查视频方案 ','Checking setup ')+(i+1)+' / '+files.length)
    try{const n=await decode(f);if(first<0)first=n}catch{failures++}
   }
   if(first>=0)switchTo(first)
   info(failures?t('未导入 '+failures+' 套，请检查文件和视频。原方案仍可切换。',failures+' failed. Check the files and clips. Your previous setup is still available.'):t('已导入 '+files.length+' 套，原方案可从左侧切回。','Imported '+files.length+'. Use the menu to switch back.'))
  }finally{restoring=false;refresh()}
 }
 window.addEventListener('pagehide',e=>{
  stop()
  if(!e.persisted){
   remember()
   for(const d of decks)for(const row of d.rows)if(row.asset)URL.revokeObjectURL(row.asset.url)
  }
 })
 switchTo(addDeck(nameFor(0)))
 route()
 note(t('上传待机视频后，点击「开始直播」进行本地预览。','Add an idle loop, then start a local preview.'))
}

if(!real){virtualDesk();return}
main.classList.add('live')
main.innerHTML=`<div class="pair heading"><h1>${title}</h1><a href="${home}">← ${t('返回介绍页','Overview')}</a></div>
<div class="desk"><section class="panel monitor">
<div class="pair"><h2>${camera}${t('画面预览','Preview')}</h2><span class="status" role="status" id="badge"></span></div>
<div class="screen" id="view"><div id="empty">${camera}<b id="hint"></b><p id="instructions"></p></div>
<video id="camera" muted playsinline hidden></video><canvas id="result" hidden></canvas></div>
<div class="pair sub"><span id="message" role="status"></span><button id="remove" hidden>${t('取消选择','Deselect')}</button><button id="full" disabled>${t('全屏','Fullscreen')}</button></div>
<small>${t('仅本机预览 · 不采集声音 · 未推流','Local preview · No microphone or broadcast')}</small>
</section><aside class="panel">
<h2><i>1</i>${t('直播设置','Live setup')}</h2>
<label>${t('视频输入','Video input')}<select id="device"><option value="">${t('默认摄像头','Default camera')}</option></select></label>
<button class="primary" id="toggle">${camera}${t('打开摄像头','Start camera')}</button>
<small id="note" role="status"></small>
<fieldset><legend>${t('特效 · 出镜方式','Effect · Appearance')}</legend><div class="choices"><label><input type="radio" name="mode" checked value="face">${t('实时换脸','Live face')}</label><label><input type="radio" name="mode" value="host" id="hostMode">${t('模板出镜','Portrait')}</label></div></fieldset>
<div class="steps"><h2>${t('当前模板','Current template')}</h2>
<div class="current"><img id="reference" hidden alt=""><span id="selected"></span></div>
<p id="explain">${t('实时替换面部，保留你的发型、服装和背景。请使用获授权的正脸照。','Live face replacement keeps your hair, clothes and background. Use an authorized front-facing portrait.')}</p></div>
<fieldset><legend>${t('输出比例与清晰度','Aspect & quality')}</legend><div class="choices">${[480,720,1080].map(n=>'<label><input type="radio" name="quality" value="'+n+'" '+(n===720?'checked':'')+'>'+n+'p</label>').join('')}</div>
<small>${t('输出比例固定 16:9（本机预览），自定义比例未接通。','Aspect is fixed at 16:9 for local preview; custom ratios are not available.')}</small></fieldset>
</aside>
<section class="panel shelf"><div class="pair"><h2><i>2</i>${t('参考图 · 我的网红','Look · My influencers')}</h2><div class="tools">
<a href="roles.html?from=real&lang=${t('zh','en')}#edit">${t('网红仓库','Library')} ↗</a></div></div>
<p class="shelf-note">${t('参考图仅支持从网红仓库选择模板，不支持上传自定义照片。','Looks come from the influencer library only; custom photo uploads are not supported.')}</p>
<div class="pickStep"><span id="pickHint"></span><button type="button" id="suggested" hidden disabled></button></div>
<div id="rail"></div></section>
<section class="panel shelf tune"><h2><i>3</i>${t('直播调优','Live tuning')}</h2>
<div class="tune-grid">
<div class="tune-card"><b>${t('画质档位','Quality tier')}</b><small>${t('与「输出比例与清晰度」联动：480p／720p／1080p 为本机采集画质；按网络自动升降档未接通。','Matches the quality above; network-adaptive tiers are not connected.')}</small><span class="tag-sim">${t('自适应升降档 · 未接通','Adaptive tiers · off')}</span></div>
<div class="tune-card"><b>${t('生成画面美颜','Beauty')}</b><small>${t('磨皮、美白等美颜滤镜未接通，不影响本机预览画面。','Beauty filters are not connected and do not affect the local preview.')}</small><span class="tag-sim">${t('未接通','Not connected')}</span></div>
<div class="tune-card"><b>${t('链路数据','Link stats')}</b><small>${t('本机预览、未推流，无远端链路指标。','Local preview, no broadcast — no remote link stats.')}</small><span class="tag-sim">${t('未接通 · 非模拟数据','Not connected · no fake data')}</span>
<ul class="tune-list"><li>${t('画面来源','Source')}<b>${t('本机摄像头','Local camera')}</b></li><li>${t('处理方式','Processing')}<b>${t('本机浏览器','On this device')}</b></li><li>${t('麦克风','Microphone')}<b>${t('不采集','Not captured')}</b></li><li>${t('推流','Broadcast')}<b>${t('未推流','Off')}</b></li></ul></div>
<div class="tune-card"><b>${t('声音 · 变声','Voice')}</b><small>${t('人物声音自定义与实时变声为规划功能。','Custom voice and live voice changing are planned features.')}</small><span class="tag-dev">${t('开发中','In development')}</span></div>
</div></section></div>
${shared?'':'<footer><a href="msp-licenses.html" target="_blank" rel="noopener">'+t('许可与源码','Licenses and source')+'</a><span>'+t('联系方式：','Contact: ')+'15994756500</span><span>Copyright © 星造娱乐传媒（深圳）有限公司</span><a href="msp-terms.html?lang='+t('zh','en')+'">'+t('企业服务条款','Enterprise Terms')+'</a></footer>'}`
const video=$('camera'),out=$('result'),ref=$('reference'),message=$('message')
const open=t('打开摄像头','Start camera'),prompt=t('点击「我的网红」中的缩略图即可替换镜头形象。','Select a thumbnail in My influencers to replace your on-camera look.')
const wait=t('先打开摄像头','Start the camera first')
const localOnly=t('局域网浏览版无法读取摄像头。请在主机的本机工作台打开。','Camera access requires the studio on the host computer.')
let cameraReady=false,stream,run=0,revision=0,engine,loading,frame,active=false,last=-1,display=''
function notify(title,line='',status=title){
 if(display===title+line+status)return
 display=title+line+status
 $('badge').textContent=status;$('hint').textContent=title;$('instructions').textContent=line
 $('empty').hidden=!title;out.hidden=true;video.hidden=true;$('full').disabled=true
 out.getContext('2d').clearRect(0,0,out.width,out.height)
}
function suspend(){
 active=false;cancelAnimationFrame(frame);last=-1
}
function lock(){
 const enabled=cameraReady&&!shared
 $('rail').dataset.enabled=String(enabled)
 for(const b of document.querySelectorAll('#rail button,#add,#file,#suggested,[name=mode]'))b.disabled=!enabled
 $('pickHint').textContent=shared?localOnly:enabled?t('点击缩略图切换，摄像头保持开启。','Pick another thumbnail without stopping the camera.'):t('摄像头显示画面后，即可选择模板。','Templates unlock when the camera preview appears.')
}
const observe=new MutationObserver(lock)
observe.observe($('rail'),{childList:true})
function state(){
 if(!cameraReady){
  if(stream)return
  message.textContent=shared?t('可浏览网红模板','Browse host templates'):t('选择模板前请先授权摄像头','Camera permission required')
  notify(shared?t('本机工作台可用','Local studio required'):wait,shared?localOnly:t('授权后，在「我的网红」选一个模板。','Allow camera access, then pick a template.'),shared?t('浏览版','Preview'):t('摄像头未开启','Camera off'))
  return
 }
 if(ref.hidden){
  if(document.fullscreenElement===$('view'))document.exitFullscreen().catch(()=>{})
  notify('','',t('摄像头原画','Original camera'));video.hidden=false;message.textContent=prompt
 }
}
function reset(keepTemplate=false){
 ++run;++revision;suspend();cameraReady=false
 if(stream)stream.getTracks().forEach(tr=>{tr.onended=tr.onmute=tr.onunmute=null;tr.stop()})
 stream=null;video.onloadeddata=video.onplaying=null;video.srcObject=null;$('toggle').textContent=open;$('toggle').disabled=shared
 if(document.fullscreenElement===$('view'))document.exitFullscreen().catch(()=>{})
 lock()
 if(!keepTemplate)$('rail').dispatchEvent(new Event('msp-camera-off'))
 state()
}
function failed(){
 suspend()
 notify(t('实时处理失败','Rendering unavailable'),t('请重新选择模板，或刷新重试。','Select a template again or reload.'),t('已暂停','Paused'))
}
function loop(){
 if(!cameraReady||!active)return
 if(video.readyState>=2&&video.currentTime!==last){
  last=video.currentTime
  try{
   const avatar=$('hostMode').checked
   if(engine.render(video,out,avatar)){
    if(out.hidden){
     display='';$('empty').hidden=true;out.hidden=false;$('full').disabled=false
     $('badge').textContent=avatar?t('模板出镜 · 本机','Portrait · Local'):t('实时换脸 · 本机','Live face · Local')
    }
   }else notify(t('请单人正对镜头','Face the camera alone'),t('识别到清晰人脸后自动恢复','Resumes when one face is clearly visible'),t('等待人脸','Waiting for face'))
  }catch{failed();return}
 }
 frame=requestAnimationFrame(loop)
}
async function apply(){
 const token=++revision
 suspend()
 $('selected').textContent=ref.hidden?t('未选择','None'):ref.alt
 if(!cameraReady||ref.hidden){state();return}
 notify(t('正在匹配人脸…','Matching face…'))
 try{
  if(!engine)engine=await (loading??=import('./msp-render.js').then(m=>m.create()).finally(()=>loading=null))
  if(token!==revision)return
  await ref.decode()
  if(token!==revision)return
  if(!engine.prepare(ref)){
   notify(t('这张图没有清晰的正脸','No clear front-facing portrait'),t('请选择其他模板，或上传单人正脸照。','Try another template or a solo portrait.'),t('请换模板','Change template'));return
  }
  message.textContent=t('点击其他缩略图可实时切换','Pick another thumbnail to switch live')
  active=true;loop()
 }catch{if(token===revision)failed()}
}
const explanation=$('explain').textContent
main.querySelectorAll('[name=mode]').forEach(el=>el.onchange=()=>{
 $('explain').textContent=$('hostMode').checked?t('模板保留自己的发型、服装和背景，跟随头部和表情。肢体动作暂不同步。','The portrait follows head movement and expression, with its own hair, clothes and backdrop. No limb tracking.'):explanation
 apply()
})
ref.addEventListener('msp-change',apply)
ref.addEventListener('msp-clear',apply)
$('remove').addEventListener('click',()=>{if(document.fullscreenElement=== $('view'))document.exitFullscreen().catch(()=>{})})
$('full').onclick=()=>{if(!out.hidden)$('view').requestFullscreen?.().catch(()=>{})}
$('selected').textContent=t('未选择','None')
$('note').textContent=shared?localOnly:t('摄像头画面只在此浏览器中处理。','Camera frames stay in this browser.')
message.textContent=shared?localOnly:wait
lock();state()
if(shared){
 main.querySelectorAll('aside button,aside input,aside select').forEach(el=>el.disabled=true)
 return
}
async function start(){
 reset(!!stream&&cameraReady)
 const id=run,device=$('device').value,height=Number(main.querySelector('input[name=quality]:checked').value)
 $('toggle').textContent=t('取消','Cancel')
 $('note').textContent=t('请允许浏览器访问摄像头。','Allow camera access in your browser.')
 notify(t('正在打开摄像头…','Opening camera…'))
 try{
  const s=await navigator.mediaDevices.getUserMedia({audio:false,video:{height:{ideal:height},aspectRatio:{ideal:16/9},...(device?{deviceId:{exact:device}}:{})}})
  if(id!==run){s.getTracks().forEach(tr=>tr.stop());return}
  stream=s;video.srcObject=s
  const track=s.getVideoTracks()[0]
  track.onended=()=>{if(id===run){reset();$('note').textContent=t('摄像头连接中断，请重试。','Camera disconnected. Try again.')}}
  let playing=false
  function ready(){
   if(id!==run||!playing||cameraReady||track.muted||track.readyState!=='live'||video.readyState<2||!video.videoWidth||!video.videoHeight)return
   cameraReady=true
   $('toggle').textContent=t('关闭摄像头','Stop camera')
   $('note').textContent=video.videoWidth+' × '+video.videoHeight+t(' · 仅本机处理',' · Processed locally')
   lock();apply()
  }
  track.onmute=()=>{if(id===run){++revision;cameraReady=false;suspend();lock();notify(t('摄像头已暂停','Camera paused'))}}
  track.onunmute=ready
  video.onloadeddata=video.onplaying=ready
  await video.play()
  if(id!==run)return
  playing=true;ready()
  const cameras=(await navigator.mediaDevices.enumerateDevices().catch(()=>[])).filter(d=>d.kind==='videoinput')
  if(id!==run||!cameras.length)return
  $('device').replaceChildren(...cameras.map((d,i)=>new Option(d.label||t('摄像头 ','Camera ')+(i+1),d.deviceId)))
  $('device').value=track.getSettings().deviceId||cameras[0].deviceId
 }catch(e){
  if(id!==run)return
  reset()
  if(e.name==='OverconstrainedError')$('device').replaceChildren(new Option(t('默认摄像头','Default camera'),''))
  $('note').textContent=({NotAllowedError:t('未获摄像头权限。请在浏览器和系统设置中允许后重试。','Allow camera access in browser and system settings.'),NotFoundError:t('没有检测到摄像头，请连接后重试。','No camera detected. Connect one and retry.'),NotReadableError:t('摄像头可能被占用，请关闭其他视频应用。','Camera may be busy. Close other video apps.')})[e.name]||t('无法读取摄像头，请检查设备后重试。','Camera unavailable. Check the device and retry.')
 }
}
$('toggle').onclick=()=>{if(stream||$('toggle').textContent===t('取消','Cancel')){reset();$('note').textContent=t('摄像头已关闭。','Camera off.')}else start()}
main.querySelectorAll('#device,[name=quality]').forEach(x=>x.onchange=()=>{if(stream)start()})
window.addEventListener('pagehide',()=>reset())
})()
