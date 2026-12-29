'use strict';
(() => {
 const panel=$('#cats'),canvas=$('#tower'),cover=$('.catIntro'),title=$('.catIntro h3');
 const start=$('#stackStart'),pause=$('#catPause'),hint=$('#stackHint');
 const sounds=gameAudio('towerSound',{plop:[.47,2],cat:[.34],feisty:[.36]});
 const fur=[
  ['#ffb559','#dc7838','#fff3d8'],['#a1b7dd','#647dae','#f9f6ff'],
  ['#f899a5','#ce586d','#fff2ea'],['#ffefda','#cb946a','#fffdf4'],
  ['#ab93e6','#7964bc','#fff3ff'],['#76d8c1','#389f9c','#eafff6'],
  ['#545168','#292637','#e2e0f2'],['#f4ce77','#af7726','#fffbda']
 ];
 let best=0;
 try{best=Math.max(0,parseInt(localStorage.catBest,10)||0)}catch{}
 const sizes=[.72,.86,1,1.12,1.24];
 const ground=520,spawnY=187,stackHeight=kit=>79*kit.size;
 // Keep only visible cats. Their cumulative height still moves the camera.
 let height=0,sizeBag=[],nextFeisty=1;
 let mode='intro',phase='move',count=0,body,stack=[],particles=[],last=0,tag='',camera=0;
 let elapsed=0,half=320,landing=null;
 // Use active play time, independent of the score animation and gravity.
 const spawnDelay=seconds=>.44-.28*clamp(seconds/50,0,1);
 const gravity=1870,drag=3.4;
 const speed=()=>clamp(half*1.07,140,330)*(1+min(count,22)*.043);
 // The lower cat offers a flat back, the upper cat needs room for its paws.
 // A kitten on a big cat has more room than the same pair reversed.
 const support=()=>{
  const base=stack.at(-1);
  return base?clamp(51*base.size-20*body.size,16,41):min(half*.74,104-36*body.size);
 };
 const topY=()=>ground-height+camera;
 const aim=()=>stack.at(-1)?.target??0;
 // The indicator and collision use the same final position, including outward slide.
 const slideX=(x,vx)=>x+(vx*(x-aim())>0?vx*.085:0);
 const landingX=()=>{
  // Integrate horizontal resistance to predict where the paws will touch.
  const v=phase==='move'?60:body.velocity;
  const vx=phase==='move'?body.direction*speed()*.15:body.vx;
  const t=(Math.sqrt(v*v+2*gravity*max(0,topY()-body.y))-v)/gravity;
  const decay=Math.exp(-drag*t);
  return slideX(body.x+vx*(1-decay)/drag,vx*decay);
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
  // A shuffled bag guarantees the full range and avoids identical neighbours.
  if(!sizeBag.length){
   sizeBag=sizes.slice();
   for(let i=sizeBag.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [sizeBag[i],sizeBag[j]]=[sizeBag[j],sizeBag[i]];
   }
   if(sizeBag.at(-1)===lower?.size)sizeBag.unshift(sizeBag.pop());
  }
  const feisty=count===nextFeisty;
  if(feisty)nextFeisty+=3+Math.floor(Math.random()*3);
  const direction=count%2?-1:1;
  body={x:count?-direction*half*.94:-half*.65,y:spawnY,velocity:0,direction,vx:0,angle:0,spin:0,dip:0,vy:0,fear:0,
   size:sizeBag.pop(),feisty,colour:pick(fur.length,lower?.colour),face:pick(6,lower?.face)};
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
   count=camera=last=elapsed=height=0;particles=[];stack=[];sizeBag=[];nextFeisty=1;
   spawn();updateScore();
   hint.textContent='Tap, click or press Space when the dot is inside the green bar.';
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
  const base=stack.at(-1),lower=aim(),offset=body.x-lower;
  const side=Math.sign(offset),edge=support(),speedY=body.velocity;
  // An outward slide moves the centre of mass beyond the contact point.
  const reach=abs(slideX(body.x,body.vx)-lower);
  if(reach>edge){
   body.fear=1;body.direction=side;
   body.vx=side*max(18,abs(body.vx));body.spin=side*.56;
   const rim=base?56*base.size:136;
   const touching=abs(offset)<rim+54*body.size;
   if(touching){
    // A glancing hit catches briefly, then slips around the outer edge.
    body.velocity=0;body.hang=0;body.anchor=body.x;
    body.slide=max(0,rim-abs(offset))+18*body.size;
    phase='tip';
   }else phase='miss';
   sounds.play(body.feisty?'feisty':'cat');return;
  }
  const perfect=abs(offset)<min(12,edge*.45);
  body.edge=edge;
  body.floor=ground-height;
  height+=stackHeight(body);
  body.offset=offset;body.fear=edgeRisk(offset);
  body.target=perfect?lower:clamp(body.x-offset*.054,-half,half);
  body.velocity=0;body.vx*=.48;
  body.spin=offset/edge*min(4,speedY*.004);
  body.vy=speedY*.58;
  if(base){
   const impact=clamp((body.size/base.size)**2,.55,1.7);
   base.spin+=offset/edge*1.6*impact;base.vy+=speedY*.17*impact;
  }
  count++;last=.8;tag=perfect?'Perfect!':body.fear>.45?'Close one!':'+1';
  sounds.play('plop');
  if(body.feisty)sounds.play('feisty');
  else if(perfect||count%5===0||body.fear>.45)sounds.play('cat');
  if(count>best){best=count;remember('catBest',String(best))}
  updateScore();
  if(count%5===0)hint.textContent=count+' cats high! Keep stacking.';
  stack.push(body);
  if(stack.length>7)stack.shift();
  particles=Array.from({length:reduced.matches?0:perfect?19:10},(_,i)=>{
   const side=i%2?1:-1;
   return {x:body.x+side*54*body.size,y:body.y-4,vx:side*(30+Math.random()*147),vy:-50-Math.random()*162,
    colour:[white,'#ffcf42',body.feisty?'#ff4f49':fur[body.colour][0]][i%3],size:6+Math.random()*9};
  });
  landing={at:elapsed,delay:spawnDelay(elapsed),from:camera};
  phase='settle';
 }
 function balance(dt){
  // A landing compresses the cats below and sets off a damped rocking motion.
  for(let i=stack.length-1;i>=0;i--){
   const kit=stack[i],above=stack[i+1];
   const lean=clamp(kit.offset/kit.edge,-1,1);
   const load=above?clamp((above.x-kit.x)/above.edge,-1,1):0;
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
   const d=abs(landingX()-aim());
   body.fear=edgeRisk(d)*clamp((support()+57-d)/33,0,1);
  }else if(phase==='fall'){
   // Resolve the exact touchdown, even if it falls between two frames.
   const gap=max(0,topY()-body.y);
   const hit=(Math.sqrt(body.velocity**2+2*gravity*gap)-body.velocity)/gravity;
   const step=min(hit,dt);
   body.y+=body.velocity*step+.5*gravity*step*step;body.velocity+=step*gravity;
   body.x+=body.vx*(1-Math.exp(-drag*step))/drag;body.vx*=Math.exp(-drag*step);
   const off=landingX()-aim();
   body.fear=edgeRisk(off);
   body.angle=clamp(off/support(),-1,1)*.13*clamp(body.velocity/570,0,1);
   if(dt>=hit){body.y=topY();land()}
  }else if(phase==='tip'){
   body.hang+=dt;
   const u=min(1,body.hang/.39);
   body.spin+=body.direction*dt*6.4;body.angle+=dt*body.spin;
   body.x=body.anchor+body.direction*body.slide*u*u;
   body.y=topY()+body.size*(30*u**3-6*sin(PI*u));
   if(u>=1){phase='miss';body.vx=body.direction*max(182,body.slide*4);body.velocity=205}
  }else if(phase==='miss'){
   body.velocity+=dt*gravity;body.y+=body.velocity*dt;body.x+=dt*body.vx;
   body.spin+=body.direction*dt*3.7;body.angle+=dt*body.spin;
   if(body.y>755)show('over','Nice try!',count?'You stacked '+count+(count===1?' cat.':' cats.')+' Best score is '+best+'.':'Aim for the middle of the rooftop.','Play again');
  }else{
   const target=max(0,height-237);
   const progress=clamp((elapsed-landing.at)/landing.delay,0,1);
   camera=target+(landing.from-target)*(1-progress)**3;
   if(progress>=1)spawn();
  }
 }
 // A compact loaf, with a separate articulated tail, ears, paws and face.
 function cat(c,kit,x,y,t,angle=0,squish=0){
  const [coat,stripe,cream]=fur[kit.colour],side=kit.colour%2?-1:1;
  const k=kit.size;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(k*(1+squish),k*(1-squish));
  const afraid=kit.fear>.32;
  const fierce=kit.feisty&&!afraid;
  const tip=afraid?18*sin(t*15):fierce?26*sin(t*11):23*sin(t*3+kit.colour);
  c.save();c.scale(side,1);
  const tail='M53 -16 Q98 -5 91 -41 Q89 '+(-60+tip*.45)+' 101 '+(-58+tip*.45);
  curve(c,tail,null,ink,21);curve(c,tail,null,stripe,14);
  oval(c,100,-58+tip*.45,6.8,7,cream);c.restore();
  curve(c,'M-66 -22Q-73 -41 -61 -57L-59 -85Q-58 -95 -49 -91L-23 -76Q0 -80 24 -76L49 -91Q60 -95 60 -83L62 -57Q71 -38 66 -20Q64 -3 40 -2L-40 -2Q-63 -4 -66 -22Z',coat,ink,3.4);
  curve(c,'M-66 -22Q-7 -2 67 -29Q65 -3 40 -3L-40 -3Q-62 -4 -66 -22',stripe,null);
  oval(c,0,-25,40,19,cream);
  for(let j=-1;j<=1;j++)rect(c,j*14-4,-75+abs(j)*1.6,8,12-abs(j)*3,4,stripe,null);
  // The red knot stays visible even when the tough cat gets scared.
  if(kit.feisty){
   c.save();c.scale(-side,1);c.translate(58,-65);
   c.rotate(.1*sin(t*9));
   curve(c,'M0 0Q8 -20 31 -14Q18 3 0 3Z','#ff554c',ink,2.8);
   curve(c,'M4 0Q21 -3 26 19Q9 15 2 4Z','#ce3041',ink,2.8);
   oval(c,2,0,8,7,'#ff554c',ink,2.4);c.restore();
   curve(c,'M-60 -72Q-4 -80 60 -72L62 -60Q0 -67 -62 -60Z','#ed3944',ink,2.5);
   oval(c,0,-70,5.2,5.2,'#fff4d9');
  }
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
   }else if(fierce){
    if(blink)line(c,[[16,-44],[32,-47]],ink,4);
    else{
     oval(c,24,-44,9,9.5,ink);
     oval(c,21,-46,2.8,3,white);
     oval(c,27,-41,1.5,1.5,'#ffcb65');
    }
    line(c,[[12,-48],[36,-56]],ink,5);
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
  }else if(fierce){
   curve(c,'M-13 -30Q-6 -25 0 -32Q6 -25 13 -30Q11 -14 0 -15Q-11 -14 -13 -30Z','#743046',ink,2.5);
   oval(c,0,-19,6,2.6,'#ff9296');
   for(const s of [-1,1]){
    c.save();c.scale(s,1);
    path(c,[[5,-28],[12,-29],[9,-22]],white,ink,1.3);
    // Little alternating boxing jabs while waiting to drop.
    if(kit.floor===undefined){
     const jab=reduced.matches?0:max(0,s*sin(11*t))**3;
     c.translate(60+jab*18,-12-jab*10);c.rotate(-.32+jab*.4);
     oval(c,0,0,13,12,cream,ink,2.8);
     oval(c,1,3,5.4,4,'#fa8986');
     for(const x of [-6,0,6])oval(c,x,-4+abs(x)*.28,2.1,2.6,'#fa8986');
     if(jab>.5){
      line(c,[[16,-5],[23,-9]],ink,2.2);
      line(c,[[17,1],[25,2]],ink,2.2);
     }
    }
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
  const W=w*600/h,newHalf=min(454,max(48,(W-276)/2)),narrow=innerWidth<=815;
  if(half!==newHalf){
   const scale=min(1,newHalf/half);
   if(body&&!stack.includes(body)){
    body.x*=scale;
    if(phase==='tip')body.anchor*=scale;
   }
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
   const samples=[
    {size:1.2,face:0,colour:1},{size:.85,face:1,colour:0},
    {size:1.08,face:2,colour:5,feisty:true},{size:.75,face:5,colour:3}
   ];
   let y=0;
   for(const [i,kit] of samples.entries()){
    if(narrow&&i===3)break;
    cat(c,kit,10*sin(i*4),y,t,.025*sin(t*2+i));
    y-=stackHeight(kit);
   }
   c.restore();return;
  }
  if(camera<90)rooftop(c,ground+camera);
  const top=topY();
  stack.forEach(kit=>{
   const base=kit.floor+camera;
   if(base>600+100*kit.size)return;
   const squash=reduced.matches?0:clamp(kit.dip/75,-.085,.21);
   const roll=reduced.matches?0:kit.angle+kit.fear*.013*sin(t*15);
   cat(c,kit,kit.x,base,t,roll,squash);
  });
  if(phase==='move'){
   const px=landingX(),centre=aim(),edge=support();
   const danger=abs(px-centre)>edge;
   const marker=danger?'#ce364c':'#097858';
   c.save();c.setLineDash([4,10]);
   line(c,[[body.x,body.y+11],[px,top-11]],danger?'#a63f5baa':'#193d4ead',3);
   c.restore();
   oval(c,px,top-3,43*body.size,5,danger?'#b9355544':'#32275344');
   rect(c,centre-edge,top-8,edge*2,8,4,'#29c991',ink,2);
   oval(c,px,top-4,6,6,marker,white,2.5);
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
