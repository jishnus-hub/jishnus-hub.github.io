'use strict';
const $ = s => document.querySelector(s);
const all = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const {sin,cos,PI,abs,min,max}=Math;
const clamp=(x,a,b)=>max(a,min(x,b));
const ink='#191823', white='#fffef8', lilac='#ad92ff', shadow='#cbc9dc';
const star='<svg aria-hidden="true"><use href="#star"/></svg>';
const tools=['Unity','OpenUSD','Python','Omniverse','C#','Isaac Sim','OpenXR','Blender','FastAPI','ROS 2'];
$('#belt').innerHTML=('<div>'+tools.map(t=>'<strong>'+t+'</strong>'+star).join('')+'</div>').repeat(2);
$('#belt').lastElementChild.setAttribute('aria-hidden','true');
function clock(){
 $('time').textContent=new Date().toLocaleTimeString('en-US',{hour:'2-digit',minute:'2-digit',timeZone:'Asia/Kolkata'});
}
clock();setInterval(clock,15000);
function menu(open){
 $('#menu').classList.toggle('open',open);
 $('#hamburger').setAttribute('aria-expanded',open);
}
$('#hamburger').onclick=()=>menu(!$('#menu').classList.contains('open'));
document.addEventListener('click',e=>{if(!e.target.closest('#hamburger'))menu(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')menu(false)});
const progressBar=document.createElement('div');
progressBar.className='reading';$('header').appendChild(progressBar);
function scrollPage(){
 progressBar.style.transform='scaleX('+clamp(scrollY/max(1,document.documentElement.scrollHeight-innerHeight),0,1)+')';
 $('header').classList.toggle('scrolled',scrollY>20);
 for(const link of all('nav a')){
  const r=$(link.hash).getBoundingClientRect();
  link.classList.toggle('active',r.top<innerHeight*.4&&r.bottom>innerHeight*.4);
 }
 if(!reduced.matches){
  const distance=min(scrollY,innerHeight);
  $('.disc').style.transform='translateY('+distance*.14+'px) scale('+(1-distance/innerHeight*.2)+')';
  $('.doodles').style.transform='translateY('+distance*-.07+'px)';
 }
}
addEventListener('scroll',scrollPage,{passive:true});scrollPage();
const reveal='IntersectionObserver' in window?new IntersectionObserver(rows=>{
 for(const {target,isIntersecting,boundingClientRect:r} of rows){
  if(isIntersecting)target.classList.add('visible');
  else if(r.top>innerHeight)target.classList.remove('visible');
 }
},{rootMargin:'0px 0px -3%'}):null;
function animateIn(elements){
 if(!reveal)return;
 elements.forEach((el,i)=>{
  el.style.setProperty('--delay',(i%3)*.055+'s');
  el.classList.add('reveal');reveal.observe(el);
 });
}
all('.intro>*').forEach((el,i)=>el.style.setProperty('--delay',i*.075+'s'));
animateIn(all('.ribbon,.eyebrow,.part h2,.filters,.filters button,.aboutGrid p,.aboutGrid h3,details,#companion,.row,.row small,.row h3,.row strong,.row p,.switch,.console,.mail,.end,.end a'));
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
  draw(ctx,now/1000,w,h,clamp((now-last)/1000,0,.055));
  ctx.restore();last=now;
 }
 function show(value){
  if(active===value)return;
  active=value;cancelAnimationFrame(frame);
  if(active)frame=requestAnimationFrame(tick);
 }
 if('IntersectionObserver' in window)new IntersectionObserver(e=>show(e[0].isIntersecting)).observe(canvas);
 else show(true);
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
 c.beginPath();c.roundRect(x,y,w,h,r);paint(c,color,edge,width);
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
