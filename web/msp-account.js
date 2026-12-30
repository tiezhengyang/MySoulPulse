
(()=>{
 const $=id=>document.getElementById(id)
 const notice=()=>{try{localStorage.setItem('msp-auth-refresh',crypto.randomUUID())}catch{}}
 const isAccount=location.pathname.endsWith('/account.html'),register=location.pathname.endsWith('/register.html')
 let nav,t
 function message(s,ok=false){
  const e=$('msg');e.textContent=s;e.className='auth-msg '+(ok?'ok':'err')
 }
 function error(){
  if(isAccount)$('main').hidden=true
  message(t('账户服务暂不可用，请稍后重试。','Account service unavailable. Please try again.'))
 }
 async function post(path,body){
  const r=await fetch(nav.service+'/api/'+path,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify(body),signal:AbortSignal.timeout(8000)})
  const data=await r.json()
  if(!r.ok||!data.ok){
   const errors={'该账号已注册':'Account already registered.','验证码错误':'Incorrect code.','验证码已过期':'Code expired.','验证码已使用或不存在（一次有效）':'Request a new code.','账号需为邮箱或 11 位手机号':'Enter an email or an 11-digit phone number.','账号或密码错误':'Incorrect account or password.','密码至少 8 位':'Use at least 8 characters.'}
   message(t(errors[data.err]?data.err:'操作失败，请重试。',errors[data.err]||'Please check your details and try again.'))
   return null
  }
  return data
 }
 function init(){
  nav=window.MSPNav;t=nav.t
  const title=isAccount?t('我的账户','My account'):register?t('注册','Register'):t('登录','Sign in')
  document.title=title+' · MSP'
  document.querySelector('h1').textContent=title
  const footer=document.querySelector('.footer')
  footer.innerHTML=`<a href="${nav.theme==='real'?'intro-real-'+nav.lang()+'.html':t('index.html','intro-virtual-en.html')}">${t('返回首页','Back to home')}</a>`
  if(isAccount){
   document.querySelector('.devbox summary').textContent=t('本地开发测试 · 原有人民币模拟订单','Developer testing · Simulated orders and payments')
   document.querySelector('.devbox .hint').textContent=t('仅供本地模拟，不会发生实际支付。','Local simulation only. No real payments.')
   $('logout').textContent=t('退出登录','Sign out')
   $('logout').onclick=async()=>{
    $('logout').disabled=true
    try{
     const r=await fetch(nav.service+'/api/logout',{method:'POST',credentials:'include'})
     if(!r.ok&&r.status!==401)throw Error()
     notice();location.replace('login.html'+nav.ctx())
    }catch{message(t('退出失败，请重试。','Could not sign out. Please retry.'))}
    finally{$('logout').disabled=false}
   }
   document.querySelectorAll('.acc-card h2').forEach((h,i)=>h.textContent=[t('剩余额度（到期不清零）','Plan balance'),t('永久加油包','Booster balance'),t('账户信息','Account details'),t('订单记录','Orders')][i])
   document.querySelectorAll('.acc-card.full ul:first-of-type li span:first-child').forEach((el,i)=>el.textContent=i?t('注册日期','Joined'):t('登录账号','Account'))
   return
  }
  const labels={account:t('邮箱或手机号','Email or phone'),code:t('验证码','Code'),password:register?t('设置密码（至少 8 位）','Password (8+ characters)'):t('密码','Password'),password2:t('确认密码','Confirm password')}
  document.querySelectorAll('label[for]').forEach(el=>el.textContent=labels[el.htmlFor])
  document.querySelector('.auth-card>.muted').textContent=t('本地测试，请使用虚构资料。','Local testing only. Use fictional details.')
  $('account').placeholder=t('邮箱或 11 位手机号','Email or 11-digit phone number')
  $('send-code').textContent=t('获取邮箱验证码','Get email code')
  const submit=document.querySelector('button[type=submit]')
  submit.textContent=register?t('注册并登录','Register and sign in'):title
  const alt=document.querySelector('.auth-alt')
  alt.textContent=register?t('已有账户？','Have an account? '):t('还没有账户？','New to MSP? ')
  const a=document.createElement('a')
  a.href=nav.loginLink(register?'login':'register');a.textContent=register?t('登录','Sign in'):t('注册','Register')
  alt.append(a)
  let pwd=!register
  if(!register){
   $('tab-pwd').textContent=t('密码登录','Password');$('tab-code').textContent=t('验证码登录','Code')
   function mode(on){
    pwd=on
    accountFields(!pwd)
    for(const key of ['pwd','code']){
     const active=(key==='pwd')===pwd
     $('tab-'+key).classList.toggle('on',active)
     $('tab-'+key).setAttribute('aria-pressed',active)
     $(key+'-box').hidden=!active
     $(key==='pwd'?'password':'code').required=active
    }
    message('')
   }
   $('tab-pwd').onclick=()=>mode(true);$('tab-code').onclick=()=>mode(false);mode(true)
  }
  function accountFields(emailOnly){
   document.querySelector('label[for=account]').textContent=emailOnly?t('邮箱','Email'):t('邮箱或手机号','Email or phone')
   $('account').type=emailOnly?'email':'text'
   $('account').placeholder=emailOnly?'you@example.com':t('邮箱或 11 位手机号','Email or 11-digit phone number')
  }
  function validEmail(){
   if(!register&&pwd)return true
   const value=$('account').value.trim()
   // Use the browser's email validation, which accepts addresses with international domains as entered.
   const probe=document.createElement('input');probe.type='email';probe.value=value
   if(value&&probe.validity.valid&&value.includes('@'))return true
   message(t('请填写邮箱。验证码仅支持邮箱验证，当前不提供短信验证。','Enter an email address. Verification codes use email only; SMS is not available.'))
   return false
  }
  if(register)accountFields(true)
  $('send-code').onclick=async()=>{
   if(!$('account').reportValidity()||!validEmail())return
   $('code-hint').textContent=''
   $('send-code').disabled=true
   try{
    const data=await post('code/send',{account:$('account').value.trim(),purpose:register?'register':'login'})
    if(data){$('code-hint').textContent=t('本地邮箱测试码 ','Local test code ')+data.dev_code+' · '+data.ttl_s+t(' 秒内有效，不发短信或邮件。','s. No message sent.');message('')}
   }catch{error()}finally{$('send-code').disabled=false}
  }
  $('f').onsubmit=async e=>{
   e.preventDefault()
   if(submit.disabled)return
   if(!validEmail())return
   if(register&&$('password').value!==$('password2').value)return message(t('两次输入的密码不一致。','Passwords do not match.'))
   const body={account:$('account').value.trim()}
   if(register||pwd)body.password=$('password').value
   if(!pwd)body.code=$('code').value.trim()
   submit.disabled=true
   try{
    if(await post(register?'register':'login',body)){notice();location.replace(nav.safeNext())}
   }catch{error()}finally{submit.disabled=false}
  }
 }
 function localDay(value){
  if(!value)return ''
  const d=new Date(value)
  if(!Number.isFinite(d.getTime()))return ''
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
 }
 function show(j){
  message('')
  $('main').hidden=false
  $('cross-note').textContent=t('本地测试账户，跨端同步尚未验证。','Local test account. Cross-device sync is unverified.')
  $('acc-masked').textContent=j.account_masked
  $('acc-created').textContent=localDay(j.created_at)
  const s=j.subscription||{},b=j.boost||{},hours=n=>(n||0)+t(' 小时',' h')
  const expiry=localDay(s.expires_at),left=Number(s.remaining_seconds)
  const active=expiry&&!s.expired&&Number.isFinite(left)&&left>0
  const days=Math.ceil(left/86400)
  const validity=left>=86400?days+t(' 天',days===1?' day':' days'):hours(Math.ceil(left/3600))
  $('sub-hours').textContent=hours(Number(s.hours)||0)
  $('sub-expire').textContent=!expiry?t('未订阅','No active plan'):expiry+' · '+(active?t('剩余 ','')+validity+t('',' left'):t('已到期','Expired'))
  $('boost-hours').textContent=hours(b.total_hours)
  function rows(key,data,empty=''){
   const list=$(key);list.replaceChildren()
   if(!data.length&&empty)list.textContent=empty
   for(const pair of data){
    const li=document.createElement('li')
    for(const val of pair){const span=document.createElement('span');span.textContent=val;li.append(span)}
    list.append(li)
   }
  }
  rows('boost-entries',(b.entries||[]).map(e=>[localDay(e.granted_at),'+'+hours(e.hours)]))
  rows('orders',(j.orders||[]).map(o=>[t(o.label,String(o.label).replace('30 天套餐','30-day plan').replace('加油包 · 永久','Booster ·').replace('小时','h'))+' · '+o.amount+' '+o.currency,o.status==='paid'?t('已支付','Paid'):o.status==='pending'?t('待支付','Pending'):t('未完成','Incomplete')]),t('暂无订单','No orders yet'))
 }
 window.MSPAccount={init,show,error}
})()

