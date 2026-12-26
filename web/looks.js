// MSP vector swatches. Each preset is assembled from an outfit, a portrait and a pose.
const themes=[
 ['#a3b4fc','#504397','#262034','#a9b8ef','#f5c5a3','#f6f3ff'],
 ['#ffc5a4','#c25144','#402723','#e5a15d','#b67555','#f5daa7'],
 ['#bce1dc','#14746b','#252434','#173b43','#efb490','#b4e9da'],
 ['#dbc9ff','#7056a6','#653245','#371c3d','#d69a7c','#ffdbb9'],
 ['#d6d8de','#656a79','#141625','#e8e6e4','#9c6048','#e3a85d'],
 ['#ffd3e4','#995580','#f4c7b2','#962e53','#f4c2ae','#ffe1d5'],
 ['#91c4ec','#23436c','#262735','#233349','#d98761','#99d8f6'],
 ['#f3d999','#ae6234','#4c3028','#faf3e3','#f0b38a','#ed8659']
]
function illustration(face,wear=face,pose=face,kind=0){
 const [bg,dark,hair,,skin]=themes[face],coat=themes[wear][3],edge=themes[wear][5]
 const tilt=[-8,4,0,10,-3,5,-6,2][pose],flip=pose%2?-1:1
 const long=[0,2,3,5,7].includes(face)
 const body=`<path fill="${coat}" d="M4 500l33-114q9-28 57-41l76-27h62l87 31q40 14 46 44l33 107"/><path d="M124 336l73 130 71-131-38-15h-60Z" fill="${edge}"/>
 ${wear%3===0?`<path d="M110 335l37-16 53 145 53-145 43 21-22 49 17 8-70 103h-42l-77-109 31-12Z" fill="${coat}"/><path d="m110 335 23 43-25 12 70 111m115-164-21 50 19 10-68 104" fill="none" stroke="${edge}" stroke-width="3"/>`:wear%3===1?`<path fill="${coat}" d="M142 304h111l-4 65 55 131H115l40-120Z"/><path d="M145 324h101M140 339h115M118 438h178M115 449h186" stroke="${edge}" fill="none" opacity=".6" stroke-width="3"/>`:`<path fill="${edge}" d="M140 311l60 59 57-59 26 65-66 45-17-46-23 46-60-45Z"/><path fill="#111125" d="M190 381h19l11 119h-41Z"/>`}
 <path fill="#161124" opacity=".19" d="m37 500 44-99 18 99m199 0 16-124 57 124Z"/><circle cx="295" cy="398" r="10" fill="${edge}"/>`
 const head=`<g transform="rotate(${tilt} 200 287)">
 <path fill="${hair}" d="M96 203Q74 80 193 65q115-4 116 122l${long?'20 180-76-31-74-30-89 48':'-20 86-54 24H134Z'}"/>
 ${face===2||face===7?'<circle cx="243" cy="76" r="52" fill="'+hair+'"/>':''}
 <path fill="${skin}" d="M161 259h74l8 79-45 29-49-32Z"/>
 <path fill="#662b28" opacity=".35" d="M160 262h80l-68 76Z"/>
 <path fill="${skin}" d="M122 160q-6 105 29 125 43 33 64 15 47-26 53-83 30-26 16-43-6-10-17 1l-26-63-110 11Z"/>
 <path d="M126 204q-4 41 18 68l25 23-20-6q-31-24-23-85M227 281q22-19 34-56l10-7q-4 44-44 63" opacity=".24" fill="#90473d"/>
 <path fill="${hair}" d="M103 210Q70 109 155 77q125-41 141 110l-29 10Q${face%2?'217 118 165 117L122 185l3 70':'252 179 209 127Q182 171 119 179l-6 63'}Z"/>
 ${face===0||face===5?'<path d="M124 155q61-56 76-56l-20 75 68-17-37-57-76 8Z" fill="'+hair+'"/>':''}
 <g fill="none" stroke="#462830" stroke-width="5" stroke-linecap="round"><path d="m134 191 22-5 13 3m34 0 15-4 26 2"/><path d="M136 209q16-10 30-1m38-1q14-11 34-2l5-4"/></g>
 <g fill="#271d30"><ellipse cx="151" cy="209" rx="5" ry="7"/><ellipse cx="221" cy="208" rx="5" ry="7"/></g>
 <path d="m184 211-9 31 13 1" fill="none" stroke="#9f5c50" stroke-width="2"/>
 <path fill="#a13e43" d="m167 260 14-4 5 2 6-3 21 2q-25 26-46 3"/><path d="M176 261h23" stroke="#efb6a0" stroke-width="1.8"/>
 <path d="M107 166q-2-67 83-85M247 106q38 15 38 70" fill="none" stroke="#fff" stroke-width="5" opacity=".19"/>
 <circle cx="270" cy="223" r="8" fill="${edge}"/><path fill="${edge}" d="m270 228-8 37 10 10 7-13Z"/>
 ${[1,4,6].includes(face)?'<path d="M125 196h49v15q-4 19-24 17t-25-32m74 0h55q-3 32-29 32t-26-32m-25 9h25" stroke="#292235" fill="none" stroke-width="4"/>':''}
 </g>`
 const poseArt=`<g transform="rotate(${tilt} 200 250)" fill="#fcf7ff" stroke="#fcf7ff" stroke-width="22" stroke-linecap="round" stroke-linejoin="round"><circle cx="200" cy="109" r="25"/><path d="M200 165l-11 98h35l-4-98Z"/><path d="M199 169L${[115,126,103,128,91,119,100,128][pose]} ${[185,232,220,109,208,170,118,215][pose]}L${[80,169,87,105,116,57,49,107][pose]} ${[130,263,301,52,278,132,98,288][pose]}M213 169L${[293,317,275,277,275,294,286,258][pose]} ${[226,180,242,220,214,183,112,228][pose]}L${[253,321,230,288,321,330,318,211][pose]} ${[271,95,200,301,124,199,58,173][pose]}M193 269l-25 78-28 82m73-160 35 71 19 89" fill="none"/></g>`
 const art=kind===1?poseArt:kind===2?'<g transform="translate(-64 -350) scale(1.32 1.55)">'+body+'</g>':(long?'<path d="M105 184 71 390 300 371 288 167Z" fill="'+hair+'"/>':'')+head+body
 return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="1000" viewBox="0 0 400 500"><defs><linearGradient id="g" x2=".85" y2="1"><stop stop-color="${bg}"/><stop offset="1" stop-color="${dark}"/></linearGradient></defs><rect width="400" height="500" fill="url(#g)"/><circle cx="140" cy="192" r="168" fill="${bg}" opacity=".68"/><path d="M-10 349 410 41M-10 376 410 68M-10 403 410 95" stroke="#fff" opacity=".3"/><g transform="translate(${flip<0?400:0} 0) scale(${flip} 1)"><g transform="${kind===3?'translate(-85 -72) scale(1.45)':'translate(0 0)'}">${art}</g></g></svg>`)
}
