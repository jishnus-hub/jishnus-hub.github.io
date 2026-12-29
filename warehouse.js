'use strict';
(() => {
 const el=id=>document.getElementById('wh-'+id);
 const audio=gameAudio('warehouseSound',{plop:[.19],boop:[.16],chirp:[.22]});
 const panel=$('#warehouse'),canvas=el('world');
 const view=new WarehouseView(canvas,select,k=>{
  if(sim.complete)return;
  const before=sim.blocks.size;
  message(sim.barrier(k));
  if(before!==sim.blocks.size){changed();audio.play('boop')}
 });
 const modes={manual:'Select a free robot and assign the next parcel.',auto:'Free robots collect parcels in arrival order.',smart:'Robots favour urgent and nearby parcels, avoid traffic and plan charging stops.'};
 const controls=[
  ['fleet','Robots',1,10,1,''],['speed','Speed',2,7,1,' tiles/s'],['demand','Arrivals',10,100,5,' / min'],
  ['chargers','Charging pads',1,3,1,''],['capacity','Battery',60,160,10,' units']
 ];
 const scenarios={
  free:['Test a setup and compare shifts.',()=>null,{}],
  bulk:['Deliver 50 parcels.',s=>s.done>=50,{fleet:8,speed:6,demand:60,capacity:140,chargers:3}],
  quality:['Fulfil 90% of orders.',s=>s.efficiency>=90,{fleet:6,demand:30,speed:6}],
  rush:['Deliver 30. Arrivals double at 30s.',s=>s.done>=30,{fleet:5,demand:30,speed:5}],
  outage:['Deliver 25. Two robots fail at 20s.',s=>s.done>=25,{fleet:6,speed:5}],
  eco:['Deliver 20 using at most 900 units.',s=>s.done>=20&&s.energy<=900,{fleet:3,demand:25,speed:4}]
 };
 const defaults={fleet:5,demand:35,speed:5,chargers:2,capacity:110,mode:'smart',layout:'racks'};
 let sim,selected=1,running=false,carry=0,history=[],initial,previousTick=0,failure=false,timer;
 const goal=()=>el('goal').value;
 const message=text=>el('msg').textContent=text;
 const chosen=()=>sim.bots[selected-1];
 function select(id){selected=id;sync()}
 function changed(){if(sim.time)sim.interventions++}
 const inputs=controls.map(([key,title,low,high,step,unit])=>{
  const label=document.createElement('label');
  label.innerHTML='<span>'+title+'</span><input type="range" min="'+low+'" max="'+high+'" step="'+step+'"><output></output>';
  const input=label.querySelector('input');
  input.setAttribute('aria-label',title);
  el('inputs').append(label);
  input.oninput=()=>{
   const value=+input.value;
   changed();
   if(key==='fleet')sim.fleet(value);
   if(key==='capacity')for(const r of sim.bots)r.charge=r.charge*value/sim.cfg.capacity;
   sim.cfg[key]=value;
   if(key==='chargers')for(const r of sim.bots)if(r.pad!=null&&!sim.stations.includes(r.pad)){
    r.pad=null;r.state=r.job?(r.loaded?'Deliver':'Pickup'):'Idle';
   }
   sync();
  };
  return {input,key,output:label.lastChild,unit};
 });
 for(const b of all('#warehouse [data-mode]'))b.onclick=()=>{
  sim.cfg.mode=b.dataset.mode;changed();sync();
 };
 function rebuildFleet(){
  el('fleet').replaceChildren();
  for(const r of sim.bots){
   const b=document.createElement('button');
   b.innerHTML='<b>R'+r.id+'</b><span></span><small></small><i></i>';
   b.onclick=()=>select(r.id);el('fleet').append(b);
  }
 }
 function stats(){
  const seconds=Math.ceil(60-sim.time);
  el('clock').textContent=seconds===60?'1:00':'0:'+String(seconds).padStart(2,'0');
  el('done').textContent=sim.done;
  el('pending').textContent=sim.received-sim.done;
  el('avg').textContent=sim.done?sim.avg.toFixed(1)+'s':'—';
  el('eff').textContent=sim.efficiency+'%';
  el('energy').textContent='Energy used '+Math.ceil(sim.energy)+' units';
  el('wait').textContent='Traffic waits '+sim.congestion+'%';
  el('online').textContent=sim.on.length+' / '+sim.bots.length+' online';
  const r=chosen();
  el('off').textContent=(r.off?'Restore':'Disable')+' R'+selected;
  el('assign').disabled=!!(r.off||r.job||r.pad!=null||r.state==='Queued'||r.charge<=38||!sim.jobs.length||sim.complete);
  el('off').disabled=sim.complete||!!r.repair;
  const buttons=el('fleet').children;
  for(const bot of sim.bots){
   const b=buttons[bot.id-1],pct=Math.ceil(bot.charge*100/sim.cfg.capacity);
   b.setAttribute('aria-pressed',bot===r);
   b.classList.toggle('wh-down',bot.off);
   b.children[1].textContent=bot.state;
   b.children[2].textContent=pct+'%';
   b.children[3].style.setProperty('--battery',pct+'%');
  }
 }
 function sync(){
  const c=sim.cfg;
  if(selected>c.fleet)selected=c.fleet;
  if(el('fleet').children.length!==c.fleet)rebuildFleet();
  el('run').textContent=running?'Pause':sim.complete?'New shift':sim.time?'Resume':'Start shift';
  el('layout').value=c.layout;
  el('layout').disabled=el('goal').disabled=running||sim.time>0&&!sim.complete;
  for(const b of all('#warehouse [data-mode]')){
   b.setAttribute('aria-pressed',b.dataset.mode===c.mode);b.disabled=sim.complete;
  }
  el('assign').hidden=c.mode!=='manual';
  el('rule').textContent=modes[c.mode];
  el('aim').textContent=scenarios[goal()][0];
  el('block').setAttribute('aria-pressed',view.placing);
  el('block').textContent=view.placing?'Done editing':'Block aisle';
  el('block').disabled=el('urgent').disabled=sim.complete;
  canvas.classList.toggle('wh-placing',view.placing);
  for(const {input,key,output,unit} of inputs){
   input.value=c[key];output.textContent=c[key]+unit;input.setAttribute('aria-valuetext',c[key]+unit);input.disabled=sim.complete;
  }
  stats();
 }
 function reset(config=sim.cfg,blocks=[]){
  cancelAnimationFrame(timer);running=false;failure=false;carry=0;previousTick=0;
  view.placing=false;selected=1;
  sim=new Warehouse.Shift(config,blocks);audio.stop();
  message('Select a robot to inspect it. Use Block aisle to close or reopen a floor tile.');
  sync();
 }
 function pause(){
  if(!running)return;
  cancelAnimationFrame(timer);running=false;audio.stop();sync();
 }
 function finish(){
  running=false;view.placing=false;audio.play('chirp');
  const passed=scenarios[goal()][1](sim);
  const status=passed==null?'Shift finished':passed?'Challenge complete':'Target missed';
  message(status+' — '+sim.done+' of '+sim.received+' parcels delivered. Reset to change settings.');
  history.unshift({summary:initial+(sim.interventions?' · edited live':''),delivered:sim.done+'/'+sim.received,rate:sim.efficiency+'%',time:sim.done?sim.avg.toFixed(1)+'s':'—',energy:Math.ceil(sim.energy)});
  history=history.slice(0,3);
  const results=el('results');
  results.hidden=false;
  results.querySelector('div').replaceChildren(...history.map((s,i)=>{
   const p=document.createElement('p');
   const key=document.createElement('b');key.textContent=(i?'Previous':'Latest')+' · '+s.summary;
   p.append(key,document.createTextNode(s.delivered+' delivered · '+s.rate+' fulfilled · '+s.time+' average · '+s.energy+' energy units'));
   return p;
  }));
  sync();
 }
 el('run').onclick=()=>{
  if(running){pause();return}
  if(sim.complete){reset({...sim.cfg,...(goal()==='rush'?{demand:30}:{})});return}
  if(!sim.time){
   const c=sim.cfg;
   initial=[el('goal').selectedOptions[0].textContent,c.mode,c.layout,c.fleet+' robots',c.speed+' tiles/s',c.demand+'/min',c.chargers+' pads',c.capacity+' units',sim.blocks.size+' blocked'].join(' · ');
  }
  running=true;previousTick=performance.now();timer=requestAnimationFrame(advance);audio.play('boop');
  message(sim.cfg.mode==='manual'?'Select an idle robot, then Assign next to send it out.':'Shift running. Try blocking a route or sending a priority parcel.');
  sync();
 };
 el('reset').onclick=()=>reset({...sim.cfg,...(goal()==='rush'?{demand:30}:{})});
 el('goal').onchange=()=>reset({...defaults,mode:sim.cfg.mode,layout:sim.cfg.layout,...scenarios[goal()][2]});
 el('layout').onchange=()=>reset({...sim.cfg,layout:el('layout').value});
 el('block').onclick=()=>{
  view.placing=!view.placing;sync();
  message(view.placing?'Click a floor tile to add or remove a barrier. Select Done editing to rotate again.':'Drag to rotate or select a robot.');
  if(view.placing)canvas.focus({preventScroll:true});
 };
 el('off').onclick=()=>{
  const r=chosen();
  sim.toggle(r);changed();sync();
  message('R'+r.id+(r.off?' offline. Any unfinished parcel has returned to the queue.':' back online.'));
 };
 el('urgent').onclick=()=>{
  sim.order(true);changed();sync();audio.play('boop');
  message(sim.cfg.mode==='auto'?'Priority parcel added. Auto processes arrivals in order.':'Priority parcel added to the front of the dispatch queue.');
 };
 el('assign').onclick=()=>{
  const r=chosen();
  if(!sim.assign(r))return;
  const free=sim.on.find(bot=>!bot.job&&bot.pad==null&&bot.charge>38&&bot.state!=='Queued');
  if(free)selected=free.id;
  message('R'+r.id+' assigned to parcel '+(r.job.id+1)+'.');sync();
 };
 el('minus').onclick=()=>view.zoom=max(.7,view.zoom-.2);
 el('plus').onclick=()=>view.zoom=min(2.1,view.zoom+.2);
 el('home').onclick=()=>view.fit();
 panel.addEventListener('deactivate',pause);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()});
 if('IntersectionObserver' in window)new IntersectionObserver(([e])=>{if(!e.isIntersecting)pause()}).observe(panel);
 function update(dt){
  const before=sim.done;
  carry+=dt;
  while(carry>=1/60&&!sim.complete){
   carry-=1/60;sim.tick(1/60);
   if(!failure&&goal()==='outage'&&sim.time>=20){
    failure=true;
    for(const r of sim.on.slice(-2))sim.toggle(r);
    message('Two robots went offline. Restore them or add replacements.');sync();
   }
   if(!failure&&goal()==='rush'&&sim.time>=30){
    failure=true;sim.cfg.demand=min(100,sim.cfg.demand*2);
    message('Rush hour. Arrivals increased to '+sim.cfg.demand+' parcels per minute.');sync();
   }
  }
  if(sim.complete){finish();return}
  if(before!==sim.done)audio.play('plop');
  if(before!==sim.done||Math.floor(sim.time*5)!==Math.floor((sim.time-dt)*5))stats();
 }
 // Stop the clock while the instructions cover the warehouse.
 const guide=el('guide');
 let introduced=false;
 function explain(){
  if(panel.hidden||guide.open)return;
  introduced=true;
  pause();
  guide.showModal();guide.scrollTop=0;
 }
 panel.addEventListener('activate',()=>{
  if(!introduced)requestAnimationFrame(explain);
 });
 panel.addEventListener('deactivate',()=>{if(guide.open)guide.close()});
 el('help').onclick=explain;
 el('got-it').onclick=guide.querySelector('button.close').onclick=()=>guide.close();
 guide.addEventListener('click',e=>{
  if(e.target!==guide)return;
  const r=guide.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)guide.close();
 });
 reset(defaults);
 // Keep the shift clock independent of canvas FPS and mobile scrolling.
 function advance(now){
  if(!running)return;
  const delta=max(0,(now-previousTick)/1000);
  previousTick=now;
  update(delta);
  if(running)timer=requestAnimationFrame(advance);
 }
 animate(canvas,(c,t,w,h)=>{
  view.draw(c,reduced.matches?0:t,w,h,sim,selected);
 },36);
})();
