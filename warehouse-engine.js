'use strict';
// Discrete movement reservations on a 13 x 9 grid. Rendering never moves the fleet.
const Warehouse = (() => {
 const cols=13,rows=9,cell=(x,z)=>z*cols+x, X=k=>k%cols,Z=k=>Math.floor(k/cols);
 const grid=Array.from({length:cols*rows},(_,i)=>i);
 const neighbors=grid.map(k=>[k+1,k-1,k+cols,k-cols].filter(j=>j>=0&&j<grid.length&&Math.abs(X(j)-X(k))<2));
 const incoming=[13,52,91],outgoing=[25,64,103],pads=[6,3,9];
 const distance=(a,b)=>Math.abs(X(a)-X(b))+Math.abs(Z(a)-Z(b));
 const bays=grid.filter(i=>[1,11].includes(X(i))&&[0,2,3,5,6,8].includes(Z(i)));
 class Shift {
  constructor(config,blocks=[]){
   this.cfg={...config};
   this.shelves=new Set(grid.filter(k=>{
    const x=X(k),z=Z(k);
    if(config.layout==='lanes')return [3,6,9].includes(x)&&z>=2&&z<=6;
    if(config.layout==='islands')return [3,4,8,9].includes(x)&&[2,3,5,6].includes(z);
    return [3,4,6,7,9,10].includes(x)&&[2,3,5,6].includes(z);
   }));
   this.blocks=new Set(blocks);
   this.bots=[];this.jobs=[];this.flashes=[];
   this.time=this.done=this.latency=this.energy=this.received=this.waits=this.moves=0;
   this.turn=0;this.phase=0;this.demandClock=0;this.interventions=0;
   this.fleet(config.fleet);
   for(let i=0;i<3;i++)this.order();
  }
  get stations(){return pads.slice(0,this.cfg.chargers)}
  get on(){return this.bots.filter(r=>!r.off)}
  get avg(){return this.done?this.latency/this.done:0}
  get efficiency(){return Math.round(100*this.done/this.received)}
  get congestion(){return Math.round(100*this.waits/Math.max(1,this.moves))}
  get complete(){return this.time>=60}
  order(priority=false){
   // The same arrival sequence on each run keeps comparisons reproducible.
   const id=this.received++;
   this.jobs.push({id,created:this.time,from:incoming[id%3],to:outgoing[(id*2+Math.floor(id/3))%3],priority});
  }
  open(k){return k>=0&&k<grid.length&&!this.shelves.has(k)&&!this.blocks.has(k)}
  vacant(){
   const occupied=new Set(this.on.flatMap(r=>[r.prev,r.pos]));
   return [...bays,...grid].find(k=>this.open(k)&&!occupied.has(k)&&!pads.includes(k)&&!incoming.includes(k)&&!outgoing.includes(k));
  }
  fleet(count){
   while(this.bots.length>count)this.release(this.bots.pop());
   while(this.bots.length<count){
    const pos=this.vacant(),id=this.bots.length+1;
    this.bots.push({id,pos,prev:pos,path:[],charge:this.cfg.capacity*(1-(id%4)*.08),state:'Idle',stuck:0,off:false});
   }
   this.cfg.fleet=count;
  }
  release(r){
   if(r.job){
    if(r.loaded)r.job.from=r.pos;
    this.jobs.unshift(r.job);
   }
   r.job=null;r.loaded=false;r.pad=null;r.path=[];
  }
  toggle(r){
   if(!r.off)this.release(r);
   else{r.pos=r.prev=this.vacant();r.charge=this.cfg.capacity}
   r.repair=0;r.off=!r.off;r.state=r.off?'Offline':'Idle';
  }
  barrier(k){
   if(this.blocks.delete(k))return 'Aisle reopened.';
   if(!this.open(k)||pads.includes(k)||incoming.includes(k)||outgoing.includes(k)||this.on.some(r=>r.pos===k||r.prev===k)||
     this.jobs.some(j=>j.from===k)||this.on.some(r=>r.job?.from===k))return 'Choose an empty floor tile.';
   if(this.blocks.size>=24)return 'Reopen an aisle before adding another barrier.';
   this.blocks.add(k);
   const reachable=new Set([incoming[0]]);
   for(const i of reachable)for(const n of neighbors[i])if(this.open(n))reachable.add(n);
   if(reachable.size+this.shelves.size+this.blocks.size!==grid.length){
    this.blocks.delete(k);return 'Keep a route open to every tile.';
   }
   return 'Aisle closed. Robots will reroute.';
  }
  assign(r){
   if(!r||r.off||r.job||r.pad!=null||r.charge<=38||r.state==='Queued'||!this.jobs.length)return false;
   let best=0;
   if(this.cfg.mode!=='auto'){
    const cost=j=>distance(r.pos,j.from)+distance(j.from,j.to)*.24-(this.time-j.created)*.45-(j.priority?100:0);
    for(let i=1;i<this.jobs.length;i++)if(cost(this.jobs[i])<cost(this.jobs[best]))best=i;
   }
   r.job=this.jobs.splice(best,1)[0];r.state='Pickup';return true;
  }
  dispatch(){
   const online=this.on;
   const available=this.stations.filter(k=>!online.some(r=>r.pad===k));
   const smart=this.cfg.mode==='smart';
   const free=online.filter(r=>r.pad==null&&(!r.job||r.charge<=19||r.state==='Queued'));
   for(const r of free.sort((a,b)=>a.charge-b.charge)){
    if(r.charge>(smart?48:43)){if(r.state==='Queued')r.state=r.job?(r.loaded?'Deliver':'Pickup'):'Idle';continue}
    if(available.length){
     available.sort((a,b)=>distance(a,r.pos)-distance(b,r.pos));
     r.pad=available.shift();r.state='To pad';
    }else r.state='Queued';
   }
   if(this.cfg.mode==='manual')return;
   const idle=free.filter(r=>r.pad==null&&r.state!=='Queued');
   if(smart)idle.sort((a,b)=>b.charge-a.charge);
   for(const r of idle)this.assign(r);
  }
  target(r){
   if(r.pad!=null)return r.pad;
   if(r.state==='Queued'&&!incoming.includes(r.pos)&&!outgoing.includes(r.pos)&&!pads.includes(r.pos))return r.pos;
   if(r.job&&r.state!=='Queued')return r.loaded?r.job.to:r.job.from;
   if(bays.includes(r.pos))return r.pos;
   const baysFree=bays.filter(k=>this.open(k)&&!this.on.some(a=>a.pos===k));
   return baysFree.sort((a,b)=>distance(r.pos,a)-distance(r.pos,b))[0]??r.pos;
  }
  // A* uses a high cost for occupied cells further along a path. The first
  // step is always reserved exclusively, including the source of a move.
  route(start,goal,taken,traffic){
   if(start===goal)return [];
   const cost=new Float32Array(grid.length).fill(Infinity),parent=new Int16Array(grid.length),front=[start];
   cost[start]=0;
   while(front.length){
    let i=0;
    const score=k=>cost[k]+distance(k,goal);
    for(let q=1;q<front.length;q++)if(score(front[q])<score(front[i]))i=q;
    const k=front.splice(i,1)[0];
    if(k===goal){
     const path=[];
     for(let p=k;p!==start;p=parent[p])path.push(p);
     return path.reverse();
    }
    for(const n of neighbors[k]){
     if(!this.open(n)||n===start||k===start&&taken.has(n))continue;
     const value=cost[k]+1+(taken.has(n)?4:0)+(traffic[n]||0);
     if(value>=cost[n])continue;
     parent[n]=k;cost[n]=value;if(!front.includes(n))front.push(n);
    }
   }
   return [];
  }
  step(){
   for(const r of this.bots)if(r.repair&&this.time>=r.repair){
    this.toggle(r);
   }
   this.dispatch();
   const online=this.on,occupied=new Set(online.map(r=>r.pos)),traffic={};
   for(const r of online){
    r.prev=r.pos;
    if(this.cfg.mode==='smart')for(const k of r.path.slice(0,4))traffic[k]=(traffic[k]||0)+.85;
   }
   // Rotate reservation order so a busy intersection has no fixed winner.
   const start=this.turn++%Math.max(1,online.length);
   for(const r of online.slice(start).concat(online.slice(0,start))){
    const goal=this.target(r);
    const old=r.path;
    r.path=[];
    if(goal!==r.pos){
     if(r.job||r.pad!=null)this.moves++;
     const reuse=old.length&&old[old.length-1]===goal&&!occupied.has(old[0])&&old.every(k=>this.open(k));
     const route=reuse?old:this.route(r.pos,goal,occupied,traffic);
     // Wait when the dock is about to clear. Move aside after a prolonged wait.
     if(!route.length||distance(r.pos,goal)===1&&occupied.has(goal)){
      if(r.job||r.pad!=null)this.waits++;
      r.stuck=(r.stuck||0)+1;
      if(r.stuck<3)continue;
      const sidestep=neighbors[r.pos].find(k=>this.open(k)&&!occupied.has(k));
      if(sidestep==null)continue;
      route.splice(0,route.length,sidestep);
     }
     r.stuck=0;r.pos=route.shift();r.path=route;occupied.add(r.pos);
     const cost=(.68+this.cfg.speed*.045)*(r.loaded?1.16:1);
     this.energy+=cost;r.charge=Math.max(0,r.charge-cost);
    }
    if(!r.charge&&r.pos!==r.pad){
     this.toggle(r);r.repair=this.time+5;r.state='Recovery';continue;
    }
    if(r.pos!==goal||r.state==='Queued')continue;
    if(r.pad!=null){
     r.state='Charging';
     r.charge=Math.min(this.cfg.capacity,r.charge+this.cfg.capacity/(this.cfg.speed*3));
     if(r.charge>=this.cfg.capacity){r.pad=null;r.state=r.job?(r.loaded?'Deliver':'Pickup'):'Idle'}
    }else if(r.job&&!r.loaded){r.loaded=true;r.state='Deliver'}
    else if(r.job){
     this.done++;this.latency+=this.time-r.job.created;
     this.flashes.push({k:r.pos,at:this.time});
     r.job=null;r.loaded=false;r.state='Idle';
    }
   }
  }
  tick(dt){
   const slice=Math.min(dt,60-this.time);
   this.time=Math.min(60,this.time+slice);
   if(this.time>60-1e-8)this.time=60;
   this.flashes=this.flashes.filter(f=>this.time-f.at<.72);
   this.demandClock+=slice*this.cfg.demand/60;
   while(this.demandClock>=1-1e-8){this.order();this.demandClock--}
   this.phase+=slice*this.cfg.speed;
   while(this.phase>=1-1e-8){this.phase-=1;this.step()}
  }
 }
 return {Shift,grid,cols,rows,X,Z,cell,incoming,outgoing,pads};
})();
