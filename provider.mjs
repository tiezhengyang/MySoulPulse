// Private module. Never served by the web root.
export function build(kind,prompt,ratio,seconds,images){
 const video=kind==='video'
 if(!['image','video'].includes(kind)||!prompt?.trim()||prompt.length>2800||!(video?['1:1','16:9','9:16']:['1:1','4:5','3:2','4:3','16:9','9:16']).includes(ratio))throw Error()
 if(video&&(!Number.isInteger(seconds)||seconds<4||seconds>30||images.length!==1))throw Error()
 if(images.length>3||images.some(i=>!/^data:image\/jpeg;base64,\/9j\/[a-zA-Z0-9+/=]+$/.test(i)||i.length>4500000))throw Error()
 const common={prompt,...(images.length?{image_urls:images}:{})}
 return video?{...common,model:'muse-video-2-ext',aspect_ratio:ratio,duration:seconds,resolution:'720p',generate_audio:false,nsfw_check:true}:{...common,model:'gemini-2.5-flash-image-preview',size:ratio,n:1}
}
export function gateway(token,transport=fetch){
 const call=async (route,opts={})=>{
  const r=await transport('https://api.apimart.ai/v1/'+route,{...opts,redirect:'error',signal:AbortSignal.timeout(40000),headers:{Authorization:'Bearer '+token,'Content-Type':'application/json',...opts.headers}})
  if(!r.ok)throw Error()
  return (await r.json()).data
 }
 return {
  async create(kind,body,key){
   const data=await call(kind+'s/generations',{method:'POST',headers:{'Idempotency-Key':key},body:JSON.stringify(body)})
   const id=data?.[0]?.task_id
   if(!/^[a-zA-Z0-9_-]{5,150}$/.test(id||''))throw Error()
   return id
  },
  async status(kind,id){
   const data=await call('tasks/'+encodeURIComponent(id))
   if(['failed','cancelled','canceled','expired'].includes(data.status))return {state:'failed'}
   if(data.status!=='completed')return {state:'working'}
   const link=new URL(data.result[kind+'s'][0].url[0])
   if(link.protocol!=='https:'||link.port||link.username||link.password||!link.hostname.endsWith('.apimart.ai'))throw Error()
   const res=await transport(link,{redirect:'error',signal:AbortSignal.timeout(60000)})
   const mime=res.headers.get('content-type')?.split(';')[0]
   const limit=kind==='image'?10485760:67108864
   if(!res.ok||!(kind==='image'?['image/png','image/jpeg','image/webp']:['video/mp4']).includes(mime)||Number(res.headers.get('content-length'))>limit)throw Error()
   let length=0;const chunks=[]
   for await(const data of res.body){length+=data.length;if(length>limit)throw Error();chunks.push(data)}
   if(!length)throw Error()
   return {state:'ready',mime,bytes:Buffer.concat(chunks)}
  }
 }
}
