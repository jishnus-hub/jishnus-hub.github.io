'use strict';
(() => {
 const choices=all('.switch button');
 function select(id){
  for(const button of choices){
   const panel=document.getElementById(button.getAttribute('aria-controls'));
   const active=panel.id===id;
   if(!active&&!panel.hidden)panel.dispatchEvent(new Event('deactivate'));
   panel.hidden=!active;
   button.setAttribute('aria-pressed',active);
  }
  checkView();
  document.getElementById(id).dispatchEvent(new Event('activate'));
 }
 const deepLinks=['warehouse','runner','cats'];
 function openPlayground(){
  const id=location.hash.slice(1);
  if(!deepLinks.includes(id))return;
  select(id);
  requestAnimationFrame(()=>$('.switch').scrollIntoView({behavior:'instant',block:'start'}));
 }
 openPlayground();
 addEventListener('hashchange',openPlayground);
 choices.forEach(button=>button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  const id=button.getAttribute('aria-controls');
  select(id);
  history.replaceState(null,'',deepLinks.includes(id)?'#'+id:'#play');
  $('.switch').scrollIntoView({block:'start'});
 });
 $('#customise').onclick=e=>{
  e.preventDefault();select('builder');
  if(deepLinks.includes(location.hash.slice(1)))history.replaceState(null,'','#play');
  $('.switch').scrollIntoView({block:'start'});
  choices[0].focus({preventScroll:true});
 };
 // Keep scroll reveals on the heading and move its lettering independently.
 for(const title of all('h1,h2')){
  const face=document.createElement('span');
  face.className='depthTitle';face.append(...title.childNodes);
  title.append(face);
 }
 // Delegate pointer events so project dialogs and changing game titles also tilt.
 const cards=all('.peek-label');
 function setPeek(button,show){
  const row=button.closest('.row');
  row.classList.toggle('peek-open',show);
  button.setAttribute('aria-expanded',show);
  document.getElementById(button.getAttribute('aria-controls')).setAttribute('aria-hidden',!show);
 }
 for(const button of cards){
  const row=button.closest('.row');
  let pinned=false;
  row.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')setPeek(button,true)});
  row.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&!pinned)setPeek(button,false)});
  button.addEventListener('click',()=>{
   pinned=!pinned;
   setPeek(button,pinned);
  });
  const dismiss=()=>{pinned=false;setPeek(button,false)};
  button.addEventListener('blur',dismiss);
  document.addEventListener('pointerdown',e=>{if(!row.contains(e.target))dismiss()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape')dismiss()});
 }
 const headings='h1,h2,h3,summary,.eyebrow,#experience .row>small';
 let active=[],frame=0,x=0,y=0;
 function setTargets(next){
  for(const el of active)if(!next.includes(el)){
   el.classList.remove('over');
   for(const key of ['--rx','--ry','--px','--py'])el.style.removeProperty(key);
  }
  active=next;
 }
 function updateTilt(){
  frame=0;
  for(const el of active){
   const r=el.getBoundingClientRect();
   const u=clamp((x-r.left)/r.width,0,1),v=clamp((y-r.top)/r.height,0,1);
   el.style.setProperty('--rx',((.5-v)*14)+'deg');
   el.style.setProperty('--ry',((u-.5)*14)+'deg');
   el.style.setProperty('--px',u*100+'%');el.style.setProperty('--py',v*100+'%');
   el.classList.add('over');
  }
 }
 function point(e){
  if(e.pointerType==='touch')return;
  const title=e.target.closest(headings),row=e.target.closest('#experience .row');
  if(!title&&!row&&!active.length)return;
  setTargets([title,row].filter(Boolean));
  x=e.clientX;y=e.clientY;
  if(active.length&&!frame)frame=requestAnimationFrame(updateTilt);
 }
 document.addEventListener('pointerover',point,{passive:true});
 document.addEventListener('pointermove',point,{passive:true});
 document.addEventListener('pointerout',e=>{
  if(active.length)setTargets(active.filter(el=>el.contains(e.relatedTarget)));
 });
 addEventListener('blur',()=>setTargets([]));

 // Native cursors keep the hotspot under the mouse even on a busy frame.
 const fine=matchMedia('(any-hover: hover) and (any-pointer: fine)');
 function pointers(){
  if(!fine.matches)return;
  const [paint,,tint]=RobotLab.colours;
  function cursor(name,d,features){
   const svg='<svg xmlns="http://www.w3.org/2000/svg" width="32" height="34" viewBox="0 0 32 34">'+
    '<g stroke-linejoin="round" stroke-linecap="round"><path d="'+d+'" stroke="white" stroke-width="5"/>'+
    '<path d="'+d+'" stroke="#191823" fill="'+paint+'" stroke-width="2.3"/>'+features+'</g></svg>';
   root.style.setProperty(name,'url("data:image/svg+xml,'+encodeURIComponent(svg)+'")');
  }
  cursor('--arrow-cursor','M3 3 28 17Q30 19 27 20L17 21 11 30Q9 32 8 29Z',
   '<path d="m10 13 1 3m4-2 1 3" stroke="#191823" stroke-width="2.4"/>');
  cursor('--hand-cursor','M10 16V6a3 3 0 0 1 6 0v6q4-2 6 1 4-.5 5 3 3 1 2 6l-3 8H11L3 19q-1-5 4-5Z',
   '<rect x="12" y="18" width="13" height="8" rx="3.6" fill="#191823"/><path d="M16 21v2m5-2v2" stroke="'+tint+'" stroke-width="1.9"/>');
 }
 pointers();fine.addEventListener?.('change',pointers);

 // Two transparent wave fronts. Their diameter is based on the farthest
 // viewport corner, with no page snapshots, layout changes or input delay.
 let wave;
 function ripple(source){
  wave?.remove();
  if(reduced.matches)return;
  const rect=source?.getBoundingClientRect();
  const visible=rect&&rect.width&&rect.bottom>=0&&rect.top<innerHeight;
  const px=visible?rect.left+rect.width*.5:innerWidth*.5;
  const py=visible?rect.top+rect.height*.52:innerHeight*.46;
  const radius=Math.hypot(max(px,innerWidth-px),max(py,innerHeight-py));
  const ring=document.createElement('div');
  wave=ring;ring.className='refreshWave';ring.setAttribute('aria-hidden','true');
  ring.style.left=px+'px';ring.style.top=py+'px';
  ring.style.setProperty('--spread',String(radius/165));
  ring.addEventListener('animationend',event=>{if(event.pseudoElement==='::after')ring.remove()});
  document.body.append(ring);
  setTimeout(()=>ring.remove(),1600);
 }
 addEventListener('motionchange',()=>wave?.remove());
 addEventListener('palettechange',()=>{
  pointers();
  ripple($('#model'));
 });
 $('#theme').addEventListener('click',()=>ripple($('#theme')));
 $('#useBot').addEventListener('click',()=>ripple($('#bot')));
 addEventListener('pageshow',()=>requestAnimationFrame(()=>ripple($('#bot'))));
})();

// Build the name in three courses, using the browser's actual glyph positions.
// The real text stays in place for selection, screen readers and font loading.
(() => {
 const name=$('h1'),word=name.querySelector('.depthTitle');
 const source=word.firstChild,letters=source.textContent;
 let cleanup=0;
 function clear(){
  clearTimeout(cleanup);
  name.classList.remove('assembling');
  name.querySelector('.assembly')?.remove();
 }
 function assemble(){
  if(reduced.matches||name.classList.contains('assembling')||document.hidden)return;
  const box=word.getBoundingClientRect();
  if(!box.width||box.bottom<0||box.top>=innerHeight)return;
  const scene=document.createElement('span');
  scene.className='assembly';scene.setAttribute('aria-hidden','true');
  const range=document.createRange();
  let column=0;
  for(let i=0;i<letters.length;i++){
   if(letters[i]===' ')continue;
   range.setStart(source,i);range.setEnd(source,i+1);
   const rect=range.getBoundingClientRect();
   const left=(rect.left-box.left)/box.width*100;
   const width=rect.width/box.width*100;
   for(let row=0;row<3;row++){
    const part=document.createElement('span');
    part.className='course';
    const top=[63,41,0][row],bottom=[0,37,59][row];
    part.style.left=left+'%';part.style.width=width+'%';
    part.style.setProperty('--mask','inset('+top+'% -45% '+bottom+'% -45%)');
    part.style.transformOrigin='50% '+[73,52,26][row]+'%';
    part.style.setProperty('--delay',(column*64+row*180)+'ms');
    part.style.setProperty('--turn',(column%2?1:-1)*(20+row*9)+'deg');
    part.style.setProperty('--shift',(column%2?1:-1)*(.12+row*.08)+'em');
    for(let n=0;n<3;n++){
     const face=document.createElement('span');face.textContent=letters[i];part.append(face);
    }
    scene.append(part);
   }
   column++;
  }
  name.append(scene);name.classList.add('assembling');
  cleanup=setTimeout(clear,1500);
 }
 name.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch')assemble()});
 name.addEventListener('click',assemble);
 addEventListener('motionchange',clear);
 addEventListener('resize',clear);
 document.fonts.ready.then(()=>requestAnimationFrame(assemble));
})();
