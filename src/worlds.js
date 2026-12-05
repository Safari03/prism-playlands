export const WORLDS = [
  { id:'sunstep', name:'Sunstep', subtitle:'Count the sunny treasures', icon:'☀', color:'#f4b64c', sky:'#fff1cf', floor:'#efd9a4', accent:'#40a99d', base:0, wave:'sine' },
  { id:'grove', name:'Color Grove', subtitle:'Bring two colors together', icon:'❀', color:'#ec83ad', sky:'#ffedf4', floor:'#bedb93', accent:'#f59676', base:2, wave:'triangle' },
  { id:'echo', name:'Echo Peaks', subtitle:'Follow shapes and gentle notes', icon:'♫', color:'#a891e8', sky:'#eee7ff', floor:'#c6b8e6', accent:'#f3cf73', base:4, wave:'bell' },
  { id:'harbor', name:'Cloud Harbor', subtitle:'Put the route in order', icon:'☁', color:'#6dbbe7', sky:'#e5f5ff', floor:'#c0dce9', accent:'#ffaf6c', base:1, wave:'airy' },
  { id:'meadow', name:'Moon Meadow', subtitle:'Build a little constellation', icon:'☾', color:'#8597da', sky:'#dedff6', floor:'#b6c8d7', accent:'#eeb9d8', base:3, wave:'chime' },
];

// Each row is an authored route: lateral centers, rise per step, width, forward spacing.
// Reversals, paired turns and rising staircases develop separately in each world.
const ROUTES = [
 [
  [[0,0,0],0,4.8,4], [[0,0.6,0],0,4.6,4], [[0,-0.8,0,0.8],0.08,4.5,4.05],
  [[0,0.8,0.8,-0.2],0.1,4.4,4.1], [[0,-1,-1,0,1],0.12,4.2,4.15],
  [[0,1,-0.5,1,-0.5],0.14,4,4.2], [[0,-1.3,0,1.3,0,-1],0.16,3.8,4.3],
  [[0,1.3,1.3,0,-1.3,-1.3],0.18,3.6,4.4], [[0,-1.4,0,1.4,0,-1.4,0],0.2,3.4,4.5],
  [[0,1.4,0,-1.4,0,1.4,0],0.22,3.2,4.6],
 ],
 [
  [[0,0.4,0],0,4.8,4], [[0,-0.6,-0.6],0.02,4.6,4], [[0,0.8,0,-0.8],0.06,4.5,4.05],
  [[0,-0.8,-0.8,0.4],0.1,4.4,4.1], [[0,1,1,0,-1],0.12,4.2,4.15],
  [[0,-1,0.5,-1,0.5],0.14,4,4.2], [[0,1.3,0,-1.3,0,1],0.16,3.8,4.3],
  [[0,-1.3,-1.3,0,1.3,1.3],0.18,3.6,4.4], [[0,1.4,0,-1.4,0,1.4,0],0.2,3.4,4.5],
  [[0,-1.4,0,1.4,0,-1.4,0],0.22,3.2,4.6],
 ],
 [
  [[0,-0.3,0],0,4.8,4], [[0,0.6,-0.3],0.04,4.6,4], [[0,-0.7,0.2,0.9],0.06,4.5,4.05],
  [[0,0.9,0.2,-0.8],0.1,4.4,4.1], [[0,-1,0,1,0],0.12,4.2,4.15],
  [[0,1,1,-0.4,-0.4],0.14,4,4.2], [[0,-1.2,0,1.2,1.2,0],0.16,3.8,4.3],
  [[0,1.2,0,-1.2,-1.2,0],0.18,3.6,4.4], [[0,-1.3,-1.3,0,1.3,0,-1.3],0.2,3.4,4.5],
  [[0,1.4,0,-1.4,-1.4,0,1.4],0.22,3.2,4.6],
 ],
 [
  [[0,0.5,0.5],0,4.8,4], [[0,-0.5,0.3],0.04,4.6,4], [[0,0.8,0.8,0],0.08,4.5,4.05],
  [[0,-0.8,0,0.8],0.1,4.4,4.1], [[0,1,0,-1,-1],0.12,4.2,4.15],
  [[0,-1,-1,0.4,1],0.14,4,4.2], [[0,1.2,0,-1.2,0,1.2],0.16,3.8,4.3],
  [[0,-1.2,0,1.2,1.2,0],0.18,3.6,4.4], [[0,1.3,1.3,0,-1.3,0,1.3],0.2,3.4,4.5],
  [[0,-1.4,0,1.4,0,-1.4,-1.4],0.22,3.2,4.6],
 ],
 [
  [[0,-0.4,0.2],0,4.8,4], [[0,0.5,0.5],0.04,4.6,4], [[0,-0.8,0,0.8],0.08,4.5,4.05],
  [[0,0.8,0,-0.8],0.1,4.4,4.1], [[0,-1,-1,0,1],0.12,4.2,4.15],
  [[0,1,0,-1,0],0.14,4,4.2], [[0,-1.2,0,1.2,0,-1.2],0.16,3.8,4.3],
  [[0,1.2,1.2,0,-1.2,0],0.18,3.6,4.4], [[0,-1.3,0,1.3,1.3,0,-1.3],0.2,3.4,4.5],
  [[0,1.4,0,-1.4,0,1.4,1.4],0.22,3.2,4.6],
 ],
];
const COLORS = {red:'#ef777e',yellow:'#f4ce65',blue:'#69ace9'};
const SHAPES = [
 {id:'circle',label:'Circle',color:'#f4ce65',note:0},
 {id:'triangle',label:'Triangle',color:'#75c9ad',note:2},
 {id:'square',label:'Square',color:'#b69be1',note:4},
];
const ECHOES = [[0,1],[1,2],[2,0,1],[0,2,0],[1,0,2,1],[2,1,0,2],[0,1,0,2,1],[1,2,1,0,2],[2,0,1,2,0,1],[0,2,1,0,1,2]];
const RECIPES = {
 Orange:{ingredients:['red','yellow'],color:'#f5a457'},
 Green:{ingredients:['yellow','blue'],color:'#76bc83'},
 Purple:{ingredients:['blue','red'],color:'#a18bd0'},
};
// One bowl introduces each recipe, two bowls combine them, and three ordered
// bowls ask the player to plan a complete palette rather than repeat one pair.
const MIXES = [
 ['Orange'],['Green'],['Purple'],['Orange','Green'],['Green','Purple'],
 ['Purple','Orange'],['Orange','Green','Purple'],['Green','Orange','Purple'],
 ['Purple','Green','Orange'],['Purple','Orange','Green'],
];
function puzzleFor(world,level) {
 if(world===0) {
  const count=2+Math.floor(level/2);
  return {kind:'count',prompt:'Count these suns. Carry the matching number.', choices:Array.from({length:7},(_,i)=>({id:String(i+1),label:String(i+1),color:'#f4b64c'})),answer:[String(count)],slots:['How many suns?'],preview:['☀ '.repeat(count).trim()]};
 }
 if(world===1) {
  const targets=MIXES[level];
  const answer=targets.flatMap(label=>RECIPES[label].ingredients);
  const results=targets.map((label,i)=>({label,color:RECIPES[label].color,slots:[i*2,i*2+1]}));
  return {kind:'mix-color',prompt:`Make ${targets.map(s=>s.toLowerCase()).join(' → ')}. Mix two ingredients in each bowl; either ingredient may go first.`,choices:Object.entries(COLORS).map(([id,color])=>({id,label:id[0].toUpperCase()+id.slice(1),color})),answer,results,slots:targets.flatMap((label,i)=>[`${i+1} · ${label}: color A`,`${i+1} · ${label}: color B`]),preview:answer.map(id=>id[0].toUpperCase()+id.slice(1))};
 }
 if(world===2) {
  const answer=ECHOES[level].map(i=>SHAPES[i].id);
  return {kind:'echo',prompt:'Copy the visible shape trail. Listen if you like!',choices:SHAPES.map(v=>({...v})),answer,slots:answer.map((_,i)=>`Shape ${i+1}`),preview:ECHOES[level].map(i=>SHAPES[i].label)};
 }
 if(world===3) {
  const names=['Shell','Cloud','Kite','Rainbow','Lighthouse','Star'];
  const count=2+Math.floor(level/2),offset=level%names.length;
  const answer=Array.from({length:count},(_,i)=>names[(i+offset)%names.length]);
  return {kind:'route-order',prompt:'Arrange the stops in the shown travel order.',choices:names.map((label,i)=>({id:label.toLowerCase(),label,color:['#e5a8b4','#81bfe5','#f4c76c'][i%3]})),answer:answer.map(s=>s.toLowerCase()),slots:answer.map((_,i)=>`Stop ${i+1}`),preview:answer};
 }
 const count=2+Math.floor(level/2);
 return {kind:'constellation',prompt:`Place ${count} stars to match this constellation: ${'★ '.repeat(count).trim()}`,choices:[{id:'star',label:'Star',color:'#f4ce65'},{id:'moon',label:'Moon',color:'#b7a6dc'},{id:'comet',label:'Comet',color:'#8ed4ba'}],answer:Array(count).fill('star'),slots:Array.from({length:count},(_,i)=>`Star ${i+1}`),preview:Array(count).fill('Star')};
}
export function makeLevel(worldIndex,levelIndex,misses=0) {
 if(!Number.isInteger(worldIndex)||worldIndex<0||worldIndex>=5||!Number.isInteger(levelIndex)||levelIndex<0||levelIndex>=10) throw new RangeError('Unknown world or level');
 const [xs,rise,width,spacing]=ROUTES[worldIndex][levelIndex];
 const safe=misses>=4;
 const islands=xs.map((x,i)=>({x,z:-i*spacing,y:i*rise,w:i===0?4.8:width+(safe?1.2:0),d:i===0?4.8:3.8+(safe?1:0)}));
 const platforms=[...islands];
 if(misses>=2) for(let i=1;i<islands.length;i++) {
  const a=islands[i-1],b=islands[i];
  // Overlapping walkable stepping supports create a forgiving guide across each gap.
  for(let j=1;j<=4;j++) { const t=j/5;platforms.push({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,y:a.y+(b.y-a.y)*t,w:safe?3:2.2,d:1.5,guide:true}); }
 }
 const gems=islands.slice(1).map((p,i)=>({id:`gem-${i}`,x:p.x,z:p.z,y:p.y+0.65}));
 const puzzle=puzzleFor(worldIndex,levelIndex);
 return {world:worldIndex,index:levelIndex,platforms,gems,puzzle,end:{...islands.at(-1)},difficulty:{platformCount:islands.length,width,spacing,rise,pieces:puzzle.answer.length,assisted:misses>=2,safe},hint:misses>=4?'The wide guide path will carry you. Jump toward each prism.':misses>=2?'Follow the extra guide steps. Your prisms are safe.':'Move toward the prisms. Swipe up on the jump pad to hop.'};
}
