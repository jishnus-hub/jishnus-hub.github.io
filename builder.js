'use strict';
// One palette controls the entire assembly, even after mixing parts.
const RobotLab=(()=>{
 const options={
  Head:['Orbit','Box','Kitten','Pilot','Scout'],
  Body:['Planet','Battery','Heart','Turbine','Panel'],
  Hands:['Gloves','Pincers','Paws','Mitts','Magnets'],
  Legs:['Boots','Springs','Paws','Jets','Wheels'],
  Face:['Smile','Wink','Hearts','Stars','Laugh'],
  Colour:['Lilac','Mint','Coral','Honey','Sky']
 };
 const palette=[
  ['#b397ff','#7349d8','#e2d8ff'],['#63dfbf','#218b83','#c6f5ed'],
  ['#ff8d98','#d74e69','#ffdae2'],['#ffc94c','#df8120','#fff0b7'],['#7ccafa','#387bce','#d4edff']
 ];
 const keys=Object.keys(options),make=i=>Object.fromEntries(keys.map(k=>[k,i]));
 function read(key){
  try{
   const value=JSON.parse(localStorage.getItem(key));
   if(value&&keys.every(k=>Number.isInteger(value[k])&&value[k]>=0&&value[k]<5))return value;
  }catch{}
  return null;
 }
 let home=read('homeBot'),parts=read('labBot')||make(0);
 let action='',since=-10,angle=0,goal=0,hold=null;
 const model=$('#model');
 const panel=$('#builder');
 const presets=['Nova','Bolt','Miso','Jet','Rover'];
 const heart='M0 17C-40 -6 -11 -27 0 -12C11 -27 40 -6 0 17';
 function expression(c,style,t,lookX=0,lookY=0){
  const blink=clamp(abs((t+1.6)%3.65-1.9)*11,.08,1);
  c.save();c.translate(lookX*12,lookY*14);
  for(const s of [-1,1]){
   c.save();c.translate(s*48,-2);c.scale(1,blink);
   if(style===2){
    c.scale(1+.1*sin(t*7),1+.12*sin(t*7));curve(c,heart,'#ff91af',null);
   }else if(style===3){
    c.rotate(s*.16*sin(5*t));sparkle(c,0,0,25+3*sin(t*6),'#ffe28b');
   }else if(style===4||style===1&&s>0){
    curve(c,'M-16 5Q0 -20 16 5',null,white,8);
   }else if(style===5){
    oval(c,0,0,14,19,white);oval(c,2,1,6,9,ink);
   }else{
    rect(c,-10,-20,20,42,10,white,null);oval(c,0,12,7,6,'#d8ceff');
   }
   c.restore();
   for(let j=-1;j<=1;j++)line(c,[[s*68+j*6,26],[s*68+j*6-4,33]],'#f8a5bc',3.6);
  }
  if(style===4){
   curve(c,'M-17 17H17Q0 56 -17 17Z','#f8a5bc',white,3.5);
  }else if(style===5)oval(c,0,26,7,9+sin(6*t)*2,null,white,4);
  else curve(c,'M-13 20Q0 '+(39+4*sin(t*3))+' 13 20',null,white,5);
  c.restore();
 }
 function head(c,F,p,t,style,gaze){
  const [accent,shade,tint]=palette[p.Colour];
  const shape=p.Head;
  const r=[86,35,68,92,44][shape];
  for(const s of [-1,1]){
   if(shape===2){
    plane(c,F,-8,()=>{
     c.save();c.scale(s,1);
     curve(c,'M45 -80L106 -140Q119 -147 123 -128L132 -36Z',white,ink,4);
     path(c,[[72,-86],[110,-122],[116,-60]],accent,ink,3);c.restore();
    });
   }else if(shape===1||shape===4){
    const a=F(s*96,-136+s*2*sin(2*t),0);
    line(c,[F(s*96,-76,0),a],ink,7);ball(c,a,12,accent,shade);
   }
   if(shape===3)path(c,[F(s*114,-22,0),F(s*190,-70,-5),F(s*153,23,0),F(s*107,35,0)],accent);
   shell(c,joint(F,s*134,2,0),47,shape===4?120:94,78,21,accent,shade);
  }
  if(shape===0){
   const end=F(36+9*sin(t*2),-150,0);
   line(c,[F(18,-85,0),end],ink,7);ball(c,end,15,accent,shade);
  }
  shell(c,F,270,199,133,r,shape===4?accent:white,shape===4?shade:shadow,ink,4,1);
  plane(c,F,66,()=>{
   rect(c,-119,-81,238,162,r*.79,tint,ink,3);
   rect(c,-111,-73,222,146,r*.73,'#272637',ink,3);
   c.save();c.clip();curve(c,'M-117 18Q-23 -38 118 -30V-90H-117Z','#3f3e55',null);c.restore();
   if(shape===3)rect(c,-52,-95,104,16,8,accent,ink,3);
   if(shape===4)for(let i=-1;i<=1;i++)oval(c,i*14,-89,3,3,ink);
   expression(c,style,t,gaze,0);
  });
 }
 function torso(c,F,p,t){
  const [accent,shade,tint]=palette[p.Colour];
  const type=p.Body;
  const width=[159,177,145,182,170][type];
  shell(c,joint(F,0,111),115,54,93,24,shade,ink);
  shell(c,joint(F,0,75),width,127,105,[56,24,62,48,31][type],type===3?accent:white,type===3?shade:shadow,ink,4);
  plane(c,F,55,()=>{
   c.translate(0,78);
   if(type===0){
    oval(c,0,0,40,40,accent,ink,3);c.rotate(-.5+.18*sin(t*2));
    ball(c,[0,0],17,tint,shade);curve(c,'M-16 -5C-62 9 62 9 16 -5',null,white,4);sparkle(c,21,-18,6);
   }else if(type===1){
    rect(c,-50,-24,96,48,7,ink);
    rect(c,47,-10,7,20,3,ink);
    for(let j=0;j<4;j++)rect(c,-44+23*j,-17,17,34,3,j<3||sin(t*4)>0?accent:'#575566',null);
   }else if(type===2){
    c.scale(1.65+.13*sin(t*6),1.65+.13*sin(t*6));curve(c,heart,accent,shade,2);
   }else if(type===3){
    oval(c,0,0,43,43,ink);c.rotate(t*3);
    for(let j=0;j<6;j++){c.rotate(PI/3);rect(c,-7,-35,14,26,6,tint,null)}
    ball(c,[0,0],13,white,shadow);
   }else{
    rect(c,-50,-29,100,58,13,ink);
    for(let j=0;j<6;j++){
     const h=13+20*abs(sin(t*3+j));
     rect(c,-42+j*15,-h/2,9,h,4,j%2?tint:accent,null);
    }
   }
  });
 }
 function glove(c,A,p,s,t){
  const [accent,shade,tint]=palette[p.Colour];
  switch(p.Hands){
   case 0:
    shell(c,A,49,39,30,18,white,shadow);
    for(let k=-1;k<=1;k++)shell(c,joint(A,17*k,19,5,0,0,-k*.13),16,28,17,8,white,shadow);
    shell(c,joint(A,-s*25,5,8,0,0,s*.4),17,30,18,8,tint,shadow);break;
   case 1:
    for(let k of [-1,1]){
     let points=[A(),A(k*25,16,0),A(k*(11+6*sin(4*t)),39,0)];
     line(c,points,ink,17);line(c,points,accent,10);
    }
    ball(c,A(),14,white,shadow);break;
   case 2:
    ball(c,A(),28,white,shadow);
    for(let k=-1;k<=1;k++)ball(c,A(k*20,23-abs(k)*5,4),12,tint,accent);
    ball(c,A(0,-2,25),13,accent,shade,ink,2);break;
   case 3:
    shell(c,A,61,66,51,29,accent,shade);
    ball(c,A(-s*26,-6,9),16,accent,shade);
    line(c,[A(-15,-12,25),A(14,-12,25)],tint,5);break;
   case 4:
    plane(c,A,0,()=>{
     for(const [w,col] of [[24,ink],[17,accent]])curve(c,'M-21 26V0Q-21 -27 0 -27T21 0V26',null,col,w);
     for(let k of [-1,1])rect(c,k*21-11,18,22,17,4,white);
    });
  }
 }
 function legs(c,B,p,step,t){
  const [accent,shade,tint]=palette[p.Colour];
  if(p.Legs===4){
   shell(c,joint(B,0,156),181,58,110,26,accent,shade);
   for(let s of [-1,1]){
    const W=joint(B,66*s,179,32,0,0,step*4+t*.36);
    plane(c,W,23,()=>{
     oval(c,0,0,39,39,'#353447',ink,4);oval(c,0,0,25,25,accent,ink,3);
     for(let j=0;j<6;j++){c.rotate(PI/3);line(c,[[0,11],[0,24]],ink,4)}
     ball(c,[0,0],10,tint,shade);
    });
   }
   return;
  }
  for(const s of [-1,1]){
   const foot=joint(B,s*45,132-abs(step)*6+s*step*6,0,s*.18,0,s*-.09+step*s*.3);
   line(c,[foot(),foot(0,58)],ink,27);
   if(p.Legs===1){
    for(let i=0;i<4;i++)shell(c,joint(foot,0,9+10*i,0,0,0,.12),47,11,42,5,accent,shade);
   }else shell(c,joint(foot,0,23),45,49,46,20,accent,shade);
   if(p.Legs===3){
    shell(c,joint(foot,0,42),62,30,55,15,ink,shade);
    path(c,[foot(-20,55),foot(0,83+10*sin(t*17)),foot(20,55)],accent,shade);
    path(c,[foot(-11,55),foot(0,74),foot(11,55)],white,null);
   }else{
    shell(c,joint(foot,0,58,9),70,49,72,22,white,shadow);
    shell(c,joint(foot,0,76,10),72,16,75,8,accent,shade);
    if(p.Legs===2)for(let j=-1;j<=1;j++)ball(c,foot(j*21,60,44),11,tint,shade);
   }
  }
 }
 // Both the homepage and the workshop use the same joint timing.
 function movement(pose,age){
  const u=clamp((age-.2)/.94,0,1);
  const lift=pose==='Jump'?4*u*(1-u):0;
  const squat=pose==='Jump'?max(0,1-abs(age-.18)*6,1-abs(age-1.14)*6):0;
  const dance=pose==='Dance'?clamp(min(age,3.2-age)*5,0,1):0;
  const wave=pose==='Wave'?clamp(min(age,2.2-age)*6,0,1):0;
  const swing=dance*sin(age*8);
  return {lift,squat,dance,swing,wave};
 }
 function draw(c,p,t,pose,age,turn=0,nod=0,homeView=false,visor=null){
  const {lift:height,squat,dance,swing,wave}=movement(pose,age);
  const lift=height*(homeView?82:115);
  const stride=pose==='Move'?sin(age*13):0;
  const shift=pose==='Move'?sin(age*2.1)*91:swing*17;
  const bounce=homeView?sin(t*2)*9:0;
  const floor=homeView?513:544;
  const base=floor-216;
  const breeze=sin(t*2.2)*4;
  oval(c,300+shift,floor,104-lift*.32,10,'#28203e35');
  c.save();c.translate(300+shift,floor-lift+bounce);const size=homeView?1-height*.13:1;
  c.scale(size*(1+squat*.08),size*(1-squat*.11));
  const B=joint(origin,0,base-floor,0,turn*.64-.08,-.035,swing*.12);
  legs(c,B,p,stride,t);
  for(const s of [-1,1]){
   const raise=s===1?wave:0;
   const rest=.52+s*stride*.42+dance*1.08+s*swing*.7+height*1.26+.09*sin(t*2);
   const a=rest+(2.26+.34*sin(age*15)-rest)*raise;
   const A=joint(B,s*88,54,0,0,0,-s*a);
   ball(c,A(),22,'#67647d',ink);
   shell(c,joint(A,0,39),46,68,47,22,white,shadow);
   shell(c,joint(A,0,63),50,21,50,10,...palette[p.Colour].slice(0,2));
   glove(c,joint(A,0,90,0),p,s,t);
  }
  torso(c,B,p,t);
  const H=joint(B,0,-78+breeze,0,turn*.38-.06,nod,.05*sin(t*2)-swing*.15);
  const expression=homeView&&!pose&&t%8>6?(p.Face+1)%5:p.Face;
  head(c,H,p,t,pose==='Wave'?4:pose==='Jump'?5:pose==='Dance'?3:expression,turn);
  if(visor&&age>.85&&age<5.15){
   c.save();
   visor(c,(u,v,z)=>H(u*.91,v*.86,z),t,clamp(min(age-.85,5.15-age)*3,0,1));
   c.restore();
  }
  c.restore();
 }
 function trigger(name){
  if(name)robotVoice(({Wave:'chirp',Jump:'boop',Dance:'wake',Move:'boop'})[name]);
  action=name;since=performance.now()/1000;
  all('.poses button').forEach(b=>b.setAttribute('aria-pressed',b.textContent===action));
 }
 all('.poses button').forEach(b=>b.onclick=()=>trigger(b.textContent));
 model.onpointerdown=e=>{hold=[e.clientX,goal];model.setPointerCapture(e.pointerId)};
 model.onpointermove=e=>{if(hold)goal=clamp(hold[1]+(e.clientX-hold[0])*3/model.clientWidth,-.78,.86)};
 model.onpointerup=e=>{if(hold&&abs(e.clientX-hold[0])<7)trigger('Wave')};
 model.onlostpointercapture=()=>{hold=null;goal=0};
 animate(model,(c,now,w,h)=>{
  const age=now-since;
  if(action&&age>({Jump:1.48,Wave:2.2,Dance:3.2,Move:3})[action])trigger('');
  const t=reduced.matches?0:now;
  const scale=min(w/620,h/630);
  c.translate(w/2-300*scale,h/2-295*scale);c.scale(scale,scale);
  angle+=(goal-angle)*.16;
  for(let i=0;i<5;i++)sparkle(c,300+248*cos(i*1.26+.2),296+209*sin(i*1.26+.2),13+4*sin(t*2+i));
  draw(c,parts,t,action,age,angle+.12*sin(t),.03);
 },36);
 // Set the page and canvas colours from the same palette. Custom parts
 // are only promoted to the hero when the visitor chooses to do so.
 function applyPalette(){
  const i=parts.Colour;
  const [accent,shade,tint]=palette[i];
  const [hue,deep]=[[257,'#5838bb'],[164,'#086a5f'],[350,'#ad2b4b'],[40,'#894500'],[204,'#155d9f']][i];
  const old=root.dataset.palette;
  root.dataset.palette=options.Colour[i].toLowerCase();
  for(const [token,value] of Object.entries({accent,shade,tint,hue,deep})){
   root.style.setProperty('--'+token,value);
  }
  updateBarColour();
  if(old!==root.dataset.palette)dispatchEvent(new Event("palettechange"));
 }
 function update(){
  applyPalette();

  all('#presets button').forEach((b,i)=>b.setAttribute('aria-pressed',keys.slice(0,5).every(k=>parts[k]===i)));
  all('#swatches button').forEach((b,i)=>b.setAttribute('aria-pressed',parts.Colour===i));
  $('#colour').textContent=options.Colour[parts.Colour];
  all('.choice output').forEach((o,i)=>o.textContent=options[keys[i]][parts[keys[i]]]);
  remember('labBot',JSON.stringify(parts));
  $('#builderStatus').textContent='';
 }
 for(let i=0;i<5;i++){
  const preset=document.createElement('button');
  preset.textContent=presets[i];preset.title=i===4?'Rover with wheels':presets[i];
  preset.onclick=()=>{parts=make(i);update();trigger('Wave')};
  $('#presets').appendChild(preset);
  const swatch=document.createElement('button');
  swatch.style.background=palette[i][0];swatch.setAttribute('aria-label',options.Colour[i]);
  swatch.onclick=()=>{parts.Colour=i;update();robotVoice('boop')};
  $('#swatches').appendChild(swatch);
  const key=keys[i],row=document.createElement('div');
  row.className='choice';
  row.innerHTML='<strong>'+key+'</strong><button aria-label="Previous '+key.toLowerCase()+'">‹</button><output></output><button aria-label="Next '+key.toLowerCase()+'">›</button>';
  row.querySelectorAll('button').forEach((b,j)=>b.onclick=()=>{parts[key]=(parts[key]+(j?1:4))%5;update();robotVoice('boop')});
  $('#parts').appendChild(row);
 }
 $('#shuffle').onclick=()=>{
  keys.slice(0,5).forEach(k=>parts[k]=Math.floor(Math.random()*5));
  parts.Colour=(parts.Colour+1+Math.floor(Math.random()*4))%5;
  update();trigger('Dance');
 };
 $('#restore').onclick=()=>{
  parts=make(0);home=null;remember('homeBot','null');trigger('');update();
  $('#builderStatus').textContent='Original homepage robot restored.';
 };
 $('#useBot').onclick=()=>{
  robotVoice('chirp');home={...parts};
  const saved=remember('homeBot',JSON.stringify(home));
  $('#builderStatus').textContent=saved?'Saved on this device.':'Applied for this visit.';
  $('#top').scrollIntoView({block:'start'});
 };
 update();
 return {expression,draw,movement,
  get colours(){return palette[parts.Colour]},
  get home(){return home?{...home,Colour:parts.Colour}:null}
 };
})();
