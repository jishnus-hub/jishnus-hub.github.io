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
 }
 choices.forEach(button=>button.onclick=()=>{
  if(button.getAttribute('aria-pressed')==='true')return;
  select(button.getAttribute('aria-controls'));
  $('.switch').scrollIntoView({block:'start'});
 });
 $('#customise').onclick=e=>{
  e.preventDefault();select('builder');
  $('.switch').scrollIntoView({block:'start'});
  choices[0].focus({preventScroll:true});
 };
 // The hover state exists only while a real pointer is over the surface.
 for(const el of all('#experience h2,#experience .row')){
  let frame=0,x,y;
  const clear=()=>{
   cancelAnimationFrame(frame);frame=0;el.classList.remove('over');
   for(const name of ['--rx','--ry','--px','--py'])el.style.removeProperty(name);
  };
  el.onpointermove=el.onpointerenter=e=>{
   if(e.pointerType==='touch')return;
   x=e.clientX;y=e.clientY;
   if(frame)return;
   frame=requestAnimationFrame(()=>{
    frame=0;
    const r=el.getBoundingClientRect();
    const u=clamp((x-r.left)/r.width,0,1),v=clamp((y-r.top)/r.height,0,1);
    el.style.setProperty('--rx',((.5-v)*14)+'deg');
    el.style.setProperty('--ry',((u-.5)*14)+'deg');
    el.style.setProperty('--px',u*100+'%');el.style.setProperty('--py',v*100+'%');
    el.classList.add('over');
   });
  };
  el.onpointerleave=el.onpointercancel=clear;
  addEventListener('blur',clear);
 }
})();
