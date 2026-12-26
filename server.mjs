import http from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname} from 'node:path'
import {randomUUID,createHash} from 'node:crypto'
import {gateway,build} from './provider.mjs'
const port=Number(process.env.MSP_ROLE_PORT||8906), host='127.0.0.1:'+port, origin='http://'+host
const live=process.env.MSP_ALLOW_BILLING==='approved'&&!!process.env.APIMART
const provider=live?gateway(process.env.APIMART):null
const sessions=new Map()
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.webp':'image/webp'}
const error=status=>{throw {status}}
function cookie(req,key){return (req.headers.cookie||'').split('; ').find(s=>s.startsWith(key+'='))?.slice(key.length+1)||''}
async function account(token){
 if(!token)return false
 const r=await fetch('http://127.0.0.1:8797/api/me',{headers:{Cookie:'msp_session='+token},redirect:'error',signal:AbortSignal.timeout(2000)})
 await r.body?.cancel()
 if(!r.ok)error(401)
 return true
}
const parse=async req=>{
 if(!req.headers['content-type']?.startsWith('application/json'))error(415)
 let size=0,buf=[]
 for await(const part of req){if((size+=part.length)>14500000)error(413);buf.push(part)}
 try{return JSON.parse(Buffer.concat(buf).toString())}catch{error(400)}
}
const site=http.createServer(async(req,res)=>{
 const send=(obj,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(obj))}
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Referrer-Policy','no-referrer')
 res.setHeader('Cross-Origin-Resource-Policy','same-origin')
 res.setHeader('X-Frame-Options','DENY')
 try{
 if(req.headers.host!==host)error(403)
 const path=new URL(req.url,origin).pathname
 if(!path.startsWith('/msp/roles/')){
  const file=path==='/'?'/index.html':path
  if(!['GET','HEAD'].includes(req.method)||!/^\/(?:[a-z0-9-]+\.(?:html|js|css)|assets\/(?:[a-z0-9-]+\/)?[a-z0-9-]+\.(?:png|jpg|mp4|webp))$/.test(file))error(404)
  const data=await readFile(new URL('./web'+file,import.meta.url)).catch(()=>error(404))
  const h={'Content-Type':types[extname(file)],'Accept-Ranges':'bytes'}
  if(file==='/roles.html')h['Content-Security-Policy']="default-src 'self'; img-src 'self' blob: data:; media-src 'self' blob:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; form-action 'none'"
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||'')
  if(range){const start=+range[1],end=Math.min(data.length-1,range[2]?+range[2]:data.length-1);if(start>end)error(416)
    res.writeHead(206,{...h,'Content-Range':'bytes '+start+'-'+end+'/'+data.length,'Content-Length':end-start+1});return res.end(data.subarray(start,end+1))}
  res.writeHead(200,{...h,'Content-Length':data.length});return res.end(data)
 }
 if(req.headers['sec-fetch-site']&&req.headers['sec-fetch-site']!=='same-origin')error(403)
 if(req.method!=='GET'&&req.headers.origin!==origin)error(403)
 const key=path.slice('/msp/roles/'.length),get=req.method==='GET'
 const token=cookie(req,'msp_session'),user=token?createHash('sha256').update(token).digest('hex'):'guest'
 let sid=cookie(req,'msp_desk'),s=sessions.get(sid)
 if(s&&user!==s.user){sessions.delete(sid);s=null}
 if(!s){
  if(!get||key!=='library')error(401)
  if(sessions.size>=60)error(429)
  sid=randomUUID()
  res.setHeader('Set-Cookie','msp_desk='+sid+'; HttpOnly; Path=/msp/roles/; SameSite=Strict')
  s={user,scope:randomUUID(),items:[],jobs:new Map()};sessions.set(sid,s)
 }
 s.at=Date.now()
 if(user!=='guest')await account(token)
 const list=()=>s.items.map(({id,name,form,source,kind})=>({id,name,form,source,kind}))
 if(get&&key==='library')return send({scope:s.scope,items:list(),enabled:live,signed:user!=='guest',jobs:[...s.jobs].map(([id,j])=>({id,state:j.state,kind:j.kind,item:j.item}))})
 if(!get&&req.headers['x-msp-scope']!==s.scope)error(409)
 const [action,id]=key.split('/')
 if(action==='asset'){
  const item=s.items.find(i=>i.id===id);if(!item)error(404)
  if(req.method==='DELETE'){s.items=s.items.filter(i=>i!==item);return send({ok:true})}
  if(!get)error(405)
  res.writeHead(200,{'Content-Type':item.mime,'Content-Length':item.bytes.length});return res.end(item.bytes)
 }
 if(action==='job'&&get){
  const j=s.jobs.get(id);if(!j)error(404)
  if(j.state==='working'&&!j.busy&&Date.now()-j.at>3000){
   j.busy=true;j.at=Date.now()
   try{
    const result=await provider.status(j.kind,j.upstream)
    if(result.state==='ready'){
     j.item=randomUUID();s.items.unshift({...result,id:j.item,name:j.name,form:j.form,kind:j.kind,source:'created'})
    }
    j.state=result.state
   }finally{j.busy=false}
  }
  return send({state:j.state,item:j.item})
 }
 if(req.method!=='POST')error(405)
 if(key==='generate'&&!live)error(403)
 const body=await parse(req)
 const name=String(body.name||'MSP').trim().slice(0,48),form=body.form||{}
 if(JSON.stringify(form).length>6400||s.items.length>=32||s.items.reduce((n,i)=>n+i.bytes.length,0)>96000000)error(413)
 if(key==='save'){
  if(!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(body.photo)||body.photo.length>4800000)error(400)
  const bytes=Buffer.from(body.photo.split(',')[1],'base64')
  if(bytes.length<150||bytes.readUInt16BE(bytes.length-2)!==65497)error(400)
  const item={id:randomUUID(),name,form,source:'local',kind:'image',mime:'image/jpeg',bytes}
  s.items.unshift(item);return send({id:item.id})
 }
 if(key!=='generate')error(404)
 if(user==='guest'||body.confirm!==true)error(403)
 const {kind,prompt,ratio,seconds,images,request}=body
 if(!/^[0-9a-f-]{36}$/.test(request))error(400)
 if(s.jobs.has(request))return send({id:request})
 if(s.jobs.size>=12||[...s.jobs.values()].some(j=>['submitting','working','unknown'].includes(j.state)))error(409)
 let payload;try{payload=build(kind,prompt,ratio,seconds,images)}catch{error(400)}
 const job={name,form,kind,state:'submitting',at:Date.now()}
 s.jobs.set(request,job)
 try{job.upstream=await provider.create(kind,payload,request);job.state='working'}catch{job.state='unknown'}
 return send({id:request})
 }catch(e){if(!res.headersSent)send({error:'unavailable'},e.status||503);else res.end()}
})
setInterval(()=>{for(const [id,s] of sessions)if(s.at<Date.now()-4*3600000)sessions.delete(id)},60000).unref()
site.listen(port,'127.0.0.1',()=>console.log('MSP local '+port))
