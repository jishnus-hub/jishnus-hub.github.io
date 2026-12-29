'use strict';
(() => {
 const panel=$('#cats'),canvas=$('#tower'),cover=$('.catIntro'),title=$('.catIntro h3');
 const start=$('#stackStart'),pause=$('#catPause'),hint=$('#stackHint');
 const sounds=gameAudio('towerSound',{plop:[.47,2],cat:[.34]});
 const fur=[
  ['#ffb559','#dc7838','#fff3d8'],['#a1b7dd','#647dae','#f9f6ff'],
  ['#f899a5','#ce586d','#fff2ea'],['#ffefda','#cb946a','#fffdf4'],
  ['#ab93e6','#7964bc','#fff3ff'],['#76d8c1','#389f9c','#eafff6'],
  ['#545168','#292637','#e2e0f2'],['#f4ce77','#af7726','#fffbda']
 ];
 let best=0;
 try{best=Math.max(0,parseInt(localStorage.catBest,10)||0)}catch{}
 const step=79,ground=520,spawnY=181;
 let mode='intro',phase='move',count=0,body,stack=[],particles=[],last=0,tag='',camera=0;
 let elapsed=0,half=320,landing=null;
 // Use active play time, independent of the score animation and gravity.
 const spawnDelay=seconds=>.44-.28*clamp(seconds/50,0,1);
 const gravity=1870,drag=3.4;
 const speed=()=>clamp(half*1.07,140,330)*(1+min(count,22)*.043);
 const support=()=>count?65-min(9,count*.55):min(112,half*.89);
 const topY=()=>ground-count*step+camera;
 const landingX=()=>{
  // Integrate horizontal resistance to predict where the paws will touch.
  const v=phase==='move'?60:body.velocity;
  const vx=phase==='move'?body.direction*speed()*.15:body.vx;
  const t=(Math.sqrt(v*v+2*gravity*max(0,topY()-body.y))-v)/gravity;
  return body.x+vx*(1-Math.exp(-drag*t))/drag;
 };
 function edgeRisk(offset){
  return clamp((abs(offset)/support()-.52)*2.5,0,1);
 }
 function updateScore(){
  $('#count').textContent=count+(count===1?' cat':' cats');
  $('#best').textContent='Best '+best;
 }
 function spawn(){
  const lower=stack.at(-1),pick=(n,prev)=>prev==null?Math.floor(Math.random()*n):(prev+1+Math.floor(Math.random()*(n-1)))%n;
  const direction=count%2?-1:1;
  body={x:count?-direction*half*.94:-half*.65,y:spawnY,velocity:0,direction,vx:0,angle:0,spin:0,dip:0,vy:0,fear:0,
   colour:pick(fur.length,lower?.colour),face:pick(6,lower?.face)};
  phase='move';landing=null;
 }
 function focus(){if(mode==='playing')canvas.focus({preventScroll:true})}
 function show(next,label,desc,action){
  mode=next;cover.hidden=false;pause.hidden=true;
  title.textContent=label;$('.catIntro p').textContent=desc;start.textContent=action;
  if(next==='over'){
   const score=count+' '+(count===1?'cat':'cats')+' stacked';
   gameResult(panel,'cat','Oh no!',score+' · Best '+best+'. Try landing closer to the centre.',start,fur[body.colour]);
  }
 }
 function begin(resume=false){
  if(!resume){
   count=camera=last=elapsed=0;particles=[];stack=[];spawn();updateScore();
   hint.textContent='Tap, click or press Space to drop. Watch the shadow and aim for the centre.';
  }
  mode='playing';cover.hidden=true;pause.hidden=false;sounds.load();focus();
  panel.scrollIntoView({block:'center',behavior:'instant'});
 }
 function stop(){
  if(mode==='playing'){sounds.stop();show('paused','Paused','Your tower is waiting.','Resume')}
 }
 function drop(){
  if(mode!=='playing'||phase!=='move')return;
  phase='fall';body.velocity=60;body.vx=body.direction*speed()*.15;
 }
 pause.onclick=stop;start.onclick=()=>begin(mode==='paused');
 $('#catReset').onclick=()=>begin();
 sounds.bind($('#catSound'),'Sound',focus);
 panel.addEventListener('deactivate',()=>{stop();sounds.stop()});
 canvas.onclick=()=>{
  if(mode==='playing'){focus();drop()}else begin(mode==='paused');
 };
 canvas.addEventListener('keydown',e=>{
  if(e.code==='Space'||e.key==='Enter'){e.preventDefault();if(!e.repeat)canvas.click()}
  if(e.key==='Escape'||e.code==='KeyP')stop();
 });
 addEventListener('blur',stop);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 addEventListener('scroll',()=>{
  if(mode!=='playing')return;
  const r=canvas.getBoundingClientRect();
  if(min(innerHeight,r.bottom)-max(0,r.top)<min(innerHeight,r.height)*.28)stop();
 },{passive:true});
 function land(){
  const base=stack.at(-1),lower=base?.x??0,offset=body.x-lower;
  const side=Math.sign(offset),edge=support(),speedY=body.velocity;
  // An outward slide moves the centre of mass beyond the contact point.
  const reach=abs(offset)+max(0,side*body.vx)*.085;
  if(reach>edge){
   body.fear=1;body.direction=side;body.velocity=0;
   body.vx=side*max(18,abs(body.vx));body.spin=side*.56;
   body.hang=0;body.anchor=body.x;
   phase=reach<edge+58?'tip':'miss';
   sounds.play('cat');return;
  }
  const perfect=abs(offset)<15;
  body.offset=offset;body.fear=edgeRisk(offset);
  body.target=perfect?lower:body.x-offset*.054;
  body.velocity=0;body.vx*=.48;
  body.spin=offset/edge*min(4,speedY*.004);
  body.vy=speedY*.58;
  if(base){base.spin+=offset/edge*1.6;base.vy+=speedY*.17}
  count++;last=.8;tag=perfect?'Perfect!':body.fear>.45?'Close one!':'+1';
  sounds.play('plop');if(perfect||count%5===0||body.fear>.45)sounds.play('cat');
  if(count>best){best=count;remember('catBest',String(best))}
  updateScore();
  if(count%5===0)hint.textContent=count+' cats high! Keep stacking.';
  stack.push(body);
  if(stack.length>7)stack.shift();
  particles=Array.from({length:reduced.matches?0:perfect?19:10},(_,i)=>{
   const side=i%2?1:-1;
   return {x:body.x+side*54,y:body.y-4,vx:side*(30+Math.random()*147),vy:-50-Math.random()*162,
    colour:[white,'#ffcf42',fur[body.colour][0]][i%3],size:6+Math.random()*9};
  });
  landing={at:elapsed,delay:spawnDelay(elapsed),from:camera};
  phase='settle';
 }
 function balance(dt){
  // A landing compresses the cats below and sets off a damped rocking motion.
  for(let i=stack.length-1;i>=0;i--){
   const kit=stack[i],above=stack[i+1];
   const lean=clamp(kit.offset/64,-1,1);
   const load=above?clamp((above.x-kit.x)/65,-1,1):0;
   const desired=lean*.075+load*.048;
   kit.vx+=((kit.target-kit.x)*192-kit.vx*23)*dt;
   kit.x+=dt*kit.vx;
   kit.vy+=(-kit.dip*730-kit.vy*18+(above?above.dip*96:0))*dt;
   kit.dip+=dt*kit.vy;
   kit.spin+=((desired-kit.angle)*155-kit.spin*9+(above?above.spin*2.9:0))*dt;
   kit.angle+=dt*kit.spin;
   kit.fear=clamp((max(abs(lean),abs(load))-.48)*2.6+abs(kit.spin)*.075,0,1);
  }
 }
 function update(dt){
  elapsed+=dt;last=max(0,last-dt);
  for(const p of particles){p.x+=dt*p.vx;p.y+=dt*p.vy;p.vy+=dt*410}
  balance(dt);
  if(phase==='move'){
   body.x+=dt*body.direction*speed();
   if(abs(body.x)>=half){body.x=clamp(body.x,-half,half);body.direction=-Math.sign(body.x)}
   const d=abs(landingX()-(stack.at(-1)?.x??0));
   body.fear=edgeRisk(d)*clamp((support()+57-d)/33,0,1);
  }else if(phase==='fall'){
   body.y+=body.velocity*dt+.5*gravity*dt*dt;body.velocity+=dt*gravity;
   body.x+=body.vx*(1-Math.exp(-drag*dt))/drag;body.vx*=Math.exp(-drag*dt);
   const off=landingX()-(stack.at(-1)?.x??0);
   body.fear=edgeRisk(off);
   body.angle=clamp(off/65,-1,1)*.13*clamp(body.velocity/570,0,1);
   if(body.y>=topY()){body.y=topY();land()}
  }else if(phase==='tip'){
   body.hang+=dt;body.spin+=body.direction*dt*4.7;body.angle+=dt*body.spin;
   body.x=body.anchor+body.direction*28*(1-cos(body.angle));
   body.y=topY()+28*abs(sin(body.angle));
   if(body.hang>.43){phase='miss';body.vx=body.direction*202;body.velocity=85}
  }else if(phase==='miss'){
   body.velocity+=dt*gravity;body.y+=body.velocity*dt;body.x+=dt*body.vx;
   body.spin+=body.direction*dt*3.7;body.angle+=dt*body.spin;
   if(body.y>755)show('over','Nice try!',count?'You stacked '+count+(count===1?' cat.':' cats.')+' Best score is '+best+'.':'Aim for the middle of the rooftop.','Play again');
  }else{
   const target=max(0,(count-3)*step);
   const progress=clamp((elapsed-landing.at)/landing.delay,0,1);
   camera=target+(landing.from-target)*(1-progress)**3;
   if(progress>=1)spawn();
  }
 }
 // A compact loaf, with a separate articulated tail, ears, paws and face.
 function cat(c,kit,x,y,t,angle=0,squish=0,k=1){
  const [coat,stripe,cream]=fur[kit.colour],side=kit.colour%2?-1:1;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k*(1+squish),k*(1-squish));
  const afraid=kit.fear>.32;
  const tip=afraid?18*sin(t*15):23*sin(t*3+kit.colour);
  c.save();c.scale(side,1);
  const tail='M53 -16 Q98 -5 91 -41 Q89 '+(-60+tip*.45)+' 101 '+(-58+tip*.45);
  curve(c,tail,null,ink,21);curve(c,tail,null,stripe,14);
  oval(c,100,-58+tip*.45,6.8,7,cream);c.restore();
  curve(c,'M-66 -22Q-73 -41 -61 -57L-59 -85Q-58 -95 -49 -91L-23 -76Q0 -80 24 -76L49 -91Q60 -95 60 -83L62 -57Q71 -38 66 -20Q64 -3 40 -2L-40 -2Q-63 -4 -66 -22Z',coat,ink,3.4);
  curve(c,'M-66 -22Q-7 -2 67 -29Q65 -3 40 -3L-40 -3Q-62 -4 -66 -22',stripe,null);
  oval(c,0,-25,40,19,cream);
  for(let j=-1;j<=1;j++)rect(c,j*14-4,-75+abs(j)*1.6,8,12-abs(j)*3,4,stripe,null);
  const blink=abs((t+kit.colour*.52)%4.4-1)<.08;
  for(let s of [-1,1]){
   c.save();c.scale(s,1);
   path(c,[[37,-71],[52,-82],[54,-63]],'#ffaea8',null);
   line(c,[[61,-46],[53,-44]],stripe,5);
   oval(c,40,-30,9,4,'#f2878d');
   for(const j of [-1,1])line(c,[[49,-27+4*j],[72,-27+8*j]],ink,2);
   if(afraid){
    const tremble=sin(t*26)*1.25;
    oval(c,24,-45,11,12,white,ink,2.5);
    oval(c,23+tremble,-42,4.4,6,ink);
    oval(c,22+tremble,-45,1.7,1.7,white);
    curve(c,'M13 -64Q19 -58 34 -60',null,ink,3.4);
    if(s===1){
     c.translate(56,-57+3*sin(t*9));
     curve(c,'M0 -16Q-16 4 -2 7Q14 8 0 -16Z','#75daff',ink,2);
     oval(c,-2,0,2,3,white);c.translate(-56,57-3*sin(t*9));
    }
   }else if(blink||kit.face===1)curve(c,'M16 -43Q24 -55 32 -43',null,ink,4);
   else if(kit.face===2)curve(c,'M16 -48Q24 -37 32 -48',null,ink,4);
   else if(kit.face===3&&s===1)line(c,[[31,-51],[19,-45],[31,-41]],ink,4);
   else if(kit.face===4)curve(c,'M24 -37C3 -52 21 -61 24 -51C28 -61 45 -52 24 -37', '#e24964',ink,1.5);
   else{
    oval(c,24,-46,kit.face===5?9:6,kit.face===5?10:8,ink);
    oval(c,22,-49,2.2,2.2,white);
    if(kit.face===5)sparkle(c,26,-43,4);
   }
   rect(c,22,-14,25,13,6,cream,ink,2.7);
   line(c,[[34,-6],[34,-2]],ink,1.6);
   c.restore();
  }
  if(afraid){
   curve(c,'M-10 -21Q-8 -31 0 -30Q8 -31 10 -21Q8 -18 0 -19Q-8 -18 -10 -21Z','#642841',ink,2.5);
   oval(c,0,-22,5,2,'#f7a2a5');
   for(const side of [-1,1]){
    c.save();c.scale(side,1);
    line(c,[[68,-87],[78,-95]],ink,3);line(c,[[73,-78],[85,-82]],ink,3);
    c.restore();
   }
  }else if(kit.face===5)oval(c,0,-25,5,6,ink);
  else{
   if(kit.face===1||kit.face===3)oval(c,0,-24,5.5,6,'#fa8797',ink,2);
   curve(c,'M-11 -31Q-6 -24 0 -33Q6 -24 11 -31',null,ink,2.8);
  }
  path(c,[[-4,-38],[4,-38],[0,-34]],ink,ink,2);
  c.restore();
 }
 function city(c,W,t,height){
  const g=c.createLinearGradient(0,0,0,600);
  g.addColorStop(0,'#9ecbf9');g.addColorStop(.55,'#ffdfca');g.addColorStop(1,'#ffb496');
  c.fillStyle=g;c.fillRect(-W/2,0,W,600);
  oval(c,W*.28,206,83,83,'#fff3b5');
  for(let i=0;i<8;i++){
   const x=((i*.385+.007*t)%1)*(W+204)-W/2-102,y=87+(i*74)%227;
   for(const [dx,dy,r] of [[-36,3,22],[-8,-8,34],[29,-3,24],[48,5,16]])
    oval(c,x+dx,y+dy,r,r*.7,'#fffbefd6');
  }
  const offset=min(150,height*.16);
  for(let layer=0;layer<2;layer++){
   for(let i=-Math.ceil(W/172);i<W/172+1;i++){
    const x=i*86+layer*39,y=373+layer*76+offset+66*cos(i*11.3+layer*3);
    if(y>600)continue;
    const color=layer?'#7475a1':'#b3a3bc';
    rect(c,x,y,87,320,3,color,null);
    rect(c,x+10,y-10,35,12,2,color,null);
    if(i%3===0)line(c,[[x+26,y-6],[x+26,y-45]],color,3);
    for(let j=0;j<3;j++)for(let a=0;a<4;a++)rect(c,x+10+j*25,y+13+a*27,12,14,1,(a+j+i)%4?'#ffffff30':'#ffe6a3',null);
   }
  }
 }
 function rooftop(c,y){
  rect(c,-123,y,246,105,5,'#815270',ink,4);
  for(let j=0;j<5;j++)rect(c,-104+j*45,y+39,29,39,5,'#ffca85',ink,3);
  rect(c,-136,y,272,22,7,'#f59a7a',ink,4);
  line(c,[[-126,y+6],[126,y+6]],'#ffdcb3',5);
 }
 animate(canvas,(c,clock,w,h,dt)=>{
  const W=w*600/h,newHalf=min(454,max(66,(W-218)/2)),narrow=innerWidth<=815;
  if(half!==newHalf){
   const scale=min(1,newHalf/half);
   if(body&&!stack.includes(body))body.x*=scale;
   for(const kit of stack){kit.x*=scale;kit.target*=scale;kit.offset*=scale}
   half=newHalf;
  }
  if(mode==='playing'){
   const ticks=Math.ceil(dt*120);
   for(let i=0;i<ticks&&mode==='playing';i++)update(dt/ticks);
  }
  const t=reduced.matches?0:mode==='playing'?elapsed:clock;
  c.translate(w/2,0);c.scale(h/600,h/600);
  city(c,W,t,mode==='playing'?camera:0);
  if(mode!=='playing'){
   c.save();c.translate(narrow?0:-W*.24,narrow?552:506);
   const k=narrow?.68:1.13;c.scale(k,k);rooftop(c,0);
   for(let i=0;i<(narrow?3:4);i++)
    cat(c,{face:[0,1,2,5][i],colour:[1,0,5,3][i]},12*sin(i*4),-step*i,t,.025*sin(t*2+i));
   c.restore();return;
  }
  if(camera<90)rooftop(c,ground+camera);
  const top=ground-count*step+camera;
  stack.forEach((kit,i)=>{
   const depth=stack.length-i-1,base=top+(depth+1)*step;
   if(base>710)return;
   const squash=reduced.matches?0:clamp(kit.dip/75,-.085,.21);
   const roll=reduced.matches?0:kit.angle+kit.fear*.013*sin(t*15);
   cat(c,kit,kit.x,base,t,roll,squash);
  });
  if(phase==='move'){
   const px=landingX(),danger=abs(px-(stack.at(-1)?.x??0))>support();
   c.save();c.setLineDash([4,10]);line(c,[[body.x,body.y+11],[px,top-10]],danger?'#a63f5bb0':'#41375988',3);c.restore();
   oval(c,px,top-3,43,5,danger?'#b9355566':'#32275344');
  }
  if(phase!=='settle'){
   const roll=phase==='move'?.035*sin(4*t):reduced.matches?0:body.angle;
   cat(c,body,body.x,body.y+(phase==='move'?4*sin(t*3):0),t,roll);
  }
  if(last>0){
   c.globalAlpha=min(1,last*3);
   for(const p of particles)sparkle(c,p.x,p.y,p.size*last*1.32,p.colour);
   const target=stack.at(-1);
   c.fillStyle=ink;c.textAlign='center';c.font='800 23px Jakarta, sans-serif';
   c.fillText(tag,target.x,top-31-(.75-last)*27);
   c.globalAlpha=1;
  }
 },48);
 updateScore();
})();
