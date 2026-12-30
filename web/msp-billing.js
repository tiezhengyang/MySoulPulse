// 本地购买与积分演示：仅保存在当前浏览器，不调用支付、邮件或短信服务。
(() => {
'use strict'
if (document.documentElement.classList.contains('is-output')) return
if (!['127.0.0.1','localhost'].includes(location.hostname)) return
const DAY=86400000
const PLANS={
 'plus-30':{name:'Plus',usd:29,rmb:199,hours:2,days:30},
 'pro-30':{name:'Pro',usd:79,rmb:599,hours:6,days:30},
 'max-30':{name:'Max',usd:149,rmb:999,hours:12,days:30},
 'booster':{name:'Booster',usd:19,rmb:159,hours:1,days:0}
}
const METHODS=[['bank','海外银行','International bank'],['applepay','Apple Pay','Apple Pay'],['paypal','PayPal','PayPal'],['alipay','支付宝','Alipay'],['wechat','微信','WeChat Pay']]
const en=()=>document.documentElement.lang==='en'
const t=(zh,english)=>en()?english:zh
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const num=n=>String(Math.round(Number(n||0)*100)/100)
const day=v=>v?new Date(v).toLocaleString(en()?'en-US':'zh-CN',{timeZone:'Asia/Shanghai',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false}):''
const name=sku=>sku==='booster'?t('加油包','Booster'):PLANS[sku]?.name||''
let me=null,key='msp-billing-demo-1230:guest',memory=null,storageError=false
let popup=null,checkout=null,selected=null,method='bank',checkoutDone=false
const empty=()=>({plan:null,expiresAt:null,total:0,remaining:0,orders:[],sample:false})
function read(){
 try{
  const raw=localStorage.getItem(key)
  if(raw){const d=JSON.parse(raw);if(d&&Array.isArray(d.orders))return {...empty(),...d}}
  return storageError&&memory?memory:empty()
 }catch{return memory||empty()}
}
function save(d){
 memory=d
 try{localStorage.setItem(key,JSON.stringify(d));storageError=false}catch{storageError=true}
}
function accountUsage(){
 if(!me)return null
 const c=me.credits||{}
 const s=me.subscription||{}
 let total,remaining
 if(Number.isFinite(Number(c.total))&&Number(c.total)>0&&(c.remaining!=null||c.used!=null)){
  total=Number(c.total);remaining=c.remaining!=null?Number(c.remaining):total-Number(c.used)
 }else if(s.used_hours!=null&&Number(s.hours)+Number(s.used_hours)>0){
  remaining=Number(s.hours||0)+Number(me.boost?.total_hours||0)
  total=remaining+Number(s.used_hours)
 }else return null
 if(!Number.isFinite(total)||!Number.isFinite(remaining)||total<=0)return null
 return {total,remaining:Math.max(0,remaining),pct:Math.max(0,Math.min(100,(total-remaining)/total*100))}
}
function usage(){
 const own=accountUsage()
 if(own)return {...own,source:'account'}
 const d=read()
 const total=Number(d.total)||0,remaining=Math.max(0,Number(d.remaining)||0)
 return {total,remaining,pct:total>0?Math.max(0,Math.min(100,(total-remaining)/total*100)):0,source:'demo'}
}
function renewal(expiresAt){
 if(!expiresAt)return ''
 const left=Date.parse(expiresAt)-Date.now()
 if(!Number.isFinite(left))return ''
 if(left<=0)return 'expired'
 if(left<=3*DAY)return 'soon'
 return 'active'
}
function renewalText(expiresAt){
 const r=renewal(expiresAt)
 if(!r)return t('尚未购买时长。每次一次性购买 30 天，到期后需手动续费。','No time purchased yet. Each one-time purchase lasts 30 days; renew manually when it expires.')
 const date=day(expiresAt)+t('（上海时间）',' (Shanghai time)')
 if(r==='expired')return t('手动续费提醒：已于 '+date+' 到期。剩余积分保留，不会自动扣费。需要继续使用套餐请手动续费。','Manual renewal reminder: expired on '+date+'. Remaining credits are kept. No automatic charge. Renew manually to continue.')
 if(r==='soon')return t('手动续费提醒：将于 '+date+' 到期。请按需手动续费，不会自动扣费；剩余积分到期不清零。','Manual renewal reminder: expires on '+date+'. Renew manually if needed. No automatic charge; unused credits do not expire.')
 return t('本次时长到期时间：'+date+'。到期前会在这里提醒你手动续费，不会自动扣费。','Current period ends: '+date+'. You will see a manual renewal reminder here. No automatic charge.')
}
function methodButtons(){
 return METHODS.map(m=>'<button type="button" class="mb-method" data-mb-method="'+m[0]+'" aria-pressed="'+(method===m[0])+'">'+esc(t(m[1],m[2]))+'</button>').join('')
}
function choices(){
 const d=read()
 return Object.keys(PLANS).map(sku=>{
  const p=PLANS[sku]
  const renew=sku!=='booster'&&d.plan===sku
  return '<button type="button" class="mb-choice" data-mb-buy="'+sku+'"><b>'+esc(renew?t('手动续费 ','Renew ')+name(sku):name(sku))+'</b><span>$'+p.usd+(p.days?t(' / 30 天',' / 30 days'):' / 1 '+t('小时','hour'))+'</span></button>'
 }).join('')
}
const file=location.pathname.split('/').pop()
const isPricing=file==='pricing.html',isAccount=file==='account.html'
let mount=null
const methodsMount=document.createElement('section')
methodsMount.className='mb-panel mb-payments'
methodsMount.id='payment-methods'

function dismissKey(){const u=usage();return 'msp-billing-dismissed:'+key+':'+u.source+':'+(u.pct>=100?'100':'90')}
function closePopup(){
 if(popup)popup.hidden=true
 try{sessionStorage.setItem(dismissKey(),'1')}catch{}
}
function showPopup(){
 if(!popup){
  popup=document.createElement('div')
  popup.id='msp-credit-popup'
  popup.className='mb-popup'
  popup.hidden=true
  document.body.append(popup)
 }
 const u=usage()
 const warning=u.pct>=100
  ?t('积分已使用 100%，请购买加油包或升级到更高档套餐。','You have used 100% of your credits. Buy a booster or upgrade your plan.')
  :u.pct>=90
   ?t('积分已使用 '+num(Math.floor(u.pct*10)/10)+'%，已达到 90% 提醒线。','You have used '+num(Math.floor(u.pct*10)/10)+'% of your credits, reaching the 90% reminder level.')
   :t('补充积分或手动续费','Add credits or renew manually')
 popup.innerHTML='<div class="mb-warning" role="alert"><div><b>'+esc(warning)+'</b><span>'+esc(t('剩余积分到期不清零。','Unused credits are kept after expiry.'))+'</span></div><button type="button" class="mb-primary" data-mb-focus>'+t('充值','Top up')+'</button><button type="button" class="mb-close" data-mb-close aria-label="'+t('关闭','Close')+'">×</button></div>'+
 '<section class="mb-recharge" role="dialog" aria-modal="false" aria-labelledby="mb-recharge-title"><h2 id="mb-recharge-title">'+t('充值窗口','Recharge')+'</h2><div class="mb-choices">'+choices()+'</div><p>'+t('美元计价 · 本地模拟，不会真实扣款。','Prices in USD · Local simulation only; no real charge.')+'</p></section>'
 popup.hidden=false
}
function checkUsage(force=false){
 const u=usage()
 if(u.total>0&&u.pct>=90){
  let dismissed=false
  try{dismissed=sessionStorage.getItem(dismissKey())==='1'}catch{}
  if(force||!dismissed)showPopup()
 }else if(force)showPopup()
 else if(popup&&!popup.hidden)popup.hidden=true
}
function clearDismissed(){
 try{for(const source of ['account','demo'])for(const n of ['90','100'])sessionStorage.removeItem('msp-billing-dismissed:'+key+':'+source+':'+n)}catch{}
}
function render(){
 if(isPricing){
  methodsMount.innerHTML='<h2>'+t('支付方式','Payment methods')+'</h2><div class="mb-methods" role="group" aria-label="'+t('支付方式','Payment methods')+'">'+methodButtons()+'</div><p class="mb-note">'+t('以上支付方式当前仅供本地展示和模拟，不会真实扣款。','All payment methods are for local display and simulation only. No real payments are made.')+'</p>'
 }
 if(mount){
  const d=read(),u=usage()
  const demo=u.source==='account'?{total:d.total,remaining:d.remaining,pct:d.total?(d.total-d.remaining)/d.total*100:0}:u
  const renew=renewal(d.expiresAt)
  const accExpiry=me?.subscription?.expires_at
  const accountRenew=renewal(accExpiry)
  let html='<div class="mb-row"><h2>'+t('积分与续费','Credits and renewal')+'</h2><span class="mb-tag">'+t('本地演示','Local demo')+'</span></div>'
  if(isAccount&&accExpiry){
   html+='<div class="mb-renewal '+(accountRenew==='active'?'':'mb-alert')+'"><p>'+esc(t('账户套餐：','Account plan: ')+renewalText(accExpiry))+'</p><button type="button" data-mb-account-renew>'+t('手动续费账户套餐','Renew account plan')+'</button></div>'
  }
  if(isAccount&&accExpiry)html+='<p class="mb-note">'+t('浏览器本地演示记录','Demo records in this browser')+'</p>'
  html+='<div class="mb-renewal '+(renew==='soon'||renew==='expired'?'mb-alert':'')+'"><p id="mb-renewal-text">'+esc(renewalText(d.expiresAt))+'</p>'+
   (d.plan?'<button type="button" data-mb-buy="'+esc(d.plan)+'">'+t('手动续费 30 天','Renew for 30 days')+'</button>':'')+'</div>'
  html+='<div class="mb-usage"><p><b>'+t('积分使用情况','Credit usage')+'</b> <span id="mb-usage-text">'+(u.total?esc(t('已用 ','Used ')+num(u.pct)+'% · '+t('剩余 ','Remaining ')+num(u.remaining)+t(' 小时额度',' hours')):t('暂无额度','No balance yet'))+'</span></p>'+
   '<progress max="100" value="'+u.pct+'" aria-label="'+t('积分使用情况','Credit usage')+'"></progress>'+
   '<p class="mb-note">'+t('积分用到 90% 时提醒充值。30 天到期后，未用完的积分保留，不清零。','You will be reminded to recharge when 90% of your credits are used. Unused credits are retained after 30 days.')+'</p></div>'
  if(d.orders.length){
   html+='<details class="mb-orders"><summary>'+t('本地模拟订单','Local simulated orders')+' ('+d.orders.length+')</summary><ul>'+d.orders.map(o=>{
    const m=METHODS.find(x=>x[0]===o.method)
    return '<li>'+esc(name(o.sku))+' · $'+esc(o.usd)+' USD · '+esc(m?t(m[1],m[2]):'')+' · '+esc(o.status==='paid'?t('模拟成功','Simulated success'):t('模拟失败','Simulated failure'))+' · '+esc(day(o.at))+'</li>'
   }).join('')+'</ul></details>'
  }
  html+='<details class="mb-demo"'+(mount.querySelector('.mb-demo')?.open?' open':'')+'><summary>'+t('演示积分提醒与续费提醒','Try credit and renewal reminders')+'</summary><p class="mb-note">'+t('只改变当前浏览器中的演示数据，不影响账户余额。未购买时，演示会使用一份 Plus 示例额度。','Only changes demo data in this browser, not your account balance. If nothing has been purchased, the demo uses a sample Plus balance.')+'</p><div class="mb-actions">'+
   [80,90,100].map(n=>'<button type="button" data-mb-usage="'+n+'">'+t('模拟使用 ','Simulate ')+n+'%</button>').join('')+
   '<button type="button" data-mb-expiry="soon">'+t('模拟即将到期','Simulate upcoming expiry')+'</button><button type="button" data-mb-expiry="expired">'+t('模拟已到期','Simulate expiry')+'</button><button type="button" data-mb-reset>'+t('重置本地演示','Reset local demo')+'</button></div></details>'
  if(storageError)html+='<p role="alert">'+t('浏览器无法保存演示数据，刷新后可能丢失。','This browser cannot save demo data. It may be lost on refresh.')+'</p>'
  mount.innerHTML=html
 }
 // Studios: show an in-page reminder only when renewal is due.
 if(!mount){
  let banner=document.getElementById('mb-studio-renewal')
  const d=read()
  const expiry=d.expiresAt||me?.subscription?.expires_at
  const state=renewal(expiry)
  const due=state==='soon'||state==='expired'
  if(due&&!banner){
   banner=document.createElement('div');banner.id='mb-studio-renewal';banner.className='mb-studio-renewal'
   document.querySelector('main')?.prepend(banner)
  }
  if(banner){
   banner.hidden=!due
   if(due)banner.innerHTML='<span>'+esc(renewalText(expiry))+'</span> <button type="button" data-mb-topup>'+t('手动续费','Renew manually')+'</button>'
  }
 }
}
function renderCheckout(message=''){
 if(!checkout||!selected)return
 const p=PLANS[selected]
 const renewing=p.days&&read().plan===selected
 const m=METHODS.find(x=>x[0]===method)||METHODS[0]
 checkout.innerHTML='<div class="mb-row"><h2 id="mb-checkout-title">'+esc(renewing?t('手动续费 ','Renew ')+name(selected):t('购买 ','Buy ')+name(selected))+'</h2><button type="button" class="mb-close" data-mb-cancel aria-label="'+t('关闭','Close')+'">×</button></div>'+
 '<p class="mb-total">$'+p.usd+' USD <small>'+(p.days?t('/ 30 天','/ 30 days'):t('/ 1 小时加油包','/ 1-hour booster'))+'</small></p>'+
 '<p>'+esc(p.days?t('一次性支付。到期后需手动续费，不会自动扣费。','One-time payment. Renew manually after expiry; no automatic charges.'):t('一次性购买，未用完的积分保留。','One-time purchase. Unused credits are kept.'))+'</p>'+
 '<p class="mb-note">'+t('基准货币为美元。如需其他币种，按结算时的换汇结果处理。当前本地演示按美元记录。','Base currency is USD. Other currencies are converted at checkout. This local demo records USD.')+'</p>'+
 (checkoutDone?'':'<fieldset><legend>'+t('选择支付方式','Choose a payment method')+'</legend><div class="mb-methods">'+methodButtons()+'</div></fieldset>')+
 '<p class="mb-note">'+t('本地模拟支付，不会真实扣款，也不会跳转到支付网站。','Local simulated payment. No real charge and no redirect to a payment site.')+'</p>'+
 '<p class="mb-status" id="mb-checkout-status" role="status">'+esc(message)+'</p>'+
 '<div class="mb-actions">'+(checkoutDone?'<button type="button" class="mb-primary" data-mb-cancel>'+t('完成','Done')+'</button>':'<button type="button" class="mb-primary" data-mb-confirm>'+t('模拟支付 · ','Simulate payment · ')+esc(t(m[1],m[2]))+'</button><button type="button" data-mb-fail>'+t('模拟支付失败','Simulate failure')+'</button>')+'</div>'
}
let ready
async function openCheckout(sku){
 if(!Object.prototype.hasOwnProperty.call(PLANS,sku))return
 await ready
 selected=sku;checkoutDone=false
 if(!checkout){
  checkout=document.createElement('dialog')
  checkout.id='mb-checkout'
  checkout.className='mb-checkout'
  checkout.setAttribute('aria-labelledby','mb-checkout-title')
  document.body.append(checkout)
 }
 renderCheckout()
 if(!checkout.open)checkout.showModal()
}
function pay(success){
 if(checkoutDone||!selected)return
 const sku=selected,p=PLANS[sku],d=read(),now=Date.now()
 if(success){
  // Expiry never clears unused credit. A new usage measure starts from the retained balance.
  d.remaining=Math.max(0,Number(d.remaining)||0)+p.hours
  d.total=d.remaining
  if(p.days){
   const previous=d.expiresAt?Date.parse(d.expiresAt):0
   d.expiresAt=new Date((previous>now?previous:now)+30*DAY).toISOString()
   d.plan=sku
  }
  d.sample=false
 }
 d.orders.unshift({id:crypto.randomUUID(),sku,usd:p.usd,currency:'USD',method,status:success?'paid':'failed',at:new Date(now).toISOString()})
 d.orders=d.orders.slice(0,20)
 save(d)
 if(success){checkoutDone=true;clearDismissed()}
 render()
 checkUsage()
 renderCheckout(success?t('模拟支付成功，额度已加入当前浏览器的演示余额。','Simulated payment successful. Credits were added to the demo balance in this browser.'):t('模拟支付失败，额度和到期时间均未改变。','Simulated payment failed. Your balance and expiry date are unchanged.'))
}
function ensureDemo(d){
 if(!d.total){
  d.plan='plus-30';d.total=PLANS['plus-30'].hours;d.remaining=d.total
  d.expiresAt=new Date(Date.now()+30*DAY).toISOString();d.sample=true
 }
 return d
}
document.addEventListener('click',async e=>{
 const target=e.target.closest('button')
 if(!target)return
 const buy=target.closest('[data-mb-buy]')
 if(buy){e.preventDefault();openCheckout(buy.dataset.mbBuy);return}
 if(target.hasAttribute('data-mb-method')){
  method=target.dataset.mbMethod
  render()
  if(checkout?.open)renderCheckout()
  return
 }
 if(target.hasAttribute('data-mb-confirm')){pay(true);return}
 if(target.hasAttribute('data-mb-fail')){pay(false);return}
 if(target.hasAttribute('data-mb-cancel')){checkout.close();return}
 if(target.hasAttribute('data-mb-close')){closePopup();return}
 if(target.hasAttribute('data-mb-focus')){popup?.querySelector('[data-mb-buy]')?.focus();return}
 if(target.hasAttribute('data-mb-topup')){showPopup();return}
 if(target.hasAttribute('data-mb-account-renew')){
  const map={SUB_2H:'plus-30',SUB_6H:'pro-30',SUB_12H:'max-30'}
  openCheckout(map[me?.subscription?.plan_id]||'plus-30');return
 }
 if(target.hasAttribute('data-mb-usage')||target.hasAttribute('data-mb-expiry')||target.hasAttribute('data-mb-reset')){
  await ready
  if(target.hasAttribute('data-mb-reset')){save(empty());clearDismissed();render();checkUsage();return}
  const d=ensureDemo(read())
  if(target.hasAttribute('data-mb-usage')){
   d.remaining=d.total*(1-Number(target.dataset.mbUsage)/100)
   clearDismissed()
  }else{
   d.expiresAt=new Date(Date.now()+(target.dataset.mbExpiry==='expired'?-60000:DAY)).toISOString()
  }
  save(d);render()
  if(target.hasAttribute('data-mb-usage'))checkUsage()
 }
})

if(isPricing){
 const plans=document.getElementById('plans')
 plans.append(methodsMount)
 mount=document.createElement('section')
 mount.id='msp-billing-status';mount.className='mb-panel'
 const faq=document.getElementById('pricing-faq')
 faq.parentNode.insertBefore(mount,faq)
}else if(isAccount){
 mount=document.createElement('section')
 mount.id='msp-billing-status';mount.className='mb-panel'
 const grid=document.querySelector('#main .acc-grid')
 grid?.after(mount)
}

ready=(async()=>{
 try{
  const r=await fetch('http://127.0.0.1:8797/api/me',{credentials:'include',cache:'no-store',signal:AbortSignal.timeout(4500)})
  if(r.ok){const j=await r.json();if(j.ok){me=j;key='msp-billing-demo-1230:'+j.account_masked+':'+j.created_at}}
 }catch{}
 render();checkUsage()
})()

new MutationObserver(()=>{render();if(popup&&!popup.hidden)showPopup();if(checkout?.open)renderCheckout(document.getElementById('mb-checkout-status')?.textContent||'')}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']})
window.addEventListener('storage',e=>{if(e.key===key){render();checkUsage()}})
setInterval(()=>{
 // Refresh reminders without rebuilding an unrelated checkout.
 if(document.visibilityState==='visible'&&!checkout?.open)render()
},60000)
window.MSPBilling={
 openCheckout,
 usage,
 canUse(){const u=usage();return !(u.total>0&&u.remaining<=0)},
 remind(){showPopup()},
 account(j){
  const next=j&&j.ok?j:null
  const nextKey=next?'msp-billing-demo-1230:'+next.account_masked+':'+next.created_at:'msp-billing-demo-1230:guest'
  if(nextKey!==key){memory=null;if(popup)popup.hidden=true}
  me=next;key=nextKey;render();checkUsage()
 }
}
})();
