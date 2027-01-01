// Run with: node --test tidebell/
const test = require('node:test'), assert = require('node:assert');
const T = require('./engine.js');
const seats = n => ['A', 'B', 'C', 'D'].slice(0, n).map((name, i) => ({ name, bot: true, color: i }));

function play(n, seed, opt = {}) {
  const s = T.newGame({ seats: seats(n), seed, ...opt });
  let steps = 0;
  while (s.phase !== 'over' && steps++ < 6000) {
    T.botStep(s);
    for (const p of s.players) assert(p.res.every(x => Number.isInteger(x) && x >= 0), 'bad hand');
    const topo = T.topo(s);
    s.verts.forEach((x, v) => { if (x) assert(topo.V[v].adj.every(a => !s.verts[a]), 'huts too close'); });
  }
  return s;
}

for (const map of ['even', 'wild']) for (const n of [2, 3, 4]) test(`bots finish ${n}-player games on the ${map} map`, () => {
  const rounds = [], wins = Array(n).fill(0), margins = [];
  for (let seed = 1; seed <= 150; seed++) {
    const s = play(n, seed, { map });
    assert.equal(s.phase, 'over', 'seed ' + seed + ' never ended');
    rounds.push(s.round); wins[(s.winner - s.first + n) % n]++;
    const p = s.players.map(x => x.pts).sort((a, b) => b - a); margins.push(p[0] - p[1]);
  }
  rounds.sort((a, b) => a - b);
  console.log(`${map} ${n}p rounds median ${rounds[75]} (p10 ${rounds[15]}, p90 ${rounds[135]}), wins by seat order ${wins}, avg margin ${(T.sum(margins) / 150).toFixed(1)}`);
});

test('relaxed bots finish too', () => { for (let i = 0; i < 40; i++) assert.equal(play(4, i, { level: 'relaxed' }).phase, 'over'); });

test('maps have all their bells, piers and numbers', () => {
  for (let seed = 0; seed < 300; seed++) for (const map of ['even', 'wild']) {
    const s = T.newGame({ seats: seats(4), seed, map });
    const rows = {}; s.hexes.forEach(h => { rows[h.r] = (rows[h.r] || 0) + 1; });
    if (map === 'even') assert.deepEqual(Object.keys(rows).map(Number).sort((a, b) => a - b).map(r => rows[r]), [3, 4, 5, 4, 3]);
    assert.equal(new Set(s.piers).size, 6); assert(s.bells.every(b => !s.piers.includes(b.v)));
    assert.equal(s.bells.length, 4); assert.equal(s.piers.length, 6);
    assert.equal(s.hexes.filter(h => h.num).length, 18);
  }
});

test('the bag deals every token exactly once per cycle', () => {
  const s = T.newGame({ seats: seats(2), seed: 5 });
  while (s.tide === null) T.botStep(s);
  const seen = [s.tide, ...s.next];
  while (seen.length < 20) {
    if (s.phase === 'crab') T.botStep(s);
    T.act(s, { t: 'end' });
    seen.push(s.next[2]);
  }
  for (let n = 0; n <= 9; n++) assert.equal(seen.filter(x => x === n).length, T.COPIES(n));
});

test('illegal moves are refused and change nothing', () => {
  const s = T.newGame({ seats: seats(3), seed: 9 });
  while (s.phase !== 'main') T.botStep(s);
  s.players[s.turn].res = [3, 0, 0, 0];
  const before = JSON.stringify(s);
  for (const m of [{ t: 'light', v: 0 }, { t: 'hut', v: 0 }, { t: 'walk', e: 0 }, { t: 'commission', i: 9 }, { t: 'crab', h: 1 },
    { t: 'harbour', give: [3, 0, 0, 0], get: [1, 0, 0, 0] }, { t: 'harbour', give: [3, 0, 0, 0], get: [0, 2, 0, 0] },
    { t: 'swap', with: s.turn, give: [1, 0, 0, 0], get: [0, 1, 0, 0] }, { t: 'nope' }]) assert.equal(T.act(s, m), false, JSON.stringify(m));
  assert.equal(JSON.stringify(s), before);
});
