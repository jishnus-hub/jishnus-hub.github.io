'use strict';
(() => {
const sky=$('#sky'),hint=$('#hint'),splash=$('.splash'),start=$('#start'),pause=$('#pause');
const skills=['Unity','Python','OpenXR','GenAI','OpenUSD','ROS 2','Isaac Sim','Omniverse'];
const facts=['Unity and C# power my XR projects.','Python connects AI services to interactive 3D scenes.','OpenXR brings gaze and gesture input to VR.','My Unity editor tool turns prompts into game prototypes.','OpenUSD composes layers of a digital twin.','ROS 2 connects robots and simulations.','Isaac Sim models robots and sensors.','Omniverse brings digital twin scenes together.'];
const levels=[0,-.34,.28,-.45,.39,.04,-.4,.23];
const instructions='Hold Space, ↑ or the screen to climb. Release to dive.';
const orange='#ff8038',red='#ed543c',blue='#444c84';
let state='intro',match=false,held=false,y=0,velocity=0,score=0,lives=3,progress=0,travel=0,hit=0,grace=0,burst=0;
function hud(){
 $('#score').textContent=score+' / 8';
 $('#lives').textContent=lives+(lives===1?' life':' lives');
}
function show(mode,title,desc,button){
 state=mode;held=false;
 splash.hidden=false;pause.hidden=true;
 $('.splash h3').textContent=title;$('.splash p').textContent=desc;start.textContent=button;
}
function begin(resume=false){
 if(!resume){
  y=velocity=score=progress=travel=hit=burst=0;lives=3;hud();
 }
 state='playing';splash.hidden=true;pause.hidden=false;
 grace=resume?.5:1;held=false;hint.textContent=instructions;
 sky.focus({preventScroll:true});
 $('.console').scrollIntoView({block:'center',behavior:'instant'});
}
start.onclick=()=>begin(state==='paused');
function stop(){
 if(state==='playing')show('paused','On hold',score+' of 8 skills collected.','Resume');
}
pause.onclick=stop;
addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
if('IntersectionObserver' in window)new IntersectionObserver(e=>{
 if(e[0].intersectionRatio<.35)stop();
},{threshold:[.35]}).observe(sky);
sky.onpointerdown=e=>{
 if(state==='playing'){sky.setPointerCapture(e.pointerId);held=true}
};
sky.onpointerup=sky.onlostpointercapture=sky.onpointercancel=()=>held=false;
addEventListener('keydown',e=>{
 if(state!=='playing'||match||$('dialog').open)return;
 if(e.key==='Escape'||e.code==='KeyP')stop();
 if((e.code==='Space'||e.code==='ArrowUp')&&e.target===sky){
  e.preventDefault();held=true;
 }
});
addEventListener('keyup',e=>{if(e.code==='Space'||e.code==='ArrowUp')held=false});
function update(dt){
 if(grace>0){
  grace-=dt;if(!held)return;grace=0;
 }
 velocity=clamp(velocity+(held?-2.45:2.05)*dt,-1.15,1.15);
 y=clamp(y+velocity*dt,-.85,.85);
 if(abs(y)>=.85)velocity=0;
 progress+=dt/(3.85-score*.12);
 travel+=dt;burst=max(0,burst-dt);hit=max(0,hit-dt);
 if(progress>=1){
  if(abs(y-levels[score])<.34){
   hint.textContent=facts[score];score++;burst=.7;
   if(score===8)show('won','All aboard!','You collected all eight skills.','Fly again');
  }else{
   lives--;hit=.5;
   hint.textContent=abs(y-levels[score])>.53?'Balloon hit! Line up with the next ring.':'Ring missed. Aim for its center.';
   if(!lives)show('lost','Flight over',score+' of 8 skills collected. Try short taps to stay level.','Try again');
  }
  hud();progress=0;
 }
}
// Build the aircraft as a hierarchy of ellipsoids, wing spars, and a
// rotating propeller. Surface polygons are sorted in view space.
function airplane(c,x,y,size,yaw,pitch,roll,t){
 c.save();c.translate(x,y);c.scale(size,size);
 const F=joint(origin,0,0,0,yaw,pitch,roll);
 const faces=[];
 function solid(A,rx,ry,rz,palette,n=12,m=8){
  let prev;
  for(let j=0;j<=m;j++){
   let k=PI*(j/m-.5),ring=[];
   for(let i=0;i<n;i++){
    let a=2*PI*i/n;
    ring.push(A(rx*cos(k)*cos(a),ry*sin(k),rz*cos(k)*sin(a)));
   }
   if(prev)for(let i=0;i<n;i++){
    let u=(i+1)%n,p=[prev[i],ring[i],ring[u],prev[u]];
    let ax=p[2][0]-p[0][0],ay=p[2][1]-p[0][1],az=p[2][2]-p[0][2];
    let bx=p[3][0]-p[1][0],by=p[3][1]-p[1][1],bz=p[3][2]-p[1][2];
    let nx=ay*bz-az*by,ny=az*bx-ax*bz,nz=ax*by-ay*bx;
    if(nz<=0)continue;
    let light=(-nx*.45-ny*.8+nz*.4)/Math.hypot(nx,ny,nz);
    let col=palette[light>.80?0:light>.36?1:light>-.28?2:3];
    faces.push([(p[0][2]+p[2][2]+p[1][2]+p[3][2])*.25,p,col]);
   }
   prev=ring;
  }
 }
 const gold=['#ffe38a','#ffb136','#f78124','#c84920'],painted=['#fc9a76','#ff6246','#d63a35','#a22736'];
 const navy=['#74749a','#444562','#2c2b43','#191a30'],enamel=['#fffcf0','#eae6ee','#b9b9d3','#8486b3'];
 const leather=['#dd9971','#a35c42','#7f4237','#562e36'];
 solid(F,40,42,107,painted,24,12);
 solid(joint(F,0,-3,-78),20,19,57,painted);
 solid(joint(F,0,-26,-104),7,40,24,gold);
 solid(joint(F,0,-8,-98),67,6,22,gold);
 solid(joint(F,0,16,18),159,9,39,gold,28,8);
 solid(joint(F,0,0,72),38,39,26,navy);
 solid(joint(F,0,0,86),32,32,24,gold);
 solid(joint(F,0,-35,-15),29,16,32,navy);
 solid(joint(F,0,-55,-18),27,27,27,leather);
 solid(joint(F,0,-51,-4),23,19,19,['#ffdda1','#ffbf86','#f59365','#c66454']);
 solid(joint(F,0,-68,-17),29,20,29,navy);
 for(let s of [-1,1]){
  solid(joint(F,21*s,-56,-15),9,16,14,navy,8,6);
  solid(joint(F,13*s,-64,6),14,11,8,enamel,10,6);
  solid(joint(F,13*s,-64,10),11,8,7,['#efffff','#9bdeff','#489cbb','#25628b'],10,6);
  solid(joint(F,10*s,-48,13),2,4,2,navy,6,4);
  solid(joint(F,27*s,43,26,0,0,-s*.49),4,24,4,navy,6,4);
  solid(joint(F,36*s,60,29),8,17,17,navy,10,6);
  solid(joint(F,42*s,60,29),4,9,9,gold,8,6);
  solid(joint(F,115*s,14,18),9,7.4,28,enamel,8,6);
 }
 const prop=joint(F,0,0,108,0,0,t*19);
 for(let i=0;i<3;i++){
  const arm=joint(prop,0,0,0,0,0,i*2*PI/3);
  solid(joint(arm,0,34),8,34,4,navy,8,6);
  solid(joint(arm,0,62),5,6,4,enamel,8,4);
 }
 solid(joint(F,0,0,115),12,12,13,painted,10,6);
 faces.sort((a,b)=>a[0]-b[0]);
 for(let [,pts,col] of faces)path(c,pts,col,col,.8);
 c.restore();
}
function cloud(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 for(let [u,v,r] of [[-45,2,28],[42,3,31],[5,-20,46],[0,12,33]]){
  oval(c,u,v,r,r*.82,'#e2e6f6');oval(c,u,v-5,r,r*.78,'#fffdf4');
 }
 c.restore();
}
function island(c,x,y,s){
 c.save();c.translate(x,y);c.scale(s,s);
 const rim=[[-86,0],[-41,21],[30,26],[87,3],[37,-15],[-36,-17]];
 for(let i=0;i<3;i++)path(c,[rim[i],rim[i+1],[7,92]],['#684a68','#986574','#c38078'][i],null);
 path(c,rim,'#74c495',null);
 for(let [u,v,h] of [[29,4,38],[-20,3,69],[1,15,43]]){
  line(c,[[u,v],[u,v-21]],'#693e53',5);
  path(c,[[u,v-h],[u-h*.32,v-10],[u+h*.32,v-10]],'#318b7d',null);
  path(c,[[u,v-h],[u,v-10],[u+h*.32,v-10]],'#1a666d',null);
 }
 c.restore();
}
function balloon(c,x,y,r){
 c.save();c.translate(x,y);c.scale(r/30,r/30);
 path(c,[[-17,18],[-9,42],[9,42],[17,18]],null,'#654359',2);
 rect(c,-10,36,20,12,3,'#945251',null);
 oval(c,0,0,30,32,'#ca3441');oval(c,-4,-4,26,28,red);oval(c,-13,-13,5,9,'#ffb48e',null,0,.55);
 line(c,[[-7,-7],[7,7]],white,4);line(c,[[7,-7],[-7,7]],white,4);c.restore();
}
animate(sky,(c,time,w,h,dt)=>{
 if(state==='playing')update(dt);
 const narrow=w<650&&h>350,playing=state==='playing',t=playing?travel:reduced.matches?0:time;
 const mid=playing?w*.25:w*.5,H=h*.5;
 const grad=c.createLinearGradient(0,0,0,h);
 grad.addColorStop(0,'#7ec6fa');grad.addColorStop(.66,'#ffe1bc');grad.addColorStop(1,'#f5af9e');
 c.fillStyle=grad;c.fillRect(0,0,w,h);
 oval(c,w*.73,h*.39,h*.23,h*.23,'#fff3b9');
 c.save();
 if(!playing)c.globalAlpha=.62;
 for(let i=0;i<15;i++){
  let z=(i*.631+t*.055)%1;
  const scale=.2/(1.2-z);
  const X=w*.5+(i%2?1:-1)*w*(.24+(.113*i)%1)*scale;
  const Y=H+h*(.2+sin(i*54)*.96)*scale;
  cloud(c,X,Y,scale*1.9);
 }
 for(let i=0;i<6;i++){
  let z=(i*.425+t*.08)%1;
  const scale=.32/(1.23-z);
  island(c,w*.5+(i%2?1:-1)*w*.51*scale,H+h*(.19+cos(i*41)*.42)*scale,scale*w/950);
 }
 c.restore();
 if(!playing){
  const fade=narrow?c.createLinearGradient(0,0,0,h):c.createLinearGradient(0,0,w,0);
  fade.addColorStop(0,narrow?'#fff6db88':'#fff6db00');fade.addColorStop(.42,narrow?'#fff6dbba':'#fff6db00');fade.addColorStop(.55,narrow?'#fff6db00':'#fff6dbad');fade.addColorStop(1,'#fff6db00');c.fillStyle=fade;c.fillRect(0,0,w,h);
  airplane(c,narrow?mid:w*.245,h*(narrow?.73:.51)+10*sin(t*2),min(w/(narrow?350:820),h/320),1.04+.22*sin(t),.11,-.14+.08*sin(t*2),t);
  return;
 }
 const level=levels[score],depth=.44+.56*(.45*progress+.55*progress**3);
 const x=mid+(1-progress)*w*.61,center=H+level*h*.39;
 const radius=h*.39*.34*depth;
 const size=min(w/920,h/810);
 for(const s of [-1,1]){
  balloon(c,x+s*radius*.57,center+s*radius*1.71,radius*.64);
 }
 oval(c,x,center,radius*1.42,radius,null,'#503994',max(5,depth*14));
 oval(c,x,center-2,radius*1.42,radius,null,'#c3a1ff',max(3,depth*8));
 const labelY=clamp(center-radius*2.5-13,64,h-55);
 c.fillStyle=ink;c.font='bold 16px Jakarta, sans-serif';c.textAlign='center';
 c.fillText(skills[score],clamp(x,60,w-60),labelY);
 let py=H+y*h*.39;
 line(c,[[mid+size*103,py],[mid+size*114,py]],ink,3);
 airplane(c,mid,py,size,2.12+.06*sin(t*2),.09+velocity*.27,.11*sin(t*3),t);
 if(burst>0){
  const d=1-burst/.7;
  for(let i=0;i<14;i++){
   const r=(65+110*d)*size,a=i*PI/7;
   sparkle(c,mid+r*cos(a),py+r*sin(a),13*(1-d),i%2?'#fff99e':white);
  }
 }
 if(hit>0){c.fillStyle='rgba(255,50,40,'+hit*.45+')';c.fillRect(0,0,w,h)}
},50);
// Twin Match uses CSS perspective for the card deck and keyboard-native buttons.
const entries=[
 ['Omniverse','OpenUSD layers let independent teams work on a shared scene.','#c6b5ff'],
 ['AeroVerse','AeroVerse supports hands-free in-flight entertainment.','#a5e1fc'],
 ['Isaac Sim','Simulated sensors help test robotics workflows.','#ffbf96'],
 ['Unity XR','I use Unity and C# to build multiplayer VR experiences.','#a4edd0'],
 ['MCA','I study AI and Analytics at Amrita alongside my work.','#ffd38a'],
 ['Mentoring','I’ve mentored more than 500 engineers at TCS.','#ffbbd7']
];
let timer;
function shuffle(){
 clearTimeout(timer);
 let first=null,locked=false,pairs=0,moves=0;
 const deck=[...entries,...entries];
 for(let i=deck.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1));
  [deck[i],deck[j]]=[deck[j],deck[i]];
 }
 const grid=$('#cards');grid.replaceChildren();
 $('#moves').textContent='0 moves';$('#pairs').textContent='0 / 6';
 hint.textContent='Flip two cards to find a pair. Match all six.';
 deck.forEach((entry,i)=>{
  const tile=document.createElement('button');
  tile.className='tile';tile.style.setProperty('--face',entry[2]);
  const label='Card '+(i+1);
  tile.setAttribute('aria-label',label);
  tile.innerHTML='<span><img src="assets/mark.svg" alt=""></span><span aria-hidden="true">'+entry[0]+'</span>';
  grid.appendChild(tile);
  tile.onclick=()=>{
   if(locked||tile.classList.contains('open'))return;
   tile.classList.add('open');tile.setAttribute('aria-label',entry[0]);
   if(!first){first={tile,entry,label};return}
   $('#moves').textContent=++moves+(moves===1?' move':' moves');
   if(first.entry===entry){
    first.tile.disabled=tile.disabled=true;first=null;
    $('#pairs').textContent=++pairs+' / 6';
    hint.textContent=pairs===6?'All six pairs in '+moves+' moves! '+entry[1]:entry[1];
   }else{
    locked=true;
    timer=setTimeout(()=>{
     first.tile.classList.remove('open');tile.classList.remove('open');
     first.tile.setAttribute('aria-label',first.label);tile.setAttribute('aria-label',label);
     locked=false;first=null;
    },960);
   }
  };
 });
}
all('.switch button').forEach((button,i)=>button.onclick=()=>{
 if(match===!!i)return;
 match=!!i;stop();
 $('#flight').hidden=match;$('#match').hidden=!match;
 all('.switch button').forEach(b=>b.setAttribute('aria-pressed',b===button));
 if(match)shuffle();else hint.textContent=instructions;
 $('.switch').scrollIntoView({block:'start'});
});
$('#reset').onclick=()=>match?shuffle():begin();
})();
