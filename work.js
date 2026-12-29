'use strict';
(() => {
const projects=[
 ['AeroVerse XR','In-flight entertainment','XR AI','#cfc1ff','Unity · C# · OpenXR · Voice UI',
 'Choosing a film in an aircraft seat should take very little movement. I designed a spatial interface that passengers can operate by voice, gaze or a pinch.',
 'I connected the entertainment menu to an AI assistant for recommendations and built a hands-free selection flow. The interface keeps flight details visible while passengers browse.'],
 ['AeroMetrics XR','Airline operations in 3D','Digital Twin XR','#aedbf4','Unity · Aviation data · Spatial UI',
 'An airline team needs to see which aircraft a metric belongs to. AeroMetrics brings fleet health and turnaround information into a shared spatial view.',
 'I grouped the data around a 3D aircraft so a viewer can move from a fleet overview to an individual aircraft without losing the operational context.'],
 ['Robotics simulation','A digital twin study','Digital Twin','#ffc69c','OpenUSD · Omniverse · Isaac Sim · ROS 2',
 'This study explores how to represent a robot, its environment and its sensors in a shared simulation.',
 'The workflow separates the base scene from robot and sensor layers in OpenUSD. The aim is to test changes in Isaac Sim and inspect the resulting motion before considering a hardware trial.'],
 ['AI Game Generation','From a text prompt to a Unity scene','AI','#bce3c6','Unity Editor · C# · Python · Flask',
 'I wanted to shorten the distance between describing a game mechanic and trying it in the editor.',
 'I built a Unity editor window that sends a prompt to a Python service, receives generated C# and organizes the files in the project. Conversation history lets a developer iterate on the same prototype.'],
 ['Merge Space','A shared room for multiplayer VR','XR','#f6bed4','Unity · OpenXR · Multiplayer VR',
 'A room feels shared when guests can see and hear each other. Merge Space puts voice, avatars and small games in one multiplayer space.',
 'I worked on the host and guest flow and linked player movement to the shared room. Mini-games give participants a reason to interact once they join.'],
 ['Drone Simulator','Wildlife protection training in Kaziranga','Simulation','#ffdc95','Unity · C# · IoT controller',
 'A training exercise asks a pilot to fly across a simulated landscape, scan the area and identify poachers.',
 'I built the Unity side of the simulator. Physical controller values drive the aircraft, and an onboard camera, flight display and detection score give the pilot feedback.']
];
const dialog=$('#detail').closest('dialog');
let current=0;
function cover(p){
 return '<div class="cover" style="--bg:'+p[3]+'"><canvas width="620" height="400" aria-hidden="true"></canvas></div>';
}
// The expanded view has its own responsive canvas. Keep a single renderer
// across all six projects so opening the next one never leaves a loop behind.
const detail=$('#detail');
detail.innerHTML=cover(projects[0])+'<div class="copy" tabindex="0"><small></small><h3 id="title"></h3><p></p><p></p><button class="btn dark">Next project <svg><use href="#arrow"/></svg></button></div>';
const illustration=detail.querySelector('canvas'),copy=detail.querySelector('.copy');
animate(illustration,(c,t,w,h)=>draw(c,current,reduced.matches?1:t,w,h,0),30);
function openProject(i){
 const p=projects[i];current=i;
 detail.querySelector('.cover').style.setProperty('--bg',p[3]);
 copy.querySelector('small').textContent=p[4];
 $('#title').textContent=p[0];
 copy.querySelectorAll('p').forEach((el,k)=>el.textContent=p[5+k]);
 if(!dialog.open)dialog.showModal();
 copy.scrollTop=0;
 dialog.querySelector('.close').focus({preventScroll:true});
}
copy.querySelector('button').onclick=()=>openProject(pool[wrap(pool.indexOf(current)+1)]);
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
dialog.querySelector('.close').onclick=()=>dialog.close();
const track=$('#track'),rail=$('#projects'),dots=$('#dots');
let pool=projects.map((p,i)=>i),cursor=0,step=0,drag=null,offset=0,busy=false;
let suspended=false,until=0,blocked=false,auto= !reduced.matches,flip=0;
let pan=0,steer=0,frame=0,lastFrame=0;
const wrap=i=>(i%pool.length+pool.length)%pool.length;
const slots=Array.from({length:5},(_,index)=>{
 const card=document.createElement('button');
 card.className='project';card.setAttribute('aria-haspopup','dialog');
 card.innerHTML=cover(projects[0])+'<h3><span></span><svg class="up"><use href="#arrow"/></svg></h3><p></p>';
 track.appendChild(card);
 let hover=0,tilt=0;
 card.onclick=()=>{if(!blocked&&!busy)openProject(+card.dataset.id)};
 card.onpointermove=e=>{hover=(e.clientX-card.getBoundingClientRect().left)/card.clientWidth-.5};
 card.onpointerleave=()=>hover=0;
 animate(card.querySelector('canvas'),(c,time,w,h)=>{
  tilt+=(hover-tilt)*.13;
  const y=card.getBoundingClientRect().top/innerHeight;
  draw(c,+card.dataset.id,reduced.matches?1:time,w,h,reduced.matches?0:tilt+.33*(y-.25));
 },30);
 return card;
});
function move(pixels=0){
 track.style.transform='translate3d('+(pixels-step)+'px,0,0)';
}
function render(shift=0){
 pan=shift;
 clearTimeout(flip);
 busy=false;
 track.style.transition='none';
 const count=innerWidth<=760?1:2;
 slots.forEach((card,k)=>{
  const i=pool[wrap(cursor+k-1)],p=projects[i];
  card.dataset.id=i;
  card.querySelector('.cover').style.setProperty('--bg',p[3]);
  card.querySelector('h3 span').textContent=p[0];
  card.querySelector('p').textContent=p[1];
  const visible=k>0&&k<=count;
  card.setAttribute('aria-hidden',!visible);card.tabIndex=visible?0:-1;
  const canvas=card.querySelector('canvas');
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(w&&h){
   const ctx=canvas.getContext('2d');
   ctx.save();ctx.scale(canvas.width/w,canvas.height/h);
   ctx.clearRect(0,0,w,h);draw(ctx,i,1,w,h,0);ctx.restore();
  }
 });
 step=slots[1].getBoundingClientRect().left-slots[0].getBoundingClientRect().left;
 move(pan);
 [...dots.children].forEach((b,i)=>b.setAttribute('aria-current',i===cursor));
 until=performance.now()+4200;
}
function advance(n){
 if(busy)return;
 if(reduced.matches||abs(n)>1){
  cursor=wrap(cursor+n);render();return;
 }
 busy=true;
 track.style.transition='transform .56s cubic-bezier(.22,.78,.23,1)';
 move(-step*n);
 flip=setTimeout(()=>{cursor=wrap(cursor+n);render()},570);
}
function filter(label){
 pool=projects.map((p,i)=>i).filter(i=>label==='All'||projects[i][2].includes(label));
 cursor=0;dots.replaceChildren();
 pool.forEach((id,i)=>{
  const button=document.createElement('button');
  button.setAttribute('aria-label','Show '+projects[id][0]);
  button.onclick=()=>advance(i-cursor);
  dots.appendChild(button);
 });
 render();
}
all('.filters button').forEach(b=>b.onclick=()=>{
 all('.filters button').forEach(f=>f.setAttribute('aria-pressed',f===b));
 filter(b.textContent);
});
$('#back').onclick=()=>advance(-1);$('#next').onclick=()=>advance(1);
$('.carousel').onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();advance(e.key==='ArrowRight'?1:-1);
 }
};
// Pan with the pointer, recycling slots at the half-card boundary.
// The centre is a resting zone for reading and opening a project.
function hoverFrame(now){
 frame=0;
 const dt=clamp((now-lastFrame)/1000,0,.048);
 lastFrame=now;
 if(busy||drag||dialog.open||!step||reduced.matches)return;
 const speed=Math.sign(steer)*clamp((abs(steer)-.55)/.45,0,1);
 if(speed){
  pan-=speed*step*1.34*dt;
  if(abs(pan)>step/2){
   const n=-Math.sign(pan);
   cursor=wrap(cursor+n);render(pan+n*step);
  }
 }else{
  const goal=-step*.25*steer;
  pan+=(goal-pan)*(1-Math.exp(-dt*9));
  if(abs(goal-pan)<.35){pan=goal;move(pan);return}
 }
 move(pan);
 frame=requestAnimationFrame(hoverFrame);
}
function follow(value){
 steer=value;
 if(!frame&&!reduced.matches&&!busy&&!drag){
  lastFrame=performance.now();frame=requestAnimationFrame(hoverFrame);
 }
}
rail.onpointerdown=e=>{
 if(busy||e.button!==0)return;
 blocked=false;drag={x:e.clientX,y:e.clientY,start:pan};offset=0;
};
rail.onpointermove=e=>{
 if(!drag){
  if(e.pointerType==='mouse'&&!e.buttons){
   const r=rail.getBoundingClientRect();
   follow(clamp(2*(e.clientX-r.left)/r.width-1,-1,1));
  }
  return;
 }
 const dx=e.clientX-drag.x;
 if(!blocked&&abs(e.clientY-drag.y)>abs(dx)+6){drag=null;return}
 if(abs(dx)>6&&!blocked){blocked=true;rail.setPointerCapture(e.pointerId)}
 if(blocked){offset=clamp(dx,-step,step);move(clamp(offset+drag.start,-step,step))}
};
function release(e){
 if(!drag)return;
 drag=null;
 if(blocked){
  advance(abs(offset)>min(52,step*.17)?-Math.sign(offset):0);
  setTimeout(()=>blocked=false,100);
 }
}
addEventListener('pointerup',release);addEventListener('pointercancel',release);
rail.onpointerenter=e=>suspended=e.pointerType==='mouse';
rail.onpointerleave=()=>{suspended=false;follow(0)};
dialog.addEventListener('close',()=>follow(0));
function playback(value){
 auto=value;until=performance.now()+4200;
 $('#auto').setAttribute('aria-label',auto?'Pause carousel':'Play carousel');
 $('#auto').innerHTML='<svg viewBox="0 0 24 24"><path stroke-width="3" d="'+(auto?'M8 5v14M16 5v14':'M7 5l11 7-11 7Z')+'"/></svg>';
}
$('#auto').onclick=()=>playback(!auto);
addEventListener('motionchange',()=>{steer=0;render();playback(!reduced.matches)});
addEventListener('resize',()=>render());
setInterval(()=>{
 const b=rail.getBoundingClientRect();
 if(document.hidden||!auto||suspended||drag||dialog.open||rail.contains(document.activeElement)||b.top>innerHeight*.85||b.bottom<innerHeight*.15){until=performance.now()+3200;return}
 if(performance.now()>=until)advance(1);
},250);
filter('All');playback(auto);

function draw(c,i,t,w,h,turn){
 c.save();c.translate(w/2,h/2);const scale=min(w/602,h/390);c.scale(scale,scale);
 oval(c,0,139,117+8*sin(t*1.8),10,'#25203724');
 c.translate(0,11*sin(t*1.8+i));
 for(const [x,y,r] of [[-192,-86,18],[177,80,13],[-169,91,9],[209,-76,8]])sparkle(c,x,y,r*(1+.13*sin(t*2+x)),white);
 const F=joint(origin,0,0,0,-.32+.13*sin(t)+turn,.22,-.13+.06*sin(t));
 switch(i){
 case 0:
  c.save();c.rotate(-.16+turn*.3);
  curve(c,'M-122 21C-250 -165 195 -205 145 -11',null,ink,40);
  curve(c,'M-122 21C-250 -165 195 -205 145 -11',null,white,32);
  curve(c,'M-122 21C-250 -165 195 -205 145 -11',null,shadow,14);c.restore();
  shell(c,F,323,145,124,60,white,shadow,ink,4);
  plane(c,F,62,()=>{
   rect(c,-148,-65,296,130,51,'#262536',ink,4);
   c.save();c.clip();curve(c,'M-190 70Q-80 -28 147 -14V-70H-180Z','#444061',null);
   curve(c,'M-118 -26Q-108 -47 -74 -47',null,'#ada5db',6);
   sparkle(c,66,-12,18);sparkle(c,91,-30,8);c.restore();
   for(const s of [-1,1])oval(c,s*117,29,8,8,RobotLab.colours[2],ink,2);
  });break;
 case 1:
  c.rotate(-.21+turn*.3+.085*sin(t*1.6));
  for(let s of [-1,1]){
   if(s===1)continue;
   path(c,[[-63,0],[-143,-93],[-124,-93],[62,0]],white);
   path(c,[[-156,0],[-193,-66],[-156,-66],[-85,0]],purple());
  }
  curve(c,'M-196 -18H132Q168 -18 191 10Q223 42 146 43H-76Q-126 41 -196 -18Z',white);
  curve(c,'M-121 28Q11 39 199 22Q191 45 134 43H-68Q-98 43 -121 28Z',shadow);
  for(let x=-109;x<125;x+=18)rect(c,x,0,9,13,4,ink,null);
  path(c,[[145,-7],[169,-5],[182,6],[151,6]],ink);
  path(c,[[-12,20],[-147,103],[-116,107],[80,20]],white);
  path(c,[[-147,103],[-112,81],[-78,89],[-116,107]],purple());
  rect(c,-39,53,76,38,18,white);oval(c,25,72,13,18,ink);oval(c,25,72,6,9,shadow);
  break;
 case 2:{
  const a=[-42,92],b=[-106,-11+12*sin(t)],d=[24,-91],e=[117,-39+17*sin(t+turn)];
  shell(c,joint(F,-38,107),174,40,120,19,dark(),ink);
  for(const [p,q] of [[a,b],[b,d],[d,e]]){
   line(c,[p,q],ink,58);line(c,[p,q],'#ed682f',51);line(c,[[p[0],p[1]-6],[q[0],q[1]-6]],'#ffac56',38);
   ball(c,p,35,white,shadow);ball(c,p,20,dark(),ink);oval(c,...p,8,8,white);
  }
  for(const s of [-1,1])line(c,[e,[e[0]+s*36,e[1]+33],[e[0]+s*20,e[1]+64]],ink,13);
  ball(c,e,22,white,shadow);sparkle(c,e[0],e[1]+51,19,'#ff7130');break;}
 case 3:
  shell(c,F,243,227,54,34,white,shadow,ink,4);
  plane(c,F,27,()=>{
   rect(c,-104,-94,208,112,17,ink);
   rect(c,-91,-82,182,89,10,'#97e4ae',null);
   for(let j=0;j<5;j++)rect(c,-77+j*27,-18+13*sin(j+t*2),20,11,2,ink,null);
   sparkle(c,63,-58,18,ink);
   path(c,[[-72,39],[-51,39],[-51,55],[-35,55],[-35,77],[-51,77],[-51,93],[-72,93],[-72,77],[-88,77],[-88,55],[-72,55]],ink);
   ball(c,[48,77],15,RobotLab.colours[0],purple());ball(c,[84,52],15,'#fc9898','#fb6577');
  });break;
 case 4:
  for(const s of [-1,1]){
   let P=joint(origin,s*87,s*23+11*sin(t*2+s),0,-s*.4+turn,.15,s*.18);
   shell(c,joint(P,0,49),141,103,101,49,s>0?RobotLab.colours[0]:'#ff987b',s>0?purple():'#ec715f');
   ball(c,P(0,-34),77,white,shadow);
   shell(c,joint(P,0,-29,53),143,68,72,29,ink,dark());
   plane(c,P,90,()=>{for(let k of [-1,1])rect(c,k*26-5,-45,10,28,5,white,null)});
  }break;
 case 5:
  for(let x of [-1,1])for(let z of [-1,1]){
   let p=F(157*x,-32,127*z);
   line(c,[F(),p],ink,23);line(c,[F(),p],dark(),13);
   ball(c,p,19,RobotLab.colours[0],purple());
   oval(c,p[0],p[1]-17,73,13,'#ffffff80',ink,2);
   const spin=t*13+z;
   line(c,[[p[0]-65*cos(spin),p[1]-17-9*sin(spin)],[p[0]+65*cos(spin),p[1]-17+9*sin(spin)]],ink,7);
  }
  for(let s of [-1,1])line(c,[F(51*s,8),F(85*s,97),F(115*s,97)],ink,14);
  shell(c,F,186,85,128,40,white,shadow,ink,4);
  ball(c,F(0,50,39),38,dark(),ink);ball(c,F(0,52,75),24,RobotLab.colours[0],purple());
  oval(c,...F(0,48,94).slice(0,2),8,8,white);
 }
 c.restore();
}
function dark(){return '#5b566c'}
function purple(){return RobotLab.colours[1]}
})();
