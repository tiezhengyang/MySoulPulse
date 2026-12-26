(()=>{
if(document.documentElement.dataset.theme!=='real')return
const el=id=>document.getElementById(id),t=(z,e)=>document.documentElement.lang==='en'?e:z
const key='msp-pick-'+document.documentElement.dataset.theme,rail=el('rail'),ref=el('reference'),msg=el('message')
const shared=!['127.0.0.1','localhost'].includes(location.hostname)
const examples=[[100001, "林清禾", "Lin Qinghe"], [100002, "沈知意", "Shen Zhiyi"], [100003, "顾言辞", "Gu Yanci"], [100004, "苏晚星", "Su Wanxing"], [100006, "云舒瑶", "Yun Shuyao"], [100007, "陆野", "Lu Ye"], [100011, "姜映雪", "Jiang Yingxue"], [100013, "宁采薇", "Ning Caiwei"]].map(([id,z,e])=>({key:'host'+id,name:t(z,e),src:'assets/refs/'+id+'.webp',group:t('网红模板','Host templates'),template:true}))
let scope='',revision=0,request=0,active='',object='',choices=[],local=[],signature='',counter=0
function remember(id){try{if(id)sessionStorage.setItem(key,id);else sessionStorage.removeItem(key)}catch{}}
function stored(){try{return sessionStorage.getItem(key)}catch{return null}}
function release(){if(object)URL.revokeObjectURL(object);object=''}
const suggestion=el('suggested')
const unlocked=()=>rail.dataset.enabled==='true'
let pending=''
function mark(){
 const suggestedKey=pending||stored()
 const last=[...local,...choices,...examples].find(x=>x.key===suggestedKey)
 suggestion.hidden=!!active||!last||shared
 suggestion.disabled=!unlocked()
 suggestion.textContent=last?t('应用「'+last.name+'」','Use '+last.name):''
 suggestion.onclick=()=>{if(last&&unlocked())choose(last)}
 for(const b of rail.querySelectorAll('button')){
  const yes=b.dataset.id===active
  b.setAttribute('aria-pressed',String(yes))
  if(yes){const r=b.parentNode;r.scrollLeft=b.offsetLeft-(r.clientWidth-b.offsetWidth)/2}
 }
}
function clear(forget=true){
 revision++;active='';ref.hidden=el('remove').hidden=true
 ref.removeAttribute('src');ref.dispatchEvent(new Event('msp-clear'));release();if(forget){pending='';remember('')}
 mark()
}
function wipe(forget){
 pending='';clear(forget);local.forEach(a=>URL.revokeObjectURL(a.src));local=[];choices=[];signature='';rail.replaceChildren()
}
async function choose(item){
 if(!unlocked())return
 const token=++revision
 try{
  let src=item.src
  const img=new Image();img.src=src;await img.decode()
  if(token!==revision||!unlocked())return
  let blob
  if(item.template){
   const c=document.createElement('canvas');c.width=c.height=512
   c.getContext('2d').drawImage(img,0,0,img.naturalWidth*.19,img.naturalHeight*.285,0,0,512,512)
   blob=await new Promise(done=>c.toBlob(done))
   if(!blob)throw Error()
  }else if(item.cell!=null){
   const w=img.naturalWidth/3,h=img.naturalHeight/2,c=document.createElement('canvas')
   c.width=Math.round(w-4);c.height=Math.round(h-4)
   c.getContext('2d').drawImage(img,w*(item.cell%3)+2,h*Math.floor(item.cell/3)+2,w-4,h-4,0,0,c.width,c.height)
   blob=await new Promise(resolve=>c.toBlob(resolve,'image/png'))
   if(!blob)throw Error()
  }
  if(token!==revision||!unlocked())return
  if(blob)src=URL.createObjectURL(blob)
  release();if(blob)object=src
  ref.alt=item.name;ref.src=src;ref.hidden=el('remove').hidden=false
  pending=active=item.key;remember(item.local?'':active);mark()
  msg.textContent=item.name;ref.dispatchEvent(new Event('msp-change'))
 }catch{if(token===revision)msg.textContent=t('图片无法打开，请换一张。','Unable to open this image. Try another.')}
}
function paint(){
 rail.replaceChildren()
 const list=[...local,...choices,...examples]
 const groups=new Map()
 for(const item of list){
  const name=item.group||t('网红模板','Host templates')
  if(!groups.has(name)){
   const label=document.createElement('small');label.textContent=name
   const row=document.createElement('div');row.className='thumbs';groups.set(name,row)
   rail.append(label,row)
  }
  const b=document.createElement('button');b.disabled=!unlocked();b.dataset.id=item.key;b.title=item.name;b.setAttribute('aria-label',item.name)
  const img=new Image();img.alt='';img.loading='lazy';img.src=item.src
  if(item.template)img.style.cssText='object-fit:fill;width:526.315%;height:350.88%'
  if(item.cell!=null)img.style.cssText='object-fit:fill;width:300%;height:200%;left:-'+(item.cell%3)*100+'%;top:-'+Math.floor(item.cell/3)*100+'%'
  b.append(img);b.onclick=()=>choose(item);groups.get(name).append(b)
 }
 mark()
}
async function refresh(){
 const seq=++request
 try{
  let data={scope:'preview',items:[]}
  if(!shared){
   const res=await fetch('/msp/roles/library',{cache:'no-store'})
   if(!res.ok)throw Error()
   data=await res.json()
  }
  if(seq!==request)return
  if(scope&&scope!==data.scope)wipe(true)
  scope=data.scope
  const items=data.items.filter(a=>a.kind==='image')
  const sig=JSON.stringify(items.map(j=>j.id))
  if(sig===signature)return
  signature=sig;choices=[]
  const ids=new Set(items.filter(j=>Number(j.form?.grid||j.form?.layout)===6).map(j=>j.id))
  let saved=stored()
  for(const j of items){
   const src='/msp/roles/asset/'+encodeURIComponent(j.id)
   if(ids.has(j.id)){
    for(let i=0;i<6;i++)choices.push({key:j.id+':'+i,name:j.name+' · '+(i+1),src,cell:i,group:j.name})
   }else if(j.form?.output==='portrait'&&ids.has(j.form.parent)){
    if(saved===j.id)saved=j.form.parent+':'+j.form.cell
   }else if(j.form?.output==='portrait'&&!Number(j.form?.grid||j.form?.layout))choices.push({key:j.id,src,name:j.name,group:t('已选形象','Saved looks')})
  }
  paint()
  const list=[...local,...choices,...examples]
  const item=list.find(a=>a.key===(active||saved))
  if(!item&&active)clear()
  if(item&&item.key!==active){pending=item.key;mark()}
  else if(!active&&!item&&saved)clear()
 }catch{if(seq===request){
  // Keep a working live template on a temporary library outage.
  if(active&&unlocked()){msg.textContent=t('仓库暂不可用，保留当前出镜形象。','Library unavailable. Keeping your current look.');return}
  wipe(false);paint();msg.textContent=t('仓库暂不可用，当前仅显示网红模板。','Library unavailable. Showing host templates.')}}
}
rail.addEventListener('msp-camera-off',()=>{if(active)pending=active;clear(false)})
el('remove').onclick=()=>clear()
if(el('file')){
 el('add').onclick=()=>el('file').click()
 el('file').onchange=async e=>{
  const files=Array.from(e.target.files);e.target.value=''
  if(!files.length||!unlocked())return
  if(files.some(f=>!['image/png','image/webp','image/jpeg'].includes(f.type)||f.size>10485760)){
   msg.textContent=t('请选用不超过 10 MB 的 PNG、JPG 或 WebP 图片。','Use PNG, JPEG or WebP up to 10 MB each.');return
  }
  const rows=files.map(f=>({key:'upload'+(++counter),src:URL.createObjectURL(f),name:f.name,group:t('本机图片','Local images'),local:true}))
  local.unshift(...rows);paint();await choose(rows[0])
 }
}
window.addEventListener('focus',refresh)
window.addEventListener('pageshow',e=>{if(e.persisted)refresh()})
window.addEventListener('pagehide',()=>{request++;wipe(false)})
window.addEventListener('storage',e=>{if(e.key==='msp-auth-refresh'){wipe(true);refresh()}})
document.addEventListener('visibilitychange',()=>{if(!document.hidden)refresh()})
refresh()
})()
