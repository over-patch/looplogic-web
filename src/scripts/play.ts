import { puzzles } from '../data/play';
import { cellEdges, feedback, solved } from '../data/loop-demo';

const root = document.querySelector('main')!;
const lang = document.documentElement.lang === 'ja' ? 'ja' : 'ko';
const ja = lang === 'ja';
const puzzle = puzzles.find(p => p.id === root.dataset.puzzle)!;
const board = root.querySelector('.board')!;
const edges = [...board.querySelectorAll<HTMLButtonElement>('button')];
const status = root.querySelector('#status')!;
const next = root.querySelector<HTMLAnchorElement>('#next')!;
const hint = root.querySelector<HTMLButtonElement>('#hint')!;
const result = root.querySelector('#result')!;
const manual = root.querySelector('input')!;
const lines = new Set(puzzle.fixed);
const params = new URLSearchParams(location.search);
const from = params.get('from');
const source = from === 'share' || from === 'next' || from === 'video' ? from : 'other';
let started = false;
let cleared = false;
let hints = 0;

// In-page only. Match the existing store attributes without attaching a collector.
function track(action: string, extra = {}) {
 window.dispatchEvent(new CustomEvent('looplogic:play', {
  detail: {action, puzzle:puzzle.id, lang, source, ...extra}
 }));
}

function draw() {
 const state = feedback(lines,puzzle.clues);
 const done = solved(lines,puzzle.clues);
 board.classList.toggle('done',done);
 status.classList.toggle('clear',done);
 for (const button of edges) {
  const key = button.dataset.edge!;
  const fixed = puzzle.fixed.includes(key);
  button.disabled = fixed || done;
  button.toggleAttribute('data-fixed',fixed);
  button.setAttribute('aria-pressed',String(lines.has(key)));
  button.classList.remove('target');
  button.classList.toggle('error',state.excessEdges.has(key) || state.branchEdges.has(key));
 }
 board.querySelectorAll<HTMLElement>('[data-cell]').forEach(cell=>{
  const [r,c] = cell.dataset.cell!.split('-').map(Number);
  cell.classList.toggle('ok',cellEdges(r,c).filter(e=>lines.has(e)).length===puzzle.clues[r][c]);
  cell.classList.toggle('error',state.excessCells.has(cell.dataset.cell!));
 });
 next.hidden = !done;
 hint.hidden = done;
 if (done) {
  status.textContent = ja?'クリア！ ひとつの輪ができました。':'성공! 하나의 고리를 완성했어요.';
  if (!cleared) track('clear',{hints});
  cleared = true;
  next.focus({preventScroll:true});
 } else if (state.excessCells.size || state.branchEdges.size) {
  status.textContent = ja?'赤い部分で線が多すぎます。タップして消そう。':'빨간 부분에 선이 너무 많아요. 눌러서 지워 보세요.';
 } else if (state.satisfied === state.total) {
  status.textContent = ja?'数字は全部ぴったり。輪はひとつかな？':'숫자는 모두 맞아요. 고리가 하나인지 확인해 보세요.';
 } else {
  status.textContent = (ja?'点と点の間をタップ。もう一度で消去。':'점 사이를 눌러 그리거나 지우세요.') +
    (puzzle.fixed.length ? (ja?'緑の線は固定です。':' 초록색 선은 고정돼요.') : '');
 }
}

for (const button of edges) button.onclick = () => {
 const edge = button.dataset.edge!;
 if (lines.has(edge)) lines.delete(edge);
 else lines.add(edge);
 if (!started) track('first_move');
 started = true;
 draw();
};
hint.onclick = () => {
 const tip = puzzle[lang][2+hints++];
 if (tip) {
  status.textContent = tip;
  return;
 }
 const wrong = [...lines].find(e=>!puzzle.solution.includes(e));
 const target = wrong ?? puzzle.solution.find(e=>!lines.has(e));
 edges.forEach(button=>button.classList.toggle('target',button.dataset.edge===target));
 status.textContent = wrong ? (ja?'黄色で囲んだ線を消そう。':'노란색으로 표시된 선을 지워 보세요.')
   : (ja?'黄色の辺に線を引こう。':'노란색으로 표시된 곳에 선을 그어 보세요.');
};
root.querySelector('#reset')!.addEventListener('click',()=>{
 lines.clear();
 puzzle.fixed.forEach(e=>lines.add(e));
 hints = 0;
 result.textContent = '';
 manual.hidden = true;
 draw();
});
next.onclick = () => track('next',{destination:next.pathname.split('/').at(-2)});
root.querySelectorAll<HTMLAnchorElement>('[data-store]').forEach(link=>{
 link.onclick = () => track('store',{store:link.dataset.store,placement:link.dataset.placement});
});
root.querySelector('#share')!.addEventListener('click',async()=>{
 const url = new URL(location.pathname,location.origin);
 url.searchParams.set('from','share');
 const text = ja?'Loop Logic で同じ問題に挑戦！':'Loop Logic에서 같은 문제에 도전해 보세요!';
 track('share');
 manual.hidden = true;
 result.textContent = '';
 if (navigator.share) {
  try {
   await navigator.share({text,url:url.href});
   return;
  } catch (error) {
   if (error instanceof DOMException && error.name==='AbortError') return;
  }
 }
 try {
  await navigator.clipboard.writeText(url.href);
  result.textContent = ja?'問題のリンクをコピーしました。':'문제 링크를 복사했어요.';
 } catch {
  result.textContent = ja?'このリンクをコピーしてください。':'이 링크를 복사해 주세요.';
  manual.hidden = false;
  manual.value = url.href;
  manual.select();
 }
});
draw();
track('visit');
