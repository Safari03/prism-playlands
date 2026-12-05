// A pointer owns its starting region until release. No click-to-act paths.
const cancelables=new Set();
function registerCancel(el,cancel){for(const old of cancelables)if(!old.el.isConnected)cancelables.delete(old);cancelables.add({el,cancel});}
function cancelDetachedOrActive(){for(const item of cancelables){item.cancel();if(!item.el.isConnected)cancelables.delete(item);}}
if(globalThis.addEventListener){addEventListener('blur',cancelDetachedOrActive);addEventListener('resize',cancelDetachedOrActive);document.addEventListener('visibilitychange',cancelDetachedOrActive);}
export class Gesture {
  constructor({threshold=36,direction='right',hold=0}={}) { Object.assign(this,{threshold,direction,hold}); this.start=null; }
  down(x,y,time,id=0) { if(this.start) return false; this.start={x,y,time,id}; return true; }
  move(x,y,id=0) { if(this.start?.id!==id) return 0; const s=this.start; return this.direction==='up'?s.y-y:this.direction==='down'?y-s.y:x-s.x; }
  up(x,y,time,id=0) { if(this.start?.id!==id) return false; const d=this.move(x,y,id); const elapsed=time-this.start.time, distance=Math.hypot(x-this.start.x,y-this.start.y); this.start=null; return this.hold>0 ? elapsed>=this.hold && distance<12 : d>=this.threshold; }
  cancel(id) { if(id===undefined || this.start?.id===id) this.start=null; }
}
export function bindSwipe(el,action,{direction='right',threshold=36,hold=0}={}) {
  const g=new Gesture({direction,threshold,hold}); el.dataset.gesture=hold?'hold':direction; el.tabIndex=0; el.setAttribute('role','button');
  el.addEventListener('pointerdown',e=>{ if(!g.down(e.clientX,e.clientY,performance.now(),e.pointerId)) return; e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('engaged'); });
  el.addEventListener('pointermove',e=>{ const d=Math.max(0,Math.min(80,g.move(e.clientX,e.clientY,e.pointerId))); el.style.setProperty('--pull',`${d}px`); });
  el.addEventListener('pointerup',e=>{ const ok=g.up(e.clientX,e.clientY,performance.now(),e.pointerId); el.style.setProperty('--pull','0px'); el.classList.remove('engaged'); if(ok) action(); });
  el.addEventListener('pointercancel',e=>{g.cancel(e.pointerId);el.style.setProperty('--pull','0px');el.classList.remove('engaged');});
  el.addEventListener('lostpointercapture',e=>g.cancel(e.pointerId));
  el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();action();}});
  registerCancel(el,()=>{g.cancel();el.style.setProperty('--pull','0px');el.classList.remove('engaged');});
  return ()=>g.cancel();
}
export function bindSlider(el,value,change) {
  let start=null; el.dataset.gesture='slider'; el.tabIndex=0; el.setAttribute('role','slider');
  const draw=v=>{el.style.setProperty('--value',`${v*100}%`);el.setAttribute('aria-valuenow',Math.round(v*100));}; draw(value());
  el.addEventListener('pointerdown',e=>{if(start)return;e.preventDefault();start={id:e.pointerId,x:e.clientX,v:value()};el.setPointerCapture(e.pointerId);});
  el.addEventListener('pointermove',e=>{if(start?.id!==e.pointerId||Math.abs(e.clientX-start.x)<5)return; const v=Math.max(0,Math.min(1,start.v+(e.clientX-start.x)/(el.clientWidth-40)));change(v);draw(v);});
  registerCancel(el,()=>{start=null;});
  const end=e=>{if(start?.id===e.pointerId)start=null;}; el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);
  el.addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();const v=Math.max(0,Math.min(1,value()+(e.key==='ArrowRight'?.1:-.1)));change(v);draw(v);}});
}
export class Controls {
  constructor(movePad,jumpPad,feedback=()=>{}) {
    this.input={x:0,z:0,jump:false}; this.move=null;this.jump=null;this.feedback=feedback;
    const capture=(el,e)=>{e.preventDefault();el.setPointerCapture(e.pointerId);};
    movePad.dataset.gesture='move';jumpPad.dataset.gesture='up';
    movePad.addEventListener('pointerdown',e=>{if(this.move)return;capture(movePad,e);this.move={id:e.pointerId,x:e.clientX,y:e.clientY};});
    movePad.addEventListener('pointermove',e=>{if(this.move?.id!==e.pointerId)return;const dx=e.clientX-this.move.x,dy=e.clientY-this.move.y, d=Math.hypot(dx,dy);this.input.x=d>8?dx/Math.max(48,d):0;this.input.z=d>8?dy/Math.max(48,d):0;movePad.style.setProperty('--dx',`${this.input.x*30}px`);movePad.style.setProperty('--dy',`${this.input.z*30}px`);});
    const endMove=e=>{if(this.move?.id!==e.pointerId)return;this.move=null;this.input.x=this.input.z=0;movePad.style.setProperty('--dx','0px');movePad.style.setProperty('--dy','0px');};
    for(const name of ['pointerup','pointercancel','lostpointercapture'])movePad.addEventListener(name,endMove);
    jumpPad.addEventListener('pointerdown',e=>{if(this.jump)return;capture(jumpPad,e);this.jump={id:e.pointerId,y:e.clientY,fired:false};});
    jumpPad.addEventListener('pointermove',e=>{if(this.jump?.id===e.pointerId && !this.jump.fired && this.jump.y-e.clientY>=32){this.input.jump=true;this.jump.fired=true;feedback('jump-gesture');}});
    const endJump=e=>{if(this.jump?.id===e.pointerId)this.jump=null;};for(const name of ['pointerup','pointercancel','lostpointercapture'])jumpPad.addEventListener(name,endJump);
    this.cancel=()=>{this.move=this.jump=null;this.keys?.clear();this.input={x:0,z:0,jump:false};movePad.style.setProperty('--dx','0px');movePad.style.setProperty('--dy','0px');};
    addEventListener('blur',this.cancel);addEventListener('resize',this.cancel);document.addEventListener('visibilitychange',this.cancel);
    // Keyboard is a second accessible path; pointer play still always uses movement.
    this.keys=new Set();addEventListener('keydown',e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)&&!e.target.closest('[role]')){e.preventDefault();this.keys.add(e.key);if(e.key===' ')this.input.jump=true;}});addEventListener('keyup',e=>this.keys.delete(e.key));
  }
  read() {const k=this.keys; return {...this.input,x:this.move?this.input.x:(+k.has('ArrowRight')-k.has('ArrowLeft')),z:this.move?this.input.z:(+k.has('ArrowDown')-k.has('ArrowUp'))};}
  consumed(){this.input.jump=false;}
}
export function bindCarry(el,drop,feedback=()=>{}) {
  let p=null;el.dataset.gesture='carry';el.tabIndex=0;el.setAttribute('role','button');
  el.addEventListener('pointerdown',e=>{if(p)return;e.preventDefault();p={id:e.pointerId,x:e.clientX,y:e.clientY};el.setPointerCapture(e.pointerId);el.classList.add('carrying');});
  el.addEventListener('pointermove',e=>{if(p?.id!==e.pointerId)return;el.style.transform=`translate(${e.clientX-p.x}px,${e.clientY-p.y}px)`;});
  const reset=()=>{p=null;el.style.transform='';el.classList.remove('carrying');};registerCancel(el,reset);
  el.addEventListener('pointerup',e=>{if(p?.id!==e.pointerId)return;const moved=Math.hypot(e.clientX-p.x,e.clientY-p.y)>=24;reset();if(moved){feedback();drop(e.clientX,e.clientY);}});
  el.addEventListener('pointercancel',reset);el.addEventListener('lostpointercapture',reset);
  el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();drop(null,null);}});
}
