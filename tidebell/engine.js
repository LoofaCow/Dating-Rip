// Tidebell rules engine. No DOM here: state is plain JSON, so it can be saved,
// undone, simulated in Node, or later run on a server for online play.
const Tidebell = (() => {
  const RES = ['timber', 'stone', 'kelp', 'pearl'];
  const COST = { walk: [1, 0, 1, 0], hut: [1, 1, 1, 0], light: [0, 2, 1, 2] };
  const CRAB = 0; // bag token that calls the crab; 1-9 are tile numbers
  const COPIES = n => (n ? Math.ceil(n / 3) : 2); // 1-3 once, 4-6 twice, 7-9 three times
  const COMMISSIONS = [
    { name: 'Smokehouse feast', cost: [1, 0, 4, 0], pts: 1 },
    { name: 'Sea wall', cost: [1, 4, 0, 0], pts: 1 },
    { name: 'New slipway', cost: [4, 0, 1, 0], pts: 1 },
    { name: 'Wedding strand', cost: [0, 0, 2, 3], pts: 1 },
    { name: 'Raft race', cost: [3, 0, 2, 0], pts: 1 },
    { name: 'Tide clock', cost: [1, 2, 0, 2], pts: 1 },
    { name: 'Net menders', cost: [2, 0, 3, 0], pts: 1 },
    { name: 'Mosaic steps', cost: [0, 3, 0, 2], pts: 1 },
    { name: 'Festival barge', cost: [3, 0, 2, 3], pts: 2 },
    { name: 'Bath house', cost: [2, 4, 2, 0], pts: 2 },
    { name: 'Diving bell', cost: [2, 3, 0, 3], pts: 2 },
    { name: 'Winter stores', cost: [3, 0, 5, 0], pts: 2 },
    { name: 'Glass garden', cost: [0, 3, 3, 2], pts: 2 },
    { name: 'Grand jetty', cost: [4, 3, 1, 0], pts: 2 },
  ];
  const DIRS = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
  const S3 = Math.sqrt(3);
  const sum = a => a.reduce((x, y) => x + y, 0);
  const has = (r, c) => c.every((n, i) => r[i] >= n);
  const missing = (r, c) => sum(c.map((n, i) => Math.max(0, n - r[i])));

  function rand(s) { // mulberry32; the seed lives in the state
    let t = (s.rng = (s.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, a) => a[Math.floor(rand(s) * a.length)];
  function shuffle(s, a) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rand(s) * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // Corners and edges, derived from the tile list and cached.
  const cache = new Map();
  function topo(s) {
    const key = s.hexes.map(h => h.q + ',' + h.r).join(';');
    if (cache.has(key)) return cache.get(key);
    const V = [], E = [], vid = {}, eid = {}, H = [];
    s.hexes.forEach((h, hi) => {
      const cx = S3 * (h.q + h.r / 2), cy = 1.5 * h.r, vs = [];
      for (let k = 0; k < 6; k++) {
        const a = Math.PI / 180 * (60 * k - 30), x = cx + Math.cos(a), y = cy + Math.sin(a);
        const id = Math.round(x * 100) + ',' + Math.round(y * 100);
        if (!(id in vid)) { vid[id] = V.length; V.push({ x, y, hexes: [], edges: [], adj: [] }); }
        vs.push(vid[id]);
        V[vid[id]].hexes.push(hi);
      }
      const es = vs.map((a, k) => {
        const b = vs[(k + 1) % 6], id = Math.min(a, b) + '-' + Math.max(a, b);
        if (!(id in eid)) {
          eid[id] = E.length;
          E.push({ a, b, hexes: [] });
          V[a].edges.push(eid[id]); V[b].edges.push(eid[id]);
          V[a].adj.push(b); V[b].adj.push(a);
        }
        E[eid[id]].hexes.push(hi);
        return eid[id];
      });
      H.push({ x: cx, y: cy, verts: vs, edges: es });
    });
    const t = { V, E, H };
    if (cache.size > 40) cache.clear();
    cache.set(key, t);
    return t;
  }
  function distFrom(T, v) {
    const d = Array(T.V.length).fill(99), q = [v];
    d[v] = 0;
    for (const x of q) for (const y of T.V[x].adj) if (d[y] === 99) { d[y] = d[x] + 1; q.push(y); }
    return d;
  }

  function makeMap(s, shape) {
    // 'even': a regular hexagon, 19 tiles in rows of 3-4-5-4-3.
    // 'wild': a ragged island of 20 tiles, with a different coast every time.
    const even = shape !== 'wild';
    const cells = [[0, 0]], k = c => c.join(), inSet = new Set(['0,0']);
    if (even) for (let q = -2; q <= 2; q++) for (let r = -2; r <= 2; r++) if ((q || r) && Math.abs(q + r) <= 2) cells.push([q, r]);
    const nb = c => DIRS.map(d => [c[0] + d[0], c[1] + d[1]]);
    while (!even && cells.length < 20) {
      const f = {};
      for (const c of cells) for (const n of nb(c)) {
        if (!inSet.has(k(n)) && Math.max(Math.abs(n[0]), Math.abs(n[1]), Math.abs(n[0] + n[1])) <= 3) (f[k(n)] ??= { c: n, w: 0 }).w++;
      }
      const list = Object.values(f).flatMap(o => Array(o.w * o.w).fill(o.c));
      const c = pick(s, list);
      cells.push(c); inSet.add(k(c));
    }
    const types = [0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 2, 3, 3, 3, 3, -1, ...(even ? [] : [-1])];
    let best = null, bestBad = 1e9;
    for (let tries = 0; tries < 250 && bestBad; tries++) {
      const ty = shuffle(s, types.slice());
      const nums = shuffle(s, [1, 2, 3, 4, 5, 6, 7, 8, 9, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
      const hx = cells.map((c, i) => ({ q: c[0], r: c[1], type: ty[i], num: ty[i] < 0 ? null : nums.pop() }));
      let bad = 0;
      hx.forEach((a, i) => hx.slice(i + 1).forEach(b => {
        const dq = a.q - b.q, dr = a.r - b.r;
        if (!DIRS.some(d => d[0] === dq && d[1] === dr)) return;
        if (a.type === b.type) bad += a.type < 0 ? 4 : 1;
        if (a.num && b.num && (a.num === b.num || (a.num > 6 && b.num > 6))) bad += 3;
      }));
      if (bad < bestBad) { bestBad = bad; best = hx; }
    }
    s.hexes = best;
    s.crab = best.findIndex(h => h.type < 0);
    const T = topo(s);
    const spread = (list, n, gap, avoid) => {
      for (let g = gap; ; g--) {
        const out = [];
        for (const v of shuffle(s, list.slice())) {
          const d = distFrom(T, v);
          if (out.every(o => d[o] >= g) && avoid.every(o => d[o] >= 1)) out.push(v);
          if (out.length === n) return out;
        }
        if (g <= 1) return out;
      }
    };
    const all = T.V.map((_, i) => i);
    s.bells = spread(all.filter(v => T.V[v].hexes.length === 3), 4, 5, []).map(v => ({ v, owner: null }));
    const coast = all.filter(v => T.V[v].hexes.length < 3);
    if (even) { // the coast has 30 corners, so six piers sit exactly five apart
      coast.sort((a, b) => Math.atan2(T.V[a].y, T.V[a].x) - Math.atan2(T.V[b].y, T.V[b].x));
      const at = Math.floor(rand(s) * 5);
      s.piers = coast.filter((_, i) => i % 5 === at);
    } else s.piers = spread(all.filter(v => T.V[v].hexes.length < 3), 6, 5, s.bells.map(b => b.v));
    s.verts = T.V.map(() => null);
    s.edges = T.E.map(() => null);
  }

  function newGame({ seats, target = 12, seed = (Math.random() * 2 ** 31) | 0, level = 'sharp', map = 'even' }) {
    const s = { v: 1, rng: seed | 0, target, level, log: [], round: 1 };
    makeMap(s, map);
    s.players = seats.map(p => ({ name: p.name, bot: !!p.bot, color: p.color, res: [0, 0, 0, 0], pts: 0, done: 0 }));
    s.bag = []; s.deck = []; s.board = [];
    s.first = Math.floor(rand(s) * seats.length);
    const o = seats.map((_, i) => (s.first + i) % seats.length);
    s.order = [...o, ...o.slice().reverse()];
    s.turn = s.order[0]; s.phase = 'setupHut'; s.last = null;
    s.tide = null; s.next = [draw(s), draw(s), draw(s)]; // public forecast
    s.offered = s.delivered = false; s.offer = null; s.winner = null;
    for (let i = 0; i < 3; i++) s.board.push(drawCommission(s));
    return s;
  }
  function draw(s) {
    if (!s.bag.length) {
      s.bag = [];
      for (let n = 0; n <= 9; n++) for (let i = 0; i < COPIES(n); i++) s.bag.push(n);
      shuffle(s, s.bag);
    }
    return s.bag.pop();
  }
  function drawCommission(s) {
    if (!s.deck.length) s.deck = shuffle(s, COMMISSIONS.map((_, i) => i).filter(i => !s.board.includes(i)));
    return s.deck.pop();
  }

  const log = (s, p, t) => { s.log.push({ p, t }); if (s.log.length > 60) s.log.shift(); };
  const list = r => r.map((n, i) => (n ? n + ' ' + RES[i] : '')).filter(Boolean).join(', ') || 'nothing';
  const pips = (s, v) => sum(topo(s).V[v].hexes.map(h => (s.hexes[h].num ? COPIES(s.hexes[h].num) : 0)));
  const rate = (s, p) => (s.piers.some(v => s.verts[v]?.p === p) ? 2 : 3);
  const pay = (s, p, c) => c.forEach((n, i) => (s.players[p].res[i] -= n));

  function hutSpots(s, p, setup) {
    const T = topo(s);
    return T.V.map((_, v) => v).filter(v => !s.verts[v] && !s.bells.some(b => b.v === v) &&
      T.V[v].adj.every(a => !s.verts[a]) && (setup || T.V[v].edges.some(e => s.edges[e] === p)));
  }
  function walkSpots(s, p) {
    const T = topo(s), on = v => s.verts[v]?.p === p || (!s.verts[v] && T.V[v].edges.some(e => s.edges[e] === p));
    const out = T.E.map((_, e) => e).filter(e => s.edges[e] === null);
    if (s.phase === 'setupWalk') {
      const mine = out.filter(e => T.E[e].a === s.last || T.E[e].b === s.last);
      const ok = mine.filter(e => !s.bells.some(b => b.v === T.E[e].a || b.v === T.E[e].b));
      return ok.length ? ok : mine;
    }
    return out.filter(e => on(T.E[e].a) || on(T.E[e].b));
  }
  const lightSpots = (s, p) => s.verts.map((x, v) => (x && x.p === p && x.lvl === 1 ? v : -1)).filter(v => v >= 0);
  const victims = (s, h, p) => [...new Set(topo(s).H[h].verts.map(v => s.verts[v]?.p).filter(x => x !== undefined && x !== p && sum(s.players[x].res) > 0))];

  function score(s) {
    s.players.forEach((pl, p) => {
      pl.pts = pl.done + sum(s.verts.map(x => (x?.p === p ? x.lvl : 0))) + s.bells.filter(b => b.owner === p).length;
    });
    if (s.phase === 'main' && s.players[s.turn].pts >= s.target) {
      s.winner = s.turn; s.phase = 'over';
      log(s, s.turn, 'wins the archipelago');
    }
  }
  function startTurn(s, p) {
    s.turn = p; s.phase = 'main'; s.offered = s.delivered = false; s.offer = null;
    s.tide = s.next.shift(); s.next.push(draw(s));
    const T = topo(s), got = s.players.map(() => [0, 0, 0, 0]);
    s.harvest = [];
    s.hexes.forEach((h, hi) => {
      if (s.tide === CRAB || h.num !== s.tide || s.crab === hi) return;
      for (const v of T.H[hi].verts) if (s.verts[v]) {
        got[s.verts[v].p][h.type] += s.verts[v].lvl;
        s.harvest.push({ v, type: h.type, n: s.verts[v].lvl });
      }
    });
    got.forEach((g, i) => { g.forEach((n, r) => (s.players[i].res[r] += n)); if (sum(g)) log(s, i, 'harvests ' + list(g)); });
    score(s);
    if (s.phase === 'main' && s.tide === CRAB) s.phase = 'crab';
  }

  // Every change goes through here. Returns true if the move was legal.
  function act(s, m) {
    const p = s.turn, me = s.players[p], T = topo(s);
    const count = c => Array.isArray(c) && c.length === 4 && c.every(n => Number.isInteger(n) && n >= 0);
    if (s.offer && m.t !== 'answer') return false;
    if (m.t === 'hut' && s.phase === 'setupHut') {
      if (!hutSpots(s, p, true).includes(m.v)) return false;
      s.verts[m.v] = { p, lvl: 1 }; s.last = m.v; s.phase = 'setupWalk';
      if (s.order.length <= s.players.length) {
        const g = [0, 0, 0, 0];
        T.V[m.v].hexes.forEach(h => { if (s.hexes[h].type >= 0) g[s.hexes[h].type]++; });
        // Going later is a disadvantage, so the later seats start with a little extra.
        const seat = (p - s.first + s.players.length) % s.players.length;
        if (seat >= s.players.length / 2) g[pick(s, [0, 1, 2, 3])]++;
        g.forEach((n, r) => (me.res[r] += n));
        log(s, p, 'starts with ' + list(g));
      }
    } else if (m.t === 'walk' && (s.phase === 'setupWalk' || s.phase === 'main')) {
      if (!walkSpots(s, p).includes(m.e)) return false;
      const setup = s.phase === 'setupWalk';
      if (!setup) { if (!has(me.res, COST.walk)) return false; pay(s, p, COST.walk); log(s, p, 'lays a boardwalk'); }
      s.edges[m.e] = p;
      for (const b of s.bells) if (b.owner === null && (T.E[m.e].a === b.v || T.E[m.e].b === b.v)) { b.owner = p; log(s, p, 'rings a tide bell (+1)'); }
      if (setup) {
        s.order.shift();
        if (s.order.length) { s.turn = s.order[0]; s.phase = 'setupHut'; }
        else startTurn(s, s.first);
      }
    } else if (m.t === 'hut' && s.phase === 'main') {
      if (!has(me.res, COST.hut) || !hutSpots(s, p).includes(m.v)) return false;
      pay(s, p, COST.hut); s.verts[m.v] = { p, lvl: 1 }; log(s, p, 'builds a stilt hut');
    } else if (m.t === 'light' && s.phase === 'main') {
      if (!has(me.res, COST.light) || !lightSpots(s, p).includes(m.v)) return false;
      pay(s, p, COST.light); s.verts[m.v].lvl = 2; log(s, p, 'raises a lighthouse');
    } else if (m.t === 'commission' && s.phase === 'main') {
      const c = COMMISSIONS[s.board[m.i]];
      if (!c || s.delivered || !has(me.res, c.cost)) return false;
      pay(s, p, c.cost); me.done += c.pts; s.delivered = true;
      s.board[m.i] = drawCommission(s);
      log(s, p, `delivers ${c.name} (+${c.pts})`);
    } else if (m.t === 'crab' && s.phase === 'crab') {
      if (m.h === s.crab || !(s.hexes[m.h]?.type >= 0)) return false;
      const vs = victims(s, m.h, p);
      if (vs.length && !vs.includes(m.victim)) return false;
      s.crab = m.h; s.phase = 'main';
      if (vs.length) {
        const r = s.players[m.victim].res, c = pick(s, r.flatMap((n, i) => Array(n).fill(i)));
        r[c]--; me.res[c]++;
        log(s, p, `sends the crab and takes a card from ${s.players[m.victim].name}`);
      } else log(s, p, 'sends the crab');
    } else if (m.t === 'harbour' && s.phase === 'main') {
      const k = rate(s, p);
      if (!count(m.give) || !count(m.get) || !sum(m.get) || !has(me.res, m.give) || m.give.some((n, i) => n % k || (n && m.get[i])) || sum(m.give) / k !== sum(m.get)) return false;
      pay(s, p, m.give); m.get.forEach((n, i) => (me.res[i] += n));
      log(s, p, `swaps ${list(m.give)} for ${list(m.get)} at the harbour`);
    } else if (m.t === 'swap' && s.phase === 'main') { // agreed with another player
      const o = s.players[m.with];
      if (!o || m.with === p || !count(m.give) || !count(m.get) || !sum(m.give) || !sum(m.get) || m.give.some((n, i) => n && m.get[i]) || !has(me.res, m.give) || !has(o.res, m.get)) return false;
      m.give.forEach((n, i) => { me.res[i] += m.get[i] - n; o.res[i] += n - m.get[i]; });
      log(s, p, `trades ${list(m.give)} for ${list(m.get)} with ${o.name}`);
    } else if (m.t === 'answer' && s.offer) {
      const o = s.offer; s.offer = null;
      if (m.yes) act(s, { t: 'swap', with: o.to, give: o.give, get: o.get });
      else log(s, o.to, `turns down ${me.name}`);
    } else if (m.t === 'end' && s.phase === 'main') {
      const n = (p + 1) % s.players.length;
      if (n === s.first) s.round++;
      startTurn(s, n);
    } else return false;
    score(s);
    return true;
  }

  /* ---- Bots ---- */
  function routes(s, p) { // cheapest boardwalk plan to each corner
    const T = topo(s), free = v => !s.verts[v] || s.verts[v].p === p;
    const d = T.V.map((_, v) => (s.verts[v]?.p === p || (free(v) && T.V[v].edges.some(e => s.edges[e] === p)) ? 0 : 99));
    const via = {}, q = d.map((x, v) => (x === 0 ? v : -1)).filter(v => v >= 0);
    for (const v of q) if (free(v)) for (const e of T.V[v].edges) {
      if (s.edges[e] !== null) continue;
      const w = T.E[e].a === v ? T.E[e].b : T.E[e].a;
      if (d[w] > d[v] + 1) { d[w] = d[v] + 1; via[w] = d[v] ? via[v] : e; q.push(w); }
    }
    return { d, via };
  }
  function siteValue(s, p, v) {
    const T = topo(s), have = [0, 0, 0, 0];
    s.verts.forEach((x, i) => { if (x?.p === p) T.V[i].hexes.forEach(h => { const t = s.hexes[h]; if (t.num) have[t.type] += COPIES(t.num); }); });
    let val = s.piers.includes(v) ? 1.2 : 0;
    const seen = new Set();
    for (const h of T.V[v].hexes) {
      const t = s.hexes[h];
      if (!t.num) continue;
      val += COPIES(t.num) * (have[t.type] ? 1 : 1.35);
      if (!seen.has(t.type)) val += 0.5;
      seen.add(t.type);
    }
    return val;
  }
  function plan(s, p) { // what the bot is saving up for
    const me = s.players[p], goals = [], R = routes(s, p);
    const lights = lightSpots(s, p).sort((a, b) => pips(s, b) - pips(s, a));
    if (lights.length) goals.push({ m: { t: 'light', v: lights[0] }, cost: COST.light, val: 7 + pips(s, lights[0]) });
    const huts = hutSpots(s, p).sort((a, b) => siteValue(s, p, b) - siteValue(s, p, a));
    if (huts.length) goals.push({ m: { t: 'hut', v: huts[0] }, cost: COST.hut, val: 8 + siteValue(s, p, huts[0]) });
    if (!s.delivered) s.board.forEach((c, i) => { const k = COMMISSIONS[c]; goals.push({ m: { t: 'commission', i }, cost: k.cost, val: 7 * k.pts }); });
    let best = null;
    const open = new Set(hutSpots(s, p, true));
    R.d.forEach((d, v) => {
      if (d < 1 || d > 5) return;
      const bell = s.bells.some(b => b.v === v && b.owner === null);
      const val = bell ? 8.5 / d : open.has(v) ? (4 + siteValue(s, p, v)) / (d + 1) : 0;
      if (val && (!best || val > best.val)) best = { val, e: R.via[v] };
    });
    if (best) goals.push({ m: { t: 'walk', e: best.e }, cost: COST.walk, val: best.val });
    for (const g of goals) { g.miss = missing(me.res, g.cost); g.rank = g.val / (1 + g.miss * 0.9); }
    return goals.sort((a, b) => b.rank - a.rank);
  }
  function wouldAccept(s, p, gain, lose) { // bot p's view of an offer
    const me = s.players[p], from = s.players[s.turn];
    if (!has(me.res, lose) || from.pts >= s.target - 2) return false;
    const goal = plan(s, p)[0];
    if (!goal) return sum(gain) >= sum(lose);
    const after = me.res.map((n, i) => n + gain[i] - lose[i]);
    const a = missing(after, goal.cost), b = missing(me.res, goal.cost);
    return (a < b && sum(gain) >= sum(lose) - 1) || (a === b && sum(gain) > sum(lose));
  }
  function botMove(s) { // choose one move for the current bot
    const p = s.turn, me = s.players[p], T = topo(s), easy = s.level === 'relaxed';
    if (s.phase === 'setupHut') {
      const o = hutSpots(s, p, true).sort((a, b) => siteValue(s, p, b) - siteValue(s, p, a));
      return { t: 'hut', v: easy ? pick(s, o.slice(0, 10)) : o[0] };
    }
    if (s.phase === 'setupWalk') {
      const open = new Set(hutSpots(s, p, true));
      const worth = e => {
        const far = T.E[e].a === s.last ? T.E[e].b : T.E[e].a;
        return Math.max(0, ...T.V[far].adj.map(v => (open.has(v) ? siteValue(s, p, v) : s.bells.some(b => b.v === v) ? 7 : 0)));
      };
      return { t: 'walk', e: walkSpots(s, p).sort((a, b) => worth(b) - worth(a))[0] };
    }
    if (s.phase === 'crab') {
      let best = null;
      s.hexes.forEach((h, i) => {
        if (h.type < 0 || i === s.crab) return;
        let val = rand(s);
        for (const v of T.H[i].verts) if (s.verts[v]) {
          const o = s.verts[v];
          val += COPIES(h.num) * o.lvl * (o.p === p ? -3 : 1 + (easy ? 0 : s.players[o.p].pts / 6));
        }
        if (!best || val > best.val) best = { val, h: i };
      });
      const vs = victims(s, best.h, p).sort((a, b) => s.players[b].pts - s.players[a].pts);
      return { t: 'crab', h: best.h, victim: vs[0] };
    }
    if (easy && rand(s) < 0.3) return { t: 'end' };
    const goals = plan(s, p), goal = goals[0];
    if (!goal) return { t: 'end' };
    if (!goal.miss) return goal.m;
    // Something else is affordable without delaying the main goal
    const side = goals.find(g => !g.miss && g.val >= 2.5 && missing(me.res.map((n, i) => n - g.cost[i]), goal.cost) <= goal.miss);
    if (side) return side.m;
    const spare = me.res.map((n, i) => Math.max(0, n - goal.cost[i]));
    const want = goal.cost.findIndex((n, i) => n > me.res[i]);
    const x = spare.indexOf(Math.max(...spare)), one = i => RES.map((_, j) => +(i === j));
    if (!s.offered && spare[x]) {
      s.offered = true;
      const others = s.players.map((_, i) => i).filter(i => i !== p && s.players[i].pts < s.target - 2);
      const deal = others.find(i => s.players[i].bot && wouldAccept(s, i, one(x), one(want)));
      if (deal !== undefined) return { t: 'swap', with: deal, give: one(x), get: one(want) };
      const human = others.filter(i => !s.players[i].bot && s.players[i].res[want]);
      if (human.length && rand(s) < 0.6) return { t: 'ask', to: pick(s, human), give: one(x), get: one(want) };
    }
    const k = rate(s, p);
    if (spare[x] >= k) return { t: 'harbour', give: one(x).map(n => n * k), get: one(want) };
    return { t: 'end' };
  }
  function botStep(s) {
    const m = botMove(s);
    if (m.t === 'ask') { s.offer = { from: s.turn, to: m.to, give: m.give, get: m.get }; return m; }
    if (!act(s, m) && !act(s, { t: 'end' })) throw Error('bot stuck: ' + JSON.stringify(m));
    return m;
  }

  return { RES, COST, CRAB, COPIES, COMMISSIONS, sum, has, topo, newGame, act, hutSpots, walkSpots, lightSpots, victims, rate, wouldAccept, botStep, list };
})();
if (typeof module !== 'undefined') module.exports = Tidebell;
