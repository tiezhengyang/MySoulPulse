// T-MSP-VLIVE-1229 · AI 虚拟直播工作台页内逻辑（独立文件，不回写任何其他页面）。
// 四件事：①实时数字人连接挂点（凭证全在后台，页面零密钥、零模型名）
// ②纯净输出模式（?output=1，样式在本文件对应的 msp-vplive.css 里隐藏所有外围）
// ③抖音/TikTok 平台选择 + 本机模拟输入（醒目标注未接通，不写任何真实平台接口）
// ④互动队列严格串行：上一条回应未完，绝不开始下一条
(() => {
  'use strict'
  const root = document.documentElement
  const $ = s => document.querySelector(s)
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]))
  const lang = () => root.lang === 'en' ? 'en' : 'zh'
  const OUTPUT = root.classList.contains('is-output')
  const q = new URLSearchParams(location.search)

  const I18N = {
    title: { zh: 'AI虚拟直播工作台', en: 'AI Virtual Live Studio' },
    sub: { zh: '实时交互数字人画面 · 可被 OBS / 直播伴侣采集的干净输出 · 弹幕礼物互动队列', en: 'Real-time interactive host · clean output for OBS · danmaku & gift queue' },
    offTitle: { zh: '实时数字人未接通', en: 'Real-time host not connected' },
    offHint: { zh: '需要后台配置实时交互在线数字人的会话凭证并启动本机代理；接通前这里保持占位，不用其他片段冒充实时画面。', en: 'Backend session credentials and the local helper are required. This stays a placeholder until connected — no clips are passed off as live.' },
    stageNote: { zh: '画面区 9:16 · 输出模式（?output=1）下页面只显示这一块', en: '9:16 stage · output mode (?output=1) shows only this area' },
    p1: { zh: '实时交互数字人', en: 'Real-time host' },
    p1state: { zh: '未接通', en: 'Not connected' },
    p1note: { zh: '接通条件：后台注入在线会话地址与凭证（环境变量 MSP_LIVE_SESSION_URL / MSP_LIVE_ACCESS_TOKEN），启动本机代理 msp-live.mjs 后点「尝试连接」。页面不存任何凭证；模型服务名只允许出现在后台配置文件。', en: 'To connect: inject MSP_LIVE_SESSION_URL / MSP_LIVE_ACCESS_TOKEN in the backend, start the local helper msp-live.mjs, then press Connect. No credentials live in the page; service names stay in backend config only.' },
    p1btn: { zh: '尝试连接', en: 'Try to connect' },
    p2: { zh: '直播输出（纯净画面）', en: 'Live output (clean frame)' },
    p2state: { zh: '输出已就绪、待 OBS 实采验证', en: 'Output ready — pending real OBS capture check' },
    p2note: { zh: '纯净输出只含左侧 9:16 画面区：控制栏、导航、页脚全不进输出；尺寸稳定，窗口采集或浏览器源均可，地址如下。', en: 'The clean output contains only the 9:16 stage: controls, nav and footer are excluded. Stable sizing; window capture or browser source, URL below.' },
    p2btn: { zh: '打开纯净输出画面', en: 'Open clean output' },
    p3: { zh: '弹幕与礼物', en: 'Danmaku & gifts' },
    simBadge: { zh: '本机模拟 · 平台未接通', en: 'Local simulation · platform not connected' },
    platDouyin: { zh: '抖音', en: 'Douyin' },
    notConn: { zh: '未接通', en: 'Not connected' },
    p3note: { zh: '两个平台的真实接口均未接入，本页不做任何抓取；下方输入仅为本机模拟注入，用来联调互动队列。', en: 'No real platform APIs and no scraping here; the inputs below are local simulated injections for queue wiring.' },
    p3ph: { zh: '输入模拟弹幕内容', en: 'Type a simulated danmaku' },
    p3send: { zh: '发送弹幕', en: 'Send danmaku' },
    giftStar: { zh: '小星星', en: 'Little Star' },
    giftRose: { zh: '玫瑰', en: 'Rose' },
    giftRocket: { zh: '火箭', en: 'Rocket' },
    p4: { zh: '互动队列（严格串行）', en: 'Interaction queue (strictly serial)' },
    qEmpty: { zh: '回应中 0 条 + 等待 0 条', en: 'Responding 0 + waiting 0' },
    p4note: { zh: '当前一条（弹幕或礼物）的回应流程未结束，绝不开始下一条、不打断；回应结束（含模拟时长走完）才出队。', en: 'The next item never starts or interrupts until the current reply finishes (including its simulated duration).' },
    footPricing: { zh: '定价', en: 'Pricing' },
    footContact: { zh: '联系方式：15994756500', en: 'Contact: 15994756500' },
    footTerms: { zh: '企业服务条款', en: 'Enterprise Terms' },
    // 动态状态
    connecting: { zh: '连接中…', en: 'Connecting…' },
    noHelper: { zh: '未接通（本机代理未启动）', en: 'Not connected (local helper not running)' },
    noCred: { zh: '未接通（后台凭证未注入）', en: 'Not connected (backend credentials missing)' },
    connOk: { zh: '会话已建立 · 画面管线待后台就绪', en: 'Session created · media pipeline pending' },
    connErr: { zh: '未接通（代理返回异常）', en: 'Not connected (helper error)' },
    replying: { zh: '回应中', en: 'Responding' },
    waiting: { zh: '等待', en: 'Waiting' },
    simReplyNote: { zh: '模拟回应 · 实时数字人未接通', en: 'Simulated reply · real-time host not connected' },
    dmReply: { zh: name => `收到「${name}」，接通实时数字人后就在直播里正式回应。`, en: name => `Got “${name}”. A real reply comes once the live host is connected.` },
    giftReply: { zh: name => `谢谢你的「${name}」！接通后主播会当面感谢。`, en: name => `Thanks for the “${name}”! The host will say it live once connected.` },
    hostLabel: { zh: '本地演示主播', en: 'Local demo host' },
    localNote: { zh: '本地演示仅播放主播样片并显示互动回应，不代表已接通实时数字人。', en: 'The local demo plays a sample and shows interaction replies. It is not a connected real-time host.' },
    eventTitle: { zh: '识别不同平台的模拟事件', en: 'Recognize simulated platform events' },
    eventNote: { zh: '自动识别抖音、TikTok、快手、YouTube、Twitch 的弹幕和礼物。进入、点赞等事件不会打断互动队列。', en: 'Recognizes comments and gifts from Douyin, TikTok, Kuaishou, YouTube and Twitch. Join and like events do not interrupt the queue.' },
    eventSample: { zh: '填入多平台示例', en: 'Fill multi-platform sample' },
    eventSend: { zh: '识别并加入队列', en: 'Recognize and queue' },
    nickSim: { zh: '本机测试观众', en: 'Local test viewer' }
  }
  const T = (k, arg) => { const d = I18N[k][lang()]; return typeof d === 'function' ? d(arg) : d }

  function applyI18n() {
    document.querySelectorAll('[data-i18n]').forEach(el => { const d = I18N[el.dataset.i18n]; if (d) el.textContent = T(el.dataset.i18n) })
    document.querySelectorAll('[data-i18n-ph]').forEach(el => { const d = I18N[el.dataset.i18nPh]; if (d) el.placeholder = d[lang()] })
    document.title = T('title') + ' · MySoulPulse'
  }
  applyI18n()

  // 共用导航按主题现算高亮，会把本页点亮在错误类目上；页内观察器把 aria-current 修正到「AI虚拟直播」（msp-nav.js 零碰）
  // T-MSP-NAV2-1229 包工头12-29裁定：同款页内覆盖把顶栏「开始创作」指回新台自身（zh/en 带语言），避免误进录播台
  const nav = document.querySelector('body > header')
  function fixNav() {
    if (!nav) return
    nav.querySelectorAll('nav a').forEach(a => a.removeAttribute('aria-current'))
    const live = [...nav.querySelectorAll('nav a')].find(a => (a.getAttribute('href') || '').startsWith('intro-virtual-live-'))
    if (live) live.setAttribute('aria-current', 'page')
    const create = nav.querySelector('#create-entry')
    if (create) {
      const want = 'msp-studio-virtual-live.html' + (lang() === 'en' ? '?lang=en' : '')
      if (create.getAttribute('href') !== want) create.setAttribute('href', want)
    }
  }
  fixNav()
  if (nav && !OUTPUT) new MutationObserver(fixNav).observe(nav, { childList: true })

  // 画面：后端返回的实时媒体，或明确标注的本地演示画面
  let mediaState = /^(1[1-9]|20)$/.test(q.get('host') || '') ? {mode:'local',host:q.get('host')} : {mode:'off'}
  let mediaKey = ''
  function drawMedia() {
    const b = $('#vl-local-toggle')
    if (b) {
      const on = mediaState.mode === 'local'
      b.setAttribute('aria-pressed', String(on))
      b.textContent = on ? (lang()==='en'?'Stop local demo':'关闭本地演示画面') : (lang()==='en'?'Start local demo':'开启本地演示画面')
      if (mediaState.host) $('#vl-host').value = mediaState.host
    }
    const key = JSON.stringify(mediaState)
    if (key === mediaKey) return
    mediaKey = key
    const box = $('#vl-media')
    box.replaceChildren()
    box.hidden = mediaState.mode === 'off'
    $('#vl-off').hidden = mediaState.mode !== 'off'
    $('#vl-simtag').hidden = mediaState.mode !== 'local'
    if (mediaState.mode === 'off') return
    const v = document.createElement('video')
    v.muted = mediaState.mode === 'local'
    v.autoplay = true
    v.playsInline = true
    box.append(v)
    v.onerror = () => {
      if (mediaKey !== key) return
      v.remove()
      const msg = document.createElement('p')
      msg.className = 'vl-media-error'
      msg.textContent = lang()==='en'?'Unable to load this screen.':'画面加载失败，请重新连接。'
      if (!box.querySelector('.vl-media-error')) box.append(msg)
    }
    if (mediaState.mode === 'local') {
      v.loop = true
      v.poster = 'assets/virtual-preview/' + mediaState.host + '.jpg'
      v.src = 'assets/virtual-preview/' + mediaState.host + '.mp4'
    } else v.src = mediaState.url
    v.play().catch(()=>{v.muted=true;v.play().catch(()=>{})})
  }

  // ── ① 实时数字人：本地代理挂点（msp-live.mjs，凭证由后台环境注入） ──
  const LIVE_API = 'http://127.0.0.1:' + (q.get('livePort') || '8918') + '/msp-live/start'
  if (!OUTPUT) {
    const dot = $('#vl-live-dot'), txt = $('#vl-live-text')
    $('#vl-connect').onclick = async () => {
      txt.textContent = T('connecting')
      try {
        const r = await fetch(LIVE_API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}', signal: AbortSignal.timeout(4000) })
        const j = await r.json().catch(() => ({}))
        if (r.ok && j.ok) {
          dot.className = 'vl-dot ready'; txt.textContent = T('connOk')
          let u = null
          try { u = new URL(j.session && j.session.endpoint) } catch {}
          if (u && (u.protocol === 'https:' || (u.protocol === 'http:' && ['127.0.0.1','localhost'].includes(u.hostname))) && !u.username && !u.password && (u.pathname.endsWith('.mp4') || u.pathname.endsWith('.webm') || u.pathname.endsWith('.m3u8'))) {
            mediaState = {mode:'live',url:u.href}; drawMedia(); sync()
            const v = $('#vl-media video')
            if(v) {
              v.addEventListener('playing',()=>{dot.className='vl-dot on';txt.textContent=lang()==='en'?'Real-time screen connected':'实时画面已接通'})
              v.addEventListener('error',()=>{dot.className='vl-dot off';txt.textContent=T('connErr')})
            }
          }
        }
        else if (j.code === 'not_configured') { dot.className = 'vl-dot off'; txt.textContent = T('noCred') }
        else { dot.className = 'vl-dot off'; txt.textContent = T('connErr') }
      } catch { dot.className = 'vl-dot off'; txt.textContent = T('noHelper') }
    }
  }

  // ── ② 纯净输出：同页 ?output=1（理由见交单）；链接带上当前语言 ──
  const outputHref = location.pathname + '?output=1' + (lang() === 'en' ? '&lang=en' : '')
  $('#vl-open-output').href = outputHref
  $('#vl-output-url').textContent = location.origin + outputHref
  $('#vl-terms').href = 'msp-terms.html' + (lang() === 'en' ? '?lang=en' : '')
  // 硬验收：?output=1 纯净输出页脚整个移出 DOM（CSS 隐藏之外再加一层保险）
  if (OUTPUT) document.querySelector('.msp-footer')?.remove()

  // ── ③④ 模拟输入 + 严格串行队列 ──
  // 主窗口是唯一泵（pump）；输出窗口通过 BroadcastChannel 收快照镜像，两窗口画面一致
  const queue = []
  let active = null, seq = 0, pumping = false, phase = 'done'
  const STATE_KEY = 'msp-vlive-state-v1'
  const log = []            // 交单证据：start/end 时序，验证不并发
  window.__vlQ = log
  let bc = null
  try { bc = new BroadcastChannel('msp-vlive-queue') } catch { }
  const stamp = (ev, it) => log.push({ ev, id: it.id, label: it.kind === 'gift' ? '🎁' + it.gift : '💬' + it.text, at: Date.now() })

  const plat = () => { const v = document.querySelector('input[name="vl-platform"]:checked'); return v ? v.value : 'douyin' }
  const platName = p => ({douyin:T('platDouyin'),tiktok:'TikTok',kuaishou:lang()==='en'?'Kuaishou':'快手',youtube:'YouTube',twitch:'Twitch'})[p] || T('platDouyin')
  const label = it => it.kind === 'gift' ? '🎁 ' + (lang() === 'en' && it.giftEn ? it.giftEn : it.gift) : '💬 ' + it.text

  function renderStage(it, phase) {
    const dm = $('#vl-danmaku'), rp = $('#vl-reply'), tag = $('#vl-simtag')
    if (phase === 'start') {
      const chip = document.createElement('div')
      chip.className = 'vl-chip' + (it.kind === 'gift' ? ' gift' : '')
      chip.dataset.id = it.id
      chip.innerHTML = `<b>${esc(label(it))}</b><small>${esc(platName(it.platform))} · ${esc(T('simBadge'))}</small>`
      dm.append(chip)
      tag.hidden = false
    } else if (phase === 'reply') {
      rp.hidden = false
      const line = it.kind === 'gift' ? T('giftReply', lang() === 'en' && it.giftEn ? it.giftEn : it.gift) : T('dmReply', it.text)
      rp.innerHTML = `<b>${esc(line)}</b><small>${esc(T('simReplyNote'))}</small>`
    } else {
      const chip = dm.querySelector(`[data-id="${it.id}"]`)
      if (chip) chip.remove()
      if (!dm.children.length) { rp.hidden = true; tag.hidden = mediaState.mode !== 'local' }
    }
  }

  function renderQueue(snap) {
    const s = snap || { active, queue }
    $('#vl-queue-state').textContent = lang() === 'en'
      ? `Responding ${(s.active ? 1 : 0)} + waiting ${s.queue.length}`
      : `回应中 ${(s.active ? 1 : 0)} 条 + 等待 ${s.queue.length} 条`
    const rows = []
    if (s.active) rows.push(`<li class="now"><b class="vl-q-now">${esc(T('replying'))}</b>${esc(label(s.active))}</li>`)
    s.queue.forEach(it => rows.push(`<li><b class="vl-q-wait">${esc(T('waiting'))}</b>${esc(label(it))}</li>`))
    $('#vl-queue').innerHTML = rows.join('')
  }
  const snapshot = () => ({ active, queue: [...queue], phase, media: mediaState })
  const sync = () => {
    renderQueue()
    if (OUTPUT) return
    const snap = snapshot()
    try { localStorage.setItem(STATE_KEY, JSON.stringify({...snap, savedAt:Date.now()})) } catch {}
    if (bc) bc.postMessage({ t: 'snap', snap, stage: logStage() })
  }
  // 舞台状态镜像：输出窗口只需知道「当前回应到哪一条」
  const logStage = () => log.slice(-40)
  function wait(ms) { return new Promise(r => setTimeout(r, ms)) }

  async function pump() {
    if (pumping) return
    pumping = true
    while (queue.length) {
      const it = queue.shift()
      active = it
      phase = 'start'; stamp('start', it); sync(); renderStage(it, 'start')
      await wait(400)
      phase = 'reply'; renderStage(it, 'reply'); sync()
      await wait(it.kind === 'gift' ? 4200 : 3000) // 模拟回应时长：走完才算结束
      stamp('end', it)
      phase = 'done'
      renderStage(it, 'done')
      active = null
      sync()
    }
    pumping = false
  }

  function enqueue(item) {
    if (queue.length + (active ? 1 : 0) >= 20) return // 队列上限，防失控
    item.id = Date.now().toString(36) + '-' + (++seq)
    item.platform = item.platform || plat()
    queue.push(item)
    stamp('enq', item)
    sync()
    pump()
    return true
  }

  let mirrored = null
  function mirrorStage(snap) {
    if (snap.media) { mediaState = snap.media; drawMedia() }
    const it = snap.active
    const dm = $('#vl-danmaku')
    if (!it) {
      dm.replaceChildren()
      $('#vl-reply').hidden = true
      $('#vl-simtag').hidden = mediaState.mode !== 'local'
      mirrored = null
      return
    }
    if (mirrored !== it.id) {
      dm.replaceChildren()
      $('#vl-reply').hidden = true
      mirrored = it.id
      renderStage(it,'start')
    }
    if (snap.phase === 'reply') renderStage(it,'reply')
  }
  if (bc) bc.onmessage = e => {
    if (!e.data) return
    if (OUTPUT && e.data.t === 'snap') { renderQueue(e.data.snap); mirrorStage(e.data.snap) }
    if (!OUTPUT && e.data.t === 'request') sync()
  }

  if (!OUTPUT) {
    const sendDm = () => {
      const el = $('#vl-dm-text'), text = el.value.trim()
      if (!text) return
      el.value = ''
      enqueue({ kind: 'danmaku', text, nick: T('nickSim') })
    }
    $('#vl-dm-send').onclick = sendDm
    $('#vl-dm-text').onkeydown = e => { if (e.key === 'Enter') sendDm() }
    document.querySelectorAll('.vl-gift').forEach(b => b.onclick = () =>
      enqueue({ kind: 'gift', gift: b.dataset.gift, giftEn: b.dataset.giftEn, nick: T('nickSim') }))
  }
  // 事件自身携带的平台优先，不受当前手动选择影响
  const platforms = {douyin:'douyin','抖音':'douyin',tiktok:'tiktok',kuaishou:'kuaishou','快手':'kuaishou',youtube:'youtube',twitch:'twitch'}
  function recognize(raw) {
    if (!raw || typeof raw !== 'object') return null
    const pk=String(raw.platform || '').toLowerCase()
    const platform=Object.prototype.hasOwnProperty.call(platforms,pk)?platforms[pk]:null
    if(!platform)return null
    const data = raw.data && typeof raw.data === 'object' ? raw.data : raw
    const type = String(raw.type || raw.event || raw.method || data.method || '').toLowerCase()
    const giftTypes=['gift','gifts','webcastgiftmessage','giftmessage','supersticker','superchat','superchatmessage','cheer','bits']
    const chatTypes=['chat','comment','danmaku','message','textmessageevent','webcastchatmessage','privmsg','chatmessage']
    if(giftTypes.includes(type)){
      const gift=data.giftName || data.giftDetails?.giftName || (typeof data.gift==='string'?data.gift:data.gift?.name || data.gift?.giftName) || ''
      if(!String(gift).trim())return null
      const n=Number(data.count ?? data.repeat_count ?? data.repeatCount ?? 1)
      const count=Number.isSafeInteger(n)&&n>0?Math.min(n,9999):1
      return {kind:'gift',gift:String(gift).trim().slice(0,60)+(count>1?' × '+count:''),platform,nick:T('nickSim')}
    }
    if(chatTypes.includes(type)){
      const text=data.comment ?? data.content ?? data.text ?? data.message ?? ''
      if(typeof text!=='string'||!text.trim())return null
      return {kind:'danmaku',text:text.trim().slice(0,60),platform,nick:T('nickSim')}
    }
    return null
  }
  function receiveEvents(input){
    const list=Array.isArray(input)?input:[input]
    let added=0,ignored=0,full=0
    for(const raw of list.slice(0,100)){
      const item=recognize(raw)
      if(!item){ignored++;continue}
      if(enqueue(item))added++;else full++
    }
    ignored+=Math.max(0,list.length-100)
    return {added,ignored,full}
  }
  if(!OUTPUT){
    window.MSPLiveEvents={recognize,receive:receiveEvents}
    window.addEventListener('msp-live-events',e=>receiveEvents(e.detail))
    const status=$('#vl-event-status')
    $('#vl-event-sample').onclick=()=>{
      $('#vl-event-input').value=JSON.stringify([
        {platform:'douyin',type:'WebcastChatMessage',data:{content:'主播晚上好'}},
        {platform:'tiktok',type:'gift',data:{giftName:'Rose',count:2}},
        {platform:'kuaishou',type:'gift',data:{giftName:'小星星'}},
        {platform:'tiktok',type:'like',data:{}}
      ],null,2)
    }
    $('#vl-event-send').onclick=()=>{
      try{
        const r=receiveEvents(JSON.parse($('#vl-event-input').value))
        status.textContent=lang()==='en'
          ? 'Queued '+r.added+'; ignored '+r.ignored+'; queue full '+r.full+'.'
          : '已加入 '+r.added+' 条；忽略 '+r.ignored+' 条非弹幕或礼物事件；队列已满未加入 '+r.full+' 条。'
      }catch{
        status.textContent=lang()==='en'?'Enter valid JSON.':'请输入有效的 JSON 事件。'
      }
    }
    $('#vl-local-toggle').onclick=()=>{
      mediaState=mediaState.mode==='local'?{mode:'off'}:{mode:'local',host:$('#vl-host').value}
      drawMedia();sync()
    }
    $('#vl-host').onchange=()=>{
      if(mediaState.mode==='local'){mediaState={mode:'local',host:$('#vl-host').value};drawMedia();sync()}
    }
  }else{
    try{
      const saved=JSON.parse(localStorage.getItem(STATE_KEY)||'null')
      if(saved){
        if(saved.media && (!saved.media.host || /^(1[1-9]|20)$/.test(saved.media.host)))mediaState=saved.media
        drawMedia()
        if(Date.now()-saved.savedAt<60000){renderQueue(saved);mirrorStage(saved)}
      }
    }catch{}
    if(bc)bc.postMessage({t:'request'})
  }
  drawMedia()
  if(!OUTPUT)sync()

  if (!OUTPUT) renderQueue()
})()
