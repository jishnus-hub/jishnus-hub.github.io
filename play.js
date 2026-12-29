'use strict';
(() => {
const sky=$('#sky'),hint=$('#hint'),splash=$('.splash'),start=$('#start'),pause=$('#pause');
const skills=['Unity','Python','OpenXR','GenAI','OpenUSD','ROS 2','Isaac Sim','Omniverse'];
const facts=['Unity and C# power my XR projects.','Python connects AI services to interactive 3D scenes.','OpenXR brings gaze and gesture input to VR.','My Unity editor tool turns prompts into game prototypes.','OpenUSD composes layers of a digital twin.','ROS 2 connects robots and simulations.','Isaac Sim models robots and sensors.','Omniverse brings digital twin scenes together.'];
const instructions='Steer through rings. Click, press Space or tap Fire to shoot balloons and barriers.';
const aim='Line up with the bullseye. Click, press Space or tap Fire.';
const fire=$('#fire');
let barrier=null,shots=[],reload=0;
const orange='#ff8038',red='#ed543c',blue='#444c84';
let state='intro',score=0,lives=3,travel=0,hit=0,burst=0;
let x=.23,y=.5,tx=x,ty=y,bank=0,ring,trail=[],spark=[],pressed=new Set(),dragging=false;
const theme=new Audio();
theme.preload='none';theme.src='assets/drift.mp3';theme.loop=true;theme.volume=.34;
const fx=gameAudio('flightSound',{ring:[.58],bump:[.46],launch:[.48,2],burst:[.62,2]});
let music=true;
try{music=(localStorage.flightMusic??localStorage.flightSound)!=='off'}catch{}
function soundtrack(){
 const audible=music&&!siteMuted;
 $('#music').setAttribute('aria-pressed',audible);
 $('#music').textContent=audible?'Music on':'Music off';
 $('#music').disabled=siteMuted;
 $('#music').title=siteMuted?'Unmute all sounds to use this control':'';
 if(audible&&state==='playing')theme.play().catch(()=>{});
 else theme.pause();
}
soundtrack();
addEventListener('mutechange',soundtrack);
$('#music').onclick=()=>{
 music=!music;remember('flightMusic',music?'on':'off');soundtrack();
 if(state==='playing')sky.focus({preventScroll:true});
};
fx.bind($('#sound'),'SFX',()=>{if(state==='playing')sky.focus({preventScroll:true})});
function spawn(){
 const previous=ring?.base??.5;
 const choices=[.23,.37,.51,.66,.79].filter(v=>abs(previous-v)>.19);
 const base=choices[Math.floor(Math.random()*choices.length)];
 ring={x:1.07,y:base,base,phase:Math.random()*PI*2,enemy:base>.5?base-.38:base+.38};
}
// Rings stop spawning until the current gate has actually been destroyed.
function gate(retry=false){
 const base=({2:.34,4:.7,6:.43})[score];
 barrier={x:1.04,y:base,base,time:0};
 shots=[];reload=0;fire.classList.add('ready');
 hint.textContent=retry?'Barrier hit. Try again. '+aim:aim;
}
function launch(){
 if(state!=='playing'||reload>0)return;
 shots.push({x,y});fx.play('launch');
 reload=.36;
}
fire.onclick=()=>{launch();sky.focus({preventScroll:true})};
function shatter(px,py){
 fx.play('burst');
 spark=Array.from({length:42},(_,i)=>({px,py,vx:cos(i*2.4)*(.09+.25*Math.random()),vy:sin(i*2.4)*(.13+.4*Math.random()),life:.8,col:[orange,'#ffdc67',white,RobotLab.colours[0]][i%4]}));
}
function obstacles(dt,w,h){
 const r=radius(w,h);
 if(barrier){
  barrier.time+=dt;
  barrier.x-=dt*(.144+.006*score);
  barrier.y=barrier.base+.05*sin(barrier.time*(1.2+score*.09));
 }
 for(let i=shots.length-1;i>=0;i--){
  const p=shots[i];
  p.x+=dt*1.45;
  if(barrier&&p.x>=barrier.x-r*.26/w){
   shots.splice(i,1);
   if(abs(p.y-barrier.y)*h<r*1.06){
    shatter(barrier.x,barrier.y);barrier=null;shots=[];
    fire.classList.remove('ready');
    hint.textContent='Barrier cleared. Fly through the next ring.';
    spawn();return;
   }
   fx.play('bump');hint.textContent='Missed. '+aim;
  }else if(!barrier&&!ring.popped&&abs(p.x-ring.x)*w<r*.89&&abs(p.y-ring.enemy)*h<r*.81){
   shots.splice(i,1);ring.popped=true;shatter(ring.x,ring.enemy);
  }else if(p.x>1.08)shots.splice(i,1);
 }
 if(barrier&&barrier.x<=x+.11){
  lives--;hit=.42;fx.play('bump');hud();
  if(lives)gate(true);
  else show('lost','Flight over','The barrier stopped you. Aim at the bullseye and fire.','Try again');
 }
}
function hud(){
 $('#score').textContent=score+' / 8';
 $('#lives').textContent=lives+(lives===1?' life':' lives');
}
function show(mode,title,desc,button){
 state=mode;$('#runner').classList.remove('flying');pressed.clear();dragging=false;theme.pause();if(mode==='paused')fx.stop();
 splash.hidden=false;pause.hidden=fire.hidden=true;
 $('.splash h3').textContent=title;$('.splash p').textContent=desc;start.textContent=button;
}
function begin(resume=false){
 if(!resume){
  score=travel=hit=burst=bank=0;lives=3;trail=[];spark=[];ring=null;
  x=tx=.23;y=ty=.5;barrier=null;shots=[];reload=0;fire.classList.remove('ready');spawn();hud();theme.currentTime=0;
 }
 state='playing';$('#runner').classList.add('flying');splash.hidden=true;pause.hidden=fire.hidden=false;
 hint.textContent=barrier?aim:instructions;soundtrack();fx.load();
 sky.focus({preventScroll:true});
 $('#runner').scrollIntoView({block:'center',behavior:'instant'});
}
start.onclick=()=>begin(state==='paused');
function stop(){
 if(state==='playing')show('paused','On hold',score+' of 8 skills collected.','Resume');
}
pause.onclick=stop;
$('#reset').onclick=()=>begin();
addEventListener('blur',stop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
function visibility(){
 if(state!=='playing')return;
 const r=sky.getBoundingClientRect();
 if(min(innerHeight,r.bottom)-max(0,r.top)<min(innerHeight,r.height)*.28)stop();
}
addEventListener('scroll',visibility,{passive:true});
function steer(e){
 if(state!=='playing'||(!dragging&&e.pointerType!=='mouse'))return;
 const r=sky.getBoundingClientRect();
 tx=clamp((e.clientX-r.x)/r.width,.11,.89);
 ty=clamp((e.clientY-r.y)/r.height,.12,.89);
}
sky.onpointerdown=e=>{
 if(state!=='playing')return;
 sky.focus({preventScroll:true});
 dragging=true;sky.setPointerCapture(e.pointerId);steer(e);
 if(e.button===0&&e.pointerType!=='touch')launch();
};
sky.onpointermove=steer;
sky.onpointerup=sky.onlostpointercapture=sky.onpointercancel=()=>dragging=false;
addEventListener('keydown',e=>{
 if(state!=='playing')return;
 if(e.key==='Escape'||e.code==='KeyP')stop();
 if(e.code==='Space'&&e.target===sky){e.preventDefault();if(!e.repeat)launch();return}
 if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code)&&e.target===sky){
  e.preventDefault();pressed.add(e.code);
 }
});
addEventListener('keyup',e=>pressed.delete(e.code));
function finish(got,collision=false){
 if(got){
  hint.textContent=facts[score];score++;burst=.68;fx.play('ring');
  if(score===8)show('won','All aboard!','You collected all eight skills.','Fly again');
 }else{
  lives--;hit=.42;fx.play('bump');
  hint.textContent=collision?'Balloon hit. Watch for the red markers.':'Ring missed. Guide the pilot through its centre.';
  if(!lives)show('lost','Flight over',score+' of 8 skills collected.','Try again');
 }
 const px=x,py=y;
 spark=Array.from({length:22},(_,i)=>({px,py,vx:cos(i*2.4)*(.04+.17*Math.random()),vy:sin(i*2.4)*(.09+.25*Math.random()),life:.7,col:got?['#fff','#ffcd49',RobotLab.colours[0]][i%3]:orange}));
 hud();
 if(got&&[2,4,6].includes(score))gate();else spawn();
}
function update(dt,w,h){
 const speed=.62*dt;
 tx=clamp(tx+speed*(Number(pressed.has('ArrowRight'))-Number(pressed.has('ArrowLeft'))),.11,.89);
 ty=clamp(ty+speed*1.45*(Number(pressed.has('ArrowDown'))-Number(pressed.has('ArrowUp'))),.12,.89);
 const blend=1-Math.exp(-5.65*dt);
 bank+=(clamp((ty-y)*2,-.36,.36)-bank)*blend;
 // The camera pulls back for a gate, leaving room for several shots.
 x+=((barrier?min(tx,.26):tx)-x)*blend;y+=(ty-y)*blend;
 travel+=dt;hit=max(0,hit-dt);burst=max(0,burst-dt);
 trail.unshift({x,y});if(trail.length>22)trail.pop();
 for(const p of spark){p.px+=p.vx*dt;p.py+=p.vy*dt;p.life-=dt;p.vy+=dt*.3}
 reload=max(0,reload-dt);
 const approaching=!!barrier;
 obstacles(dt,w,h);
 if(approaching)return;
 ring.x-=dt*(.215+.014*score);
 ring.y=ring.base+.04*sin(travel*2+ring.phase);
 const r=radius(w,h);
 if(Math.hypot((ring.x-x)*w,(ring.y-y)*h)<r*1.1)finish(true);
 else if(!ring.popped&&Math.hypot((ring.x-x)*w,(ring.enemy-y)*h)<r*.92)finish(false,true);
 else if(ring.x<-.05)finish(false);
}
function radius(w,h){return clamp(min(w*.096,h*.106),24,62)}
$('#runner').addEventListener('deactivate',()=>{stop();fx.stop()});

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
function drawGate(c,w,h,r,t){
 c.save();c.translate(barrier.x*w,0);
 const l=r*.44;
 rect(c,-l,-5,l*2,h+10,0,'#393653',ink,3);
 for(let i=-1;i<h/(l*1.8);i++){
  const z=i*l*1.8;
  path(c,[[-l,z+l*.96],[l,z],[l,z+l*.91],[-l,z+l*1.87]],'#ffbf3f',null);
 }
 for(let side of [-1,1])line(c,[[l*side,0],[l*side,h]],ink,3);
 c.translate(0,barrier.y*h);
 oval(c,0,0,r*1.12,r*1.12,white,ink,4);
 for(const n of [.94,.69,.46,.22])oval(c,0,0,r*n,r*n,(n===.94||n===.46)?red:white);
 c.globalAlpha=.48+.23*cos(7*t);
 c.setLineDash([5,8]);line(c,[[-w,0],[-r*1.12,0]],ink,2);
 c.restore();
}
function missile(c,p,w,h,r,t){
 c.save();c.translate(p.x*w,p.y*h);
 const scale=clamp(r/42,.65,1.12);
 c.scale(scale,scale);
 path(c,[[-10,-5],[-28-7*sin(t*62),0],[-10,5]],'#ffb32e',null);
 path(c,[[-6,0],[-15,-10],[-4,-8],[2,0],[-4,8],[-15,10]],red,ink,1.8);
 rect(c,-12,-5,23,10,4,white,ink,2);
 path(c,[[5,-5],[15,0],[5,5]],red,ink,1.8);
 c.restore();
}
animate(sky,(c,time,w,h,dt)=>{
 if(state==='playing')update(dt,w,h);
 const playing=state==='playing',t=playing?travel:reduced.matches?0:time;
 const narrow=w<650&&h>350;
 const skyBlue=c.createLinearGradient(0,0,0,h);
 skyBlue.addColorStop(0,'#83cafa');skyBlue.addColorStop(.64,'#ffe0b5');skyBlue.addColorStop(1,'#ffb7ac');
 c.fillStyle=skyBlue;c.fillRect(0,0,w,h);
 oval(c,w*.74,h*.35,h*.2,h*.2,'#fff3bc');
 for(let i=0;i<12;i++){
  const z=(i*.317)%1,sp=.021+.026*z;
  const X=(((i*.615-t*sp)%1+1)%1)*(w+300)-150;
  const Y=h*(.11+.72*((i*.423)%1));
  cloud(c,X,Y,(.33+z*.69)*min(1,w/650));
 }
 for(let i=0;i<6;i++){
  const z=(i*.75)%1;
  const X=(((i*.315-t*(.046+.035*z))%1+1)%1)*(w+280)-140;
  island(c,X,h*(.76+.18*sin(i*5.55)),(.45+z*.7)*min(1,w/550));
 }
 if(!playing){
  const fade=narrow?c.createLinearGradient(0,0,0,h):c.createLinearGradient(0,0,w,0);
  fade.addColorStop(0,narrow?'#fff6dbbb':'#fff6db00');fade.addColorStop(.42,narrow?'#fff6dbcc':'#fff6db00');fade.addColorStop(.55,narrow?'#fff6db00':'#fff6dbbe');fade.addColorStop(1,narrow?'#fff6db00':'#fff6db99');c.fillStyle=fade;c.fillRect(0,0,w,h);
  airplane(c,narrow?w*.5:w*.245,h*(narrow?.735:.51)+8*sin(t*2),min(w/(narrow?350:820),h/330),1.45+.06*sin(t),.1,-.06+.06*sin(t*2),t);
  return;
 }
 const px=w*x,py=h*y,gx=w*ring.x,gy=h*ring.y,r=radius(w,h);
 const size=min(w/1050,h/865);
 for(let i=1;i<trail.length;i++){
  const p=trail[i],u=i/trail.length;
  c.globalAlpha=.56*(1-u);
  oval(c,p.x*w-size*(122+i*12),p.y*h+2*sin(t*12+i),size*(13+i*.6),size*(8+i*.5),white);
 }
 c.globalAlpha=1;
 if(barrier)drawGate(c,w,h,r,t);
 else{
 if(!ring.popped)balloon(c,gx,h*ring.enemy,r*.69);
 c.save();c.translate(gx,gy);
 c.shadowColor=RobotLab.colours[1];c.shadowBlur=14;
 oval(c,0,0,r*.85,r,'#ffffff29',RobotLab.colours[1],r*.25);
 c.shadowBlur=0;
 oval(c,0,0,r*.85,r,null,RobotLab.colours[2],r*.13);
 for(let i=0;i<4;i++)sparkle(c,r*.86*cos(t*2+i*PI*.5),r*sin(t*2+i*PI*.5),r*.18);
 c.restore();
 const label=skills[score],lx=clamp(gx,54,w-54),ly=gy>h*.38?gy-r-24:gy+r+24;
 if(gx<w+5&&gx>-2){
  c.font='bold '+(narrow?12:14)+'px Jakarta, sans-serif';c.textAlign='center';
  const width=c.measureText(label).width+22;
  rect(c,lx-width/2,ly-13,width,26,13,ink,null);
  c.fillStyle=white;c.fillText(label,lx,ly+5);
 }
 }
 for(const p of shots)missile(c,p,w,h,r,t);
 airplane(c,px,py,size,PI*.5,.10,bank,t);
 for(const p of spark)if(p.life>0){
  c.globalAlpha=min(1,p.life*3);
  sparkle(c,p.px*w,p.py*h,min(12,r*.24)*p.life*1.55,p.col);
 }
 c.globalAlpha=1;
 if(hit>0){c.fillStyle='rgba(236,40,24,'+hit*.46+')';c.fillRect(0,0,w,h)}
 if(burst>0){c.fillStyle=ink;c.font='800 18px Jakarta, sans-serif';c.textAlign='center';c.fillText('+1',px,max(26,py-45-(.68-burst)*54))}
},50);
})();
