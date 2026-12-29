'use strict';
(() => {
const bot=$('#bot');
// A tap always advances, even if the previous animation is still playing.
const reactions=[
 {pose:'Jump',duration:1.48,mood:5,sound:'boop'},
 {pose:'Dance',duration:3.2,mood:3,sound:'wake'},
 {pose:'Hearts',duration:2.35,mood:2,sound:'chirp'},
 {pose:'Wave',duration:2.2,mood:4,sound:'chirp'},
 {pose:'Orbit',duration:5.15,mood:1,sound:'wake'}
];
let target=0,yaw=0,look=0,pitch=0,grab=null,index=-1,started=-Infinity;
function react(){
 index=(index+1)%reactions.length;
 started=performance.now()/1000;
 robotVoice(reactions[index].sound);
}
bot.onpointerdown=e=>{
 if(e.button!==0||grab)return;
 grab={id:e.pointerId,x:e.clientX,y:e.clientY,angle:target,dragged:false};
 bot.setPointerCapture(e.pointerId);
};
addEventListener('pointermove',e=>{
 const r=bot.getBoundingClientRect();
 if(grab){
  if(e.pointerId!==grab.id)return;
  if(Math.hypot(e.clientX-grab.x,e.clientY-grab.y)>=7)grab.dragged=true;
  target=clamp(grab.angle+(e.clientX-grab.x)*3/r.width,-.78,.95);
 }else if(e.pointerType==='mouse'){
  target=clamp((e.clientX-r.x-r.width*.5)/r.width,-.7,.85)*.38;
  look=clamp((e.clientY-r.y-r.height*.5)/r.height,-.5,.5)*.35;
 }
});
bot.onlostpointercapture=bot.onpointercancel=e=>{
 if(grab?.id===e.pointerId){grab=null;target=0}
};
bot.onpointerup=e=>{
 if(!grab||e.pointerId!==grab.id)return;
 if(!grab.dragged&&Math.hypot(e.clientX-grab.x,e.clientY-grab.y)<7)react();
 grab=null;target=0;
};
bot.onkeydown=e=>{if(e.key==='Enter'||e.code==='Space'){e.preventDefault();if(!e.repeat)react()}};
bot.onclick=e=>{if(e.detail===0&&!e.pointerType)react()};
let violet,purple,tint;
const dark='#565168',steel='#9390a7';
function ear(c,H,sign){
 const side=joint(H,sign*125,2,-1,sign*1.38);
 shell(c,side,117,132,42,54,dark,ink);
 shell(c,joint(side,0,0,19),112,124,36,54,violet,purple);
 shell(c,joint(side,0,0,39),88,103,14,44,white,shadow);
 plane(c,side,47,()=>{
  oval(c,0,0,29,36,violet,ink);
  for(let i=-1;i<=1;i++)rect(c,i*11-2,-10+abs(i)*4,4,20-abs(i)*8,2,ink,null);
 });
}
// The visor fades to a cutaway of the miniature solar system. Project
// orbiting satellites on both sides of the planet, then glaze the glass.
function cutaway(c,H,t,alpha){
 plane(c,H,77,()=>{
  c.save();c.globalAlpha=alpha;
  rect(c,-116,-82,232,163,67,'#373059',null);c.clip();
  const glow=c.createLinearGradient(0,-80,0,83);
  glow.addColorStop(0,purple);glow.addColorStop(1,violet);
  c.fillStyle=glow;c.fillRect(-120,-88,240,175);
  for(let i=0;i<52;i++)sparkle(c,sin(i*173)*111,cos(i*43)*76,1.6+2.6*abs(sin(i+t*2)));
  c.rotate(-.3);
  oval(c,0,0,84,24,null,'#fffb',1.4);
  const sats=[0,2.3,4.4].map((d,i)=>[84*cos(t*2+d),24*sin(t*2+d),i]);
  const moons=front=>{
   for(let [x,y,i] of sats)if((y>=0)===front)ball(c,[x,y],6+i*2,['#8bfada','#ffa1ab','#f4eaff'][i],purple,ink,1.6);
  };
  moons(false);ball(c,[0,0],38,'#ffe49e','#ff976c',ink,2.3);
  curve(c,'M-36 -7C-129 22 129 22 36 -7',null,ink,8);
  curve(c,'M-36 -7C-129 22 129 22 36 -7',null,white,4);
  moons(true);c.rotate(.3);
  curve(c,'M-121 27Q-25 -41 121 -38V-92H-121Z','#ffffff25',null);
  curve(c,'M-91 -47Q-76 -69 -48 -70',null,'#fff9',5);
  c.restore();
 });
}
function face(c,H,t,mood){
 shell(c,H,278,212,153,88,white,'#c2bfd5',ink,4,1);
 plane(c,H,66,()=>{
  rect(c,-125,-91,250,182,75,tint,ink,2.4);
  rect(c,-118,-84,236,167,69,'#252435',ink,4);
  c.save();c.clip();
  curve(c,'M-137 35Q-49 -43 111 -31L130 -100H-140Z','#333144',null);
  curve(c,'M-95 -43Q-78 -72 -42 -72',null,'#686679',6);
  curve(c,'M-103 -28L-101 -32',null,'#686679',6);
  curve(c,'M52 72Q86 70 99 44',null,'#49475c',3);
  c.restore();
 });
 plane(c,H,80,()=>{
  const cycle=[0,1,0,4,3,0,2,5];
  mood=mood??(grab?5:cycle[Math.floor(t/2.45)%cycle.length]);
  RobotLab.expression(c,mood,t,yaw,pitch);
 });
}
function core(c,F,t){
 plane(c,F,55,()=>{
  oval(c,0,2,39,39,steel,ink,3);
  oval(c,0,2,33,33,ink,ink,2);
  const g=c.createLinearGradient(0,-28,0,35);
  g.addColorStop(0,purple);g.addColorStop(1,tint);
  oval(c,0,2,31,31,g);
  c.save();c.translate(0,2);c.rotate(-.45+sin(t)*.17);
  ball(c,[0,0],13,'#ffe0a4','#fe9a79',ink,1.6);
  curve(c,'M-12 -3C-48 7 48 7 12 -3',null,white,2.4);
  sparkle(c,19,-12,5);sparkle(c,-18,10,3.5);sparkle(c,4,-20,3);
  c.restore();
  curve(c,'M-29 -2Q-26 -21 -10 -25',null,'#fff9',4);
 });
}
function mitten(c,A){
 shell(c,A,58,53,34,24,white,shadow);
 for(let i=-1;i<=1;i++){
  const D=joint(A,i*20,-27,0,0,0,i*.24);
  shell(c,joint(D,0,-12+abs(i)*5,0),19,41-abs(i)*8,20,9.5,white,shadow,ink,2.6);
 }
 shell(c,joint(A,-27,-5,8,0,0,-.68),21,40,22,10,white,shadow);
 plane(c,A,18,()=>oval(c,1,1,11,10,violet,ink,2));
}
function robot(c,t,pose,age,mood){
 const {lift,squat,swing,dance,wave}=RobotLab.movement(pose,age);
 const scroll=reduced.matches?0:clamp(scrollY/innerHeight,0,1);
 oval(c,293+17*swing,552,93-29*lift-12*sin(t*2),10,'#1e183623');
 c.save();
 // Compress at takeoff and landing. Pull back enough to keep the antenna in frame.
 c.translate(300+swing*17,545-lift*82);
 const size=1-.13*lift;
 c.scale(size*(1+squat*.08),size*(1-squat*.11));
 const B=joint(origin,0,-239+(9*sin(2*t)-scroll*22)*(1-lift)-abs(swing)*10,0,
  -.16+yaw*.45+swing*.18,-.06,-.055+sin(t)*.026+scroll*.26+swing*.16);
 const H=joint(B,0,-85,0,-.145+yaw*.57,.035+pitch+.04*sin(t*1.7)-lift*.16,-.072+.04*sin(1.8*t)-swing*.28);
 // Floating boots on ball joints
 for(const s of [-1,1]){
  const tuck=lift*21+max(0,s*swing)*16;
  const L=joint(B,42*s,141-tuck,tuck*.68,s*.26,-.24+lift*.38,s*-.19+.09*sin(t*2+s)-s*lift*.52+swing*.26);
  ball(c,L(),23,dark,ink);
  shell(c,joint(L,0,16,0),45,30,46,14,violet,purple);
  const boot=joint(L,s*3,40,9,0,-.12);
  shell(c,boot,63,57,82,27,white,shadow);
  shell(c,joint(boot,0,20,2),64,20,79,10,violet,purple);
  plane(c,boot,41,()=>line(c,[[-10,-3],[9,-3]],steel,3));
 }
 // Lowered arm
 const arm=joint(B,-87,53,0,-.3,.1,.42+.085*sin(t*2)+lift*.99+.93*dance-.57*swing);
 ball(c,arm(),26,dark,ink);
 shell(c,joint(arm,0,28,0),52,65,52,25,white,shadow);
 shell(c,joint(arm,0,52,0),54,21,56,10,violet,purple);
 ball(c,arm(0,72,0),21,steel,dark);
 let fist=joint(arm,-4,88,6);
 shell(c,fist,52,43,40,19,white,shadow);
 for(let i=-1;i<=1;i++)shell(c,joint(fist,i*15,9,18),15,23,14,7,white,shadow,ink,2);
 shell(c,joint(fist,20,-4,19,0,0,-.42),18,29,17,9,white,shadow,ink,2);
 // Raised arm and articulated glove
 const wrist=joint(B,166-10*swing,85-26*lift-25*swing,24,.05,.03,
  .29+.13*sin(t*3.8)+wave*.58*sin(age*15)+swing*.48+lift*.19);
 line(c,[B(77,55,0),B(136,91,10),wrist(0,-20)],ink,37);
 line(c,[B(77,55,0),B(136,91,10),wrist(0,-20)],dark,28);
 shell(c,joint(B,105,72,3,0,0,.5),69,48,55,22,white,shadow);
 ball(c,wrist(),23,steel,dark);
 shell(c,joint(wrist,0,-19,0),54,62,50,21,white,shadow);
 shell(c,joint(wrist,0,-39,0),57,20,53,10,violet,purple);
 mitten(c,joint(wrist,1,-74,0,.12,0,-.1));
 // Chest, collar and transparent power cell
 shell(c,joint(B,0,122,0),109,45,84,20,dark,ink);
 shell(c,joint(B,0,121,2),122,32,89,16,violet,purple);
 const chest=joint(B,0,76,0);
 shell(c,chest,162,125,109,55,white,shadow,ink,3.5);
 plane(c,chest,52,()=>{
  rect(c,48,-12,8,23,4,ink,null);
  oval(c,52,-7,2,2,'#92f2d4');
  for(let i=0;i<3;i++)line(c,[[-56+i*6,8],[-53+i*6,1]],ink,2);
 });
 core(c,chest,t);
 shell(c,joint(B,0,22,0),133,39,98,19,violet,purple);
 const side=H(1,0,0)[2]>H()[2]?1:-1;
 const tip=H(57+sin(t*2)*5,-158,-10);
 line(c,[H(29,-93,0),tip],ink,10);
 line(c,[H(29,-93,0),tip],'#9893b3',4);
 ball(c,tip,16,violet,purple,ink,3.5);
 oval(c,tip[0]-5,tip[1]-6,4.5,3.5,white);
 ear(c,H,-side);
 face(c,H,t,mood);
 if(pose==='Orbit'&&age>.85)cutaway(c,H,t,clamp(min(age-.85,5.15-age)*3,0,1));
 ear(c,H,side);
 c.restore();
}
function hearts(c,age){
 for(let i=0;i<8;i++){
  const u=(age-i*.14)/1.34;
  if(u<=0||u>=1)continue;
  const side=i%2?1:-1;
  c.save();
  c.translate(300+side*(163+56*u+15*sin(i+u*6)),302-214*u);
  const k=sin(PI*u)*(.63+.22*(i%3));
  c.rotate(side*(.21+.16*sin(u*7)));c.scale(k,k);
  curve(c,'M0 17C-40 -6 -11 -27 0 -12C11 -27 40 -6 0 17','#ff91af',ink,2.4);
  oval(c,-10,-10,3.4,2.6,white);
  c.restore();
 }
}
animate(bot,(c,time,w,h)=>{
 [violet,purple,tint]=RobotLab.colours;
 c.scale(w/600,h/600);
 yaw+=(target-yaw)*.12;pitch+=(look-pitch)*.12;
 const elapsed=max(0,time-started);
 const reaction=index>=0&&elapsed<reactions[index].duration?reactions[index]:null;
 const pose=reaction?.pose??'';
 const t=reduced.matches?0:time,age=reaction&&!reduced.matches?elapsed:0;
 const home=RobotLab.home;
 // With motion off, show the expression without moving the limbs or camera.
 const action=reduced.matches&&pose?'Still':pose;
 if(home){
  if(reaction)home.Face=reaction.mood;
  RobotLab.draw(c,home,t,action,age,yaw,pitch,true,action==='Orbit'?cutaway:null);
 }else robot(c,t,action,age,reaction?.mood);
 if(action==='Hearts')hearts(c,age);
});
})();
