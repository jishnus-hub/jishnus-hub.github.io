'use strict';
(() => {
 const bot=$('#companion'),button=$('#pickerHint');
 let folded=true,progress=1,lastTap=-Infinity,tx=0,ty=0,gx=0,gy=0;
 const mix=(a,b,u)=>a+(b-a)*u;
 function change(value){
  if(folded===value)return;
  folded=value;
  bot.parentElement.dataset.folded=String(folded);
  bot.setAttribute('aria-expanded',!folded);
  robotVoice(folded?'boop':'wake');
  bot.setAttribute('aria-label',folded?'Unfold the picker robot':'Fold the picker robot');
  button.querySelector('span').textContent=folded?'Click to wake me!':'Double-click to fold into a box';
  lastTap=-Infinity;
 }
 bot.onclick=e=>{
  if(folded||e.detail===0){change(!folded);return}
  if(e.timeStamp-lastTap<450||e.detail===2&&Number.isFinite(lastTap))change(true);
  else lastTap=e.timeStamp;
 };
 bot.ondblclick=e=>e.preventDefault();
 bot.onkeydown=e=>{
  if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)change(!folded)}
 };
 button.onclick=e=>{if(e.detail<2)change(!folded)};
 addEventListener('pointermove',e=>{
  const r=bot.getBoundingClientRect();
  if(r.bottom<0||r.top>innerHeight)return;
  tx=clamp((e.clientX-r.left)/r.width*2-1,-1,1);
  ty=clamp((e.clientY-r.top)/r.height*2-1,-1,1);
 },{passive:true});
 function phase(a,b){
  let u=clamp((progress-a)/(b-a),0,1);
  return u*u*(3-2*u);
 }
 function carton(c,x,y,turn){
  const F=joint(origin,x,y,0,turn,.28);
  const panel=(points,col)=>path(c,points.map(p=>F(...p)),col,ink,4);
  panel([[-38,-36,-36],[38,-36,-36],[38,-36,36],[-38,-36,36]],'#ffdf9b');
  panel([[-38,-36,-36],[-38,-36,36],[-38,36,36],[-38,36,-36]],'#ba7548');
  panel([[-38,-36,36],[38,-36,36],[38,36,36],[-38,36,36]],'#efad65');
  path(c,[F(-9,-36,-36),F(9,-36,-36),F(9,-36,36),F(-9,-36,36)],white,null);
  plane(c,F,36,()=>{
   rect(c,-9,-35,18,20,0,white,null);
   for(const x of [-23,-19,-14,-10,-7,-2])line(c,[[x,12],[x,25]],ink,x%2?1.7:3);
  });
 }
 function pivot(c,[x,y],r,paint){
  oval(c,x,y,r,r,white,ink,5);oval(c,x,y,r*.58,r*.58,paint,ink,3);
  line(c,[[x-r*.27,y+r*.1],[x+r*.27,y-r*.1]],ink,3);
 }
 animate(bot,(c,time,w,h,dt)=>{
  const [paint,shade,tint]=RobotLab.colours;
  const t=reduced.matches?1.5:time;
  const delta=reduced.matches?1:dt/1.12;
  progress=clamp(progress+(folded?delta:-delta),0,1);
  gx+=(tx-gx)*.12;gy+=(ty-gy)*.12;
  const a=phase(0,.56),b=phase(.25,.78),lid=phase(.52,1);
  const yaw=.24+gx*.21+.24*progress,tilt=.16-gy*.09+.1*progress;
  const cx=236+84*phase(.1,.9),cy=319+5*lid;
  const body=joint(origin,cx,cy,0,yaw,tilt);
  c.scale(w/640,h/490);
  oval(c,317,241,206,206,paint);
  for(const [x,y,k] of [[78,183,22],[375,66,18],[575,268,25],[442,388,13]]){
   sparkle(c,x-gx*9,y-gy*6,k+4*sin(t*2+y),white);
  }
  oval(c,cx,413-6*lid,151,15,'#09081f50');
  // Undercarriage slides up inside the lower case.
  for(const s of [-1,1]){
   const wheel=joint(body,83*s,62-b*66,0);
   shell(c,wheel,52,73,116,19,'#484862',ink,ink,5);
   plane(c,wheel,58,()=>{
    for(let j=-2;j<=2;j++)line(c,[[-13,j*11],[13,j*11]],ink,6);
   });
  }
  const lift=(.5+.5*sin(t*1.62))*(1-a);
  const wrist=[mix(472+16*gx,cx+12,a),mix(275-lift*107,cy-13,a)];
  const elbow=[mix(367+14*gx,cx+80,a),mix(125-28*lift,cy-52,a)];
  const shoulder=body(81,-8,-12);
  const arm=(p,q)=>{
   line(c,[p,q],ink,38);line(c,[p,q],shade,29);
   line(c,[p,[mix(p[0],q[0],.62),mix(p[1],q[1],.62)]],paint,28);
   line(c,[p,[mix(p[0],q[0],.45),mix(p[1],q[1],.45)]],white,5);
  };
  if(a<1){
   arm(shoulder,elbow);arm(elbow,wrist);pivot(c,elbow,27,paint);
   const [x,y]=wrist;
   oval(c,x,405,58*(1-a),7*(1-a),'#0806213d');
   carton(c,x,y+77-68*a,.27+gx*.09);
   const open=12*max(0,1-lift*6)*(1-a);
   for(const s of [-1,1]){
    const pts=[[x+s*16,y+11],[x+s*(58+open),y+37],[x+s*(58+open),y+78],[x+s*(48+open),y+78]];
    line(c,pts,ink,18);line(c,pts,white,10);
    oval(c,pts[1][0],pts[1][1],8,8,paint,ink,3);
   }
   rect(c,x-31,y-5,62,26,9,paint,ink,4);pivot(c,wrist,16,shade);
  }
  const head=joint(body,-7*(1-b),(-142+4*sin(2*t))*(1-b),0,.12*gx,.08*gy,(.04*sin(t*1.5)+gx*.045)*(1-b));
  if(b<1){
   shell(c,joint(body,0,-54),78,69,78,12,'#535067',ink);
   const antenna=head(-50,-91+64*b);
   line(c,[head(-50,-40),antenna],ink,7);ball(c,antenna,13,paint,shade,ink,4);
   shell(c,joint(head,0,0,-2),228,64,56,22,paint,shade,ink,5);
   shell(c,head,195,129,108,38,white,shadow,ink,5);
   plane(c,head,53,()=>{
    rect(c,-83,-46,166,88,30,ink,ink,4);
    curve(c,'M-70 -20Q-68 -34 -49 -34',null,'#5f607a',5);
    c.save();c.scale(.78,.8);RobotLab.expression(c,lift>.89?4:0,t,gx,gy);c.restore();
   });
  }
  // A telescoping sleeve and cap meet to form a latched transport case.
  const depth=151+33*lid;
  const top=-53-93*lid;
  const face=(x,y,side=1)=>body(x,y,side*depth*.5);
  // Draw each face in its own plane so that only the top cap exposes a
  // horizontal surface, even at steep viewing angles.
  for(const [lo,hi,front,side] of [[top,18,white,shadow],[18,55,paint,shade]]){
   path(c,[face(-110,lo,-1),face(-110,lo),face(-110,hi),face(-110,hi,-1)],side,ink,4);
   path(c,[face(-110,lo),face(110,lo),face(110,hi),face(-110,hi)],front,ink,4);
  }
  for(let i=0;i<3;i++){
   line(c,[body(-110,-16-lid*17,(i-1)*23-7),body(-110,-3-lid*17,(i-1)*23+1)],ink,5);
  }
  shell(c,joint(body,0,top),227,22+15*lid,depth+6,10,paint,shade,ink,5);
  plane(c,body,depth/2+3,()=>{
   rect(c,-81,-20,71,22,9,ink,null);
   for(let i=0;i<3;i++)oval(c,-67+20*i,-9,5,5,i===0?'#8fffe2':white);
   for(let i=0;i<4;i++)line(c,[[32+12*i,-18],[26+12*i,1]],ink,6);
   rect(c,-36,26,72,16,6,ink,null);
   line(c,[[-20,34],[20,34]],tint,4);
   if(lid>0){
    for(const s of [-1,1])rect(c,s*73-12,top-6,24,41*lid,5,ink,null);
    if(lid>.3){
     c.save();c.translate(0,top+65);c.scale(lid,lid);
     rect(c,-46,-20,92,42,12,ink,null);
     for(const s of [-1,1])rect(c,s*16-3,-8,6,16,3,tint,null);
     c.restore();
    }
   }
  });
 },40);
})();
