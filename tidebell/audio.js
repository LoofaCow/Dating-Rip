// All Tidebell audio is synthesised here: effects, nature ambience and a soft tune
// that is made up as it plays. There are no recordings.
const Sound = (() => {
  let ac = null, bus = {}, wet, noiseBuf, look = 'garden', night = 0, on = true, next = 0, beat = 0, walk = 4, beds = {}, lastBird = 0;
  const vol = { music: .5, nature: .6, effects: .8 };
  const hz = n => 440 * 2 ** ((n - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];

  function init() {
    if (ac) { if (ac.state === 'suspended' && !document.hidden) ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ac = new AC();
    const out = ac.createDynamicsCompressor(); out.threshold.value = -16; out.ratio.value = 4; out.connect(ac.destination);
    bus.master = ac.createGain(); bus.master.connect(out);
    for (const k in vol) { bus[k] = ac.createGain(); bus[k].connect(bus.master); }
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const room = ac.createBuffer(2, ac.sampleRate * 2.2, ac.sampleRate); // a small open-air echo
    for (let c = 0; c < 2; c++) { const r = room.getChannelData(c); for (let i = 0; i < r.length; i++) r[i] = (Math.random() * 2 - 1) * (1 - i / r.length) ** 3.2; }
    wet = ac.createConvolver(); wet.buffer = room; const g = ac.createGain(); g.gain.value = .32; wet.connect(g).connect(bus.master);
    for (const [k, f, rate, depth] of [['beach', 620, .085, .5], ['garden', 420, .05, .35]]) { // surf and breeze
      const s = ac.createBufferSource(), lp = ac.createBiquadFilter(), sw = ac.createGain(), lfo = ac.createOscillator(), ld = ac.createGain(), gate = ac.createGain();
      s.buffer = noiseBuf; s.loop = true; lp.type = 'lowpass'; lp.frequency.value = f; sw.gain.value = .55; lfo.frequency.value = rate; ld.gain.value = depth; gate.gain.value = 0;
      lfo.connect(ld).connect(sw.gain); s.connect(lp).connect(sw).connect(gate).connect(bus.nature); s.start(); lfo.start(); beds[k] = gate;
    }
    levels(); next = ac.currentTime + 1.2; setInterval(tick, 120);
  }
  function levels() {
    if (!ac) return;
    const t = ac.currentTime;
    bus.master.gain.setTargetAtTime(on ? .9 : 0, t, .06);
    for (const k in vol) bus[k].gain.setTargetAtTime(vol[k] ** 1.5 * (k === 'music' ? 1.7 : 1), t, .06);
    beds.beach.gain.setTargetAtTime(look === 'beach' ? 1.3 : 0, t, .8); beds.garden.gain.setTargetAtTime(look === 'garden' ? .7 : 0, t, .8);
  }
  function tone(f, { t = 0, d = .4, v = .2, type = 'sine', a = .004, to = 0, out = 'effects', echo = .5, at = ac.currentTime + t, cut = 0 } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(f, at); if (to) o.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d);
    let n = o; if (cut) { const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = cut; n = o.connect(lp); }
    n.connect(g); g.connect(bus[out]);
    if (echo) { const s = ac.createGain(); s.gain.value = echo * vol[out] ** 1.5; g.connect(s); s.connect(wet); }
    o.start(at); o.stop(at + a + d + .05);
  }
  function hiss(f, { t = 0, d = .1, v = .3, q = 1, to = 0, type = 'bandpass', a = .002 } = {}) {
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), at = ac.currentTime + t;
    s.buffer = noiseBuf; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, at); if (to) b.frequency.exponentialRampToValueAtTime(to, at + d);
    g.gain.setValueAtTime(.0001, at); g.gain.linearRampToValueAtTime(v, at + a); g.gain.exponentialRampToValueAtTime(.0001, at + a + d);
    s.connect(b).connect(g).connect(bus.effects); s.start(at, Math.random() * 2); s.stop(at + a + d + .05);
  }
  // A thumb-piano note: the main voice of both the effects and the tune
  const pluck = (n, o = {}) => { const v = o.v ?? .2; tone(hz(n), { d: .9, ...o, v }); tone(hz(n) * 3.01, { d: .12, ...o, v: v * .3, ...(o.d ? { d: o.d * .2 } : {}) }); tone(hz(n) * 6.2, { d: .05, ...o, v: v * .12, ...(o.d ? { d: .05 } : {}) }); };
  const bell = (f, t = 0, v = .16) => [[.5, 2.4, .5], [1, 3, 1], [1.19, 2, .5], [1.5, 1.6, .35], [2, 1.5, .5], [2.74, .9, .3], [3.76, .5, .2]].forEach(([k, d, a]) => tone(f * k, { t, d, v: v * a, echo: .8 }));
  const knock = (f, t, v = .5) => { hiss(f * 3, { t, d: .045, v, q: 2.5 }); tone(f, { t, d: .1, v: v * .5, type: 'triangle', to: f * .7, echo: .3 }); };

  const FX = {
    tap() { knock(520, 0, .12); },
    walk() { [0, .07, .15].forEach((t, i) => knock(300 + i * 60, .24 + t, .4)); },
    hut() { tone(150, { t: .27, d: .22, v: .5, to: 60, echo: .2 }); knock(240, .27, .5); pluck(67, { t: .34 }); pluck(74, { t: .44 }); },
    light() { tone(130, { t: .27, d: .3, v: .55, to: 48, echo: .2 }); hiss(500, { t: .27, d: .2, v: .25 }); [62, 69, 74, 78, 81].forEach((n, i) => pluck(n, { t: .36 + i * .08, v: .17 })); },
    bell() { bell(587, .3); bell(880, .55, .08); },
    collect(type) { pluck([69, 71, 74, 78][type], { v: .11, d: .45 }); },
    deliver() { hiss(2500, { d: .25, v: .09, to: 6000 }); [66, 69, 74, 81].forEach((n, i) => pluck(n, { t: .05 + i * .06, v: .17, d: 1.2 })); },
    trade() { hiss(1400, { d: .13, v: .12, to: 2600 }); pluck(69, { t: .04, v: .15 }); pluck(76, { t: .14, v: .15 }); },
    undo() { tone(520, { d: .16, v: .14, to: 250, type: 'triangle' }); hiss(1800, { d: .14, v: .07, to: 600 }); },
    turn() { pluck(69, { v: .2 }); pluck(74, { t: .12, v: .22, d: 1.3 }); },
    offer() { knock(420, 0, .35); knock(420, .14, .35); pluck(71, { t: .26, v: .14 }); },
    steal() { hiss(3200, { d: .22, v: .16, to: 700 }); tone(330, { t: .1, d: .22, v: .13, to: 196, type: 'triangle' }); },
    critter() {
      if (look === 'garden') for (const t of [0, .3]) for (let i = 0; i < 7; i++) tone(135 + i * 6, { t: t + i * .027, d: .035, v: .2, type: 'sawtooth', cut: 800, echo: .4 }); // ribbit
      else [0, .07, .2, .27].forEach((t, i) => knock(700 + (i % 2) * 260, t, .28)); // claws
    },
    win() { [62, 66, 69, 74, 78, 81, 86].forEach((n, i) => pluck(n, { t: i * .11, v: .2, d: 1.6 })); [62, 69, 78].forEach(n => tone(hz(n), { t: .8, d: 2.6, a: .15, v: .09, type: 'triangle' })); bell(587, .85); bell(880, 1.3, .12); bell(1175, 1.75, .09); },
    lose() { [74, 71, 69, 66, 62].forEach((n, i) => pluck(n, { t: i * .17, v: .16, d: 1.4 })); },
  };

  // The tune: slow chords with a melody that wanders up and down a five-note scale.
  const DAY = [[50, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 66], [45, 57, 61, 64], [50, 57, 64, 66], [42, 57, 61, 66], [43, 55, 62, 69], [45, 55, 62, 64]];
  const DARK = [[47, 54, 62, 66], [43, 55, 62, 66], [50, 57, 61, 66], [45, 57, 62, 64], [47, 59, 62, 69], [40, 55, 59, 66], [43, 55, 62, 64], [42, 54, 61, 64]];
  const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
  function tick() {
    if (ac.state !== 'running' || !on) return;
    const t = ac.currentTime; if (next < t) next = t + .05;
    while (next < t + .35) {
      const step = beat % 8, bar = Math.floor(beat / 8), ch = (night > .6 ? DARK : DAY)[bar % 8], phrase = bar % 16;
      if (vol.music > 0 && phrase < 14) { // two bars of rest each time round
        if (step === 0) { ch.forEach((n, i) => tone(hz(n), { at: next, d: 3.6, a: .9, v: i ? .022 : .05, type: 'triangle', cut: 900, out: 'music' })); pluck(ch[0], { at: next, v: .12, d: 1.8, out: 'music' }); }
        if (step === 4) pluck(ch[1], { at: next, v: .06, d: 1.2, out: 'music' });
        const chance = [.75, .2, .5, .3, .6, .25, .45, .15][step] * (night > .6 ? .65 : 1);
        if (phrase > 1 && Math.random() < chance) {
          walk = Math.max(0, Math.min(SCALE.length - 1, walk + any([-2, -1, -1, 1, 1, 2])));
          if (step === 0) { const c = ch.map(n => n % 12); while (!c.includes(SCALE[walk] % 12)) walk = (walk + 1) % SCALE.length; }
          pluck(SCALE[walk], { at: next + rnd(0, .012), v: rnd(.07, .12), d: 1.5, out: 'music', echo: .9 });
        }
      }
      next += .42; beat++;
    }
    if (!vol.nature) return;
    if (look === 'garden' && night < .55 && t > lastBird) { // birdsong
      lastBird = t + rnd(2.5, 8); const f = rnd(2300, 3600), up = Math.random() < .5;
      for (let i = 0, n = any([2, 3, 3, 5]); i < n; i++) tone(f * rnd(.94, 1.08), { t: i * .13, d: .08, v: .05, to: f * (up ? 1.3 : .78), out: 'nature', echo: 1.2 });
    } else if (look === 'garden' && night >= .55 && t > lastBird) { // crickets
      lastBird = t + rnd(.7, 1.5); const f = any([4100, 4350, 4600]);
      for (let i = 0; i < 4; i++) tone(f, { t: i * .055, d: .03, v: .03, out: 'nature', echo: .6 });
    } else if (look === 'beach' && t > lastBird) { // gulls, asleep after dark
      lastBird = t + rnd(8, 18); if (night < .6) for (let i = 0, n = any([2, 3, 4]); i < n; i++) tone(rnd(1150, 1300), { t: i * .3, d: .22, a: .04, v: .05, to: 820, type: 'triangle', out: 'nature', echo: 1.4 });
    }
  }
  document.addEventListener('visibilitychange', () => { if (ac) document.hidden ? ac.suspend() : ac.resume(); });
  for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { try { init(); } catch {} }, true);
  return {
    play(name, ...a) { if (ac?.state === 'running' && on && vol.effects) FX[name]?.(...a); },
    set(o) { if ('on' in o) on = o.on; if (o.look) look = o.look; if ('night' in o) night = o.night; for (const k in vol) if (k in o) vol[k] = +o[k]; levels(); },
  };
})();
