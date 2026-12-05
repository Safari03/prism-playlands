import {makeLevel} from './worlds.js';
const SPEED=4.7,GRAVITY=20,JUMP=8.6,RADIUS=0.22;
export function createRun(worldIndex,levelIndex,misses=0) {
 const spec=makeLevel(worldIndex,levelIndex,misses),p=spec.platforms[0];
 return {spec,world:worldIndex,index:levelIndex,player:{x:p.x,y:p.y,z:p.z,vy:0,grounded:true},collected:new Set(),misses,puzzleMisses:0,solved:false,complete:false,events:[],time:0,checkpoint:{x:p.x,y:p.y,z:p.z},coyote:0.12,jumpBuffer:0,jumpHeld:false,stepTime:0,hint:spec.hint};
}
function overlaps(p,s,pad=0) {return Math.abs(p.x-s.x)<=s.w/2+pad&&Math.abs(p.z-s.z)<=s.d/2+pad;}
export function nearGoal(run) {const p=run.player,e=run.spec.end;return Math.hypot(p.x-e.x,p.z-e.z)<1.45&&Math.abs(p.y-e.y)<0.55;}
function finish(run) {
 if(!run.complete&&run.solved&&run.collected.size===run.spec.gems.length&&nearGoal(run)) {run.complete=true;run.events.push({type:'complete',world:run.world,index:run.index});}
}
function resetFall(run) {
 run.misses++;run.events.push({type:'miss',misses:run.misses});
 run.spec=makeLevel(run.world,run.index,run.misses);
 run.hint=run.spec.hint;
 Object.assign(run.player,run.checkpoint,{vy:0,grounded:true});run.coyote=0.12;run.jumpBuffer=0;
}
export function tick(run,input={},dt=1/60) {
 if(!Number.isFinite(dt)||dt<=0||run.complete)return;
 // A resumed or stalled frame cannot fling the explorer through a platform.
 const elapsed=Math.min(dt,1/15),steps=Math.ceil(elapsed/(1/120)),h=elapsed/steps;
 const jump=Boolean(input.jump);
 if(jump&&!run.jumpHeld)run.jumpBuffer=0.15;
 run.jumpHeld=jump;
 let ix=Number.isFinite(input.x)?input.x:0,iz=Number.isFinite(input.z)?input.z:0;
 const len=Math.hypot(ix,iz);if(len>1){ix/=len;iz/=len;}
 for(let k=0;k<steps;k++) {
  const p=run.player;run.time+=h;run.jumpBuffer=Math.max(0,run.jumpBuffer-h);
  if(p.grounded)run.coyote=0.12;else run.coyote=Math.max(0,run.coyote-h);
  if(run.jumpBuffer>0&&run.coyote>0){p.vy=JUMP;p.grounded=false;run.coyote=0;run.jumpBuffer=0;run.events.push({type:'jump',x:p.x,z:p.z});}
  const oldY=p.y;
  p.x+=ix*SPEED*h;p.z+=iz*SPEED*h;
  p.vy-=GRAVITY*h;p.y+=p.vy*h;
  const wasGrounded=p.grounded;p.grounded=false;
  // Swept top test catches landing even at a low frame rate; choose the highest surface.
  let support=null;
  for(const s of run.spec.platforms) {
   if(overlaps(p,s,RADIUS*0.35)&&p.vy<=0&&oldY>=s.y-(wasGrounded?0.12:0.025)&&p.y<=s.y&&(!support||s.y>support.y))support=s;
  }
  if(support){p.y=support.y;p.vy=0;p.grounded=true;if(!wasGrounded)run.events.push({type:'land',x:p.x,z:p.z,y:p.y});}
  // Island sides are solid; a low jump cannot pass through a raised block.
  if(!support)for(const s of run.spec.platforms) {
   if(p.y<s.y-0.03&&p.y+0.8>s.y-0.7&&overlaps(p,s,RADIUS)&&oldY<s.y-0.025) {
    const dx=p.x-s.x,dz=p.z-s.z,px=s.w/2+RADIUS-Math.abs(dx),pz=s.d/2+RADIUS-Math.abs(dz);
    if(px<pz)p.x+=(dx>=0?1:-1)*px;else p.z+=(dz>=0?1:-1)*pz;
   }
  }
  if(p.grounded&&Math.hypot(ix,iz)>0.2){run.stepTime+=h;if(run.stepTime>0.3){run.stepTime=0;run.events.push({type:'step',x:p.x,z:p.z});}}
  for(const gem of run.spec.gems) if(!run.collected.has(gem.id)&&Math.hypot(p.x-gem.x,p.z-gem.z)<0.9&&Math.abs(p.y-(gem.y-0.65))<1.8) {
   run.collected.add(gem.id);run.events.push({type:'collect',id:gem.id,x:gem.x,y:gem.y,z:gem.z});
   run.checkpoint={x:gem.x,z:gem.z,y:gem.y-0.65};
  }
  if(p.y<Math.min(-4,run.checkpoint.y-4))resetFall(run);
  finish(run);
 }
}
export function submitAnswer(run,ids) {
 const answer=run.spec.puzzle.answer;
 const correct=Array.isArray(ids)&&ids.length===answer.length&&(run.spec.puzzle.kind==='mix-color'
  ? run.spec.puzzle.results.every(({slots:[a,b]})=>(ids[a]===answer[a]&&ids[b]===answer[b])||(ids[a]===answer[b]&&ids[b]===answer[a]))
  : ids.every((id,i)=>id===answer[i]));
 if(correct){run.solved=true;run.hint='Beautiful! Gather every prism and reach the glowing finish.';finish(run);return true;}
 run.puzzleMisses++;
 if(run.spec.puzzle.kind==='count'&&run.puzzleMisses>=2)run.hint=`There are ${answer[0]} suns. Carry the matching number.`;
 else if(run.puzzleMisses>=4)run.hint=`Follow this trail: ${run.spec.puzzle.preview.join(' → ')}`;
 else if(run.puzzleMisses>=2)run.hint=`Start with ${run.spec.puzzle.preview[0]}. Follow the visible trail.`;
 else run.hint='Try again. The visible clues stay here for you.';
 return false;
}
export function consumeEvents(run){const events=run.events;run.events=[];return events;}
