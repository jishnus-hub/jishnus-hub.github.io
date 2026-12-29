'use strict';
class WarehouseView {
 constructor(canvas,select,block){
  this.canvas=canvas;this.fit();this.tile=Warehouse.cell(5,4);
  this.placing=false;this.robots=[];
  const locate=e=>{
   const bounds=canvas.getBoundingClientRect();
   return [e.clientX-bounds.left,e.clientY-bounds.top];
  };
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   const [x,y]=locate(e);
   this.drag={x,y,yaw:this.yaw,pitch:this.pitch};
   canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
   if(!e.isPrimary)return;
   const [x,y]=locate(e);
   if(this.placing){this.tile=this.pick?.(x,y)??this.tile;return}
   if(!this.drag)return;
   const d=this.drag;
   this.yaw=d.yaw+(x-d.x)/canvas.clientWidth*4;
   this.pitch=clamp(d.pitch+(y-d.y)*.002,.36,.91);
  };
  canvas.onpointerup=e=>{
   if(!this.drag||!e.isPrimary)return;
   const [x,y]=locate(e);
   if(Math.hypot(this.drag.x-x,this.drag.y-y)<9){
    if(this.placing){
     const k=this.pick?.(x,y);if(k!=null){this.tile=k;block(k)}
    }else{
     const hit=this.robots.slice().reverse().find(r=>Math.hypot(x-r.x,y-r.y)<r.radius);
     if(hit)select(hit.id);
    }
   }
   this.drag=null;
  };
  canvas.onlostpointercapture=()=>this.drag=null;
  canvas.onkeydown=e=>{
   if(!this.placing)return;
   const dir={ArrowLeft:-1,ArrowRight:1,ArrowUp:-13,ArrowDown:13}[e.key];
   if(dir)this.tile=clamp(this.tile+dir,0,116);
   else if(e.key==='Enter'||e.key===' ')block(this.tile);
   else return;
   e.preventDefault();
  };
 }
 fit(){this.zoom=1;this.yaw=-.37;this.pitch=.61}
 draw(c,t,w,h,sim,selected){
  const {grid,X,Z,cell,incoming,outgoing}=Warehouse;
  const [paint,shade,tint]=RobotLab.colours;
  const co=cos(this.yaw),si=sin(this.yaw),slope=this.pitch,up=Math.sqrt(1-slope*slope);
  const sx=co>=0?1:-1,sz=si>=0?1:-1;
  const u=min((w-18)/(13*abs(co)+9*abs(si)+.75),(h-14)/((13*abs(si)+9*abs(co))*slope+2.55))*this.zoom;
  const ox=w/2,oy=h*.51+u*.22;
  const depth=(x,z)=>(x-6)*si+(z-4)*co;
  const p=(x,z,y=0)=>[ox+((x-6)*co-(z-4)*si)*u,oy+(depth(x,z)*slope-y*up)*u];
  this.pick=(x,y)=>{
   const a=(x-ox)/u,b=(y-oy)/(u*slope);
   const tx=Math.round(6+a*co+b*si),tz=Math.round(4-a*si+b*co);
   if(tx>=0&&tx<13&&tz>=0&&tz<9)return cell(tx,tz);
  };
  const stroke=max(.8,u*.034);
  const lid=(x,z,y,a,b)=>[p(x-a,z-b,y),p(x+a,z-b,y),p(x+a,z+b,y),p(x-a,z+b,y)];
  const brick=(x,z,y,a,b,h,light,side,end,edge='#39334a',width=stroke)=>{
   const top=lid(x,z,y+h,a*.5,b*.5),base=lid(x,z,y,a*.5,b*.5);
   const face=(i,j,color)=>path(c,[top[i],top[j],base[j],base[i]],color,edge,width);
   if(sx===1)face(3,2,side);else face(0,1,side);
   if(sz===1)face(1,2,end);else face(0,3,end);
   path(c,top,light,edge,width);
  };
  function parcel(x,z,y,size,urgent=false){
   brick(x,z,y,size,size*.87,size*.68,urgent?'#ff9a9c':'#ffdc99',urgent?'#ff5e74':'#eda556',urgent?'#cf4664':'#c27c45','#604538',stroke*.78);
   line(c,[p(x,z-size*.395,y+size*.68),p(x,z+size*.395,y+size*.68)],'#fff3d3',size*u*.16);
  }
  // Slab, inset floor tiles, docks and charging contacts.
  const base=lid(6,4,-.45,6.7,4.7);
  path(c,base,'#322b541d',null);
  brick(6,4,-.37,13.25,9.25,.32,'#fffefb','#b3aacd','#8983a8',ink,stroke*1.42);
  const pads=sim.stations;
  for(const k of grid){
   const x=X(k),z=Z(k),entrance=incoming.includes(k),exit=outgoing.includes(k),pad=pads.includes(k);
   const tile=entrance?'#ffbf58':exit?'#55d6a6':pad?'#71c4ff':(x+z)%2?'#f9f7fe':'#f2f0fa';
   path(c,lid(x,z,0,.497,.497),tile,'#cdc9dc',max(.48,u*.018));
   if(entrance||exit){
    for(const a of [-.25,.1])line(c,[p(x+a,z-.25),p(x+a+.21,z),p(x+a,z+.25)],'#39334a',u*.069);
   }
   if(pad){
    path(c,[[.1,-.39],[-.27,.05],[-.02,.05],[-.13,.4],[.3,-.08],[.03,-.08]].map(([a,b])=>p(x+a,z+b)),ink,null);
   }
  }
  if(this.placing)path(c,lid(X(this.tile),Z(this.tile),.04,.5,.5),'#ff88669f','#ed6439',stroke*2);
  // Sort the scene in camera space on every orbit.
  const objects=[];
  const add=(x,z,draw)=>objects.push({d:depth(x,z),draw});
  for(const k of sim.shelves){
   const x=X(k),z=Z(k);
   add(x,z,()=>{
    brick(x,z,0,.93,.9,.13,tint,shade,shade);
    parcel(x,z,.13,.69);
    brick(x,z,.63,.94,.94,.115,paint,shade,shade);
    if(k%4!==0)parcel(x,z,.76,.57);
    for(const a of [-.4,.4])line(c,[p(x+a,z+.4*sx,.08),p(x+a,z+.4*sx,.74)],'#3e3a54',u*.075);
   });
  }
  for(const k of sim.blocks){
   const x=X(k),z=Z(k);
   add(x,z,()=>{
    brick(x,z,0,.88,.78,.64,'#ff9892','#ee6258','#c34744');
    for(const a of [-.16,.16])line(c,[p(x+a-.11,z-.3,.65),p(x+a+.11,z+.3,.65)],white,.105*u);
   });
  }
  for(const k of new Set(sim.jobs.map(j=>j.from))){
   const x=X(k),z=Z(k),urgent=sim.jobs.some(j=>j.from===k&&j.priority);
   add(x,z,()=>parcel(x,z,.01,.46,urgent));
  }
  this.robots=[];
  for(const r of sim.on){
   const f=clamp(sim.phase,0,1);
   const x=X(r.prev)*(1-f)+X(r.pos)*f,z=Z(r.prev)*(1-f)+Z(r.pos)*f;
   const active=r.id===selected;
   const [cx,cy]=p(x,z);
   if(r.path.length){
    c.save();c.setLineDash([.14*u,.14*u]);c.lineDashOffset=-t*u*.74;
    line(c,[[cx,cy],...[r.pos,...r.path].map(k=>p(X(k),Z(k)))],active?shade:'#848099',u*(active?.079:.045));c.restore();
   }
   oval(c,cx,cy+.025*u,.5*u,.45*u*slope,'#19162331',active?shade:null,.072*u);
   add(x,z,()=>{
    const charging=r.state==='Charging';
    const body=charging?'#61dbbf':r.job?.priority?'#ff8a91':paint;
    const [a,b]=p(x,z,.53);
    this.robots.push({id:r.id,x:a,y:b,radius:max(11,u*.57)});
    brick(x,z,.04,.79,.63,.24,'#3b384e','#383348',ink);
    brick(x,z,.22,.86,.72,.32,body,shade,shade);
    c.save();c.translate(a,b);c.scale(u,u);
    rect(c,-.427,-.375,.854,.69,.22,white,ink,.052);
    rect(c,-.35,-.26,.7,.4,.154,ink,null);
    const happy=sim.flashes.some(s=>s.k===r.pos),blink=t%4.9+r.id*.1;
    for(const eye of [-.14,.14]){
     if(charging||happy||blink>3.9&&blink<4.04)line(c,[[eye-.055,-.04],[eye,-.09],[eye+.055,-.04]],body,.055);
     else oval(c,eye,-.064,.043,.09,r.charge<18?'#ff8d98':white);
    }
    if(active){
     c.fillStyle=ink;c.beginPath();c.moveTo(-.122,-.56);c.lineTo(.122,-.56);c.lineTo(0,-.39);c.fill();
     const y=r.loaded?-1.18:-.75;
     rect(c,-.36,y-.2,.72,.39,.15,ink,null);
     c.font='bold .29px sans-serif';c.textAlign='center';c.fillStyle=white;c.fillText('R'+r.id,0,y+.105);
    }
    if(charging)for(let i=0;i<3;i++){
     const f=(t+i/3)%1;
     c.globalAlpha=1-f;oval(c,(i-1)*.33,-.42-.75*f,.085,.085,'#1497ff');
    }
    c.restore();
    if(r.loaded)parcel(x,z,.53+.36/up,.56,r.job.priority);
   });
  }
  objects.sort((a,b)=>a.d-b.d).forEach(o=>o.draw());
  for(const flash of sim.flashes){
   const [x,y]=p(X(flash.k),Z(flash.k),1);
   c.fillStyle='#075e46';c.font='800 '+max(14,u*.46)+'px sans-serif';c.textAlign='center';
   c.fillText('+1',x,y-(sim.time-flash.at)*u);
  }
 }
}
