
(()=>{
'use strict'
const root=document.documentElement,header=document.querySelector('body>header')
const file=location.pathname.split('/').pop()||'index.html'
const roles=file==='roles.html',price=file==='pricing.html',account=file==='account.html',auth=['login.html','register.html'].includes(file)
const intro=file==='index.html'||file.startsWith('intro-')
const vlive=file.startsWith('intro-virtual-live-') // P1-1227：新增「AI虚拟直播」页类目
const q=new URLSearchParams(location.search)
const theme=(roles?q.get('from'):root.dataset.theme)==='real'?'real':'virtual'
const color=roles||((auth||account)&&q.get('brand')==='roles')?'roles':theme
const service='http://127.0.0.1:8797'
if(auth||account||roles)root.lang=q.get('lang')==='en'?'en':'zh-CN'
const lang=()=>root.lang==='en'?'en':'zh',t=(z,e)=>lang()==='en'?e:z
const ctx=()=>'?theme='+theme+'&lang='+lang()+(color==='roles'?'&brand=roles':'')
const signPage=()=> 'account.html'+ctx()
function safeNext(raw=q.get('next')){
 if(raw)try{
  const u=new URL(raw,location.href)
  if(u.origin===location.origin&&/^\/(?:account|roles|pricing|msp-studio-(?:real|virtual)|index|intro-real-(?:en|zh)|intro-virtual-en|intro-virtual-live-(?:en|zh))\.html$/.test(u.pathname))return u.pathname+u.search+u.hash
 }catch{}
 return signPage()
}
function current(){
 const u=new URL(location.href)
 if(price){
  u.searchParams.set('lang',lang());u.searchParams.set('theme',theme)
  u.searchParams.delete('cur')
  const period=document.querySelector('[data-period][aria-checked=true]')?.dataset.period
  if(period)u.searchParams.set('period',period)
 }
 return u.pathname+u.search+u.hash
}
function loginLink(page='login'){
 return page+'.html'+ctx()+'&next='+encodeURIComponent(auth?safeNext():current())
}
const base=(mode,locale)=>mode==='real'?'intro-real-'+locale+'.html':locale==='en'?'intro-virtual-en.html':'index.html'
function languageLink(){
 const other=t('en','zh')
 if(vlive)return 'intro-virtual-live-'+other+'.html'+location.search+location.hash // 新页中英互切不串类目
 if(intro)return base(theme,other)+location.search+location.hash
 const u=new URL(location.href)
 u.searchParams.set('lang',other)
 if(auth){
  const back=new URL(safeNext(),location.href)
  if(/^\/(index|intro-.*)\.html$/.test(back.pathname))back.pathname='/'+base(back.pathname.includes('real')?'real':'virtual',other)
  else{back.searchParams.set('lang',other);back.searchParams.delete('cur')}
  u.searchParams.set('next',back.pathname+back.search+back.hash)
 }
 return u.pathname+u.search+u.hash
}
let signed=false,version=0
const priceGlobe=price&&document.getElementById('lang-globe')
const oldDownload=header.querySelector('#download,#dl-entry')
root.dataset.msp=color
header.className='msp-bar'
header.id='mspBar'
function render(state){
 if(typeof state==='boolean')signed=state
 const l=lang(),home=base(theme,l)
 const studio='msp-studio-'+(roles?'real':theme)+'.html?lang='+l
 const highlighted=vlive?'vlive':roles?'roles':intro||file.startsWith('msp-studio-')?theme:''
 const here=v=>highlighted===v?'aria-current="page"':''
 const acct=signed?signPage():loginLink()
 const label=signed?t('我的账户','My account'):t('登录','Sign in')
 const title=t('AI网红仓库','AI Influencer Library')
 header.innerHTML=`<div class="msp-left"><a class="brand" href="${home}" aria-label="MSP"><img src="assets/logo-horizontal-${color==='real'?'pink':'mintgreen'}.png" alt="MSP"></a>
 <button id="${price?'dl-entry':'download'}" aria-haspopup="dialog">${t('下载','Download')}</button></div>
 <nav aria-label="${t('主导航','Main navigation')}">
 <a href="${base('real',l)}" ${here('real')}>${t('AI真人直播','AI Live')}</a>
 <a href="${base('virtual',l)}" ${here('virtual')}>${t('AI虚拟录播','AI Virtual Recorded')}</a>
 <a href="intro-virtual-live-${l}.html" ${here('vlive')}>${t('AI虚拟直播','AI Virtual Live')}</a>
 <a id="rolesNav" href="roles.html?lang=${l}&from=${theme}#edit" ${here('roles')}>${title}</a></nav>
 <div class="msp-right"><a id="mspPricing" href="pricing.html?theme=${theme}&lang=${l}" ${price?'aria-current="page"':''}>${t('定价','Pricing')}</a>
 <a id="lang-globe" class="globe" aria-label="${t('English','中文')}" title="${t('English','中文')}"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg></a>
 <a id="account-entry" ${account||auth?'aria-current="page"':''}>${label}</a>
 <a id="create-entry" href="${studio}">${t('开始创作','Create')}</a></div>`
 const globe=header.querySelector('.globe')
 globe.href=languageLink()
 if(roles)globe.dataset.do='lang'
 if(roles||price)globe.addEventListener('click',e=>{
  e.preventDefault()
  if(price){priceGlobe.click();history.replaceState(null,'',current());render()}
 })
 header.querySelector('#account-entry').href=acct
 header.querySelector('button').onclick=()=>{
  if(intro&&oldDownload){oldDownload.click();return}
  let dl=document.getElementById('mspInfo')
  if(!dl){
   dl=document.createElement('dialog');dl.id='mspInfo';document.body.append(dl)
   dl.onclick=e=>{if(e.target===dl||e.target.matches('button'))dl.close()}
  }
  dl.innerHTML=`<section><button aria-label="${t('关闭','Close')}">✕</button><h2>${t('桌面端下载','Desktop download')}</h2><h3>Windows 10 / 11 · x64</h3><p>${t('安装包待发布，暂不可下载。','The installer is not available yet.')}</p><h3>macOS</h3><p>${t('暂未提供安装包，请使用网页版。','Please use the web version for now.')}</p></section>`
  dl.showModal()
 }
 document.querySelectorAll('footer a[href^="login.html"],footer a[href^="account.html"]').forEach((a,i)=>{
  a.hidden=i>0;a.href=acct;a.textContent=label
 })
 try{sessionStorage.setItem('msp-theme',theme);sessionStorage.setItem('msp-lang',l)}catch{}
}
async function refresh(){
 if(roles)return
 const rev=++version
 try{
  const r=await fetch(service+'/api/me',{credentials:'include',cache:'no-store',signal:AbortSignal.timeout(4500)})
  const me=await r.json()
  if(rev!==version)return
  if(!r.ok&&r.status!==401)throw Error()
  render(r.ok&&me.ok===true)
  window.MSPBilling?.account(r.ok&&me.ok===true?me:null)
  if(account){
   if(!signed)return location.replace(loginLink())
   window.MSPAccount.show(me)
  }
  if(auth&&signed)location.replace(safeNext())
 }catch{
  if(rev!==version)return
  render(false)
  if(account)window.MSPAccount.error()
 }
}
window.MSPNav={render,refresh,service,ctx,lang,t,safeNext,loginLink,theme}
if(auth||account)window.MSPAccount.init()
render()
refresh()
if(price)document.addEventListener('click',e=>{if(e.target.closest('[data-period]'))render()})
window.addEventListener('storage',e=>{if(e.key==='msp-auth-refresh')refresh()})
window.addEventListener('focus',refresh)
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
window.addEventListener('hashchange',()=>{if(!roles)render()})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
})()

