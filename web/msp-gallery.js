(()=> {
 const el=document.querySelector('[data-msp-gallery]');
 if(!el)return;
 const en=document.documentElement.lang.startsWith('en'), text=(a,b)=>en?b:a;
 const allNames=en?['Virtual singer','Fashion host','FPS streamer','Fantasy mage','Racing driver','Football coach','Dance robot','Digital artist','Hologram DJ','Baking host','Podcast host','Fitness coach']:['虚拟歌手','时尚主播','竞技游戏主播','奇幻法师','赛车手','足球教练','舞蹈机器人','数字画师','全息音乐现场','烘焙主播','播客主持人','健身教练'];
 const order=[4,3,6,5,1,2,8,9,10,11,12];
 const names=order.map(n=>allNames[n-1]);
 const fmt=n=>String(order[n]).padStart(2,'0'), path=n=>'assets/msp-gallery/'+fmt(n);
 const preview=window.mspPreview;
 el.innerHTML='<div class="msp-film"><button type="button" class="reel" aria-pressed="false"><video playsinline muted preload="none"></video></button><span class="msp-demo">'+text('演示片段','Demo reel')+'</span><div class="msp-keys"><button type="button" aria-label="'+text('上一个','Previous')+'">‹</button><button type="button" aria-label="'+text('下一个','Next')+'">›</button></div></div><div class="msp-meta"><span aria-live="polite"></span></div><div class="msp-thumbs"></div>';
 const vid=el.querySelector('video'),[reel,prev,next]=el.querySelectorAll('button'),row=el.querySelector('.msp-thumbs');
 let index=0;
 const nameLabel=el.querySelector('.msp-meta span');
 const items=names.map((name,i)=>{
   const b=document.createElement('button');
   b.type='button';b.setAttribute('aria-label',name);
   b.innerHTML='<img alt="" width="80" height="50" src="'+path(i)+'.webp">';
   b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')select(i,true)});
   b.addEventListener('click',()=>select(i,true));
   row.appendChild(b);
   return b;
 });
 function play(){
   nameLabel.textContent=names[index];
   preview.start(reel,vid,path(index)+'.mp4',()=>{},()=>{
     nameLabel.textContent=text('视频暂不可用，请切换片段','Video unavailable. Select another clip.');
   });
 }
 function select(i,run,scroll=false){
   index=(i+items.length)%items.length;
   vid.poster=path(index)+'.webp';
   nameLabel.textContent=names[index];
   reel.setAttribute('aria-label',names[index]);
   items.forEach((b,k)=>b.setAttribute('aria-pressed',String(k===index)));
   const b=items[index];
   if(scroll)row.scrollLeft=b.offsetLeft-row.clientWidth/2+b.offsetWidth/2;
   if(run)play();
 }
 prev.onclick=()=>select(index-1,true,true);
 next.onclick=()=>select(index+1,true,true);
 el.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')preview.stop(reel)});
 row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse')preview.stop(reel)});
 preview.bind(reel,play);
 select(0,false);
})();
