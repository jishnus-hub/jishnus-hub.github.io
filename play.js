'use strict';
(() => {
const sky=$('#sky'),hint=$('#hint'),splash=$('.splash'),start=$('#start'),pause=$('#pause');
const skills=['Unity','Python','OpenXR','GenAI','OpenUSD','ROS 2','Isaac Sim','Omniverse'];
const facts=['Unity and C# power my XR projects.','Python connects AI services to interactive 3D scenes.','OpenXR brings gaze and gesture input to VR.','My Unity editor tool turns prompts into game prototypes.','OpenUSD composes layers of a digital twin.','ROS 2 connects robots and simulations.','Isaac Sim models robots and sensors.','Omniverse brings digital twin scenes together.'];
const runner=$('#runner'),pad=$('#flightPad'),stick=$('#stick'),trigger=$('#padFire');
const handheld=matchMedia('(max-width:1024px), (any-pointer:coarse), (hover:none), (orientation:landscape) and (max-height:540px)');
const instructions=()=>handheld.matches?'Use the joystick to steer. Hold Fire to shoot balloons and barriers.':'Steer with WASD, arrows or the mouse. Click or press Space to fire.';
const duelTip='Dodge the red missile path. Hit the rival plane six times to win.';
const keys={KeyW:'up',KeyS:'down',KeyA:'left',KeyD:'right',ArrowUp:'up',ArrowDown:'down',ArrowLeft:'left',ArrowRight:'right'};
const shipHP=6;
let boss=null,enemyShots=[],stickId=null,fireId=null,stickX=0,stickY=0;
const limitX=()=>boss ? .46 : barrier ? .27 : .88;
const aim='Line up with the moving bullseye and fire to break the barrier.';
const fire=$('#fire');
let barrier=null,shots=[],reload=0;
const orange='#ff8038',red='#ed543c',blue='#444c84';
let state='intro',score=0,lives=3,travel=0,hit=0,burst=0;
let x=.23,y=.5,tx=x,ty=y,bank=0,ring,trail=[],spark=[],pressed=new Set();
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
 ring={x:1.07,y:base,base,phase:Math.random()*PI*2,enemy:base>.5?base-.38:base+.38,balloonX:1.07};
}
// Rings stop spawning until the current gate has actually been destroyed.
function gate(retry=false){
 const base=({2:.34,4:.7,6:.43})[score];
 barrier={x:1.04,y:base,base,time:0};
 tx=min(tx,.27);shots=[];reload=0;fire.classList.add('ready');
 hint.textContent=retry?'Barrier hit. Try again. '+aim:aim;
}
function launch(){
 if(state!=='playing'||reload>0||boss?.hp===0)return;
 shots.push({x,y});fx.play('launch');
 reload=.32;
}
fire.onclick=()=>{launch();sky.focus({preventScroll:true})};
function encounter(){
 boss={x:1.09,y:.48,age:0,hp:shipHP,next:1.95,lock:null,damage:0,down:0};
 ring=barrier=null;enemyShots=[];shots=[];reload=0;
 tx=min(tx,.35);hint.textContent=duelTip;
 fire.classList.add('ready');hud();
}
function duel(dt,w,h,r){
 const b=boss;
 b.age+=dt;b.damage=max(0,b.damage-dt);
 if(!b.hp){
  b.down+=dt;
  if(b.down>.85)show('won','Sky clear!','Eight skills collected and the rival plane defeated.','Fly again');
  return;
 }
 b.x=.812+max(0,.29-b.age*.33)+.036*sin(b.age*1.49);
 b.y=.50+.24*sin(b.age*1.39)+.055*sin(b.age*3.3);
 const interval=b.hp>3?2.02:1.48;
 b.next-=dt;
 if(b.next<=.6&&!b.lock)b.lock={x,y};
 if(b.next<=0){
  const sx=b.x-.05,sy=b.y,vx=b.hp>3?-.61:-.71;
  const vy=(b.lock.y-sy)*(-vx)/max(.2,sx-b.lock.x);
  enemyShots.push({x:sx,y:sy,vx,vy});
  fx.play('launch');b.next=interval;b.lock=null;
 }
 for(let j=enemyShots.length-1;j>=0;j--){
  const p=enemyShots[j];p.x+=dt*p.vx;p.y+=dt*p.vy;
  const intercept=shots.findIndex(s=>Math.hypot((s.x-p.x)*w,(s.y-p.y)*h)<r*.52);
  if(intercept>=0){
   shots.splice(intercept,1);enemyShots.splice(j,1);shatter(p.x,p.y);continue;
  }
  if(!hit&&Math.hypot((p.x-x)*w,(p.y-y)*h)<r*.81){
   enemyShots.splice(j,1);shatter(x,y);lives--;hit=1;hud();
   if(!lives){
    show('lost','Shot down','The rival plane won this round. Retry the duel with three lives.','Retry boss');return;
   }
  }else if(p.x<-.1||p.y<-.18||p.y>1.18)enemyShots.splice(j,1);
 }
 for(let j=shots.length-1;j>=0;j--){
  const p=shots[j];p.x+=dt*1.45;
  if(b.age>.65&&Math.hypot((p.x-b.x)*w*.68,(p.y-b.y)*h)<r*1.06){
   shots.splice(j,1);b.hp--;b.damage=.16;hud();
   if(b.hp){
    fx.play('bump');
    for(let i=0;i<7;i++)spark.push({px:p.x,py:p.y,vx:cos(i*2.4)*.12,vy:sin(i*2.4)*.22,life:.36,col:'#ffe98d'});
   }else{
    shatter(b.x,b.y);enemyShots=[];shots=[];b.lock=null;
    hint.textContent='Rival defeated. All eight skills collected!';break;
   }
  }else if(p.x>1.1)shots.splice(j,1);
 }
}
function shatter(px,py){
 fx.play('burst');
 spark=Array.from({length:42},(_,i)=>({px,py,vx:cos(i*2.4)*(.09+.25*Math.random()),vy:sin(i*2.4)*(.13+.4*Math.random()),life:.8,col:[orange,'#ffdc67',white,RobotLab.colours[0]][i%4]}));
}
function obstacles(dt,w,h){
 const r=radius(w,h);
 if(barrier){
  barrier.time+=dt;
  barrier.x-=dt*(.173+.007*score);
  barrier.y=barrier.base+.08*sin(barrier.time*(1.7+score*.1));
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
  }else if(!barrier&&!ring.popped&&abs(p.x-ring.balloonX)*w<r*.89&&abs(p.y-ring.enemy)*h<r*.81){
   shots.splice(i,1);ring.popped=true;shatter(ring.balloonX,ring.enemy);
  }else if(p.x>1.08)shots.splice(i,1);
 }
 if(barrier&&barrier.x<=x+.11){
  lives--;hit=.42;fx.play('bump');hud();
  if(lives)gate(true);
  else show('lost','Flight over','The barrier stopped you. Aim at the bullseye and fire.','Try again');
 }
}
function hud(){
 $('#bossStatus').hidden=!boss||state!=='playing';
 $('#bossHP').value=boss?.hp??shipHP;
 $('#score').textContent=score+' / 8';
 $('#lives').textContent=lives+(lives===1?' life':' lives');
}
function show(mode,title,desc,button){
 state=mode;runner.classList.remove('flying');clearInput();hud();updatePad();theme.pause();if(mode==='paused')fx.stop();
 splash.hidden=false;pause.hidden=fire.hidden=true;
 $('.splash h3').textContent=title;$('.splash p').textContent=desc;start.textContent=button;
 if(mode==='won'||mode==='lost'){
  hint.textContent=instructions();
  const message=mode==='won'?'All 8 rings collected. You defeated the rival plane!':
   boss?'You collected all 8 rings. Take on the rival again with three fresh lives.':
   score+' of 8 rings collected. '+(barrier?'Aim at the moving bullseye to break the barrier.':'Dodge the balloons and aim for the centre of each ring.');
  gameResult(runner,mode,mode==='won'?'You win!':'You lost!',message,start);
 }
}
function begin(resume=false,retryBoss=false){
 clearInput();
 if(!resume){
  enemyShots=[];boss=null;score=travel=hit=burst=bank=0;lives=3;trail=[];spark=[];ring=null;
  x=tx=.23;y=ty=.5;barrier=null;shots=[];reload=0;fire.classList.remove('ready');
  if(retryBoss){score=8;encounter()}else spawn();
  theme.currentTime=0;
 }
 state='playing';$('#runner').classList.add('flying');splash.hidden=true;pause.hidden=fire.hidden=false;
 updatePad();hud();hint.textContent=boss?duelTip:barrier?aim:instructions();soundtrack();fx.load();
 sky.focus({preventScroll:true});
 $('#runner').scrollIntoView({block:'center',behavior:'instant'});
}
start.onclick=()=>begin(state==='paused',state==='lost'&&!!boss);
function stop(){
 if(state==='playing')show('paused','On hold',boss?'Final duel. '+boss.hp+' hits remaining.':score+' of 8 skills collected.','Resume');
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
// Touch steering uses relative stick travel. Each thumb captures its own pointer.
function centerStick(){
 stickId=null;stickX=stickY=0;stick.classList.remove('engaged');
 stick.querySelector('span').style.transform='none';
}
function clearInput(){
 pressed.clear();centerStick();fireId=null;trigger.classList.remove('engaged');
}
function updatePad(){
 runner.classList.toggle('with-pad',handheld.matches);
 pad.hidden=!handheld.matches;
 trigger.disabled=state!=='playing';
 stick.setAttribute('aria-disabled',state!=='playing');
 fire.hidden=handheld.matches||state!=='playing';
 if(state==='intro'||state==='paused'&&!boss&&!barrier)hint.textContent=instructions();
}
handheld.addEventListener('change',()=>{clearInput();updatePad();if(state==='playing')hint.textContent=boss?duelTip:barrier?aim:instructions()});
updatePad();
function tiltStick(e){
 if(e.pointerId!==stickId)return;
 const b=stick.getBoundingClientRect(),dx=e.clientX-b.left-b.width/2,dy=e.clientY-b.top-b.height/2;
 const travel=b.width*.29,len=Math.hypot(dx,dy),gain=clamp((len/travel-.1)/.9,0,1)/max(.01,len);
 stickX=dx*gain;stickY=dy*gain;
 stick.querySelector('span').style.transform='translate('+stickX*travel+'px,'+stickY*travel+'px)';
}
stick.onpointerdown=e=>{
 if(stickId!==null||state!=='playing')return;
 e.preventDefault();stickId=e.pointerId;stick.setPointerCapture(stickId);
 stick.classList.add('engaged');tiltStick(e);
};
stick.onpointermove=tiltStick;
stick.onpointerup=stick.onlostpointercapture=stick.onpointercancel=e=>{if(stickId===e.pointerId)centerStick()};
trigger.onpointerdown=e=>{
 if(fireId!==null||state!=='playing')return;
 e.preventDefault();fireId=e.pointerId;trigger.setPointerCapture(fireId);
 trigger.classList.add('engaged');launch();
};
trigger.onpointerup=trigger.onpointercancel=trigger.onlostpointercapture=e=>{
 if(e.pointerId===fireId){fireId=null;trigger.classList.remove('engaged')}
};
trigger.onclick=e=>{if(e.detail===0)launch()};
function steer(e){
 if(state!=='playing'||e.pointerType!=='mouse'||stickId!==null)return;
 const r=sky.getBoundingClientRect();
 tx=clamp((e.clientX-r.x)/r.width,.11,limitX());
 ty=clamp((e.clientY-r.y)/r.height,.13,.89);
}
sky.onpointerdown=e=>{
 if(state!=='playing'||e.pointerType!=='mouse')return;
 sky.focus({preventScroll:true});steer(e);if(e.button===0)launch();
};
sky.onpointermove=steer;
addEventListener('keydown',e=>{
 if(state!=='playing'||e.altKey||e.ctrlKey||e.metaKey||e.target?.matches?.('input,textarea,select,[contenteditable]'))return;
 if(e.key==='Escape'||e.code==='KeyP'){stop();return}
 if(e.code==='Space'&&(!e.target?.closest?.('button')||e.target===fire||e.target===trigger)){
  e.preventDefault();if(!e.repeat)launch();pressed.add(e.code);return;
 }
 if(keys[e.code]){e.preventDefault();pressed.add(e.code)}
});
addEventListener('keyup',e=>pressed.delete(e.code));
function finish(got,collision=false){
 if(got){
  hint.textContent=facts[score];score++;burst=.68;fx.play('ring');
  if(score===8){encounter();return}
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
 const down=d=>{for(const key of pressed)if(keys[key]===d)return 1;return 0};
 const dx=down('right')-down('left')+stickX,dy=down('down')-down('up')+stickY;
 const speed=.67*dt/max(1,Math.hypot(dx,dy));
 tx=clamp(tx+speed*dx,.11,limitX());
 ty=clamp(ty+speed*1.55*dy,.13,.89);
 const blend=1-Math.exp(-5.65*dt);
 bank+=(clamp((ty-y)*2,-.36,.36)-bank)*blend;
 // The camera pulls back for a gate, leaving room for several shots.
 x+=(tx-x)*blend;y+=(ty-y)*blend;
 travel+=dt;hit=max(0,hit-dt);burst=max(0,burst-dt);
 trail.unshift({x,y});if(trail.length>22)trail.pop();
 for(const p of spark){p.px+=p.vx*dt;p.py+=p.vy*dt;p.life-=dt;p.vy+=dt*.3}
 reload=max(0,reload-dt);
 if(fireId!==null||pressed.has('Space'))launch();
 spark=spark.filter(p=>p.life>0);
 if(boss){duel(dt,w,h,radius(w,h));return}
 const approaching=!!barrier;
 obstacles(dt,w,h);
 if(approaching)return;
 ring.x-=dt*(.215+.014*score);
 ring.y=ring.base+.04*sin(travel*2+ring.phase);
 ring.balloonX-=dt*(.25+.016*score);
 ring.enemy=ring.base+(ring.base>.5?-.38:.38)+.055*sin(travel*2.45+ring.phase);
 const r=radius(w,h);
 if(Math.hypot((ring.x-x)*w,(ring.y-y)*h)<r*1.1)finish(true);
 else if(!ring.popped&&Math.hypot((ring.balloonX-x)*w,(ring.enemy-y)*h)<r*.92)finish(false,true);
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
// A swept-wing rival with a fixed aim point during its warning window.
function drawBoss(c,w,h,r,t){
 const b=boss;
 const px=b.x*w,py=b.y*h;
 if(b.lock){
  const lx=b.lock.x*w,ly=b.lock.y*h;
  c.save();c.setLineDash([7,7]);c.lineDashOffset=-t*44;
  line(c,[[(b.x-.05)*w,py],[lx,ly]],'#ca233d',2.6);
  c.restore();
  const a=r*(.52+b.next*.92);
  oval(c,lx,ly,a,a,'#ff694625','#c92b45',3);
  for(let j=0;j<4;j++){
   const u=cos(j*PI/2)*a,v=sin(j*PI/2)*a;
   line(c,[[lx+u*.88,ly+v*.88],[lx+u*1.26,ly+v*1.26]],'#be1837',3);
  }
 }
 for(const p of enemyShots)missile(c,p,w,h,r,t);
 if(!b.hp)return;
 c.save();c.translate(px,py);
 const scale=min(r/38,w/590);
 c.scale(scale,scale);
 const F=joint(origin,0,0,0,-.14+.09*sin(t*2),.37+.18*cos(t*1.39),-.10*cos(b.age*1.39));
 const steel=b.damage>0?'#ffd8ad':'#524d76',scarlet='#ff405e';
 const poly=(points,col,edge=ink)=>path(c,points.map(a=>F(...a)),col,edge,2.1);
 for(const side of [-1,1]){
  const v=side*27;
  poly([[1,4,0],[56,2,side*66],[70,3,side*61],[47,1,0]],steel);
  poly([[37,3,side*44],[56,2,side*66],[70,3,side*61],[62,2,side*44]],scarlet);
  poly([[52,-9,0],[67,-40,side*12],[83,-40,side*12],[76,4,0]],'#353450');
  poly([[66,-35,side*12],[82,-35,side*12],[83,-40,side*12],[67,-40,side*12]],scarlet);
  if(side===-1){
   poly([[-53,-4,2],[-23,-31,0],[6,-30,0],[28,-4,0]],'#37324f');
   poly([[-48,-6,1],[-21,-27,1],[2,-26,1],[16,-6,1]],'#ce264e');
   poly([[-39,-9,1],[-19,-25,1],[-11,-25,1],[-24,-9,1]],'#ffab94',null);
   shell(c,F,119,35,41,12,steel,'#343452',ink,2);
   poly([[-85,1,1],[-39,-16,7],[-42,14,7]],steel);
   poly([[-85,1,1],[-43,4,17],[-42,14,7]],'#36334e');
   poly([[-46,-7,22],[-12,-13,22],[-21,1,22],[-39,1,22]],ink);
   poly([[-43,-5,23],[-19,-9,23],[-24,-2,23],[-38,-2,23]],'#ff3357',null);
   poly([[-39,8,22],[-19,5,22],[-28,12,22]],white,null);
  }
  poly([[60,-6,v],[94+7*sin(t*41),3,v],[60,10,v]],'#ff7337',null);
  poly([[61,-2,v],[81+6*cos(t*44),3,v],[61,7,v]],'#ffe47b',null);
  shell(c,joint(F,36,3,v),57,19,19,5,'#676384',ink,ink,1.7);
  shell(c,joint(F,53,3,v),7,20,20,2,scarlet,'#bd2142',ink,1.4);
 }
 c.restore();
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
 if(p.vx)c.rotate(Math.atan2(p.vy*h,p.vx*w));
 c.scale(scale,scale);
 path(c,[[-10,-5],[-28-7*sin(t*62),0],[-10,5]],'#ffb32e',null);
 path(c,[[-6,0],[-15,-10],[-4,-8],[2,0],[-4,8],[-15,10]],red,ink,1.8);
 rect(c,-12,-5,23,10,4,p.vx?'#fb4061':white,ink,2);
 path(c,[[5,-5],[15,0],[5,5]],red,ink,1.8);
 c.restore();
}
animate(sky,(c,time,w,h,dt)=>{
 if(state==='playing')update(dt,w,h);
 const playing=state==='playing',t=playing?travel:reduced.matches?0:time;
 const narrow=innerWidth<=760&&!matchMedia('(orientation:landscape) and (max-height:540px)').matches;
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
 const px=w*x,py=h*y,gx=w*(ring?.x??0),gy=h*(ring?.y??0),r=radius(w,h);
 const size=min(w/1050,h/865);
 for(let i=1;i<trail.length;i++){
  const p=trail[i],u=i/trail.length;
  c.globalAlpha=.56*(1-u);
  oval(c,p.x*w-size*(122+i*12),p.y*h+2*sin(t*12+i),size*(13+i*.6),size*(8+i*.5),white);
 }
 c.globalAlpha=1;
 if(boss)drawBoss(c,w,h,r,t);
 else if(barrier)drawGate(c,w,h,r,t);
 else{
 if(!ring.popped)balloon(c,ring.balloonX*w,h*ring.enemy,r*.69);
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
 if(hit>0){c.fillStyle='rgba(236,40,24,'+min(hit,.42)*.46+')';c.fillRect(0,0,w,h)}
 if(burst>0){c.fillStyle=ink;c.font='800 18px Jakarta, sans-serif';c.textAlign='center';c.fillText('+1',px,max(26,py-45-(.68-burst)*54))}
},50);
})();
