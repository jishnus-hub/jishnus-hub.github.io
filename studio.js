'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const root=document.documentElement;
const preference=matchMedia('(prefers-reduced-motion: reduce)');
const reduced={matches:root.dataset.motion?root.dataset.motion==='off':preference.matches};
const remember=(key,value)=>{try{localStorage.setItem(key,value);return true}catch{return false}};
function setMotion(enabled){
 reduced.matches=!enabled;
 root.dataset.motion=enabled?'on':'off';
 const b=$('#motion');
 b.setAttribute('aria-pressed',enabled);
 b.title=enabled?'Pause animations':'Play animations';
 b.querySelector('span').textContent='Motion '+(enabled?'on':'off');
 b.querySelector('path').setAttribute('d',enabled?'M8 5v14M16 5v14':'M7 4l12 8-12 8Z');
 dispatchEvent(new Event('motionchange'));
}
function updateBarColour(){
 $('meta[name="theme-color"]').content=getComputedStyle(document.body).backgroundColor;
}
function setTheme(dark){
 root.dataset.theme=dark?'dark':'light';
 const label=dark?'Use light theme':'Use dark theme';
 $('#theme').title=label;$('#theme').setAttribute('aria-label',label);
 updateBarColour();
}
setTheme(root.dataset.theme==='dark');
setMotion(!reduced.matches);
$('#theme').onclick=()=>{setTheme(root.dataset.theme!=='dark');remember('portfolioTheme',root.dataset.theme)};
$('#motion').onclick=()=>{setMotion(reduced.matches);remember('portfolioMotion',root.dataset.motion)};
const {sin,cos,PI,abs,min,max}=Math;
const clamp=(x,a,b)=>max(a,min(x,b));
const ink='#191823', white='#fffef8', shadow='#cbc9dc';
const star='<svg aria-hidden="true"><use href="#star"/></svg>';
const tools=['Unity','OpenUSD','Python','Omniverse','C#','Isaac Sim','OpenXR','Blender','FastAPI','ROS 2'];
$('#belt').innerHTML=('<div>'+tools.map(t=>'<strong>'+t+'</strong>'+star).join('')+'</div>').repeat(2);
$('#belt').lastElementChild.setAttribute('aria-hidden','true');
function clock(){
 $('time').textContent=new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'});
}
clock();setInterval(clock,15000);
const reveals=new Set();
function scrollPage(){
 for(const el of reveals){
  const box=el.getBoundingClientRect();
  if(box.top<innerHeight*.975&&box.bottom>-10)el.classList.add('visible');
  else if(box.top>innerHeight+25||box.bottom<-70)el.classList.remove('visible');
 }
 {
  const distance=reduced.matches?0:min(scrollY,innerHeight);
  $('.disc').style.transform='translateY('+distance*.14+'px) scale('+(1-distance/innerHeight*.2)+')';
  $('.doodles').style.transform='translateY('+distance*-.07+'px)';
 }
}
let scheduled=false;
function checkView(){
 if(scheduled)return;
 scheduled=true;
 requestAnimationFrame(()=>{scheduled=false;scrollPage()});
}
['scroll','resize','pageshow','load','motionchange','focus'].forEach(event=>addEventListener(event,checkView,{passive:true}));
function animateIn(elements){
 elements.forEach((el,i)=>{
  el.style.setProperty('--delay',(i%3)*.065+'s');
  el.classList.add('reveal');reveals.add(el);
 });
 checkView();
}
setInterval(()=>{if(!document.hidden)checkView()},650);
all('.intro>*').forEach((el,i)=>el.style.setProperty('--delay',i*.075+'s'));
animateIn(all('.ribbon,.eyebrow,.part h2,.filters,.filters button,.carousel,.aboutGrid p,.aboutGrid h3,details,#companion,.row,.row small,.row h3,.row strong,.row p,.switch,.console,.mail,.end,.end a').filter(el=>!el.closest('#certifications')));
// Render only visible scenes. Limit backing resolution on high-density screens.
function animate(canvas,draw,rate=40){
 let active=false,last=-100,frame;
 const ctx=canvas.getContext('2d');
 function tick(now){
  if(!active)return;
  frame=requestAnimationFrame(tick);
  if(now-last<1000/rate-1)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  const d=min(devicePixelRatio||1,2,2000/w);
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
   canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);
  }
  ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);
  ctx.save();ctx.lineJoin=ctx.lineCap='round';
  try{draw(ctx,now/1000,w,h,clamp((now-last)/1000,0,.055))}
  finally{ctx.restore();last=now}
 }
 function show(value){
  if(active===value)return;
  active=value;cancelAnimationFrame(frame);
  if(active)frame=requestAnimationFrame(tick);
 }
 function updateVisibility(){
  const r=canvas.getBoundingClientRect();
  show(!document.hidden&&r.width>0&&r.height>0&&r.bottom>-60&&r.top<innerHeight+60&&r.right>-70&&r.left<innerWidth+70);
 }
 if('IntersectionObserver' in window)new IntersectionObserver(updateVisibility).observe(canvas);
 document.addEventListener('visibilitychange',updateVisibility);
 addEventListener('pageshow',updateVisibility);
 setInterval(updateVisibility,320);
 updateVisibility();
}
// Orthographic local frames. Each point is rotated around three model axes,
// then passed to its parent joint before projection.
function joint(parent,x=0,y=0,z=0,yaw=0,pitch=0,roll=0){
 const a=cos(yaw),b=sin(yaw),c=cos(pitch),d=sin(pitch),e=cos(roll),f=sin(roll);
 return (u=0,v=0,w=0)=>{
  const X=u*a+w*b,Z=w*a-u*b,Y=v*c+Z*d;
  return parent(x+X*e-Y*f,y+X*f+Y*e,z+Z*c-v*d);
 };
}
const origin=(x,y,z)=>[x,y,z];
function paint(c,color,edge=ink,width=3){
 if(color){c.fillStyle=color;c.fill()}
 if(edge&&width){c.strokeStyle=edge;c.lineWidth=width;c.stroke()}
}
function oval(c,x,y,rx,ry,color,edge=null,width=3,angle=0){
 c.beginPath();c.ellipse(x,y,rx,ry,angle,0,2*PI);paint(c,color,edge,width);
}
function path(c,points,color,edge=ink,width=3,closed=true){
 c.beginPath();
 for(const p of points)c.lineTo(p[0],p[1]);
 if(closed)c.closePath();paint(c,color,edge,width);
}
function line(c,points,color=ink,width=3){path(c,points,null,color,width,false)}
function curve(c,d,color,edge=ink,width=3){
 const p=new Path2D(d);
 if(color){c.fillStyle=color;c.fill(p)}
 if(edge){c.strokeStyle=edge;c.lineWidth=width;c.stroke(p)}
}
function plane(c,F,z,draw){
 const p=F(0,0,z),u=F(1,0,z),v=F(0,1,z);
 c.save();c.transform(u[0]-p[0],u[1]-p[1],v[0]-p[0],v[1]-p[1],p[0],p[1]);draw();c.restore();
}
function rect(c,x,y,w,h,r,color,edge=ink,width=3){
 c.beginPath();
 if(c.roundRect)c.roundRect(x,y,w,h,r);
 else{
  r=min(w/2,h/2,r);
  c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);
  c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath();
 }
 paint(c,color,edge,width);
}
function hull(points){
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const half=pts=>{
  const h=[];
  for(const p of pts){
   while(h.length>1){
    let a=h[h.length-2],b=h[h.length-1];
    if((b[0]-a[0])*(p[1]-a[1])>(b[1]-a[1])*(p[0]-a[0]))break;
    h.pop();
   }
   h.push(p);
  }
  h.pop();return h;
 };
 return half(points).concat(half(points.reverse()));
}
// Rounded cuboids with bevel rings and a hard cel-shaded rim.
function shell(c,F,w,h,d,r,base=white,shade=shadow,edge=ink,weight=3,bevel=.58){
 const ring=(z,k)=>{
  const a=[];
  for(let n=0;n<4;n++){
   const x=(n===0||n===3?1:-1)*(w/2-r),y=(n<2?1:-1)*(h/2-r);
   for(let j=0;j<=9;j++){
    const t=(n+j/9)*PI/2;
    a.push(F(x+k*r*cos(t),y+k*r*sin(t),z));
   }
  }
  return a;
 };
 const b=min(r*.69,d*.46)*bevel;
 const outer=hull([...ring(-d/2+b,1),...ring(d/2-b,1),...ring(d/2,1-b/r),...ring(-d/2,1-b/r)]);
 path(c,outer,shade,null);
 c.save();c.clip();c.translate(-min(14,w*.09),-min(18,h*.125));path(c,outer,base,null);c.restore();
 path(c,outer,null,edge,weight);
}
function ball(c,p,r,color,shade,stroke=ink,width=3){
 oval(c,p[0],p[1],r,r,shade,stroke,width);
 c.save();c.clip();oval(c,p[0]-r*.25,p[1]-r*.3,r*1.04,r*.99,color);c.restore();
 oval(c,p[0],p[1],r,r,null,stroke,width);
}
function sparkle(c,x,y,r,color=white){
 c.save();c.translate(x,y);c.scale(r,r);
 curve(c,'M0 -1Q.08 -.12 .8 0Q.08 .1 0 1Q-.08 .1 -.8 0Q-.08 -.12 0 -1',color,null);c.restore();
}

// One master switch silences the entire page without changing local game preferences.
let siteMuted=false;
try{siteMuted=localStorage.portfolioMute==='on'}catch{}
function drawMute(){
 const control=$('#mute');
 control.setAttribute('aria-pressed',siteMuted);
 control.title=siteMuted?'Unmute all sounds':'Mute all sounds';
 control.setAttribute('aria-label',control.title);
}
drawMute();
$('#mute').onclick=()=>{
 siteMuted=!siteMuted;
 remember('portfolioMute',siteMuted?'on':'off');
 drawMute();dispatchEvent(new Event('mutechange'));
};
const robotSounds=gameAudio('robotSounds',{chirp:[.36],wake:[.39],boop:[.31]});
function robotVoice(cue){
 robotSounds.stop();
 robotSounds.play(cue);
}
// Load short clips on the first interaction with a robot or a game.
function gameAudio(key,clips){
 let enabled=true,control,caption;
 try{enabled=localStorage[key]!=='off'}catch{}
 const pool={};
 function load(){
  if(siteMuted||!enabled||Object.keys(pool).length)return;
  for(const [name,[volume,count=1]] of Object.entries(clips)){
   pool[name]=Array.from({length:count},()=>{
    const sound=new Audio('assets/'+name+'.mp3');sound.volume=volume;return sound;
   });
  }
 }
 function stop(){Object.values(pool).flat().forEach(sound=>sound.pause())}
 function update(){
  if(!control)return;
  control.disabled=siteMuted;
  control.title=siteMuted?'Unmute all sounds to use this control':'';
  control.textContent=caption+(enabled&&!siteMuted?' on':' off');
  control.setAttribute('aria-pressed',enabled&&!siteMuted);
 }
 function bind(button,label,done){
  control=button;caption=label;update();
  button.onclick=()=>{
   enabled=!enabled;remember(key,enabled?'on':'off');update();
   if(enabled)load();else stop();
   done();
  };
 }
 function play(name){
  if(!enabled||siteMuted)return;
  load();
  const group=pool[name],sound=group.shift();
  group.push(sound);sound.currentTime=0;sound.play().catch(()=>{});
 }
 addEventListener('mutechange',()=>{if(siteMuted)stop();update()});
 return {load,stop,bind,play};
}

// One result dialog for the two arcade games. Each game owns its retry action.
const gameResult=(()=>{
 const modal=$('#gameResult'),replay=$('#resultReplay');
 let owner=null;
 const close=()=>modal.close();
 $('#resultClose').onclick=close;
 modal.addEventListener('click',event=>{
  if(event.target!==modal)return;
  const r=modal.getBoundingClientRect();
  if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();
 });
 modal.addEventListener('keydown',event=>{
  if(event.repeat&&(event.code==='Space'||event.key==='Enter'))event.preventDefault();
 });
 for(const panel of [$('#runner'),$('#cats')]){
  panel.addEventListener('deactivate',()=>{if(modal.open&&panel===owner)close()});
 }
 return (panel,result,title,message,action,fur)=>{
  if(panel.hidden)return;
  owner=panel;
  modal.dataset.result=result;
  if(fur)for(const [i,key] of ['--coat','--stripe','--cream'].entries())modal.style.setProperty(key,fur[i]);
  $('#resultTitle').textContent=title;
  $('#resultMessage').textContent=message;
  replay.textContent=action.textContent;
  replay.onclick=()=>{close();action.click()};
  modal.showModal();
  modal.scrollTop=0;
 };
})();
