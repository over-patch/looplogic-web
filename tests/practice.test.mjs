import assert from 'node:assert/strict';
import { practiceCopy } from '../src/data/practice-copy.ts';
import { remaining } from '../src/data/practice.ts';
import { nextStep, restore, save, toggle, winMessage } from '../src/scripts/practice-state.js';
import { channel, createTracker, initAnalytics } from '../src/scripts/web-analytics.js';

function memory() {
  const data = new Map();
  return {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  };
}
const storage = memory();
for (const lang of ['ja', 'en', 'ko']) {
  const copy = practiceCopy(lang);
  const {sets} = restore(storage);
  sets.learn[1].won = sets.learn[0].won = true;
  const next = nextStep(sets, 'learn', 0, copy);
  assert.equal(next.puzzle, 'rescue');
  assert.deepEqual(winMessage(sets.learn[0].p, next, copy), [copy.loopWin, copy.myTurn]);
  assert.deepEqual(winMessage(sets.learn[1].p, next, copy), [copy.pairWin, copy.myTurn]);
  const all = Object.values(sets).flat();
  for (const game of all) game.won = true;
  for (const mode of Object.keys(sets)) {
    assert.deepEqual(nextStep(sets, mode, 2, copy), {mode, index: 0, restart: true, label: copy.again});
    for (const pending of all) {
      if (pending === sets[mode][2]) continue;
      pending.won = false;
      const target = nextStep(sets, mode, 2, copy);
      assert.equal(sets[target.mode][target.index], pending);
      pending.won = true;
    }
  }
}
const state = restore(storage);
state.showPicker = true;
state.mode = 'symbol';
state.positions = {learn: 2, classic: 1, symbol: 2};
for (const game of Object.values(state.sets).flat()) {
  const { remove, add } = remaining(game.p, game.lines);
  game.history = [...remove, ...add];
  game.won = game.p.id !== 'diagonal';
  if (!game.won) game.history.pop();
  game.history.forEach(edge => toggle(game.lines, edge));
}
save(state, storage);
const resumed = restore(storage);
assert.deepEqual(resumed, state);
const diagonal = resumed.sets.symbol[2];
toggle(diagonal.lines, diagonal.history.pop());
assert.notDeepEqual(diagonal.lines, state.sets.symbol[2].lines);
const fresh = restore(memory());
for (const bad of ['{', '{"mode":"toString","positions":{"classic":7},"moves":{"count":["h-0-0"]}}',
  '{"mode":{"toString":1},"moves":{"pair":["v-4-0"]}}']) {
  assert.deepEqual(restore({getItem: () => bad}), fresh);
}
const blocked = () => { throw new Error('Storage disabled'); };
assert.deepEqual(restore({getItem: blocked}), fresh);
save(state, {setItem: blocked});
console.log('PASS: out-of-order lessons, remaining puzzles, replay, storage and undo.');

const site = 'https://looplogic.overpatch.dev';
for (const lang of ['ja','en','ko']) {
  const url = new URL('/' + lang + '/', site);
  assert.equal(channel(url, true), 'ga4');
  assert.equal(channel(url, false), undefined);
}
for (const url of [site + '/', site + '/ja/privacy/', site + '/ja/?metrics=debug', site + '.invalid/en/', 'http://127.0.0.1:4321/ko/'])
  assert.equal(channel(new URL(url), true), undefined);
assert.equal(channel(new URL('http://localhost:4321/ja/?metrics=debug'), true), 'console');
const events = [], log = (...args) => events.push(args);
const tab = memory();
const ja = createTracker(log, tab, 'ja', 'share');
ja('visit', 'learn', 'count');
ja('first_move', 'learn', 'count');
const ko = createTracker(log, tab, 'ko', null);
ko('visit', 'learn', 'count');
ko('first_move', 'learn', 'count');
ko('clear', 'learn', 'count');
ja('clear', 'learn', 'count');
ja('first_move', 'learn', 'pair');
assert.deepEqual(events.map(([name]) => name), ['web_visit','web_first_move','web_clear','web_first_move']);
assert.equal(events[2][1].site_lang, 'ko');
assert.ok(events.every(([,params]) => params.entry_source === 'share'));

// Exercise the production branch with a fake DOM. No script is loaded, no network is used.
const buttons = ['no','yes'].map(choice => ({dataset: {choice}}));
const elements = {
  'analytics-choice': {querySelectorAll: () => buttons},
  'analytics-settings': {},
  'try-puzzle': {dataset: {mode:'learn'}},
  board: {dataset: {puzzle:'rescue'}},
};
const scripts = [], listeners = {};
const listen = (name, callback) => listeners[name] = callback;
globalThis.document = {
  getElementById: id => elements[id], documentElement: {lang: 'en'},
  createElement: () => ({}), head: {append: el => scripts.push(el)}, addEventListener: listen,
};
globalThis.window = {addEventListener: listen};
globalThis.localStorage = memory();
globalThis.sessionStorage = memory();
globalThis.location = new URL('/en/?from=private-value#test', site);
let reloads = 0;
location.reload = () => reloads++;
const record = initAnalytics(true);
record('first_move');
buttons[0].onclick();
assert.equal(scripts.length, 0);
assert.equal(window.dataLayer, undefined);
buttons[1].onclick();
assert.equal(scripts.length, 1);
record('first_move');
record('clear');
const queued = () => window.dataLayer.filter(item => item[0] === 'event');
for (const placement of ['practice','footer']) for (const store of ['apple','google']) {
  const dataset = {placement, store};
  listeners.click({target: {closest: () => ({dataset})}});
  const [,name,params] = queued().at(-1);
  assert.equal(name,'web_store_click');
  assert.equal(params.content_group,placement + '/' + store);
  assert.equal(params.page_location,site + '/en/');
  assert.equal(params.entry_source,'other');
  assert.equal(params.puzzle_id,'rescue');
}
assert.equal(queued().length,7);
assert.ok(!JSON.stringify(window.dataLayer).includes('private-value'));
buttons[0].onclick();
assert.equal(reloads,1);
record('store_click',{placement:'footer',store:'apple'});
assert.equal(queued().length,7);
console.log('PASS: consent, host checks, deduplication, all four store links and withdrawal (mock GA only).');
