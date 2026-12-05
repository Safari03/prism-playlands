import {tick} from './model.js';
// Extracted fixed-step frame behavior; input consumption is returned to the UI.
export function advanceSimulation(run,input,dt,accumulator,step=tick){accumulator=Math.min(accumulator+dt,.1);let first=true;while(accumulator>=1/60){step(run,{...input,jump:first&&input.jump},1/60);first=false;accumulator-=1/60;}return {accumulator,ticked:!first};}
