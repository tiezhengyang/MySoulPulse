// Local, video-only face retargeting. No network services or camera storage.
import {FaceLandmarker as Face} from './msp-vision.js'
import binary from './msp-binary.js'
import model from './msp-mesh.js'
const bytes=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0))
const edges=Face.FACE_LANDMARKS_TESSELATION
// Complete both open eye contours so template pupils move with the eyelids.
const indexes=edges.map(e=>e.start)
for(const [upper,lower] of [
 [[33,246,161,160,159,158,157,173,133],[33,7,163,144,145,153,154,155,133]],
 [[263,466,388,387,386,385,384,398,362],[263,249,390,373,374,380,381,382,362]]
]){
 for(let i=0;i<8;i++){
  if(i)indexes.push(upper[i],lower[i],upper[i+1])
  if(i<7)indexes.push(upper[i+1],lower[i],lower[i+1])
 }
}
const triangles=new Uint16Array(indexes)
const rim=new Set(Face.FACE_LANDMARKS_FACE_OVAL.flatMap(e=>[e.start,e.end]))
const border=new Set(edges.filter(e=>rim.has(e.start)).map(e=>e.end))
function shader(gl,kind,text){
 const obj=gl.createShader(kind)
 gl.shaderSource(obj,text);gl.compileShader(obj)
 if(!gl.getShaderParameter(obj,gl.COMPILE_STATUS))throw Error('shader')
 return obj
}
function renderer(){
 const layer=document.createElement('canvas')
 const gl=layer.getContext('webgl',{alpha:true,premultipliedAlpha:false,antialias:true})
 if(!gl)throw Error('graphics')
 const program=gl.createProgram()
 gl.attachShader(program,shader(gl,gl.VERTEX_SHADER,`
 attribute vec3 pt;attribute vec3 uv;
 varying vec3 v;
 void main(){gl_Position=vec4(pt.x*2.-1.,1.-2.*pt.y,pt.z,1.);v=uv;}`))
 gl.attachShader(program,shader(gl,gl.FRAGMENT_SHADER,`
 precision mediump float;
 uniform sampler2D face;
 varying vec3 v;
 void main(){gl_FragColor=vec4(texture2D(face,v.xy).rgb,smoothstep(.0,1.,v.z));}`))
 gl.linkProgram(program)
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error('link')
 gl.useProgram(program)
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer())
 gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,triangles,gl.STATIC_DRAW)
 function attr(name){
  const buf=gl.createBuffer(),loc=gl.getAttribLocation(program,name)
  gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0)
  return data=>{gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,data,gl.DYNAMIC_DRAW)}
 }
 const setUV=attr('uv'),setPos=attr('pt'),pos=new Float32Array(468*3)
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture())
 for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR)
 gl.enable(gl.DEPTH_TEST)
 return {
  use(image,landmarks){
   setUV(new Float32Array(landmarks.slice(0,468).flatMap(({x,y},i)=>[x,y,rim.has(i)?0:border.has(i) ? .62 : 1])))
   gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image)
  },
  draw(ctx,input,points){
   const {width:w,height:h}=input
   if(gl.isContextLost())throw Error('lost')
   if(layer.width!==w||layer.height!==h){layer.width=w;layer.height=h;gl.viewport(0,0,w,h)}
   for(let i=0;i<468;i++){
    const p=points[i];pos[i*3]=p.x;pos[i*3+1]=p.y;pos[i*3+2]=p.z
   }
   setPos(pos)
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
   gl.drawElements(gl.TRIANGLES,triangles.length,gl.UNSIGNED_SHORT,0)
   if(gl.getError()!==gl.NO_ERROR)throw Error('draw')
   ctx.drawImage(input,0,0)
   ctx.drawImage(layer,0,0)
  }
 }
}
// Bind the camera's 3D landmarks to the portrait. The face oval anchors the
// mesh to the hairline. The neck is the pivot for head tilt.
function puppet(canvas,source,live,base,width,height){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height
 const sw=source.width,sh=source.height
 const delta=(f,i,j,x,y)=>Math.atan2((f[j].y-f[i].y)*y,(f[j].x-f[i].x)*x)
 const theta=delta(live,33,263,width,height)
 const roll=Math.max(-.32,Math.min(.32,theta*.64))
 const cw=(live[454].x-live[234].x)*width,ch=(live[152].y-live[10].y)*height
 const bw=(base[454].x-base[234].x)*sw,bh=(base[152].y-base[10].y)*sh
 const nx=(base[454].x+base[234].x)*sw*.5,ny=(base[10].y+base[152].y)*sh*.5
 const cx=(live[454].x+live[234].x)*width*.5,cy=(live[10].y+live[152].y)*height*.5
 const l=Math.cos(theta),m=Math.sin(theta)
 const scale=Math.min(w/bw*.48,h/bh*.39)
 const ox=w*.5+Math.max(-.14,Math.min(.14,(cx/width-.5)*.62))*w
 const oy=h*.37+Math.max(-.065,Math.min(.065,(cy/height-.42)*.25))*h
 const d=bh*.58
 const head=live.slice(0,468).map((p,i)=>{
  const dx=p.x*width-cx,dy=p.y*height-cy
  const k=rim.has(i)?0:border.has(i) ? .19 : .80
  const x=(base[i].x*sw-nx)*(1-k)+(dx*l+dy*m)*bw/Math.max(1,cw)*k
  const y=(base[i].y*sh-ny)*(1-k)+(dy*l-dx*m)*bh/Math.max(1,ch)*k
  const a=roll
  return {x:(ox+scale*(x*Math.cos(a)-(y-d)*Math.sin(a)))/w,
   y:(oy+scale*(d+x*Math.sin(a)+(y-d)*Math.cos(a)))/h,z:p.z}
 })
 // Fill the widescreen margins with a soft backdrop sampled from the portrait.
 g.drawImage(source.backdrop,0,0,w,h)
 g.save()
 g.translate(ox,oy+d*scale);g.rotate(roll);g.scale(scale,scale);g.translate(-nx,-ny-d)
 g.drawImage(source,0,0)
 g.restore()
 if(live[14].y-live[13].y>.006){
  g.beginPath()
  for(const i of [78,191,80,81,82,13,312,311,310,415,308,324,318,402,317,14,87,178,88,95])g.lineTo(head[i].x*w,head[i].y*h)
  g.closePath();g.fillStyle='#512b32';g.fill()
 }
 return head
}

export async function create(){
 const wasmBinaryPath=URL.createObjectURL(new Blob([bytes(binary)],{type:'application/wasm'}))
 let tracker,photo
 try{
  const files={wasmLoaderPath:'msp-runtime.js',wasmBinaryPath}
  const options={baseOptions:{modelAssetBuffer:bytes(model)},numFaces:2}
  photo=await Face.createFromOptions(files,{...options,runningMode:'IMAGE'})
  tracker=await Face.createFromOptions(files,{...options,baseOptions:{modelAssetBuffer:bytes(model)},runningMode:'VIDEO'})
 }finally{URL.revokeObjectURL(wasmBinaryPath)}
 const gpu=renderer(),snap=document.createElement('canvas'),ctx=snap.getContext('2d',{alpha:false})
 const portrait=document.createElement('canvas')
 let source,neutral
 function prepare(img){
  const w=img.naturalWidth,h=img.naturalHeight
  // Tall saved cells may have a small face at the top.
  for(const size of [h,...(h>w*1.5?[w,w*.64]:[h*.56,h*.32])]){
   const crop=document.createElement('canvas'),cw=Math.min(w,size*1.15),r=Math.min(3,768/Math.max(cw,size))
   crop.width=cw*r;crop.height=size*r
   crop.getContext('2d').drawImage(img,(w-cw)/2,0,cw,size,0,0,crop.width,crop.height)
   const faces=photo.detect(crop).faceLandmarks
   if(faces.length>1)return false
   const f=faces[0]
   if(!f)continue
   const faceWidth=Math.abs(f[234].x-f[454].x)
   if(faceWidth<.09||Math.abs(f[1].x-(f[234].x+f[454].x)/2)>faceWidth*.31)continue
   source=crop;neutral=f
   const bg=crop.backdrop=document.createElement('canvas');bg.width=bg.height=64
   const bgctx=bg.getContext('2d')
   bgctx.filter='blur(10px)';bgctx.drawImage(crop,-18,-18,100,100)
   gpu.use(crop,f);return true
  }
  return false
 }
 function render(video,out,avatar){
  const w=video.videoWidth,h=video.videoHeight
  if(!w||!h)return false
  const r=Math.min(1,1280/Math.max(w,h)),width=Math.round(w*r),height=Math.round(h*r)
  if(snap.width!==width||snap.height!==height){snap.width=width;snap.height=height}
  ctx.drawImage(video,0,0,width,height)
  const faces=tracker.detectForVideo(snap,performance.now()).faceLandmarks
  if(faces.length!==1)return false
  const f=faces[0],span=f[454].x-f[234].x
  if(span<.065||Math.abs(f[1].x-(f[454].x+f[234].x)/2)>span*.39)return false
  const ow=avatar?540:width,oh=avatar?800:height
  if(out.width!==ow||out.height!==oh){out.width=ow;out.height=oh}
  if(avatar){
   if(portrait.width!==ow||portrait.height!==oh){portrait.width=ow;portrait.height=oh}
   const target=puppet(portrait,source,f,neutral,width,height)
   gpu.draw(out.getContext('2d'),portrait,target)
  }else gpu.draw(out.getContext('2d'),snap,f)
  return true
 }
 return {prepare,render}
}
