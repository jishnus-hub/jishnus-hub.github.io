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
const dialog=$('dialog');
let current=0;
function cover(p){
 return '<div class="cover" style="--bg:'+p[3]+'"><canvas width="620" height="400" aria-hidden="true"></canvas></div>';
}
function openProject(i){
 const p=projects[i];current=i;
 $('#detail').innerHTML=cover(p)+'<div class="copy"><small>'+p[4]+'</small><h3 id="title">'+p[0]+'</h3><p>'+p[5]+'</p><p>'+p[6]+'</p><button class="btn dark">Next project</button></div>';
 $('#detail button').onclick=()=>openProject((current+1)%projects.length);
 if(!dialog.open)dialog.showModal();
 dialog.scrollTop=0;
 const canvas=$('dialog canvas');
 draw(canvas.getContext('2d'),i,1,620,400,0);
}
dialog.onclick=e=>{if(e.target===dialog)dialog.close()};
$('.close').onclick=()=>dialog.close();
projects.forEach((p,i)=>{
 const card=document.createElement('button');
 card.className='project';card.setAttribute('aria-haspopup','dialog');
 card.innerHTML=cover(p)+'<h3>'+p[0]+' <svg class="up"><use href="#arrow"/></svg></h3><p>'+p[1]+'</p>';
 card.onclick=()=>openProject(i);
 $('#projects').appendChild(card);
 let hover=0,tilt=0;
 card.onpointermove=e=>{hover=(e.clientX-card.getBoundingClientRect().left)/card.clientWidth-.5};
 card.onpointerleave=()=>hover=0;
 animate(card.querySelector('canvas'),(c,time,w,h)=>{
  tilt+=(hover-tilt)*.13;
  const y=card.getBoundingClientRect().top/innerHeight;
  draw(c,i,reduced.matches?1:time,w,h,reduced.matches?0:tilt+.33*(y-.25));
 },24);
});
const cards=all('.project');
animateIn(cards);
for(const b of all('.filters button')){
 b.onclick=()=>{
  all('.filters button').forEach(f=>f.setAttribute('aria-pressed',f===b));
  cards.forEach((card,i)=>{
   card.hidden=b.textContent!=='All'&&!projects[i][2].includes(b.textContent);
   if(!card.hidden&&!reduced.matches)card.animate([{opacity:0,transform:'translateY(24px)'},{opacity:1,transform:'none'}],{duration:420});
  });
 };
}
function draw(c,i,t,w,h,turn){
 c.save();c.translate(w/2,h/2);const scale=min(w/585,h/375);c.scale(scale,scale);
 oval(c,0,139,117+8*sin(t*1.8),10,'#25203724');
 c.translate(0,6*sin(t*1.8+i));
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
   for(const s of [-1,1])oval(c,s*117,29,8,8,'#cdadff',ink,2);
  });break;
 case 1:
  c.rotate(-.21+turn*.3);
  for(let s of [-1,1]){
   if(s===1)continue;
   path(c,[[-63,0],[-143,-93],[-124,-93],[62,0]],white);
   path(c,[[-156,0],[-193,-66],[-156,-66],[-85,0]],'#785aec');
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
   ball(c,[48,77],15,lilac,purple());ball(c,[84,52],15,'#fc9898','#fb6577');
  });break;
 case 4:
  for(const s of [-1,1]){
   let P=joint(origin,s*87,s*23+11*sin(t*2+s),0,-s*.4+turn,.15,s*.18);
   shell(c,joint(P,0,49),141,103,101,49,s>0?lilac:'#ff987b',s>0?purple():'#ec715f');
   ball(c,P(0,-34),77,white,shadow);
   shell(c,joint(P,0,-29,53),143,68,72,29,ink,dark());
   plane(c,P,90,()=>{for(let k of [-1,1])rect(c,k*26-5,-45,10,28,5,white,null)});
  }break;
 case 5:
  for(let x of [-1,1])for(let z of [-1,1]){
   let p=F(157*x,-32,127*z);
   line(c,[F(),p],ink,23);line(c,[F(),p],dark(),13);
   ball(c,p,19,lilac,purple());
   oval(c,p[0],p[1]-17,73,13,'#ffffff80',ink,2);
   const spin=t*13+z;
   line(c,[[p[0]-65*cos(spin),p[1]-17-9*sin(spin)],[p[0]+65*cos(spin),p[1]-17+9*sin(spin)]],ink,7);
  }
  for(let s of [-1,1])line(c,[F(51*s,8),F(85*s,97),F(115*s,97)],ink,14);
  shell(c,F,186,85,128,40,white,shadow,ink,4);
  ball(c,F(0,50,39),38,dark(),ink);ball(c,F(0,52,75),24,lilac,purple());
  oval(c,...F(0,48,94).slice(0,2),8,8,white);
 }
 c.restore();
}
function dark(){return '#5b566c'}
function purple(){return '#825ef2'}
})();
