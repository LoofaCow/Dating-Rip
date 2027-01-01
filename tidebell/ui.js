{
const G = Tidebell, $ = id => document.getElementById(id), KEY = 'tidebell.v1', Z = 50;
const esc = t => String(t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const NAMES = { timber: 'Timber', stone: 'Stone', kelp: 'Kelp', pearl: 'Pearls' };
/* A theme renames things on screen only; the rules engine never changes. */
const WORDS = { garden: {
  'stilt hut': 'snail house', lighthouse: 'mushroom tower', Lighthouse: 'Mushroom tower', boardwalk: 'stick path', Boardwalk: 'Stick path', 'tide bell': 'bluebell', hut: 'snail house', Hut: 'Snail house',
  tide: 'breeze', Tide: 'Breeze', crab: 'toad', harbour: 'market', Timber: 'Twigs', timber: 'twig', Stone: 'Pebbles', stone: 'pebble', kelp: 'clover', Kelp: 'Clover', Pearls: 'Dew', pearl: 'dewdrop', lagoon: 'puddle', archipelago: 'garden', pier: 'stall', "Ship's log": 'Garden gossip',
  'Smokehouse feast': 'Salad supper', 'Sea wall': 'Rockery', 'New slipway': 'Beetle bridge', 'Wedding strand': 'Moth wedding', 'Raft race': 'Leaf-boat race', 'Tide clock': 'Sundial', 'Net menders': 'Hammock weavers', 'Mosaic steps': 'Pebble mosaic',
  'Festival barge': 'Firefly ball', 'Bath house': 'Ant hotel', 'Diving bell': 'Rain gauge', 'Winter stores': 'Winter larder', 'Glass garden': 'Spider-silk loom', 'Grand jetty': 'Grand treehouse' } };
const PATTERN = { garden: new RegExp(Object.keys(WORDS.garden).sort((a, b) => b.length - a.length).join('|'), 'g') };
const tr = t => { const w = WORDS[prefs.look]; return (w ? t.replace(PATTERN[prefs.look], m => w[m]) : t).replace(/\b([2-9]|\d\d+) (twig|pebble|dewdrop|pearl)\b/g, '$1 $2s'); };
let S, mode = null, undo = [], timer = 0, viewer = 0, crabHex = null, fresh = '', drawnTide = -1, turnId = 0, curtain = false, bellsRung = 0, shownPts = null;
let prefs = { sound: true, speed: 650, seats: [{ name: 'You', kind: 'human' }, { name: 'Marlow', kind: 'bot' }, { name: 'Odette', kind: 'bot' }, { name: 'Finch', kind: 'bot' }], target: 12, level: 'sharp', look: 'garden', light: 'auto', map: 'even', mix: { music: .5, nature: .6, effects: .8 } };

const store = () => { try { localStorage.setItem(KEY, JSON.stringify({ S, prefs })); } catch {} };
const color = p => Art.COLORS[S.players[p].color].c;
const human = p => !S.players[p].bot;
const myTurn = () => human(S.turn) && S.phase !== 'over' && !S.offer && !curtain;
const costs = (c, have) => `<span class="cost">${c.map((n, i) => n ? `<span class="${have && have[i] < n ? 'short' : ''}">${n}${Art.icon(i)}</span>` : '').join('')}</span>`;

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const soundOn = () => Sound.set({ on: prefs.sound, look: prefs.look, night: S ? nightfall() : 0, ...prefs.mix });

/* ---- Cards that fly from the board to whoever earned them ---- */
const seatEl = p => $('players').children[p], cardEl = t => $('hand').children[t];
const centre = e => { const b = e.getBoundingClientRect(); return [b.left + b.width / 2, b.top + b.height / 2]; };
const bump = e => { if (!calm) e?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.13)' }, { transform: 'scale(1)' }], { duration: 230, easing: 'ease-out' }); };
function fly(from, target, html, delay, land) {
  const to = target(); if (!to) return;
  if (calm) { land?.(); return; }
  const [x1, y1] = centre(to), [x0, y0] = from, el = document.createElement('span'), lift = Math.min(110, 40 + Math.hypot(x1 - x0, y1 - y0) * .18);
  el.className = 'fly'; el.innerHTML = html; el.setAttribute('aria-hidden', 'true'); document.body.append(el);
  const at = (x, y, s) => `translate(${x - 20}px, ${y - 20}px) scale(${s})`;
  el.animate([{ transform: at(x0, y0, 0), opacity: 0 }, { transform: at(x0, y0 - 26, 1.15), opacity: 1, offset: .25, easing: 'ease-in-out' },
    { transform: at((x0 + x1) / 2, (y0 + y1) / 2 - lift, 1), opacity: 1, offset: .62, easing: 'ease-in' }, { transform: at(x1, y1, .6), opacity: .9 }], { duration: 850, delay, fill: 'both', easing: 'ease-out' })
    .finished.then(() => { el.remove(); bump(target()); land?.(); }, () => el.remove());
}
function banner(text) {
  const b = $('banner'); b.textContent = text; if (calm) return;
  b.animate([{ opacity: 0, transform: 'translateY(14px) scale(.8)' }, { opacity: 1, transform: 'none', offset: .18, easing: 'cubic-bezier(.3,1.6,.6,1)' }, { opacity: 1, transform: 'none', offset: .72 }, { opacity: 0, transform: 'translateY(-16px)' }], { duration: 1500 });
}

/* ---- Moves ---- */
function move(m) {
  const snap = JSON.stringify(S), who = S.turn, was = S.phase;
  if (!G.act(S, m)) return false;
  fresh = m.t === 'walk' ? 'e' + m.e : m.t === 'hut' || m.t === 'light' ? 'v' + m.v : '';
  after(m, who, was, snap);
  return true;
}
function after(m, who, was, snap) {
  if (m.t === 'end' || was === 'setupWalk') turnId++;
  if (snap && ['walk', 'hut', 'light', 'commission', 'harbour', 'swap'].includes(m.t) && (was === 'main' || was === 'setupHut') && S.turn === who) undo.push(snap); else undo = [];
  mode = null; crabHex = null;
  const bells = S.bells.filter(b => b.owner !== null).length;
  if (S.phase === 'over') Sound.play(human(S.winner) ? 'win' : 'lose');
  else if (m.t === 'end') { if (S.tide === 0) Sound.play('critter'); else if (human(S.turn)) Sound.play('turn'); }
  else Sound.play({ harbour: 'trade', swap: 'trade', commission: 'deliver', crab: 'critter', ask: 'offer' }[m.t] || m.t);
  if (bells > bellsRung) Sound.play('bell');
  bellsRung = bells;
  if (m.t === 'crab' && m.victim !== undefined) { Sound.play('steal'); const v = m.victim; setTimeout(() => fly(centre(seatEl(v)), () => seatEl(who), '<b>?</b>', 0), 30); }
  if (m.t === 'end' && S.phase !== 'over' && human(S.turn)) banner(S.phase === 'crab' ? tr('The crab is out!') : S.players.filter(p => !p.bot).length > 1 ? S.players[S.turn].name : 'Your turn');
  const humans = S.players.filter(p => !p.bot).length;
  if (human(S.turn) && S.turn !== viewer) { if (humans > 1 && S.phase !== 'over') curtain = true; else viewer = S.turn; }
  next();
}
function next() {
  clearTimeout(timer);
  store(); render();
  if (S.phase === 'over') { board?.celebrate([...new Set([color(S.winner), '#ffe27a', '#ffffff', '#ff9fc0', '#8fe0d0'])]); timer = setTimeout(showWin, calm || !board ? 0 : 2200); return; }
  if (curtain) return showCurtain();
  if (S.offer) return showOffer();
  if (!human(S.turn)) timer = setTimeout(function bot() {
    if (dlg.open) { timer = setTimeout(bot, 200); return; } // never change the game under an open menu
    const who = S.turn, was = S.phase, m = G.botStep(S);
    fresh = m.t === 'walk' ? 'e' + m.e : m.t === 'hut' || m.t === 'light' ? 'v' + m.v : '';
    after(m, who, was, null);
  }, prefs.speed);
}

/* ---- Drawing ---- */
function render() {
  const had = document.activeElement, back = had?.id && $('actions').contains(had) ? '#' + had.id : had?.dataset?.mode ? `[data-mode=${had.dataset.mode}]` : null;
  const me = S.players[viewer], mine = myTurn() && S.turn === viewer, main = mine && S.phase === 'main';
  const chip = n => n === 0 ? Art.crabIcon : n;
  $('tides').innerHTML = S.tide === null ? `<span>${tr('Set up your first huts')}</span>` :
    `<span>${tr('Tide')}</span><span class="tide now ${drawnTide !== turnId ? 'pop' : ''}">${chip(S.tide)}</span><span>Coming</span>${S.next.map(n => `<span class="tide">${chip(n)}</span>`).join('')}`;
  $('players').style.setProperty('--n', S.players.length);
  $('players').innerHTML = S.players.map((p, i) => {
    const n = G.sum(p.res);
    return `<div class="pl ${i === S.turn ? 'on' : ''}" style="--c:${color(i)}"><i></i><b>${esc(p.name)}</b><span class="big">${p.pts}<small> / ${S.target}</small></span><small>${n} card${n === 1 ? '' : 's'}</small><em><u style="width:${Math.min(100, p.pts / S.target * 100)}%"></u></em></div>`;
  }).join('');
  if (shownPts && shownPts.length === S.players.length) S.players.forEach((p, i) => { if (p.pts > shownPts[i]) { const e = seatEl(i); bump(e); if (!calm) { const f = document.createElement('span'); f.className = 'plus'; f.textContent = '+' + (p.pts - shownPts[i]); document.body.append(f); const [x, y] = centre(e.querySelector('.big')); f.style.left = x + 'px'; f.style.top = y + 'px'; f.animate([{ opacity: 0, transform: 'translate(-50%,0) scale(.5)' }, { opacity: 1, transform: 'translate(-50%,-22px) scale(1.2)', offset: .3 }, { opacity: 0, transform: 'translate(-50%,-48px)' }], { duration: 1300, easing: 'ease-out' }).finished.then(() => f.remove(), () => f.remove()); } } });
  shownPts = S.players.map(p => p.pts);
  $('status').textContent = status();
  $('log').previousElementSibling.textContent = tr("Ship's log");
  $('commissions').innerHTML = S.board.map((c, i) => {
    const k = G.COMMISSIONS[c], ok = main && !S.delivered && G.has(me.res, k.cost);
    return `<button class="com" data-com="${i}" ${ok ? '' : 'disabled'}><b>${tr(k.name)}<span class="big">+${k.pts}</span></b>${costs(k.cost, me.res)}</button>`;
  }).join('');
  $('log').innerHTML = S.log.slice(-40).reverse().map(l => `<li><b>${esc(S.players[l.p].name)}</b> ${esc(tr(S.players[l.p].name === 'You' ? l.t.replace(/^(\w+)s\b/, '$1').replace(' and takes ', ' and take ') : l.t))}</li>`).join('');
  $('hand').innerHTML = G.RES.map((r, i) => `<div class="card ${curtain || me.res[i] ? '' : 'zero'}" style="background:${Art.CARD[i]}">${Art.icon(i)}<span class="big">${curtain ? '?' : me.res[i]}</span>${tr(NAMES[r])}</div>`).join('');
  const can = { walk: G.walkSpots, hut: G.hutSpots, light: G.lightSpots };
  $('actions').innerHTML = [['walk', 'Boardwalk'], ['hut', 'Hut'], ['light', 'Lighthouse']].map(([k, n]) =>
    `<button data-mode="${k}" class="${mode === k ? 'sel' : ''}" ${main && G.has(me.res, G.COST[k]) && can[k](S, viewer).length ? '' : 'disabled'}>${tr(n)}${costs(G.COST[k], main ? me.res : null)}</button>`).join('') +
    `<button id="b-trade" ${main && G.sum(me.res) ? '' : 'disabled'}>Trade</button><button id="b-undo" ${undo.length && mine ? '' : 'disabled'}>Undo</button><button id="b-end" class="go" ${main ? '' : 'disabled'}>End turn</button>`;
  const vs = crabHex === null ? [] : G.victims(S, crabHex, S.turn);
  $('picker').innerHTML = vs.map(v => `<button data-victim="${v}">Take a card from ${esc(S.players[v].name)}</button>`).join('');
  if (board) draw3D(mine); else drawBoard(mine);
  if (back) document.querySelector(back)?.focus({ preventScroll: true }); // redrawing must not lose the keyboard's place
  Sound.set({ night: nightfall(), look: prefs.look });
}
function status() {
  const n = S.players[S.turn].name, you = human(S.turn) && S.players.filter(p => !p.bot).length === 1;
  if (S.phase === 'over') return `${S.players[S.winner].name} won with ${S.players[S.winner].pts} points`;
  if (!human(S.turn)) { const l = S.log[S.log.length - 1]; return S.phase.startsWith('setup') ? `${n} is settling in` : l?.p === S.turn && !l.t.startsWith('harvests') ? `${n} ${tr(l.t)}` : `${n} is thinking`; }
  const w = you ? '' : n + ': ';
  if (S.phase === 'setupHut') return w + tr((S.order.length > S.players.length ? 'Place your first hut' : 'Place your second hut. Its tiles give your starting cards'));
  if (S.phase === 'setupWalk') return w + tr('Lay a boardwalk from that hut');
  if (S.phase === 'crab') return w + tr((crabHex === null ? 'The crab is out! Send it to block a tile' : 'Who loses a card?'));
  if (mode) return w + tr({ walk: 'Pick where the boardwalk goes', hut: 'Pick a corner for your hut', light: 'Pick a hut to upgrade' }[mode]);
  return w + 'Your turn. Build, trade, deliver or end turn';
}
/* The 3D board asks for legal spots as data and hands back the one chosen. */
let board = null;
try { board = Board3D.create($('stage'), { reduced: matchMedia('(prefers-reduced-motion: reduce)').matches, onPick: s => choose(s), onHover: s => { $('status').textContent = tr(s.label); } }); window.tidebell = { board }; }
catch (e) { console.warn('No WebGL, using the flat board', e); $('stage').hidden = $('view').hidden = true; $('board').removeAttribute('hidden'); }
function choose({ k, id }) {
  if (!myTurn()) return;
  if (k === 'e') return move({ t: 'walk', e: id });
  if (k === 'v') return move({ t: mode === 'light' ? 'light' : 'hut', v: id });
  const vs = G.victims(S, id, S.turn);
  if (vs.length > 1) { crabHex = id; render(); } else move({ t: 'crab', h: id, victim: vs[0] });
}
// Auto light follows the race: morning at the start, night once someone is close to winning
function nightfall() {
  if (prefs.light !== 'auto') return { day: 0, sunset: .5, night: 1 }[prefs.light];
  const p = Math.max(...S.players.map(x => x.pts)) / S.target;
  return Math.min(1, Math.max(0, (p - .25) / .55));
}
function applyLook() { if (!board) prefs.look = 'beach'; Art.setLook(prefs.look); document.body.className = prefs.look; }
function showLook() {
  const card = (k, v, name, text) => `<button data-set="${k}" data-val="${v}" aria-pressed="${prefs[k] === v}">${name}<small>${text}</small></button>`;
  open(`<h2>Theme</h2><div class="looks">${card('look', 'garden', 'Tiny garden', 'Snail houses, mushrooms and one fat toad')}${card('look', 'beach', 'Tide islands', 'Stilt huts, lighthouses and a crab')}</div>
    <h3>Light</h3><div class="looks">${card('light', 'auto', 'Follow the game', 'Day fades to night as someone nears the win')}${card('light', 'day', 'Day', 'Bright sun')}${card('light', 'sunset', 'Sunset', 'Long golden light')}${card('light', 'night', 'Night', 'Moonlight and glowing things')}</div><div class="row"><button class="go" id="d-ok">Done</button></div>`);
  dlg.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { prefs[b.dataset.set] = b.dataset.val; applyLook(); soundOn(); store(); render(); showLook(); });
  on('d-ok', () => dlg.close());
}
function draw3D(mine) {
  const T = G.topo(S), kind = !mine ? null : S.phase === 'setupHut' ? 'hut' : S.phase === 'setupWalk' ? 'walk' : S.phase === 'main' ? mode : S.phase === 'crab' && crabHex === null ? 'crab' : null;
  const near = v => T.V[v].hexes.map(h => S.hexes[h]).filter(h => h.num).map(h => `${G.RES[h.type]} ${h.num}`).join(', ') || 'the lagoon';
  const list = kind === 'walk' ? G.walkSpots(S, S.turn).map(id => ({ k: 'e', id, label: `Boardwalk between ${near(T.E[id].a)} and ${near(T.E[id].b)}` }))
    : kind === 'hut' || kind === 'light' ? (kind === 'hut' ? G.hutSpots(S, S.turn, S.phase === 'setupHut') : G.lightSpots(S, S.turn)).map(id => ({ k: 'v', id, label: `Corner by ${near(id)}` }))
    : kind === 'crab' ? S.hexes.flatMap((h, id) => (h.type >= 0 && id !== S.crab ? [{ k: 'h', id, label: `Send the crab to ${G.RES[h.type]} ${h.num}` }] : [])) : [];
  const newTide = S.tide !== null && drawnTide !== turnId;
  board.sync(S, { list, kind, fresh, newTide, color, look: prefs.look, night: nightfall() });
  if (newTide) {
    const o = $('stage').getBoundingClientRect(); let n = 0;
    for (const g of S.harvest || []) for (let c = 0; c < g.n; c++) {
      const [x, y] = board.vertexOnScreen(g.v), p = S.verts[g.v].p, mineToo = p === viewer && !curtain;
      fly([o.left + x, o.top + y], () => (mineToo ? cardEl(g.type) : seatEl(p)), Art.icon(g.type), 150 + n++ * 75, () => { if (mineToo) Sound.play('collect', g.type); });
    }
    drawnTide = turnId;
  }
  fresh = '';
}
on2('b-home', () => board?.reset()); on2('b-top', () => board?.top()); on2('b-look', () => showLook());
function on2(id, f) { $(id).onclick = f; }
function drawBoard(mine) {
  const T = G.topo(S), P = o => [o.x * Z, o.y * Z];
  const xs = T.V.map(v => v.x * Z), ys = T.V.map(v => v.y * Z), pad = 48;
  const x0 = Math.min(...xs) - pad, y0 = Math.min(...ys) - pad;
  $('board').setAttribute('viewBox', `${x0} ${y0} ${Math.max(...xs) + pad - x0} ${Math.max(...ys) + pad - y0}`);
  let o = T.H.map(h => `<polygon points="${Art.pts(h.x * Z, h.y * Z, 68)}" fill="#1c95a6"/>`).join('') +
    T.H.map(h => `<polygon points="${Art.pts(h.x * Z, h.y * Z, 58)}" fill="#46b9bd"/>`).join('');
  for (const v of S.piers) { // piers point away from land
    const V = T.V[v]; let dx = 0, dy = 0;
    for (const h of V.hexes) { dx += V.x - T.H[h].x; dy += V.y - T.H[h].y; }
    const l = Math.hypot(dx, dy) || 1;
    o += Art.pier(V.x * Z, V.y * Z, dx / l, dy / l);
  }
  o += S.hexes.map((h, i) => Art.tile(h, ...P(T.H[i]), h.num ? G.COPIES(h.num) : 0)).join('');
  const newTide = S.tide !== null && drawnTide !== turnId;
  if (S.tide) S.hexes.forEach((h, i) => { if (h.num === S.tide && i !== S.crab) o += `<polygon class="glow" points="${Art.pts(...P(T.H[i]), 45)}" ${newTide ? '' : 'style="animation:none;opacity:.35"'}/>`; });
  S.edges.forEach((p, e) => {
    if (p === null) return;
    const [x1, y1] = P(T.V[T.E[e].a]), [x2, y2] = P(T.V[T.E[e].b]), k = .14, L = `x1="${x1 + (x2 - x1) * k}" y1="${y1 + (y2 - y1) * k}" x2="${x2 - (x2 - x1) * k}" y2="${y2 - (y2 - y1) * k}"`;
    o += `<g class="${fresh === 'e' + e ? 'new' : ''}"><line ${L} stroke="${Art.INK}" stroke-width="13" stroke-linecap="round"/><line ${L} stroke="${color(p)}" stroke-width="8.500" stroke-linecap="round"/><line ${L} stroke="${Art.INK}" stroke-opacity=".35" stroke-width="8.500" stroke-dasharray="1.500 5"/></g>`;
  });
  for (const b of S.bells) o += Art.at(...P(T.V[b.v]), .85, Art.bell(b.owner === null ? '' : color(b.owner)));
  { const [x, y] = P(T.H[S.crab]); o += Art.at(x, y + (S.hexes[S.crab].type < 0 ? 0 : 27), .85, Art.crab); }
  S.verts.map((x, v) => ({ x, v })).filter(o => o.x).sort((a, b) => T.V[a.v].y - T.V[b.v].y).forEach(({ x, v }) => {
    o += Art.at(...P(T.V[v]), .82, x.lvl === 2 ? Art.light(color(x.p)) : Art.hut(color(x.p)), fresh === 'v' + v ? 'new' : '');
  });
  if (newTide) {
    (S.harvest || []).forEach((g, i) => { const [x, y] = P(T.V[g.v]); o += Art.at(x - 14, y - 44, 1, `<circle cx="16" cy="16" r="19" fill="#fffdf6" stroke="${Art.INK}" stroke-width="2"/>${Art.icons[g.type]}`, 'gain'); });
    drawnTide = turnId;
  }
  if (mine) {
    const hit = (attr, label, body) => `<g class="spot" tabindex="0" role="button" ${attr} aria-label="${label}">${body}</g>`;
    const kind = S.phase === 'setupHut' ? 'hut' : S.phase === 'setupWalk' ? 'walk' : S.phase === 'main' ? mode : null;
    if (kind === 'walk') for (const e of G.walkSpots(S, S.turn)) {
      const [x1, y1] = P(T.V[T.E[e].a]), [x2, y2] = P(T.V[T.E[e].b]), k = .25, L = `x1="${x1 + (x2 - x1) * k}" y1="${y1 + (y2 - y1) * k}" x2="${x2 - (x2 - x1) * k}" y2="${y2 - (y2 - y1) * k}"`;
      o += hit(`data-e="${e}"`, 'Boardwalk spot', `<line ${L} stroke="transparent" stroke-width="32"/><line ${L} stroke="${Art.INK}" stroke-width="13" stroke-linecap="round"/><line class="m" ${L}/>`);
    } else if (kind) for (const v of kind === 'hut' ? G.hutSpots(S, S.turn, S.phase === 'setupHut') : G.lightSpots(S, S.turn)) {
      const [x, y] = P(T.V[v]), near = T.V[v].hexes.map(h => S.hexes[h]).filter(h => h.num).map(h => `${G.RES[h.type]} ${h.num}`).join(', ');
      o += hit(`data-v="${v}"`, `Corner by ${near || 'the lagoon'}`, `<circle cx="${x}" cy="${y}" r="22" fill="transparent"/><circle class="m" cx="${x}" cy="${y}" r="${kind === 'light' ? 19 : 10}" ${kind === 'light' ? 'fill-opacity=".35"' : ''}/>`);
    }
    if (S.phase === 'crab' && crabHex === null) S.hexes.forEach((h, i) => { if (h.type >= 0 && i !== S.crab) o += `<polygon class="hexspot" tabindex="0" role="button" aria-label="Send crab to ${G.RES[h.type]} ${h.num}" data-h="${i}" points="${Art.pts(...P(T.H[i]), 45)}"/>`; });
  }
  $('board').innerHTML = o;
  fresh = '';
}

/* ---- Dialogs ---- */
const dlg = $('dlg');
let locked = false;
function open(html, lock) { locked = !!lock; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }
dlg.addEventListener('cancel', e => { if (locked) e.preventDefault(); });
dlg.addEventListener('close', () => { if (S.offer || curtain) next(); });
const on = (id, f) => { $(id).onclick = f; };

function showCurtain() {
  open(`<h2>Pass to ${esc(S.players[S.turn].name)}</h2><p>Hands stay hidden until you tap.</p><div class="row"><button class="go" id="d-ok">I'm ${esc(S.players[S.turn].name)}</button></div>`, true);
  on('d-ok', () => { curtain = false; viewer = S.turn; dlg.close(); next(); });
}
function showOffer() {
  const o = S.offer, f = S.players[o.from], t = S.players[o.to];
  open(`<h2>${esc(f.name)} wants to trade</h2><p>${S.players.filter(p => !p.bot).length > 1 ? esc(t.name) + ', you' : 'You'} get ${tr(G.list(o.give))} and give ${tr(G.list(o.get))}. You hold ${tr(G.list(t.res))}.</p><div class="row"><button class="go" id="d-yes">Accept</button><button id="d-no">No thanks</button></div>`, true);
  const say = yes => { const who = S.turn; G.act(S, { t: 'answer', yes }); dlg.close(); after({ t: 'ask' }, who, 'main', null); };
  on('d-yes', () => say(true)); on('d-no', () => say(false));
}
function showWin() {
  const rows = S.players.map((p, i) => ({ p, i })).sort((a, b) => b.p.pts - a.p.pts);
  open(`<h2>${S.players[S.winner].name === 'You' ? 'You win!' : esc(S.players[S.winner].name) + ' wins'}</h2>${rows.map(({ p, i }) => {
    const parts = [[S.verts.filter(v => v?.p === i && v.lvl === 1).length, 1, 'hut'], [S.verts.filter(v => v?.p === i && v.lvl === 2).length, 2, 'lighthouse'], [S.bells.filter(b => b.owner === i).length, 1, 'tide bell']];
    return `<div class="rank" style="--c:${color(i)}"><b class="big">${p.pts}</b><div><b>${esc(p.name)}</b><em><u style="width:${Math.min(100, p.pts / S.target * 100)}%"></u></em><small>${parts.map(([n, , w]) => `${n} ${tr(w)}${n === 1 ? '' : 's'}`).join(', ')}, ${p.done} from commissions</small></div></div>`; }).join('')}<div class="row"><button class="go" id="d-again">Play again</button><button id="d-look">Look at the board</button></div>`);
  on('d-again', () => { dlg.close(); begin(); }); on('d-look', () => dlg.close());
}
function showTrade() {
  const give = [0, 0, 0, 0], get = [0, 0, 0, 0], me = S.players[S.turn], k = G.rate(S, S.turn);
  const draw = () => {
    const step = (a, side, i, max) => `<div class="step"><button data-s="${side},${i},-1" aria-label="Less" ${a[i] ? '' : 'disabled'}>−</button><span class="big">${a[i]}</span><button data-s="${side},${i},1" aria-label="More" ${a[i] < max ? '' : 'disabled'}>+</button></div>`;
    const okH = G.act(JSON.parse(JSON.stringify(S)), { t: 'harbour', give, get }), full = G.sum(give) && G.sum(get);
    const who = S.players.map((p, i) => {
      if (i === S.turn) return '';
      const yes = full && (p.bot ? G.wouldAccept(S, i, give, get) : G.has(p.res, get));
      const txt = !full ? esc(p.name) : p.bot ? (yes ? `${esc(p.name)} says yes` : `${esc(p.name)} says no`) : `${esc(p.name)} agrees`;
      return `<button data-with="${i}" class="${yes ? 'go' : ''}" ${yes ? '' : 'disabled'}>${txt}</button>`;
    }).join('');
    open(`<h2>Trade</h2><div class="tr"><b></b><b style="text-align:center">You give</b><b style="text-align:center">You get</b></div>${G.RES.map((r, i) => `<div class="tr"><span>${Art.icon(i)}${tr(NAMES[r])} (${me.res[i]})</span>${step(give, 0, i, get[i] ? 0 : me.res[i])}${step(get, 1, i, give[i] ? 0 : 9)}</div>`).join('')}
      <h3>${tr('With the harbour')}, ${k} matching cards for 1</h3><div class="row"><button id="d-harbour" class="${okH ? 'go' : ''}" ${okH ? '' : 'disabled'}>${tr('Swap at the harbour')}</button></div>
      <h3>With a player</h3><div class="row">${who}</div><div class="row"><button id="d-close">Close</button></div>`);
    dlg.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { const [a, i, n] = b.dataset.s.split(',').map(Number); (a ? get : give)[i] += n; draw(); dlg.querySelector(`[data-s="${b.dataset.s}"]`)?.focus(); });
    dlg.querySelectorAll('[data-with]').forEach(b => b.onclick = () => { dlg.close(); move({ t: 'swap', with: +b.dataset.with, give, get }); });
    on('d-harbour', () => { dlg.close(); move({ t: 'harbour', give, get }); });
    on('d-close', () => dlg.close());
  };
  draw();
}
function showRules() {
  open(tr(`<h2>How to play</h2><p>First to ${S.target} points wins. Everyone starts with two huts and two boardwalks.</p>
  <h3>The tide</h3><p>Each turn the tide calls one number, and every hut touching that number harvests a card. Lighthouses harvest two. You can always see the next three tides, so plan for them.</p>
  <p>Numbers come from a bag of 20 tokens that empties before it refills: 1 to 3 appear once, 4 to 6 twice, 7 to 9 three times. The dots on a tile show how often it comes up, so nobody gets starved by bad dice.</p>
  <h3>Building</h3><p>Boardwalk ${costs(G.COST.walk)}</p><p>Hut, 1 point ${costs(G.COST.hut)}</p><p>Lighthouse, replaces a hut, 2 points ${costs(G.COST.light)}</p><p>Huts must connect to your boardwalk and sit at least two edges from any other hut.</p>
  <h3>Other points</h3><p>Be the first to reach a tide bell with a boardwalk: 1 point. Deliver a commission, one per turn: 1 or 2 points.</p>
  <h3>The crab</h3><p>When the tide calls the crab, you send it to a tile. That tile stops producing, and you take a random card from someone next to it. Nobody ever discards their hand.</p>
  <h3>Trading</h3><p>Swap 3 matching cards for 1 at the harbour, or 2 for 1 if you have a hut on a 2:1 pier. Or trade with players on your turn.</p>
  ${board ? '<h3>Looking around</h3><p>Drag to turn the board, scroll or pinch to zoom, right-drag or use two fingers to slide.</p>' : ''}
  <h3>Keyboard</h3><p>1, 2 and 3 build, T trades, U undoes, E ends your turn, M mutes.</p>
  <div class="row"><button class="go" id="d-ok">Got it</button></div>`));
  on('d-ok', () => dlg.close());
}
function showNew() {
  const opt = (v, list) => list.map(([a, b]) => `<option value="${a}" ${String(a) === String(v) ? 'selected' : ''}>${b}</option>`).join('');
  open(`<h2>New game</h2>${prefs.seats.map((p, i) => `<div class="seat" style="--c:${Art.COLORS[i].c}"><i></i><input id="n${i}" maxlength="14" aria-label="Player ${i + 1} name" value="${esc(p.name)}"><select id="k${i}" aria-label="Player ${i + 1} type">${opt(p.kind, [['human', 'Human'], ['bot', 'Bot'], ['off', 'Empty']])}</select></div>`).join('')}
    <div class="row"><label>Map<select id="n-map">${opt(prefs.map, [['even', 'Full hexagon'], ['wild', 'Wild coast']])}</select></label><label>Play to<select id="n-target">${opt(prefs.target, [[9, '9, quick'], [12, '12, standard'], [15, '15, long']])}</select></label><label>Bots<select id="n-level">${opt(prefs.level, [['relaxed', 'Relaxed'], ['sharp', 'Sharp']])}</select></label><label>Bot speed<select id="n-speed">${opt(prefs.speed, [[1100, 'Slow'], [650, 'Normal'], [200, 'Fast']])}</select></label></div>
    <p>Two or more humans share this device and pass it round.</p><p id="n-err" class="short"></p><div class="row"><button class="go" id="d-go">Start game</button><button id="d-close">Cancel</button></div>`);
  on('d-close', () => dlg.close());
  on('d-go', () => {
    const seats = prefs.seats.map((p, i) => ({ name: $('n' + i).value.trim() || 'Player ' + (i + 1), kind: $('k' + i).value }));
    const live = seats.filter(p => p.kind !== 'off');
    if (live.length < 2 || !live.some(p => p.kind === 'human')) { $('n-err').textContent = 'You need at least two players, one of them human.'; return; }
    Object.assign(prefs, { seats, target: +$('n-target').value, level: $('n-level').value, speed: +$('n-speed').value, map: $('n-map').value });
    dlg.close(); begin();
  });
}

/* ---- Input ---- */
$('board').addEventListener('click', e => {
  const t = e.target.closest('[data-e],[data-v],[data-h]');
  if (!t || !myTurn()) return;
  const k = ['e', 'v', 'h'].find(k => k in t.dataset);
  choose({ k, id: +t.dataset[k] });
});
$('board').addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); } });
$('picker').onclick = e => { const b = e.target.closest('[data-victim]'); if (b) move({ t: 'crab', h: crabHex, victim: +b.dataset.victim }); };
$('commissions').onclick = e => { const b = e.target.closest('[data-com]'); if (b && myTurn()) move({ t: 'commission', i: +b.dataset.com }); };
$('actions').onclick = e => {
  const b = e.target.closest('button');
  if (!b || !myTurn()) return;
  if (b.dataset.mode) { Sound.play('tap'); mode = mode === b.dataset.mode ? null : b.dataset.mode; render(); }
  else if (b.id === 'b-trade') showTrade();
  else if (b.id === 'b-undo') { Sound.play('undo'); S = JSON.parse(undo.pop()); mode = null; bellsRung = S.bells.filter(b => b.owner !== null).length; next(); }
  else if (b.id === 'b-end') move({ t: 'end' });
};
addEventListener('keydown', e => { if (e.key === 'Escape' && !dlg.open && mode) { mode = null; render(); } });
on('b-rules', showRules); on('b-new', showNew);
const soundLabel = () => { $('b-sound').textContent = prefs.sound ? 'Sound' : 'Muted'; soundOn(); };
function mute() { prefs.sound = !prefs.sound; soundLabel(); store(); }
function showSound() {
  const row = (k, name) => `<label class="mix" for="s-${k}"><span>${name}</span><input type="range" id="s-${k}" min="0" max="1" step="0.05" value="${prefs.mix[k]}"></label>`;
  open(`<h2>Sound</h2>${row('music', 'Music')}${row('nature', 'Nature')}${row('effects', 'Effects')}<div class="row"><button class="go" id="d-ok">Done</button><button id="d-mute" aria-pressed="${!prefs.sound}">${prefs.sound ? 'Mute all' : 'Unmute'}</button></div>`);
  for (const k of ['music', 'nature', 'effects']) { $('s-' + k).oninput = e => { prefs.mix[k] = +e.target.value; soundOn(); }; $('s-' + k).onchange = () => { store(); if (k === 'effects') Sound.play('hut'); }; }
  on('d-ok', () => dlg.close()); on('d-mute', () => { mute(); showSound(); });
}
on('b-sound', showSound);
document.addEventListener('click', e => { if (e.target.closest('header button, dialog button, #view button')) Sound.play('tap'); });
// Shortcuts: 1-3 build, T trade, U undo, E end turn, M mute
addEventListener('keydown', e => {
  if (dlg.open || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const k = e.key.toLowerCase(), q = { 1: '[data-mode=walk]', 2: '[data-mode=hut]', 3: '[data-mode=light]', t: '#b-trade', u: '#b-undo', e: '#b-end' }[k];
  if (k === 'm') mute(); else if (q) { const b = document.querySelector(q); if (b && !b.disabled) { b.click(); if (/[123]/.test(k)) board?.el.focus({ preventScroll: true }); } }
});

function begin() {
  const seats = prefs.seats.map((p, i) => ({ name: p.name, bot: p.kind === 'bot', color: i, off: p.kind === 'off' })).filter(p => !p.off);
  S = G.newGame({ seats, target: prefs.target, level: prefs.level, map: prefs.map });
  viewer = Math.max(0, S.players.findIndex(p => !p.bot));
  undo = []; mode = null; crabHex = null; curtain = false; drawnTide = -1; turnId++; bellsRung = 0; shownPts = null;
  if (S.players.filter(p => !p.bot).length > 1 && human(S.turn)) viewer = S.turn;
  next();
}
function start(d) {
  if (!d?.S) { try { d = JSON.parse(localStorage.getItem(KEY)); } catch {} }
  if (d?.prefs) Object.assign(prefs, d.prefs, { mix: { ...prefs.mix, ...d.prefs.mix } });
  soundLabel(); applyLook();
  if (d?.S?.v !== 1) return begin();
  S = d.S; bellsRung = S.bells.filter(b => b.owner !== null).length;
  viewer = Math.max(0, S.players.findIndex(p => !p.bot));
  if (S.players.filter(p => !p.bot).length > 1 && human(S.turn) && S.phase !== 'over') curtain = true;
  next();
}
const hot = window.claude?.hot;
hot?.snapshot?.(() => ({ S, prefs }));
hot?.ready ? hot.ready(start) : start(hot?.data ?? {});
}
