'use strict'
const refMaps=referenceSets.map(rows=>new Map(rows.map(row=>[row[0],row])))
const refState=Array.from({length:5},()=>({query:'',category:'',facet:'',page:0}))
let outfitSource=0
const refAt=(k,id)=>refMaps[k]?.get(id)
function refPath(k,id,small=false){
 const localExt=k===0 && refAt(k,id)?.[11]
 const ext=small?(k===1?'jpg':'webp'):localExt||(k===1?'png':k===2?'jpg':'webp')
 return 'assets/refs/'+(small?'t':'')+id+'.'+ext
}
const refTitle=(r)=>r[en?2:1]||r[1]
const refKind=()=>page==='outfits'&&outfitSource===2?4:cats.indexOf(page)
const refRows=k=>k===4?outsideStyles:referenceSets[k]
const refSource=k=>k===4?'https://ai-costume-anime-gallery.pages.dev/':k===2?'https://github.com/taki-ttt/charadb/blob/main/LICENSE':'https://github.com/anhao/ai-pose-gallery-zh#readme'
function refTabs(){
 return '<div class="row ref-tabs">'+[t('写实与历史','Realistic & period')+' · '+wardrobe.length,t('动漫','Anime')+' · '+referenceSets[2].length,t('站外穿搭','External outfits')+' · '+outsideStyles.length].map((s,i)=>btn('refSource:'+i,s,i===outfitSource?'active':'')).join('')+'</div>'
}
function thumb(k,id){
 const image='<img loading="lazy" decoding="async" src="'+refPath(k,id,true)+'" alt="">'
 if(k!==0||id<150006||id===150019||id===150011)return image
 // Show both rows of a tall contact sheet without cutting off the top faces.
 const split=panels(template(id))[3].y*100
 return '<span class="portrait-sheet" style="--split:'+split+'%">'+image+image+'</span>'
}
function refTile(k,r){
 if(k===4)return '<a class="ref-link" href="https://ai-costume-anime-gallery.pages.dev/img/'+encodeURIComponent(r[0])+'.webp" target="_blank" rel="noreferrer"><small>'+esc(categoryName(r))+' ↗</small><strong>'+esc(refTitle(r))+'</strong></a>'
 const id=k+'-'+r[0]
 return '<article class="tile outfit-tile ref-'+k+'" data-title="'+esc(r.join(' ').toLowerCase())+'"><button data-do="view:'+id+'">'+thumb(k,r[0])+'<small>'+esc([k===1?frameName(frameOf(r)):'',k===1&&picks.has(r[0])?t('优秀','Featured'):'',categoryName(r),k===0?r[en?10:9]:r[en?8:7]].filter(Boolean).join(' · '))+'</small><span class="caption">'+esc(refTitle(r))+'</span></button></article>'
}
function refResults(k){
 const st=refState[k],query=st.query.trim().toLowerCase().split(/\s+/),idx=k===0?9:7
 const rows=refRows(k).filter(r=>(k!==1||poseMatches(r))&&(!st.category||r[3]===st.category)&&(!st.facet||r[idx]===st.facet)&&query.every(q=>!q||r.join(' ').toLowerCase().includes(q)))
 const pages=Math.ceil(rows.length/30)
 st.page=Math.max(0,Math.min(st.page,pages-1))
 const start=st.page*30,visible=rows.slice(start,start+30)
 const pager=pages<=1?'':'<div class="outfit-pages"><button data-do="refPage:'+(st.page-1)+'" aria-label="'+t('上一页','Previous page')+'" '+(!st.page?'disabled':'')+'>←</button><select data-ref-page aria-label="'+t('跳页','Page')+'">'+Array.from({length:pages},(_,i)=>'<option value="'+i+'" '+(i===st.page?'selected':'')+'>'+(i+1)+' / '+pages+'</option>').join('')+'</select><button data-do="refPage:'+(st.page+1)+'" aria-label="'+t('下一页','Next page')+'" '+(st.page===pages-1?'disabled':'')+'>→</button></div>'
 return '<div class="between"><span class="hint" role="status">'+(rows.length?(start+1)+'–'+(start+visible.length)+' / '+rows.length:t('没有匹配的参考，试试其他关键词。','No matches. Try another search.'))+'</span>'+pager+'<a class="hint" target="_blank" rel="noreferrer" href="'+refSource(k)+'">'+(k===0?t('公共图库来源与说明','Public gallery credits'):t('来源与使用说明','Sources & terms'))+' ↗</a></div><div class="grid ref-grid-'+k+'">'+visible.map(r=>refTile(k,r)).join('')+'</div>'+pager
}
function refGallery(k){
 const st=refState[k],rows=refRows(k)
 function filterBy(key,idx,label){
  const list=new Map(rows.map(r=>[r[idx],r[en?idx+1:idx]]))
  return '<select aria-label="'+label+'" data-ref-filter="'+key+'"><option value="">'+label+'</option>'+[...list].map(([a,b])=>'<option value="'+esc(a)+'" '+(st[key]===a?'selected':'')+'>'+esc(b||a)+'</option>').join('')+'</select>'
 }
 const facet=k===0?filterBy('facet',9,t('全部画风','All styles')):k===1?filterBy('facet',7,t('全部角度','All angles')):k===3?filterBy('facet',7,t('全部分区','All collections')):''
 const notice=k===0?t('精选造型和网红带货来自本地素材。所有图片仅供本机创作参考。','Lookbook and UGC creators are local assets. All images are for local reference only.'):k===4?t('站外参考，点击单件在来源站查看。','External references. Select an item to open the original site.'):k===2?t('仅用于虚构成年角色参考，原图不对外分发。','Reference for fictional adults only. Do not redistribute originals.'):t('仅供本机学习与创作参考。','Local study and creative reference only.')
 return '<div class="between"><div class="row ref-search"><input type="search" id="refQuery" value="'+esc(st.query)+'" placeholder="'+t('搜索名称或关键词','Search references')+'" aria-label="'+t('搜索参考','Search references')+'">'+filterBy('category',3,t('全部分类','All categories'))+facet+'</div>'+(k===1?poseBar():'')+'</div><p class="hint ref-notice">'+notice+'</p><section id="refResults">'+refResults(k)+'</section>'
}
function updateRefs(n,scroll=false){
 const k=refKind(),box=$('#refResults')
 if(!box||!Number.isInteger(n))return
 refState[k].page=n;box.innerHTML=refResults(k)
 if(scroll&&box.getBoundingClientRect().top<90)box.scrollIntoView({block:'start'})
}
document.addEventListener('input',e=>{
 if(e.target.id==='refQuery'){refState[refKind()].query=e.target.value;updateRefs(0)}
})
document.addEventListener('change',e=>{
 const key=e.target.dataset.refFilter
 if(key==='facet'||key==='category'){refState[refKind()][key]=e.target.value;updateRefs(0)}
 if(e.target.matches('[data-ref-page]'))updateRefs(Number(e.target.value),true)
})
function seeRef(k,id,depth=false){
 const r=refAt(k,id),key=k+'-'+id
 const label=[categoryName(r),r[en?8:7],r[en?10:9]].filter(Boolean).join(' · ')
 const src=depth?'assets/refs/d'+id+'.webp':refPath(k,id)
 dialog(refTitle(r),'<img class="large" src="'+src+'" alt=""><p class="hint ref-notice">'+esc(label)+'</p><div class="row">'+(btn('use:'+key,t('选用','Use ')+slotNames()[k],'primary'))+(k===1?btn((depth?'view:':'depth:')+key,depth?t('查看姿势','View pose'):t('查看深度图','Depth map')):'')+'</div>')
}
function outfitAngles(id){
 const angles=historicalViews[id]
 if(!angles)return ''
 const labels={front:t('正面','Front'),diag:t('斜侧','Diagonal'),side:t('侧面','Side'),back:t('背面','Back')}
 return '<div class="row ref-notice">'+['front',...angles].map(a=>btn('angle:'+id+':'+a,labels[a]||esc(a),'small')).join('')+'</div>'
}


let poseFrame='',featured=false
// MSP editorial picks for a live host. These are not source ratings.
const picks=new Set([200071,200076,200081,200086,200096,200131,200136,200351,200366,200371,200376,200381,200396,200401,200426,200441,200456,200466,200471,200496])
const frameOf=r=>r[6].startsWith('全身')?'full':'half'
const frameName=k=>k==='full'?t('全身','Full body'):t('半身','Half body')
const poseMatches=r=>(!poseFrame||frameOf(r)===poseFrame)&&(!featured||picks.has(r[0]))
function poseBar(){
 const tag=(action,name,active)=>`<button class="small ${active?'active':''}" aria-pressed="${active}" data-do="${action}">${name}</button>`
 return `<div class="row frames">${['','half','full'].map(k=>tag('frame:'+k,k?frameName(k):t('不限景别','All framing'),k===poseFrame)).join('')}${tag('featured',t('优秀','Featured'),featured)}</div>`
}
