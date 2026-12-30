import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {build,gateway} from './provider.mjs'
const host='http://127.0.0.1:8906'
const jpg=await readFile('./web/assets/msp-scenes/streaming.jpg')
const photo='data:image/jpeg;base64,'+jpg.toString('base64')
for(const kind of ['image','video']){
 const video=kind==='video', body=build(kind,'MSP preview','9:16',30,[photo])
 assert.equal(body.image_urls[0],photo)
 if(video){assert.equal(body.duration,30);assert.equal(body.generate_audio,false)}
 let requests=0
 const mock=gateway('test-only',async (url,o)=>{
  const u=new URL(url)
  assert.equal(o.redirect,'error');requests++
  if(u.hostname==='upload.apimart.ai'){
   assert.ok(!o.headers?.Authorization)
   return new Response(video?'fixture':jpg,{headers:{'content-type':video?'video/mp4':'image/jpeg'}})
  }
  assert.equal(u.hostname,'api.apimart.ai')
  assert.equal(o.headers.Authorization,'Bearer test-only')
  if(u.pathname==='/v1/'+kind+'s/generations'){
   assert.deepEqual(JSON.parse(o.body),body)
   return Response.json({data:[{task_id:'task_example'}]})
  }
  assert.equal(u.pathname,'/v1/tasks/task_example')
  return Response.json({data:{status:'completed',result:{[kind+'s']:[{url:['https://upload.apimart.ai/result']}]}}})
 })
 const task=await mock.create(kind,body,'test')
 const result=await mock.status(kind,task)
 assert.equal(requests,3);assert.equal(result.state,'ready')
 assert.ok(!('url' in result));console.log('Offline adapter pass',kind)
}
for(const sec of [0,3,31,6.5])assert.throws(()=>build('video','Test','9:16',sec,[photo]))
const bad=gateway('test-only',async ()=>Response.json({data:{status:'completed',result:{images:[{url:['http://127.0.0.1/']}]}}}))
await assert.rejects(()=>bad.status('image','test'))
for(const path of ['/server.mjs','/provider.mjs','/.env','/api/health','/integrate.py','/preview.log'])assert.equal((await fetch(host+path)).status,404)
const base=host+'/msp/roles/'
async function session(){
 const r=await fetch(base+'library'),cookie=r.headers.get('set-cookie').split(';')[0]
 const library=await r.json();assert.equal(library.enabled,false)
 return {cookie,origin:host,'content-type':'application/json','x-msp-scope':library.scope}
}
const a=await session(),b=await session()
const post=(key,headers,body={})=>fetch(base+key,{headers,method:'POST',body:JSON.stringify(body)})
assert.equal((await post('generate',a)).status,403)
assert.equal((await post('save',{...a,origin:'https://invalid.example'})).status,403)
assert.equal((await post('save',{...a,'x-msp-scope':'wrong'})).status,409)
assert.equal((await post('save',a,{photo:'wrong'})).status,400)
const item=await (await post('save',a,{photo,name:'Local test'})).json()
assert.ok(item.id)
const path=base+'asset/'+item.id
assert.equal((await fetch(path,{headers:b})).status,404)
assert.deepEqual(Buffer.from(await (await fetch(path,{headers:a})).arrayBuffer()),jpg)
assert.equal((await fetch(path,{headers:a,method:'DELETE'})).status,200)
assert.equal((await fetch(path,{headers:a})).status,404)
console.log('Local access, billing guard, file isolation and deletion pass')
for (const file of ['index','intro-real-zh','intro-real-en','intro-virtual-en','roles','login','account','register','pricing','msp-studio-real','msp-studio-virtual']) {
 const source=await (await fetch(host+'/'+file+'.html')).text()
 assert.ok(source.includes('<html'),file)
 const names=[...source.matchAll(/(?:href|src)="([a-z0-9-]+\.(?:js|css))"/g)].map(x=>x[1])
 for(const name of names)assert.equal((await fetch(host+'/'+name,{method:'HEAD'})).status,200,name)
 if(file==='index'||file.startsWith('intro-')){
   const label=file.endsWith('-en')?'en':'zh'
   assert.ok(source.includes('roles.html?lang='+label+'&amp;from='+(file.includes('real')?'real':'virtual')+'#edit'),file)
   const theme=file.includes('real')?'real':'virtual'
   const pricingLinks=[...source.matchAll(/<a\b[^>]*\bhref="(pricing\.html[^"]*)"/g)].map(m=>m[1])
   const expect='pricing.html?theme='+theme+'&amp;lang='+label
   assert.deepEqual(pricingLinks,[expect,expect],file+' plan and footer links')
   if(theme==='virtual'){
     assert.ok(source.includes('virtual-showcase.js'),file+' missing video gallery')
     const slots=[...source.matchAll(/data-src="assets\/virtual-preview\/(hero|[0-9]{2})\.mp4"/g)].map(m=>m[1])
     assert.deepEqual(slots,['hero',...Array.from({length:10},(_,i)=>String(i+1).padStart(2,'0'))],file)
     if(label==='zh')for(const slot of slots)for(const ext of ['mp4','jpg']){
       const response=await fetch(host+'/assets/virtual-preview/'+slot+'.'+ext,{method:'HEAD'})
       assert.equal(response.status,200,slot+'.'+ext)
     }
   }
 }
}
for(const file of ['roles.html','role-picker.js','roles.css','roles.js','looks.js']) {
 const source=await (await fetch(host+'/'+file)).text()
 assert.doesNotMatch(source,/apimart|gemini-2|nano banana|muse-video|authorization:|api_key|api-key|bearer /i)
}
console.log('Static dependencies, editor links, language and provider isolation pass')
