import { lessons, classic, symbols, complete } from '../data/practice.ts';

const key = 'looplogic-practice-v1';
const boards = { learn: lessons, classic, symbol: symbols };

export function toggle(lines, edge) {
  if (!lines.delete(edge)) lines.add(edge);
}

function game(p, moves) {
  const lines = new Set(p.start);
  const history = [];
  if (Array.isArray(moves)) {
    for (const edge of moves) {
      if (typeof edge !== 'string' || !/^(h-[0-3]-[0-2]|v-[0-2]-[0-3])$/.test(edge)
        || p.fixed.includes(edge)) return game(p);
      history.push(edge);
      toggle(lines, edge);
    }
  }
  return { p, lines, history, won: complete(p, lines) };
}

export function restore(storage) {
  let saved;
  try {
    saved = JSON.parse((storage ?? window.sessionStorage).getItem(key));
  } catch { /* Start fresh when storage is unavailable. */ }
  const sets = {}, positions = {};
  for (const [id, puzzles] of Object.entries(boards)) {
    sets[id] = puzzles.map(p => game(p, saved?.moves?.[p.id]));
    const i = saved?.positions?.[id];
    positions[id] = Number.isInteger(i) && puzzles[i] ? i : 0;
  }
  const mode = typeof saved?.mode === 'string' && Object.hasOwn(boards, saved.mode) ? saved.mode : 'learn';
  return { sets, positions, mode, showPicker: mode !== 'learn' || saved?.showPicker === true };
}

export function save({ sets, positions, mode, showPicker }, storage) {
  const moves = {};
  for (const g of Object.values(sets).flat()) moves[g.p.id] = g.history;
  try {
    (storage ?? window.sessionStorage).setItem(key, JSON.stringify({ positions, mode, showPicker, moves }));
  } catch { /* Private browsing and storage limits must not interrupt a move. */ }
}

export function nextStep(sets, mode, current, copy) {
  const games = sets[mode];
  for (let offset = 1; offset < games.length; offset++) {
    const index = (current + offset) % games.length;
    if (games[index].won) continue;
    const puzzle = games[index].p.id;
    const label = { pair: copy.nextPair, rescue: copy.nextRescue }[puzzle] || copy.next;
    return { mode, index, puzzle, label };
  }
  for (const target of ['classic', 'symbol', 'learn']) {
    if (target === mode) continue;
    const index = sets[target].findIndex(g => !g.won);
    if (index < 0) continue;
    const label = mode === 'learn' ? copy.more : target === 'symbol' ? copy.trySymbols
      : target === 'classic' ? copy.tryClassic : copy.backToLearn;
    return { mode: target, index, label };
  }
  return { mode, index: 0, restart: true, label: copy.again };
}

export function winMessage(p, next, copy) {
  if (p.id === 'rescue') return [copy.thanks, next.puzzle ? copy.allMatch : copy.rescued];
  const message = next.puzzle === 'rescue' ? copy.myTurn : next.puzzle === 'pair' ? copy.nextLetters
    : p.pair ? copy.matched : copy.counted;
  return [p.pair && next.puzzle === 'rescue' ? copy.pairWin : copy.loopWin, message];
}
