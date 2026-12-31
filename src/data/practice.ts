import { cellEdges, pathEdges, solved, type Grid } from './loop-demo.ts';
import { puzzles } from './play.ts';

type Cell = [row: number, col: number];
export type Board = {
  id: string;
  title: string;
  clues: Grid;
  pair?: [Cell, Cell];
  fixed: string[];
  start: string[];
  solution: string[];
  order: string[];
};

// Only the visible numbers and symbols describe the puzzle. A path is a
// witness for the tests and hints, never a whitelist for the win condition.
function board(
  id: string, title: string, clues: Grid,
  path: number[][], order: string[], pair?: [Cell, Cell], extra: string[] = [],
): Board {
  const solution = pathEdges(path);
  const fixed = solution.filter(key => !order.includes(key));
  return { id, title, clues, pair, fixed, start: [...fixed, ...extra], solution, order };
}

export const lessons = [
  board('count', '数字とひとつの輪',
    [[null,null,3],[1,null,null],[2,null,1]],
    [[0,0],[3,0],[3,1],[2,1],[2,3],[0,3],[0,0]],
    ['h-3-0','v-2-0','h-0-2','v-0-3','h-1-2','v-1-2']),
  board('pair', 'ふたつのA',
    [[3,null,null],[null,null,1],[null,null,2]],
    [[0,0],[3,0],[3,3],[1,3],[1,1],[0,1],[0,0]],
    ['h-1-0','v-1-1','h-3-2','h-3-1','v-2-1'], [[0,2],[1,0]]),
  // The robot's starting loop meets every number. The lower-right 3
  // prevents the apparent shortcut of deleting the bottom of the right A.
  board('rescue', 'ロボットの輪を直そう',
    [[null,null,3],[null,null,null],[2,null,3]],
    [[1,0],[3,0],[3,1],[2,1],[2,2],[3,2],[3,3],[1,3],[1,2],[0,2],[0,1],[1,1],[1,0]],
    ['h-2-0','v-2-1','h-1-2','v-1-2','h-2-2','h-3-1'], [[1,0],[1,2]],
    ['h-1-2','v-1-2','h-2-2','h-3-1','h-3-0','v-2-0']),
];

export const symbols = [
  board('mismatch','Aのまちがい探し',
    [[null,null,3],[null,null,null],[2,null,1]],
    [[1,0],[3,0],[3,1],[2,1],[2,3],[0,3],[0,1],[1,1],[1,0]],
    ['h-1-2','v-2-2'], [[1,0],[1,2]], ['h-2-2']),
  board('copy','3本をまねしよう',
    [[null,null,null],[1,1,null],[null,1,null]],
    [[0,0],[1,0],[1,1],[2,1],[2,0],[3,0],[3,3],[0,3],[0,0]],
    ['h-0-2','v-0-2','v-0-3','h-3-1'], [[0,0],[0,2]]),
  board('diagonal','ななめのふたつのA',
    [[null,2,2],[null,null,null],[null,3,null]],
    [[0,0],[2,0],[2,1],[3,1],[3,2],[2,2],[2,3],[1,3],[1,2],[0,2],[0,0]],
    ['h-2-2','v-2-2','v-2-1','h-3-1','h-2-0'], [[0,0],[2,2]]),
];

export const classic: Board[] = ['zero','corner','loop'].map(id => {
  const p = puzzles.find(q=>q.id===id)!;
  return {
    ...p, title:p.ja[1], order:p.solution,
    start:id==='zero'?['v-1-0','h-1-0','v-1-1']:p.fixed
  };
});

export function matchPair(p:Board, lines:Set<string>) {
  if (!p.pair) return true;
  const [a,b]=p.pair.map(([r,c])=>cellEdges(r,c));
  return a.every((key,i)=>lines.has(key)===lines.has(b[i]));
}

export function complete(p:Board, lines:Set<string>) {
  return p.fixed.every(k=>lines.has(k)) && matchPair(p,lines) && solved(lines,p.clues);
}

export function remaining(p:Board, lines:Set<string>) {
  const remove = [...lines].filter(k=>!p.solution.includes(k));
  const add = p.order.filter(k=>!lines.has(k));
  return { remove, add, distance:remove.length+add.length };
}
