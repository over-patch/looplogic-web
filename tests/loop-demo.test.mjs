import { puzzles } from '../src/data/play.ts';
import assert from 'node:assert/strict';
import { demo, challenges, demoStart, demoSteps, cellEdges, solved } from '../src/data/loop-demo.ts';
// Enumerate every simple cycle on the 4x4 vertex graph, independently of supplied answers.
const neighbors=Array.from({length:16},(_,v)=>{
 const r=Math.floor(v/4),c=v%4;
 return [r?v-4:-1,r<3?v+4:-1,c?v-1:-1,c<3?v+1:-1].filter(n=>n>=0);
});
function edge(a,b){const r=Math.floor(a/4),c=a%4,s=Math.floor(b/4),d=b%4;return r===s?`h-${r}-${Math.min(c,d)}`:`v-${Math.min(r,s)}-${c}`;}
const cycles=[];
for(let start=0;start<16;start++){
 const walk=(path,seen)=>{for(const v of neighbors[path.at(-1)]){
  if(v===start&&path.length>=4&&path[1]<path.at(-1))cycles.push(new Set(path.map((a,i)=>edge(a,path[(i+1)%path.length]))));
  else if(v>start&&!seen.has(v))walk([...path,v],new Set([...seen,v]));
 }};walk([start],new Set([start]));
}
assert.equal(cycles.length,213);
for(const p of [demo,...challenges,...puzzles]){
 const matches=cycles.filter(lines=>solved(lines,p.clues));
 assert.equal(matches.length,1,'Clues alone must have exactly one solution');
 assert.deepEqual(matches[0],new Set(p.solution));
}
const all=Array.from(new Set(cycles.flatMap(s=>[...s])));
const state=new Map(all.map(e=>[e,null]));demoStart.forEach(e=>state.set(e,1));
const constraints=[];
for(let r=0;r<3;r++)for(let c=0;c<3;c++)if(demo.clues[r][c]!==null)constraints.push([cellEdges(r,c),demo.clues[r][c]]);
for(let v=0;v<16;v++)constraints.push([neighbors[v].map(n=>edge(v,n)),null]);
function propagate(){
 let changed=true;
 while(changed){changed=false;for(const [es,n] of constraints){
  const yes=es.filter(e=>state.get(e)===1).length,unknown=es.filter(e=>state.get(e)===null);if(!unknown.length)continue;
  let value=null;
  if(n!==null){if(yes===n)value=0;else if(yes+unknown.length===n)value=1;}
  else if(yes===2||(yes===0&&unknown.length===1))value=0;else if(yes===1&&unknown.length===1)value=1;
  if(value!==null)for(const e of unknown){state.set(e,value);changed=true;}
 }}
}
propagate();
const drawn=new Set(demoStart);
for(const step of demoSteps){if(!step.edge)continue;assert.equal(state.get(step.edge),1,'Demo edge must follow from clue counts and vertex rules, without guessing');assert(!drawn.has(step.edge));drawn.add(step.edge);}
assert(solved(drawn,demo.clues));
assert.equal(drawn.size,demoStart.length+demoSteps.filter(s=>s.edge).length);
console.log('PASS: 213 possible loops; all demo and play boards unique from clues alone; demo lines follow from constraint propagation; each step adds one line.');

const {feedback}=await import('../src/data/loop-demo.ts');
const grid=[[1,null,null],[null,null,null],[null,null,2]];
const excess=new Set(['h-0-0','v-0-0']);
let status=feedback(excess,grid);
assert.deepEqual([...status.excessCells],['0-0']);
assert.deepEqual(status.excessEdges,excess);
assert.equal(status.satisfied,0);
excess.delete('v-0-0');status=feedback(excess,grid);
assert.equal(status.excessCells.size,0);assert.equal(status.excessEdges.size,0);assert.equal(status.satisfied,1);
status=feedback(new Set(['h-1-0','h-1-1','v-0-1']),Array.from({length:3},()=>[null,null,null]));
assert.equal(status.branchEdges.size,3);assert.equal(status.excessCells.size,0);
status=feedback(new Set(challenges[0].solution),challenges[0].clues);
assert.equal(status.excessEdges.size,0);assert.equal(status.branchEdges.size,0);assert.equal(status.satisfied,status.total);
console.log('PASS: excess cell/edge feedback, recovery after undo, branching and solved-board feedback.');

const {previewFrames}=await import('../src/data/loop-demo.ts');
assert.deepEqual(demo.clues,[[null,2,null],[3,0,1],[2,null,null]],'Use the requested beginner demo board');
assert.deepEqual(demoStart,[],'Demo must start empty');
assert.equal(previewFrames[0].edge,null,'Preview must start with zero drawn lines');
assert.deepEqual(previewFrames.slice(1,4).map(frame=>frame.edge),['h-1-0','v-1-0','h-2-0'],'Start with the three edges of 3 away from 0');
assert(previewFrames.slice(1).every(frame=>!cellEdges(1,1).includes(frame.edge)),'Never draw around 0');
const previewLines=new Set();
for(const frame of previewFrames.slice(1)){assert(frame.edge);assert(!previewLines.has(frame.edge));previewLines.add(frame.edge);}
assert.deepEqual(previewLines,new Set(demo.solution));
assert(solved(previewLines,demo.clues));
console.log('PASS: preview starts empty, adds exactly one new line per frame and completes the solution.');

// The introductory 0-and-2 puzzle must also solve by local deductions from an EMPTY board.
{
 const puzzle=challenges[0];
 assert.deepEqual(puzzle.clues,[[0,2,null],[2,null,1],[null,1,2]]);
 const values=new Map(all.map(e=>[e,null]));
 const rules=[];
 for(let r=0;r<3;r++)for(let c=0;c<3;c++)if(puzzle.clues[r][c]!==null)rules.push([cellEdges(r,c),puzzle.clues[r][c]]);
 for(let v=0;v<16;v++)rules.push([neighbors[v].map(n=>edge(v,n)),null]);
 let changed=true;
 while(changed){changed=false;for(const [es,n] of rules){
  const count=es.filter(e=>values.get(e)===1).length,unknown=es.filter(e=>values.get(e)===null);if(!unknown.length)continue;
  let value=null;
  if(n!==null){if(count===n)value=0;else if(count+unknown.length===n)value=1;}
  else if(count===2||count===0&&unknown.length===1)value=0;else if(count===1&&unknown.length===1)value=1;
  if(value!==null)for(const e of unknown){values.set(e,value);changed=true;}
 }}
 assert(solved(new Set([...values].filter(([,v])=>v===1).map(([e])=>e)),puzzle.clues));
 console.log('PASS: 0-and-2 puzzle solves from empty using clue counts and vertex rules, without guessing.');
}

for (const puzzle of puzzles) {
 assert(!solved(new Set(puzzle.fixed),puzzle.clues));
 assert(puzzle.fixed.every(edge=>puzzle.solution.includes(edge)));
}
const trap = puzzles.find(p=>p.id==='loop');
const split = new Set([...trap.fixed,'v-0-1','h-2-1','h-2-2','v-2-3','h-3-2','h-3-1','v-2-1']);
const counts = feedback(split,trap.clues);
assert.equal(counts.satisfied,counts.total);
assert(!solved(split,trap.clues),'Two separate loops must fail even when all clues match');

// Count solutions without the fixed lines, starting position, hint order,
// or reference answer. Check the UI's win condition independently as well.
const {lessons,classic,symbols,complete,remaining} = await import('../src/data/practice.ts');
const sides = (lines,[r,c])=>[
  edge(4*r+c,4*r+c+1), edge(4*r+c+4,4*r+c+5),
  edge(4*r+c,4*r+c+4), edge(4*r+c+1,4*r+c+5)
].map(k=>lines.has(k));
for(const p of [...lessons,...classic,...symbols]){
  const numeric=cycles.filter(lines=>p.clues.every((row,r)=>row.every((n,c)=>
    n===null||sides(lines,[r,c]).filter(Boolean).length===n)));
  const valid=numeric.filter(lines=>!p.pair||
    sides(lines,p.pair[0]).every((value,i)=>value===sides(lines,p.pair[1])[i]));
  assert.equal(valid.length,1,p.id+' must be unique from visible clues alone');
  assert.deepEqual(valid[0],new Set(p.solution),p.id);
  assert.deepEqual(cycles.filter(lines=>complete(p,lines)),valid,p.id);
  if(p.pair) {
    assert(numeric.length>1,p.id+' should need the A rule');
    for (const [r,c] of p.pair) assert.equal(p.clues[r][c],null);
  }
  const state=new Set(p.start);
  assert(!complete(p,state));
  assert(p.fixed.every(k=>state.has(k)&&valid[0].has(k)));
  assert(p.start.every(k=>all.includes(k)));
  const {distance}=remaining(p,state);
  for(let left=distance;left>0;left--){
    const {remove,add}=remaining(p,state);
    const key=remove[0]??add[0];
    assert(all.includes(key)&&!p.fixed.includes(key));
    if(state.has(key))state.delete(key);else state.add(key);
    assert.equal(remaining(p,state).distance,left-1);
  }
  assert(complete(p,state),p.id+' hints must reach the unique loop');
}
const rescue=lessons[2];
assert(solved(new Set(rescue.start),rescue.clues));
assert.equal(remaining(rescue,new Set(rescue.start)).distance,4);
console.log('PASS: all 9 practice, classic and symbol puzzles have one solution from numbers and A positions alone. All hint paths finish.');

const {practiceCopy} = await import('../src/data/practice-copy.ts');
const en = practiceCopy('en');
const ja = practiceCopy('ja');
for (const p of [...lessons, ...classic, ...symbols]) {
  assert.equal(ja.title(p), p.title);
  assert.match(en.title(p), /[A-Za-z]/, p.id);
  assert.doesNotMatch(en.stage(1, p, true), /undefined|[ぁ-龠]/);
}
for (const p of classic) {
  assert.equal(ja.classicIntro(p), p.ja[2]);
  assert.match(en.classicIntro(p), /[A-Za-z]/);
}
assert.equal(en.moves(1), '1 move left');
assert.equal(en.moves(2), '2 moves left');
assert.equal(ja.moves(1), 'あと1手');
assert.equal(en.edge(2, 3, false, true), 'Row 2, column 3, down, fixed');
assert.equal(ja.edge(2, 3, false, true), '2行3列の点から下、固定線');
console.log('PASS: English and Japanese puzzle names, classic instructions, move counts and edge labels.');

const ko = practiceCopy('ko');
for (const p of [...lessons, ...classic, ...symbols]) {
  assert.match(ko.title(p), /[가-힣]/, p.id);
  assert.doesNotMatch(ko.stage(1, p, true), /undefined|[ぁ-龠]/);
}
for (const p of classic) assert.match(ko.classicIntro(p), /[가-힣]/);
for (const [key, value] of Object.entries(ko)) {
  if (typeof value === 'string') assert.match(value, /[가-힣]/, key);
}
assert.equal(ko.edge(2, 3, false, true), '2행 3열 점에서 아래쪽, 고정선');
assert.equal(ko.moves(4), '4수 남음');
const { appleStore } = await import('../src/data/languages.ts');
for (const [lang, market] of [['ja','jp'], ['en','us'], ['ko','kr']]) {
  assert.equal(appleStore(lang), `https://apps.apple.com/${market}/app/loop-logic/id6758883537`);
}

// Test the neutral entry script with isolated browser preferences.
const { readFileSync } = await import('node:fs');
const { runInNewContext } = await import('node:vm');
const entry = readFileSync(new URL('../src/scripts/language-entry.js', import.meta.url), 'utf8');
function redirect(pathname, languages, saved) {
  let target;
  runInNewContext(entry, {
    localStorage: { getItem: () => saved }, navigator: { languages },
    window: { location: { pathname, search: '?langtest', hash: '#modes', replace: url => { target = url; } } },
  });
  return target;
}
assert.equal(redirect('/', ['fr', 'ko-KR', 'en']), '/ko/?langtest#modes');
assert.equal(redirect('/', ['ja-JP'], 'ko'), '/ko/?langtest#modes');
assert.equal(redirect('/', ['ko-KR'], 'ja'), '/ja/?langtest#modes');
assert.equal(redirect('/', ['fr']), '/en/?langtest#modes');
assert.equal(redirect('/ko/', ['en-US'], 'ja'), undefined);
console.log('PASS: Korean copy, store destinations, locale detection and explicit language URLs.');
