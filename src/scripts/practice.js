import { practiceCopy } from '../data/practice-copy.ts';
import { cellEdges, feedback, solved } from '../data/loop-demo.ts';
import { lessons, matchPair, complete, remaining } from '../data/practice.ts';
import { landscape, sprite } from './practice-art.js';
import { nextStep, restore, save, toggle, winMessage } from './practice-state.js';
import { initAnalytics } from './web-analytics.js';
const copy = practiceCopy(document.documentElement.lang);
const $ = (id) => document.getElementById(id);
let { sets, positions, mode, showPicker } = restore();
let games = sets[mode];
function revealGuide() {
  const top = document.querySelector('.practice .guide').getBoundingClientRect().top;
  const header = document.querySelector('.site-header');
  if (top < (header?.getBoundingClientRect().bottom ?? 0)) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
}
function changeMode(id) {
  if (id === mode) return;
  mode = id;
  games = sets[id];
  load(positions[id]);
  revealGuide();
  landscape();
}
const board = $('board');
const reduced = matchMedia('(prefers-reduced-motion:reduce)');
let current = 0;
let s = games[0];
let prevMood;
const check = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m4 12 5 5L20 6"/></svg>';
function talk(title, msg, mood = 'ready') {
  $('title').textContent = title;
  $('message').textContent = msg;
  if (prevMood !== mood) {
    sprite(mood);
    prevMood = mood;
    $('bot').classList.remove('play');
    void $('bot').offsetWidth;
    $('bot').classList.add('play');
  }
}
function burst(el, n = 9) {
  if (reduced.matches || !el) return;
  for (let k = 0; k < n; k++) {
    const a = ((k + 0.34) * 2 * Math.PI) / n,
      r = 25 + Math.random() * 36,
      e = document.createElement('span');
    e.className = 'spark';
    e.setAttribute('aria-hidden', 'true');
    e.style.left = el.style.left;
    e.style.top = el.style.top;
    e.style.background = ['#ffdf6c', '#8afae6', '#bfa5ff', '#f4edff'][k % 4];
    board.appendChild(e);
    const anim = e.animate(
      [
        { transform: 'translate(-50%,-50%) scale(.3)', opacity: 0 },
        { opacity: 1, offset: 0.23 },
        {
          transform:
            'translate(' + Math.cos(a) * r + 'px,' + Math.sin(a) * r + 'px) scale(1.15) rotate(80deg)',
          opacity: 0,
        },
      ],
      { duration: 430 + Math.random() * 290, easing: 'ease-out' },
    );
    anim.onfinish = () => e.remove();
  }
}
function stages() {
  const nav = $('stages');
  if (!nav.children.length) {
    games.forEach((game, i) => {
      if (i) nav.appendChild(document.createElement('i'));
      const b = document.createElement('button');
      b.onclick = () => {
        if (i !== current) {
          load(i);
          revealGuide();
          landscape();
        }
      };
      nav.append(b);
    });
  }
  [...nav.querySelectorAll('button')].forEach((b, i) => {
    const won = games[i].won;
    b.setAttribute('aria-current', String(current === i));
    b.classList.toggle('won', won);
    b.setAttribute('aria-label', copy.stage(i + 1, games[i].p, won));
    b.innerHTML = '<span>' + (won ? check : String(i + 1)) + '</span>';
  });
}
function place(el, x, y) {
  el.style.left = 11 + 26 * x + '%';
  el.style.top = 50 + ((y - 1.5) * 26) / 0.93 + '%';
  board.append(el);
}
function edge(key) {
  return board.querySelector('[data-key="' + key + '"]');
}
function load(i) {
  current = positions[mode] = i;
  s = games[i];
  $('try-puzzle').dataset.mode = mode;
  board.dataset.puzzle = s.p.id;
  for (const id of Object.keys(sets)) $(id).setAttribute('aria-pressed', String(id === mode));
  $('sampleArea').hidden = !s.p.pair;

  $('specific').hidden = !s.p.fixed.length;
  document.querySelector('.practice dialog').scrollTop = 0;
  board.replaceChildren();
  for (let r = 0; r <= 3; r++)
    for (let c = 0; c <= 3; c++) {
      const dot = document.createElement('i');
      dot.className = 'pin';
      dot.ariaHidden = 'true';
      place(dot, c, r);
      const n = s.p.clues[r]?.[c];
      if (s.p.pair?.some(([row, col]) => row === r && col === c)) {
        const twin = document.createElement('b');
        twin.className = 'cell twin';
        twin.textContent = 'A';
        twin.setAttribute('aria-label', copy.symbolCell(r + 1, c + 1));
        place(twin, c + 0.5, r + 0.5);
      }
      if (n != null) {
        const b = document.createElement('b');
        b.className = 'cell';
        b.dataset.cell = r + '-' + c;
        b.textContent = n;
        place(b, c + 0.5, r + 0.5);
      }
      for (const h of [true, false]) {
        if (h ? c === 3 : r === 3) continue;
        const key = (h ? 'h' : 'v') + '-' + r + '-' + c,
          el = document.createElement('button');
        el.className = h ? 'line' : 'line v';
        el.dataset.key = key;
        el.setAttribute('aria-label', copy.edge(r + 1, c + 1, h, s.p.fixed.includes(key)));
        el.onclick = () => move(key);
        place(el, c + (h ? 0.5 : 0), r + (h ? 0 : 0.5));
      }
    }
  stages();
  draw();
}
function containsCycle() {
  if (!s.lines.size) return false;
  const nodes = new Map();
  for (const key of s.lines) {
    const [axis, r, c] = key.split('-'),
      a = Number(r) * 4 + Number(c),
      b = a + (axis === 'h' ? 1 : 4);
    let x = a,
      y = b;
    while (nodes.has(x)) x = nodes.get(x);
    while (nodes.has(y)) y = nodes.get(y);
    if (x === y) return true;
    nodes.set(x, y);
  }
  return false;
}
const blank = Array.from({ length: 3 }, () => [null, null, null]);

function draw(action = 'load') {
  const { lines, p, history } = s,
    st = feedback(lines, p.clues);
  const done = complete(p, lines),
    paired = matchPair(p, lines),
    cycle = containsCycle();
  const loop = solved(lines, blank),
    nums = st.satisfied === st.total;
  const first = !history.length,
    clean = !st.branchEdges.size && !st.excessCells.size;
  const count = (r, c) => cellEdges(r, c).filter((k) => lines.has(k)).length;
  const initial = p.id === 'count' && first;
  const plan = mode === 'learn' ? remaining(p, lines) : null;
  const danger = st.branchEdges.size > 0,
    n2 = count(2, 0),
    n3 = count(0, 2);
  // A corner with only one edge needs its other edge. If the number is
  // already satisfied that corner cannot become part of the loop.
  const corner = [
    [0, 0, 0, 2],
    [0, 2, 0, 3],
    [2, 0, 1, 2],
    [2, 2, 1, 3],
  ].find(([r, c, h, v]) => {
    const n = p.clues[r][c],
      around = cellEdges(r, c);
    return n !== null && count(r, c) === n && lines.has(around[h]) !== lines.has(around[v]);
  });
  const status = {
    p,
    lines,
    st,
    first,
    initial,
    nums,
    paired,
    loop,
    cycle,
    corner,
    danger,
    plan,
    n2,
    n3,
    count,
    done,
    clean,
  };
  paintBoard(status, action);
  updateGoals(status);
  $('undo').hidden = done || first;
  $('retry').hidden = first;
  $('hint').hidden = done;
  $('help').hidden = done;
  $('next').hidden = !done;
  $('picker').hidden = !showPicker;
  $('choose').hidden = showPicker;
  $('gesture').hidden = done;
  const hasPurple = lines.size > p.fixed.length;
  $('gesture').textContent = !p.fixed.length || !hasPurple
    ? copy.gesture
    : copy.fixed;
  $('lesson-progress').textContent = copy.lesson(current + 1, lessons.length);
  if (done) {
    s.won = true;
    stages();
    const next = nextStep(sets, mode, current, copy);
    $('next').querySelector('span').textContent = next.label;
    talk(...winMessage(p, next, copy), 'win');
    if (action === 'move') {
      $('next').focus({ preventScroll: true });
      traceLoop(lines);
      board.querySelectorAll('.pin').forEach((pin, i) => {
        if ([0, 3, 12, 15].includes(i)) burst(pin, 14);
      });
    }
  } else {
    guide(status);
  }
  $('reward').hidden = !(done && mode === 'learn' && games.every((g) => g.won));
  $('lesson-progress').hidden = showPicker || !$('reward').hidden;
  if (action !== 'hint') save({ sets, positions, mode, showPicker });
}
function paintBoard({ p, lines, st, paired, corner, danger, n2, n3, count, done, clean }, action) {
  board.classList.toggle('done', done);
  board.querySelectorAll('.twin').forEach((el) => {
    if (paired && !el.classList.contains('met') && action === 'move') burst(el);
    el.classList.toggle('met', paired);
  });

  board.querySelectorAll('.pin').forEach((pin, i) => {
    const r = Math.floor(i / 4),
      c = i % 4;
    const incident = [
      'h-' + r + '-' + (c - 1),
      'h-' + r + '-' + c,
      'v-' + (r - 1) + '-' + c,
      'v-' + r + '-' + c,
    ].filter((k) => lines.has(k));
    const blocked = corner && r === corner[0] * 1.5 && c === corner[1] * 1.5;
    pin.classList.toggle('blocked', danger ? incident.length > 2 : !!blocked);
  });
  board.querySelectorAll('.line').forEach((el) => {
    el.classList.remove('invite', 'tip');
    el.disabled = done || p.fixed.includes(el.dataset.key);
    el.setAttribute('aria-pressed', String(lines.has(el.dataset.key)));
    el.classList.toggle('mistake', st.branchEdges.has(el.dataset.key) || st.excessEdges.has(el.dataset.key));
  });
  board.querySelectorAll('.hand,.trace').forEach((el) => el.remove());

  board.querySelectorAll('[data-cell]').forEach((el) => {
    const [r, c] = el.dataset.cell.split('-').map(Number),
      n = p.clues[r][c],
      have = count(r, c);
    const met = have === n,
      hit = met && !el.classList.contains('met') && action === 'move';
    el.classList.toggle('hit', hit);
    el.classList.toggle('met', met);
    el.classList.toggle('over', have > n);
    if (hit && !done) burst(el);
    const focus = n2 !== 2 ? '2-0' : n3 !== 3 ? '0-2' : null;
    el.classList.toggle('watch', p.id === 'count' && clean && !corner && !done && el.dataset.cell === focus);
    el.setAttribute('aria-label', copy.numberCell(r + 1, c + 1, n, have));
    let bar = el.querySelector('.meter');
    if (!bar) {
      bar = document.createElement('span');
      bar.className = 'meter';
      bar.setAttribute('aria-hidden', 'true');
      el.append(bar);
    }
    bar.innerHTML = Array.from(
      { length: Math.max(have, n) },
      (_, i) => '<i class="' + (i < have ? 'lit' : '') + '"></i>',
    ).join('');
  });
  if (!clean || corner) board.querySelectorAll('.spark').forEach((node) => node.remove());
}
function updateGoals({ p, nums, paired, loop, cycle, corner, danger, plan, n2, n3, done, clean, st }) {
  const flags = [
    [copy.loop, loop, danger || !!corner || (!loop && cycle)],
    [copy.numbers, nums, st.excessCells.size || (!nums && p.id === 'rescue')],
  ];
  if (p.pair) flags.push([copy.letters, paired, !paired && (loop || p.id === 'rescue')]);
  $('goal').innerHTML = flags
    .map(([name, ok, bad]) => {
      const icon = ok
        ? check
        : bad
          ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6 6 12 12M18 6 6 18"/></svg>'
          : '';
      return (
        '<span class="condition ' +
        (ok ? 'yes' : bad ? 'bad' : '') +
        '" aria-label="' +
        name +
        (ok ? copy.met : bad ? copy.fix : copy.incomplete) +
        '"><i>' +
        icon +
        '</i>' +
        name +
        '</span>'
      );
    })
    .join('');
  let label;
  if (done) label = copy.clear;
  else if (!clean || corner) label = copy.review;
  else if (p.id === 'count' && !nums) label = n2 === 2 ? copy.lines(n3, 3) : copy.lines(n2, 2);
  else if (mode === 'learn') label = copy.moves(plan.distance);
  else label = flags.filter(([, ok]) => ok).length + ' / ' + flags.length;
  $('score').textContent = label;
  $('score').setAttribute('aria-label', label);
}
function guide({
  p,
  lines,
  st,
  first,
  initial,
  nums,
  paired,
  loop,
  cycle,
  corner,
  danger,
  plan,
  n2,
  n3,
  count,
}) {
  if (p.id === 'zero' && lines.has('v-1-1')) {
    talk(copy.zero, copy.clearZero, 'puzzled');
  } else if (danger) {
    talk(copy.branch, copy.clearBranch, 'puzzled');
  } else if (st.excessCells.size) {
    if (p.id === 'count' && st.excessCells.has('1-0'))
      talk(copy.one, copy.clearOne, 'puzzled');
    else talk(copy.tooMany, copy.clearExtra, 'puzzled');
  } else if (corner) {
    talk(copy.corner, copy.fixCorner, 'puzzled');
  } else if (loop && !nums) {
    talk(copy.closed, copy.recount, 'puzzled');
  } else if (cycle && !loop) {
    talk(copy.outside, copy.joinAll, 'puzzled');
  } else if (p.id === 'rescue' && !lines.has('h-2-2') && count(2, 2) < 3) {
    talk(copy.sameMistake, copy.bottomThree, 'puzzled');
  } else if (p.id === 'rescue' && !lines.has('h-1-2') && count(0, 2) < 3) {
    talk(copy.topThree, copy.restoreThree, 'puzzled');
  } else if (p.id === 'rescue' && !paired) {
    talk(
      first ? copy.oops : copy.whichA,
      first ? copy.helpMe : copy.sameSides,
      'puzzled',
    );
  } else if (p.id === 'mismatch' && lines.has('h-2-2')) {
    talk(copy.sameShape, copy.spot, 'puzzled');
  } else if (mode === 'learn' && plan.remove.length && (nums || p.id === 'count')) {
    talk(copy.ends, copy.redraw, 'puzzled');
  } else if (p.id === 'count') {
    if (initial) {
      talk(copy.tap, copy.start);
      invite('h-3-0');
    } else if (n2 < 2) {
      talk(n2 === 1 ? copy.oneMore : copy.two, copy.lowerLeft);
    } else if (n3 < 3) {
      talk(
        n3 === 0 ? copy.twoDone : copy.needThree(3 - n3),
        n3 === 0 ? copy.nextThree : copy.checkThree,
        n3 === 0 ? 'win' : 'ready',
      );
    } else {
      talk(copy.numbersDone, copy.closeLoop, 'win');
    }
  } else if (p.pair && !paired) {
    const direction = {
      pair: copy.pair,
      copy: copy.copyA,
      diagonal: copy.diagonal,
      mismatch: copy.mismatch,
    };
    talk(first ? copy.twoAs : copy.compare, direction[p.id], first ? 'puzzled' : 'ready');
  } else if (nums) {
    talk(p.pair ? copy.pairDone : copy.numbersDone, copy.joinEnds, 'win');
  } else if (p.pair) {
    talk(copy.pairDone, copy.checkCounts, 'win');
  } else if (first) {
    talk(copy.title(p), copy.classicIntro(p));
  } else talk(copy.goal, copy.rule);
}
function invite(k) {
  const el = edge(k);
  el.classList.add('invite');
  const hand = document.createElement('canvas');
  hand.className = 'hand';
  hand.width = 18;
  hand.height = 22;
  hand.ariaHidden = 'true';
  const ctx = hand.getContext('2d');
  [
    '    ###',
    '   #www#',
    '   #www#',
    '   #www#',
    '   #www#',
    '   #www####',
    '   #www#www###',
    '   #www#www#ww##',
    '   #www#www#ww#w#',
    '## #wwwwwww#ww#w#',
    '#w##wwwwwwwwwwww#',
    '#ww#wwwwwwwwwwww#',
    ' #wwwwwwwwwwwwws#',
    '  #wwwwwwwwwwwws#',
    '   #wwwwwwwwwwss#',
    '    #wwwwwwwsss#',
    '     #ssssssss#',
    '     #########',
    '     #lllllll#',
    '     #ppppppp#',
    '     #########',
  ].forEach((row, y) =>
    [...row].forEach((c, x) => {
      if (c === ' ') return;
      ctx.fillStyle = { '#': '#090821', w: '#fffdf4', l: '#cbb3ff', p: '#8878ee', s: '#b8bee9' }[c];
      ctx.fillRect(x, y, 1, 1);
    }),
  );
  hand.style.left = el.style.left;
  hand.style.top = el.style.top;
  board.append(hand);
}
function traceLoop(lines) {
  if (reduced.matches) return;
  const steps = new Map();
  for (const k of lines) {
    const [d, y, x] = k.split('-'),
      a = 4 * Number(y) + Number(x),
      b = a + (d === 'v' ? 4 : 1);
    for (const [f, t] of [
      [a, b],
      [b, a],
    ])
      steps.set(f, [...(steps.get(f) || []), t]);
  }
  const coords = [];
  let node = steps.keys().next().value,
    prev;
  for (let i = 0; i <= lines.size; i++) {
    coords.push([11 + (node % 4) * 26, 46.5 + (Math.floor(node / 4) - 1.5) * 26].join(','));
    [prev, node] = [node, steps.get(node).find((v) => v !== prev)];
  }
  board.insertAdjacentHTML(
    'beforeend',
    '<svg class="trace" aria-hidden="true" viewBox="0 0 100 93"><polyline points="' +
      coords.join(' ') +
      '" pathLength="100"/></svg>',
  );
}

function hint() {
  const { p, lines } = s;
  const { remove, add } = remaining(p, lines),
    k = remove[0] || add[0];
  if (!k) return;
  draw('hint');
  board.querySelectorAll('.hand').forEach((n) => n.remove());
  board.querySelectorAll('.invite').forEach((n) => n.classList.remove('invite'));
  edge(k).classList.add('tip');
  const aroundA = p.pair?.some(([r, c]) => cellEdges(r, c).includes(k));
  let msg = remove.length ? copy.reroute : copy.connect;
  if (aroundA) msg = copy.matchA;
  if (!remove.length && p.id === 'count' && cellEdges(2, 0).includes(k))
    msg = copy.hintTwo;
  if (!remove.length && p.id === 'count' && cellEdges(0, 2).includes(k))
    msg = copy.hintThree;
  if (p.id === 'rescue' && remove.length && ['h-3-0', 'v-2-0'].includes(k))
    msg = copy.hintRescue;
  if (p.id === 'zero' && k === 'v-1-1') msg = copy.hintZero;
  talk(remove.length ? copy.erase : copy.add, msg);
}
function move(key) {
  s.history.push(key);
  toggle(s.lines, key);
  draw('move');
  if (s.history.length === 1) record('first_move');
  if (s.won) record('clear');
}
$('undo').onclick = () => {
  const k = s.history.pop();
  if (!k) return;
  toggle(s.lines, k);
  draw('undo');
};
function reset(g) {
  g.lines = new Set(g.p.start);
  g.history = [];
  g.won = false;
}
$('retry').onclick = () => {
  reset(s);
  draw();
  landscape();
};
$('next').onclick = () => {
  const next = nextStep(sets, mode, current, copy);
  if (next.mode !== mode) {
    showPicker = true;
    positions[next.mode] = next.index;
    changeMode(next.mode);
  } else {
    if (next.restart) games.forEach(reset);
    load(next.index);
    revealGuide();
    landscape();
  }
  (board.querySelector('.line:enabled') || $('next')).focus({ preventScroll: true });
};
$('hint').onclick = hint;
$('learn').onclick = () => changeMode('learn');
$('symbol').onclick = () => changeMode('symbol');
$('classic').onclick = () => changeMode('classic');
$('help').onclick = () => document.querySelector('.practice dialog').showModal();
$('choose').onclick = () => {
  document.querySelector('.practice dialog').close();
  showPicker = true;
  draw();
  landscape();
  $(mode).focus({ preventScroll: true });
  revealGuide();
};
load(positions[mode]);
const record = initAnalytics();
landscape();
window.addEventListener('pageshow', event => {
  if (!event.persisted) return;
  ({ sets, positions, mode, showPicker } = restore());
  games = sets[mode];
  load(positions[mode]);
  landscape();
});
new ResizeObserver(landscape).observe($('try-puzzle'));
