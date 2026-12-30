'use strict'
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)]
const params=new URLSearchParams(location.search),real=params.get('from')==='real'
let en=params.get('lang')==='en'
const t=(c,e)=>en?e:c, lang=()=>en?'en':'zh',theme=real?'real':'virtual'
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const icons={library:'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',edit:'M12 3l2.3 6.6L21 12l-6.7 2.4L12 21l-2.4-6.6L3 12l6.6-2.4Z M18 3h4m-2-2v4',cards:'M6 5h13v16H6z M3 16V2h11M9 16q3-5 7 0 M14 10a1.5 1.5 0 1 1-3 0 1.5 1.5 0 1 1 3 0',outfits:'M8 3Q12 9 16 3l6 4-3 5-2-1v10H7V11l-2 1-3-5z',poses:'M14 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M4 8l8 2 8-2m-8 2v5l-5 6m5-6 5 6',faces:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 21q1-6 9-6t9 6',post:'M3 4h18v16H3z M3 17l7-7 5 5 3-3 3 3 M17 8a1 1 0 1 1-2 0 1 1 0 1 1 2 0',video:'M3 6h12v12H3zM15 11l6-4v10l-6-4',globe:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M3 12h18M12 3q-7 9 0 18 7-9 0-18',shuffle:'M3 6h4c4 0 6 12 10 12h4m-3-3 3 3-3 3M3 18h4c1 0 2-1 3-3m4-6q1-3 4-3h3m-3-3 3 3-3 3',plus:'M12 4v16M4 12h16',save:'M4 3h13l3 3v15H4ZM8 3v6h8V3M8 21v-8h8v8',sheet:'M2 5h20v14H2z M9 5v14m6-14v14'}
function icon(n){return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[n]}"/></svg>`}
const cats=['cards','poses','outfits','faces']
const pieces=new Map(wardrobe.map(row=>[row[0],row]))
const outfitPath=id=>'assets/outfits/'+id+'.webp'
const categoryName=row=>row[en?4:3]
const outfitName=row=>row[en?2:1]
const styleCredit=id=>id>=70000?'Shisei · wquguru · CC0':'ギア · @giaaibusi'
const outfitsPerPage=30
const outfitIndex=wardrobe.map(row=>row.join(' ').toLowerCase())
let outfitCategory='',outfitText='',outfitPage=0
function outfitResults(){
 const query=outfitText.toLowerCase().trim().split(/\s+/)
 return wardrobe.filter((r,i)=>(!outfitCategory||r[3]===outfitCategory)&&query.every(w=>outfitIndex[i].includes(w)))
}
function outfitTile(row){
 const id=row[0],key='2-'+id
 return `<article class="tile outfit-tile"><button data-do="view:${key}"><img loading="lazy" decoding="async" src="${outfitPath(id)}" alt=""><small>${esc(categoryName(row))}　/　${esc(row[5])}</small><span class="caption">${esc(outfitName(row))}</span></button></article>`
}
function outfitList(){
 const found=outfitResults()
 const pages=Math.ceil(found.length/outfitsPerPage)
 outfitPage=Math.max(0,Math.min(pages-1,outfitPage))
 const start=outfitPage*outfitsPerPage
 const visible=found.slice(start,start+outfitsPerPage)
 const choices=Array.from({length:pages},(_,i)=>`<option value="${i}" ${i===outfitPage?'selected':''}>${t('第 '+(i+1)+' 页','Page '+(i+1))} / ${pages}</option>`).join('')
 const pager=pages>1?`<div class="outfit-pages">
 <button data-do="outfitPage:${outfitPage-1}" aria-label="${t('上一页','Previous page')}" ${outfitPage===0?'disabled':''}>←</button>
 <select data-outfit-page aria-label="${t('跳转到指定页','Go to page')}">${choices}</select>
 <button data-do="outfitPage:${outfitPage+1}" aria-label="${t('下一页','Next page')}" ${outfitPage===pages-1?'disabled':''}>→</button>
 </div>`:''
 const count=visible.length?(start+1)+'–'+(start+visible.length)+' / '+found.length:'0'
 return `<div class="between"><p class="hint" role="status">${t('匹配','Matches')} · ${count}</p>${pager}<a href="https://ai-pose-gallery.anhao.app/guide" class="hint" target="_blank" rel="noreferrer">${t('来源与使用说明','Sources & terms')} ↗</a></div><div class="grid">${visible.map(outfitTile).join('')}</div>${found.length?pager:t('没有匹配的穿搭，试试其他关键词。','No matches. Try another keyword.')}`
}
function changeOutfitPage(index){
 if(!Number.isInteger(index))return
 outfitPage=index
 const results=$('#outfitResults')
 results.innerHTML=outfitList()
 const select=results.querySelector('[data-outfit-page]')
 select?.focus({preventScroll:true})
 if(results.getBoundingClientRect().top<80)results.scrollIntoView({block:'start'})
}
function outfitGallery(){
 const filters=[...new Map(wardrobe.map(r=>[r[3],r])).values()]
 return `<div class="between"><input id="outfitQuery" type="search" value="${esc(outfitText)}" placeholder="${t('搜索服装、颜色、编号','Search outfits, colors, IDs')}" aria-label="${t('搜索穿搭','Search outfits')}"></div>
 <div class="row outfit-filters">${['',...filters.map(r=>r[3])].map((cat,i)=>btn('filterOutfit:'+i,(i?esc(categoryName(filters[i-1])):t('全部','All'))+' '+(i?wardrobe.filter(r=>r[3]===cat).length:wardrobe.length),cat===outfitCategory?'active':'')).join('')}</div>
 <p class="hint">${t('仅供本机学习与创作参考，禁止打包转售或付费分发原图。','Local study and creative reference only. No resale or paid redistribution.')}　ギア · @giaaibusi　/　Shisei · wquguru</p>
 <section id="outfitResults">${outfitList()}</section>`
}
function seeOutfit(id){
 const row=pieces.get(id)
 dialog(outfitName(row),`<img class="large" src="${outfitPath(id)}" alt="">${outfitAngles(id)}<p class="hint">${esc(categoryName(row))} · ${esc(row[5])} · ${styleCredit(id)}</p><br><div class="row">${btn('use:2-'+id,t('选用穿搭','Use in setup'),'primary')}<a class="hint" href="https://ai-pose-gallery.anhao.app/costumes" rel="noreferrer" target="_blank">${t('查看来源','Source')} ↗</a></div>`)
}

function words(k,i){
 if(refAt(k,i))return refTitle(refAt(k,i))
 if(k===2&&pieces.has(i))return outfitName(pieces.get(i))
 return ''
}

const labels=()=>({edit:t('角色设定','Character setup'),custom:t('自定义','Custom'),cards:t('模板','Templates'),poses:t('姿势','Poses'),outfits:t('穿搭','Outfits'),faces:t('发型','Hairstyles')})
icons.custom='M4 15v5h16v-5M12 16V3m-5 5 5-5 5 5'
let uploads={},f={values:[150006,200366,10001,300001]},page,library={items:[],jobs:[]},pending=false,timer
let personaDesc='',personaRef={},personaCurrent=null
let sheet=null,cell=0,previousPrompt=null,uploadVersion=0
const api='/msp/roles/',asset=id=>api+'asset/'+encodeURIComponent(id)
const slotNames=()=>cats.map(k=>labels()[k])
const slotSource=(i,small=false)=>{
 const id=f.values[i]
 if(i===2&&pieces.has(id))return outfitPath(id)
 return refAt(i,id)?refPath(i,id,small):''
}
const slotName=i=>slotSource(i)?words(i,f.values[i]):''
const missing=()=>[0,1,2,3].filter(i=>!slotSource(i))
const missingText=()=>t('请补选','Still needed · ')+missing().map(i=>slotNames()[i]).join(t('、',', '))
const isGrid=item=>item.kind==='image'&&!!(item.form?.grid||item.source==='created'&&item.form?.layout)
const backLabel=()=>t('返回设定','Back to setup')
function reset(){
 outfitSource=0;refState.forEach(st=>Object.assign(st,{query:'',category:'',facet:'',page:0}))
 poseFrame='';featured=false
 outfitText=outfitCategory='';outfitPage=0
 f.values=[150006,200366,10001,300001];uploads={};uploadVersion++;setSheet(null);previousPrompt=null
 personaDesc='';personaRef={};personaCurrent=null
}
function template(id){
 const r=refAt(0,id)
 return {src:refPath(0,id),name:refTitle(r),id,grid:id===150013?12:id<150000?3:6,kind:'template'}
}
function sheetFromItem(item){
 return {src:asset(item.id),name:item.name,grid:Number(item.form.grid||item.form.layout),kind:item.form.preview?'preview':'saved',custom:item.form.custom,item:item.id}
}
function setSheet(next){sheet=next;cell=0}
function toast(s){const o=$('#toast');o.hidden=false;o.textContent=s;clearTimeout(timer);timer=setTimeout(()=>o.hidden=true,4200)}
const msg=()=>t('暂时无法完成，请检查本机服务或重新登录。','Unavailable. Check the local service or sign in again.')
async function call(key,method='GET',body){
 const r=await fetch(api+key,{method,headers:{'Content-Type':'application/json','X-MSP-Scope':library.scope||''},body:body?JSON.stringify(body):undefined,cache:'no-store'})
 if(!r.ok)throw Error()
 return r.json()
}
async function sync(){
 const old=library.scope,n=await call('library');library=n
 if(old!==n.scope){
  window.MSPNav?.render(n.signed)
  if(old){reset();$('#dialog').close();$('#dialog').replaceChildren();render();throw Error('changed')}
 }
}
const btn=(action,text,cls='')=>`<button data-do="${action}" class="${cls}">${text}</button>`
const link=(hash,text,cls='')=>`<a class="btn ${cls}" href="#${hash}">${text}</a>`
function dialog(heading,body){
 const d=$('#dialog'); d.innerHTML=`<div class="between"><h2>${esc(heading)}</h2>${btn('close','✕','small')}</div>${body}`; if(!d.open)d.showModal()
}
const media=(item,cls='')=>item.kind==='video'?`<video src="${asset(item.id)}" class="${cls}" muted playsinline preload="metadata" tabindex="0"></video>`:`<img src="${asset(item.id)}" class="${cls}" alt="${esc(item.name)}">`

const sixes=()=>library.items.filter(j=>isGrid(j)&&Number(j.form.grid||j.form.layout)===6)
function mine(){
 const cards=sixes()
 const items=cards.map(j=>{
  const name=esc(j.form.custom||j.form.mode==='custom'?t('自定义角色','Custom character'):j.name)
  return `<article class="host-card">
   <button class="host-sheet" data-do="open:${j.id}" aria-label="${t('查看','View ')+name}">
    <img src="${asset(j.id)}" alt="${name}" loading="lazy">
   </button>
   <div class="host-info"><div><strong title="${name}">${name}</strong><small>${j.form.preview?t('6 宫格 · 本地预览','6 views · Preview'):t('6 宫格','6 views')}</small></div>
   <button class="host-download" data-do="downloadGrid:${j.id}" title="${t('下载六宫格','Download grid')}" aria-label="${t('下载六宫格 · ','Download grid · ')+name}">${t('下载','Download')}</button>
   <button class="primary apply" data-do="open:${j.id}">${t('应用','Apply')}</button></div>
  </article>`
 }).join('')
 return `<section class="my-hosts" aria-labelledby="my-title"><div class="between">
 <h2 id="my-title">${t('我的网红','My influencers')}</h2>
 <small>${t('作品仅在本次会话保留。点「下载」保存六宫格，点「应用」可选一格下载。','Saved for this session only. Download the grid or choose Apply to save one view.')}</small></div>
 ${items?`<div class="host-grid">${items}</div>`:`<p class="empty">${icon('sheet')}${t('生成的 6 宫格会显示在这里。','Your six-view grids will appear here.')}</p>`}</section>`
}
function revealLatest(){
 const section=$('.my-hosts')
 if(!section)return
 section.scrollIntoView({block:'start',behavior:'instant'})
 section.querySelector('.apply')?.focus({preventScroll:true})
}
async function keepPreview(local,stale){
 if(!library.scope){setSheet(local);return openSheet()}
 const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(local.src))
 const fingerprint=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')
 if(stale())return
 const found=sixes().find(j=>j.form.fingerprint===fingerprint&&j.form.custom===local.custom)
 if(found)return openItem(found.id)
 try{
  const form={layout:6,grid:6,preview:true,custom:local.custom,fingerprint}
  await call('save','POST',{form,name:local.name,photo:local.src})
  if(stale())return
  await sync()
  if(stale())return
  render();revealLatest()
 }catch{
  if(stale())return
  setSheet(local);openSheet()
  $('#dialog .sheet-head').textContent=t('未能保存到我的网红，请先下载这张预览图。','Preview could not be saved. Download a copy now.')
 }
}

function gallery(){
 if(page==='outfits')return refTabs()+(outfitSource?refGallery(refKind()):outfitGallery())
 return refGallery(cats.indexOf(page))
}
async function imageOf(src){
 const img=new Image();img.src=src;await img.decode();if(img.naturalWidth*img.naturalHeight>38000000||!img.naturalWidth)throw Error()
 return img
}
async function jpeg(src){
 const img=await imageOf(src),c=document.createElement('canvas'),k=Math.min(1600/Math.max(img.naturalWidth,img.naturalHeight),1)
 c.width=Math.round(img.naturalWidth*k);c.height=Math.round(img.naturalHeight*k)
 const ctx=c.getContext('2d');ctx.fillStyle='#eeeaff';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.92)
}

function shell(){
 document.documentElement.lang=en?'en':'zh-CN'
 document.title=labels()[page]+t(' · AI网红仓库',' · AI Influencer Library')+' · MSP'
 window.MSPNav?.render(library.signed)
 $('aside').innerHTML=['edit','custom'].map(key=>`<a href="#${key}" ${key===(page==='custom'?'custom':'edit')?'aria-current="page" class="active"':''}>${icon(key)}${labels()[key]}</a>`).join('')
}
function slots(){
 return slotNames().map((label,k)=>{
  const src=slotSource(k,true),name=slotName(k)
  return `<article class="choice ${src?'':'missing'}">
   <div class="between"><h3>${icon(cats[k])}${label}</h3>${src?`<button class="clear" data-do="clear:${k}" aria-label="${t('移除','Remove ')+label}">×</button>`:''}</div>
   <button class="sample" data-do="pick:${k}" aria-label="${t('选择','Select ')+label}" title="${esc(name)}">${src?`<img src="${src}" alt=""><span>${esc(name)}</span>`:`<b>${icon('plus')}${t('请选择','Choose')}</b>`}</button>
   ${btn('pick:'+k,src?t('更换','Change'):t('选择','Choose'),'small')}
  </article>`
 }).join('')
}
const actionName=()=>t('生成 6 宫格','Create 6 views')
// Persona cards reuse template photos; [z,left,top] crops the front-facing head/bust panel via CSS only.
const personaCards=[
 [150006,'暖光试装官','Warmlight fitting host','试装','Fitting',[4,-16,-195]],
 [150001,'镜前穿搭模特','Mirror outfit model','试装','Fitting',[7,-332,-160]],
 [150007,'带货直播间主持','Livestream sales host','虚拟主持','Virtual host',[4,-16,-195]],
 [150008,'展厅讲解员','Showroom guide','虚拟主持','Virtual host',[4,-18,-195]],
 [150004,'赛博电竞选手','Cyber esports player','电竞','Esports',[8.2,-352,-184]],
 [150009,'竞技场冠军','Arena champion','电竞','Esports',[4,-18,-202]],
 [150012,'校园偶像','Campus idol','动漫','Anime',[4,-14,-180]],
 [150019,'月光剑客','Moonlight swordsman','动漫','Anime',[4.4,-18,-129]]
]
function personaCard(card,i){
 const [id,zh,nameEn,catZh,catEn,pos]=card,name=t(zh,nameEn)
 return `<article class="persona-card${personaCurrent===i?' current':''}">
  <div class="persona-avatar"><img src="${refPath(0,id)}" alt="${esc(name)}" loading="lazy" style="width:${pos[0]*100}%;left:${pos[1]}%;top:${pos[2]}%"><span class="persona-cat">${esc(t(catZh,catEn))}</span>${personaCurrent===i?`<span class="persona-on">${t('当前人设','In use')}</span>`:''}</div>
  <div class="persona-info"><strong>${esc(name)}</strong>
   <div class="row">${btn('personaSimilar:'+i,t('做个类似的','Make similar'))}${btn('personaUse:'+i,t('用作人设','Use persona'),'primary')}</div>
  </div></article>`
}
function personaSection(){
 return `<section class="persona panel" aria-labelledby="persona-title">
  <span class="persona-tag">${t('人设生成器','Persona generator')}</span>
  <h2 id="persona-title">${t('造一个属于你的直播人设','Create a livestream persona of your own')}</h2>
  <p class="persona-desc">${t('用一句话描述角色、上传一张参考图，或从模板出发——一张图，就是你的上场人设。','Describe the character in one sentence, upload a reference photo, or start from a template — one picture is all your next role needs.')}</p>
  <div class="persona-form">
   <input id="personaDesc" value="${esc(personaDesc)}" placeholder="${t('描述你想要的角色，例：赛博朋克风的深夜电台主播…','Describe your host, e.g. a cyberpunk late-night radio DJ…')}" aria-label="${t('角色描述','Character description')}">
   ${btn('personaRef',t('上传参考图','Upload reference'))}${btn('personaMake',t('生成人设','Generate persona'),'primary')}
   <input type="file" hidden data-persona-ref accept="image/png,image/jpeg,image/webp">
  </div>
  <div class="persona-meta">${personaRef.src?`<span class="persona-ref"><img src="${personaRef.src}" alt="${t('参考图缩略图','Reference thumbnail')}">${esc(personaRef.name)}${btn('personaRemove',t('移除','Remove'),'small')}</span>`:''}<small class="hint">${t('本地演示：AI 生成人设开发中，暂未接入，不会产生费用。','Demo only: AI persona generation is in development. Nothing is submitted, nothing is charged.')}</small></div>
  <div class="persona-grid">${personaCards.map(personaCard).join('')}</div>
 </section>`
}
async function personaUpload(files){
 if(files.length!==1)return toast(t('请只选一张参考图。','Choose a single reference image.'))
 const file=files[0]
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error()
  const url=URL.createObjectURL(file)
  try{
   const src=await jpeg(url)
   if(page!=='custom')return
   personaRef={src,name:file.name};render()
  }finally{URL.revokeObjectURL(url)}
 }catch{toast(t('请使用 JPG、PNG 或 WebP 图片，单张不超过 10 MB。','Choose a JPG, PNG or WebP image up to 10 MB.'))}
}
function editor(){
 const custom=page==='custom',absent=missing().length
 const choose=custom?`<label class="pick dropzone" tabindex="0" role="button">
 ${uploads.src?`<img src="${uploads.src}" alt="${t('已选图片','Selected photo')}">`:icon('custom')}
 <strong>${uploads.src?t('更换图片','Replace photo'):t('上传图片','Upload image')}</strong>
 <small>${t('选择一张清晰的单人照，或拖到这里','Select or drop one clear solo portrait')}</small>
 <small>JPG / PNG / WebP · ≤ 10 MB</small>
 <input type="file" hidden accept="image/png,image/jpeg,image/webp"></label>
 ${uploads.src?btn('removePhoto',t('移除图片','Remove photo'),'small'):''}`:
 `<div class="between"><p class="hint">${t('已为你搭配一组，点图片即可更换。','Start with these picks or tap a picture to change it.')}</p>
 ${btn('random',icon('shuffle')+(absent?t('一键补齐','Fill missing'):t('换一组','Shuffle all')),'small')}</div>
 <div class="choices">${slots()}</div>`
 const detail=library.enabled?t('生成同一位主播的 6 个角度。','Generate six views of one host.'):
 custom?t('本地预览用原图裁出 6 种构图，暂不生成新角度。','Local preview uses six crops of your photo. AI is off.'):t('本地预览使用模板原图，AI 换装与姿势合成暂未开启。','Local preview uses the original template. AI styling is off.')
 return `${custom?personaSection():''}<section class="panel mix">${choose}
 <div class="output-row"><span role="status" class="${!custom&&absent?'needed':'hint'}">${!custom&&absent?missingText():detail}</span>
 ${btn('make',icon('sheet')+actionName(),'primary launch')}</div></section>
 ${mine()}`
}
function render(){
 const hash=location.hash.slice(1)
 page=Object.hasOwn(labels(),hash)?hash:'edit'
 if(hash!==page)history.replaceState(null,'','#'+page)
 shell()
 $('#heading').innerHTML=`<h1>${cats.includes(page)?t('选择','Choose '):''}${labels()[page]}</h1>${cats.includes(page)?link('edit',backLabel(),'small'):''}`
 $('#workspace').innerHTML=cats.includes(page)?gallery():editor()
 for(const j of library.jobs.filter(j=>j.state!=='ready')){
 const p=document.createElement('p');p.className='tag';p.textContent=j.state==='unknown'?t('提交结果待核实，请勿重复提交。','Submission unconfirmed. Do not submit again.'):j.state==='failed'?t('生成失败。','Generation failed.'):t('生成处理中…','Generating…');$('#workspace').prepend(p)}
}
function go(hash){$('#dialog').close();if(location.hash==='#'+hash)render();else location.hash=hash}
async function prepare(){
 const custom=page==='custom'
 const identity=custom?t('以第一张照片中的成年人为唯一参考，保留五官、体型、穿搭与发型。','Use the adult in the photo as the sole reference. Match their face, proportions, outfit and hair.'):
 t('同一位成年主播。第一张参考人物身份，第二张参考姿势，第三张左半参考穿搭、右半参考发型。','One adult host. Image 1 defines identity, image 2 the pose, image 3 left the outfit and right the hair.')+slotNames().map((s,k)=>s+' '+slotName(k)).join(' · ')
 const prompt=identity+t(' 严格排成 3 列 × 2 行共 6 个等大画面，每格一人。按顺序展示正面全身、侧面全身、背面全身、正面半身、侧脸特写、正脸特写。面貌、身材、发型、服装保持一致，浅色背景，无文字、无边框、无间隔。',' Exactly 3 columns by 2 rows, 6 equal panels, one person per panel. Front, side and back full length, front waist-up, profile and frontal close-ups. Keep the same face, body, hair and clothing. Light plain background, no text, borders or gaps.')
 const form={layout:6,grid:6,mode:page,values:custom?[]:[...f.values]}
 const name=custom?t('自定义角色','Custom character'):slotName(0)
 const images=custom?[uploads.src]:await Promise.all([jpeg(slotSource(0)),jpeg(slotSource(1)),pack([slotSource(2),slotSource(3)],2)])
 if(images.some(x=>x.length>4500000)||prompt.length>2800)throw Error()
 return {kind:'image',form,name,ratio:'3:2',images,prompt}
}
// Local contact sheets use actual template panels or six crops, never synthetic angles.
async function preview(custom){
 const original=custom?{src:uploads.src,name:t('自定义角色','Custom character')}:template(f.values[0])
 const im=await imageOf(original.src),w=im.naturalWidth,h=im.naturalHeight
 const rects=custom?[{x:0,y:0,w:1,h:1}]:panels(original)
 const c=document.createElement('canvas');c.width=1800;c.height=1200
 const ctx=c.getContext('2d')
 ctx.fillStyle='#f5f6f5';ctx.fillRect(0,0,1800,1200)
 const zooms=[1,1.12,1.26,1.42,1.62,1.85]
 for(let i=0;i<6;i++){
  const r=rects[i%rects.length],zoom=custom?zooms[i]:i<rects.length?1:1.6
  const sw=w*r.w/zoom,sh=h*r.h/zoom,scale=Math.min(600/sw,600/sh)
  const sx=w*r.x+(w*r.w-sw)*.5,sy=h*r.y+(h*r.h-sh)*(custom ? .24 : .06)
  ctx.drawImage(im,sx,sy,sw,sh,(i%3)*600+(600-sw*scale)/2,Math.floor(i/3)*600+(600-sh*scale)/2,sw*scale,sh*scale)
 }
 return {src:c.toDataURL('image/jpeg',.94),name:original.name,kind:'preview',grid:6,custom}
}
async function review(){
 const custom=page==='custom'
 if(custom&&!uploads.src){$('.dropzone').focus();return toast(t('请先上传图片','Upload an image first'))}
 if(!custom&&missing().length){$('.choice.missing .sample').focus();return toast(missingText())}
 const scope=library.scope,at=location.hash,version=uploadVersion
 const stale=()=>scope!==library.scope||at!==location.hash||version!==uploadVersion
 if(!library.enabled){
  const local=await preview(custom)
  if(stale())return
  return keepPreview(local,stale)
 }
 if(!library.signed)return toast(t('请先登录再生成。','Sign in before generating.'))
 const data=await prepare()
 if(stale())return
 previousPrompt={data,scope}
 dialog(actionName(),`<div class="review">${data.images.map(s=>`<img src="${s}" alt="">`).join('')}</div>
 <p>${t('将提交以上参考图用于生成，可能产生费用。请确认你有权使用这些图片。','These references will be submitted for generation. Charges may apply. Confirm usage rights.')}</p><br>${btn('confirm',t('确认生成','Confirm generation'),'primary')}`)
}
async function generate(){
 const intent=previousPrompt;previousPrompt=null
 if(!intent||intent.scope!==library.scope||!library.enabled||!library.signed||!$('#dialog').open)return
 $('#dialog').close()
 await call('generate','POST',{...intent.data,request:crypto.randomUUID(),confirm:true})
 if(intent.scope!==library.scope)return
 await sync();render();poll()
}
async function pack(sources,cols){
 const rows=Math.ceil(sources.length/cols),canvas=document.createElement('canvas')
 canvas.width=cols===3?1800:1600;canvas.height=rows*720
 const ctx=canvas.getContext('2d'),w=canvas.width/cols,h=canvas.height/rows
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 for(const [i,src] of sources.entries()){
  const im=await imageOf(src),ratio=Math.min(w/im.naturalWidth,h/im.naturalHeight)
  const a=im.naturalWidth*ratio,b=im.naturalHeight*ratio
  ctx.drawImage(im,(i%cols)*w+(w-a)/2,Math.floor(i/cols)*h+(h-b)/2,a,b)
 }
 return canvas.toDataURL('image/jpeg',.94)
}
function splitSize(sheet){
 const count=sheet.count||sheet.grid
 const cols=sheet.count?Math.min(count,3):3
 return {count,cols,rows:Math.ceil(count/cols)}
}
// Templates with garments on the right have three full-height poses on the left.
function panels(source){
 const obj=source||sheet
 const {count,cols,rows}=splitSize(obj)
 const width=obj.grid===3&&obj.kind==='template' ? 0.55 : 1
 const split=rows===2&&obj.kind==='template'?({
  150006:.542,150007:.516,150009:.565,150010:.518,150011:.52,
  150014:.60,150015:.527,150016:.615,150017:.562,150018:.566,
  150020:.54,150021:.518,150023:.482,150024:.511
 }[obj.id]||.5):0
 return Array.from({length:count},(_,i)=>{
  const row=Math.floor(i/cols)
  return {x:i%cols*width/cols,y:split?row*split:row/rows,w:width/cols,h:split?(row?1-split:split):1/rows}
 })
}
async function downloadImage(source,view=0){
 const scope=library.scope
 const notice=$('#download-note')
 if(notice)notice.hidden=true
 try{
  let blob
  if(view){
   if(source?.dataset.ready!=='yes')throw Error()
   blob=await new Promise(resolve=>source.toBlob(resolve,'image/png'))
  }else if(source.src.startsWith('data:image/jpeg;base64,')){
   const binary=atob(source.src.split(',')[1])
   blob=new Blob([Uint8Array.from(binary,c=>c.charCodeAt(0))],{type:'image/jpeg'})
  }else{
   const res=await fetch(source.src,{cache:'no-store'})
   if(!res.ok)throw Error()
   blob=await res.blob()
  }
  if(scope!==library.scope||!blob?.size)throw Error()
  const ext={'image/jpeg':'jpg','image/png':'png','image/webp':'webp'}[blob.type]
  if(!ext)throw Error()
  const a=document.createElement('a')
  a.href=URL.createObjectURL(blob)
  a.download='MSP-'+(view?'view-'+view:'grid')+'-'+Date.now()+'.'+ext
  document.body.append(a)
  try{a.click()}finally{a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)}
 }catch{
  const detail=t('下载失败，请刷新页面后重试。','Download failed. Refresh and try again.')
  if(notice?.isConnected&&$('#dialog').open){notice.textContent=detail;notice.hidden=false}
  else toast(detail)
 }
}
function openSheet(){

 if(!sheet)return toast(t('请先选择多视图。','Select a sheet first.'))


 dialog(sheet.kind==='preview'?t('6 宫格 · 本地预览','6 views · Local preview'):t('选一格用于直播','Choose a view for live'),`<p class="hint sheet-head">${sheet.kind!=='preview'?t('点选一格用于直播。','Choose one view for live.'):sheet.custom?t('原图的 6 种裁切，点选一格用于直播。','Six crops of the same photo. Pick one for live.'):t('模板原图，未合成新造型。点选一格用于直播。','Original template without restyling. Pick one view for live.')}</p>
 <div class="sheet-map"><img src="${sheet.src}" alt="${esc(sheet.name)}"><div>${panels().map(({x,y,w,h},i)=>`<button style="position:absolute;left:${x*100}%;top:${y*100}%;width:${w*100}%;height:${h*100}%" aria-label="${t('选择第 '+(i+1)+' 格','Select view '+(i+1))}" aria-pressed="${i===cell}" data-do="cell:${i}"></button>`).join('')}</div></div>
 <div class="cell-actions"><canvas id="crop" aria-label="${t('单格预览','View preview')}"></canvas><div>${btn('live:real',t('用于真人直播','Use in Live'),'primary')}</div></div>

 <div class="row use-grid">${btn('downloadSheet',t('下载宫格图','Download grid'),'small')}<button class="small" disabled data-do="downloadCell">${t('下载选中单格','Download view')}</button>${sheet.item?btn('delete:'+sheet.item,t('删除','Delete'),'danger small'):''}</div><small id="download-note" role="alert" hidden></small>`)
 drawCell().catch(()=>toast(msg()))
}
let drawId=0
async function drawCell(){
 const id=++drawId,c=$('#crop')
 if(!c)return
 const save=$('[data-do="downloadCell"]')
 save.disabled=true
 c.dataset.ready=''
 const img=await imageOf(sheet.src)
 if(id!==drawId||!c.isConnected)return
 const panel=panels()[cell],pad=sheet.count?0:2
 const x=img.naturalWidth*panel.x+pad,y=img.naturalHeight*panel.y+pad
 const w=img.naturalWidth*panel.w-pad*2,h=img.naturalHeight*panel.h-pad*2
 if(w<1||h<1)throw Error()
 c.width=Math.round(w);c.height=Math.round(h)
 c.getContext('2d').drawImage(img,x,y,w,h,0,0,c.width,c.height)
 c.dataset.ready='yes'
 save.disabled=false
}
async function applyCell(which){
 if(which!=='real')return
 const c=$('#crop')
 if(!c||!c.dataset.ready||!library.scope)return
 const scope=library.scope
 const existing=sheet.item&&library.items.find(j=>j.form?.parent===sheet.item&&j.form.output==='portrait'&&j.form.cell===cell)
 if(existing)return route(which,existing.id)
 const data=c.toDataURL('image/jpeg',.95)
 const {id}=await call('save','POST',{name:sheet.name,form:{layout:0,output:'portrait',parent:sheet.item,cell},photo:data})
 if(scope!==library.scope)return
 await sync();route(which,id)
}
function route(which,id){
 const item=library.items.find(x=>x.id===id)
 if(!item||item.kind!=='image'||isGrid(item)||which!=='real')return
 sessionStorage.setItem('msp-pick-'+which,id)
 location.assign('msp-studio-'+which+'.html?lang='+lang())
}

async function upload(files){
 const scope=library.scope,version=++uploadVersion
 if(files.length!==1)return toast(t('请只选一张单人照。','Choose a single portrait.'))
 const file=files[0]
 try{
  if(!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>10485760)throw Error()
  const url=URL.createObjectURL(file)
  try{
   const src=await jpeg(url)
   if(scope!==library.scope||page!=='custom'||version!==uploadVersion)return
   uploads={src};render()
  }finally{URL.revokeObjectURL(url)}
 }catch{toast(t('请使用 JPG、PNG 或 WebP 图片，单张不超过 10 MB。','Choose a JPG, PNG or WebP image up to 10 MB.'))}
}
function openItem(id){
 const item=library.items.find(i=>i.id===id)
 if(!item)return
 if(isGrid(item)){setSheet(sheetFromItem(item));return openSheet()}
 dialog(item.name,media(item,'large')+`<div class="row">${item.kind==='image'?btn('route:real:'+id,t('用于真人直播','Use in Live')):''}<a class="btn" download href="${asset(item.id)}">${t('下载','Download')}</a>${btn('delete:'+id,t('删除','Delete'),'danger')}</div>`)
}
let pollTimer
function poll(){
 clearTimeout(pollTimer)
 const jobs=library.jobs.filter(j=>['submitting','working'].includes(j.state))
 if(!jobs.length)return
 pollTimer=setTimeout(async()=>{
 try{for(const j of jobs)await call('job/'+j.id);await sync();if(!cats.includes(page)&&!$('#dialog').open){
   render()
   const result=library.jobs.find(j=>j.state==='ready'&&jobs.some(old=>old.id===j.id))
   const item=result&&library.items.find(it=>it.id===result.item)
   if(item&&isGrid(item))revealLatest()
  }
  poll()}
 catch{toast(t('进度暂不可用，请稍后刷新查询。','Refresh later to check progress.'))}
 },5000)
}
async function act(command){
 const [a,b,c]=command.split(':'),[k,i]=String(b).split('-').map(Number)
 if(a==='lang'){
  en=!en;params.set('lang',lang());history.replaceState(null,'','?'+params+location.hash);render();return
 }
 if(a==='close')return $('#dialog').close()
 if(a==='filterOutfit'){
  outfitCategory=['',...new Set(wardrobe.map(r=>r[3]))][Number(b)]||''
  outfitPage=0;render();return
 }
 if(a==='outfitPage')return changeOutfitPage(Number(b))
 if(a==='refSource'){outfitSource=Number(b);render();return}
 if(a==='refPage')return updateRefs(Number(b),true)
 if(a==='angle'&&pieces.has(k)&&(c==='front'||historicalViews[b]?.includes(c))){
  $('#dialog .large').src=c==='front'?outfitPath(k):'assets/refs/'+k+'-'+c+'.webp';return
 }
 if((a==='view'||a==='depth')&&refAt(k,i))return seeRef(k,i,a==='depth')
 if(a==='view'&&k===2&&pieces.has(i))return seeOutfit(i)

 if(a==='frame'){poseFrame=b;refState[1].page=0;render();return}
 if(a==='featured'){featured=!featured;refState[1].page=0;render();return}
 if(a==='use'){f.values[k]=i;go('edit');return}
 if(a==='pick'){go(cats[k]);return}
 if(a==='make')return review()
 if(a==='confirm')return generate()
 if(a==='personaRef'){$('[data-persona-ref]')?.click();return}
 if(a==='personaRemove'){personaRef={};render();return}
 if(a==='personaMake'){
  if(!$('#personaDesc')?.value.trim()&&!personaRef.src)return toast(t('先写一句角色描述或上传一张参考图。','Add a description or a reference photo first.'))
  return toast(t('本地演示：AI 生成人设开发中，暂未接入，不会产生费用。','Demo only: AI persona generation is in development. Nothing is submitted, nothing is charged.'))
 }
 if(a==='personaUse'){
  personaCurrent=Number(b)
  render()
  return toast(t(`演示口径：「${personaCards[personaCurrent][1]}」已标记为当前人设，仅保留在本页，不落库、不扣费。`,`Demo: "${personaCards[personaCurrent][2]}" is marked as the current persona in this page only. Nothing is saved or charged.`))
 }
 if(a==='personaSimilar'){
  personaDesc=t(`想要一个类似「${personaCards[Number(b)][1]}」的直播人设：`,`A livestream persona similar to "${personaCards[Number(b)][2]}": `)
  render()
  $('#personaDesc')?.focus()
  return toast(t('已填入示例描述。AI 生成功能开发中，暂未接入。','Example added. AI generation is in development, not connected yet.'))
 }
 if(a==='removePhoto'){uploads={};uploadVersion++;render();return}
 if(a==='clear')f.values[k]=null
 if(a==='cell'){
  cell=k;$$('.sheet-map button').forEach((el,i)=>el.setAttribute('aria-pressed',String(i===cell)))
  return drawCell()
 }
 if(a==='live')return applyCell(b)
 if(a==='downloadGrid'){
  const selected=sixes().find(item=>item.id===b)
  if(selected)return downloadImage(sheetFromItem(selected))
  return toast(msg())
 }
 if(a==='downloadSheet')return downloadImage(sheet)
 if(a==='downloadCell')return downloadImage($('#crop'),cell+1)
 if(a==='open')return openItem(b)
 if(a==='route')return route(b,c)
 if(a==='delete')return dialog(t('删除这件作品？','Delete this creation?'),`<p class="hint">${t('删除后无法恢复。','This cannot be undone.')}</p><br>${btn('remove:'+b,t('确认删除','Delete'),'danger')}`)
 if(a==='remove'){
  await call('asset/'+b,'DELETE')
  if(sheet?.item===b)setSheet(null)
  await sync();render();$('#dialog').close();return
 }
 if(a==='random'){
  const gaps=missing(),indices=gaps.length?gaps:[0,1,2,3]
  for(const n of indices){
   const rows=n===2?wardrobe:n===1?referenceSets[n].filter(poseMatches).filter(r=>picks.has(r[0])):referenceSets[n]
   const pool=rows.filter(r=>r[0]!==f.values[n]&&(n!==0||r[9]==='写实'))
   f.values[n]=pool[Math.floor(Math.random()*pool.length)][0]
  }
 }
 render()
}
document.addEventListener('click',async e=>{
 const b=e.target.closest('[data-do]');if(!b||pending)return
 pending=true
 try{await act(b.dataset.do)}catch{toast(msg())}finally{pending=false}
})

document.addEventListener('input',e=>{
 if(e.target.id==='outfitQuery'){outfitText=e.target.value;outfitPage=0;$('#outfitResults').innerHTML=outfitList()}
 if(e.target.id==='personaDesc')personaDesc=e.target.value
})
document.addEventListener('keydown',e=>{
 if(e.target.matches('label.pick')&&[' ','Enter'].includes(e.key)){e.preventDefault();e.target.querySelector('input').click()}
})
document.addEventListener('change',e=>{
 if(e.target.matches('[data-outfit-page]'))changeOutfitPage(Number(e.target.value))
 if(e.target.matches('[data-persona-ref]')){personaUpload([...e.target.files]);e.target.value='';return}
 if(e.target.files?.length){upload([...e.target.files]);e.target.value=''}
})
for(const type of ['paste','drop','dragover'])document.addEventListener(type,e=>{
 if(page!=='custom')return
 const files=Array.from((e.clipboardData||e.dataTransfer)?.files||[])
 if(type!=='paste'||files.length)e.preventDefault()
 if(files.length)upload(files)
})
function navigate(){
 $('#dialog').close();previousPrompt=null;uploadVersion++
 render();window.scrollTo(0,0)
}
window.addEventListener('hashchange',navigate)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
function checkAccount(){
 if(document.hidden)return
 sync().then(()=>{window.MSPNav?.render(library.signed);if($('.my-hosts')&&!$('#dialog').open)$('.my-hosts').outerHTML=mine()}).catch(e=>{
  if(e.message==='changed'){toast(t('账户已切换。','Account changed.'));return}
  if(library.signed){reset();library={items:[],jobs:[]};$('#dialog').close();$('#dialog').replaceChildren();render()}
  toast(msg())
 })
}
window.addEventListener('storage',e=>{if(e.key==='msp-auth-refresh')checkAccount()})
window.addEventListener('focus',()=>{if(library.scope)checkAccount()})
document.addEventListener('visibilitychange',checkAccount)
sync().then(()=>{navigate();poll()}).catch(()=>{navigate();toast(msg())})


// A saved clip opens without native playback controls, including in the detail dialog.
{
 let playing;
 function pause(){if(playing){playing.pause();playing=null}}
 function play(v){pause();playing=v;v.muted=true;v.play().catch(()=>{if(playing===v)pause()})}
 document.addEventListener('pointerover',e=>{if(e.pointerType==='mouse'&&e.target.matches('video'))play(e.target)})
 document.addEventListener('pointerout',e=>{if(e.pointerType==='mouse'&&e.target===playing)pause()})
 function toggle(e){if(e.target.matches('video')){e.preventDefault();e.target.paused?play(e.target):pause()}}
 document.addEventListener('click',toggle)
 document.addEventListener('keydown',e=>{if(e.key==='Escape')pause();else if(['Enter',' '].includes(e.key))toggle(e)})
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
 window.addEventListener('pagehide',pause)
 $('#dialog').addEventListener('close',()=>{pause();previousPrompt=null;if(!$('#dialog').open)$('#dialog').replaceChildren()})
}
