// Tiny garden theme: bug-sized, sunny by day, glowing by night. Same hooks as any other theme.
Board3D.themes.garden = (({ kit, box, cyl, ball, lumpy, place, hash, shadowed, LAND, TOP }) => {
  const PI = Math.PI, BARK = '#6e4a2f', SOIL = ['#4a3020', '#8c6540'], dim = (c, k = .72) => new THREE.Color(c).multiplyScalar(k).getStyle();
  const dome = (r, n = 12, arc = PI / 2) => new THREE.SphereGeometry(r, n, 6, 0, PI * 2, 0, arc);

  /* ---- Pieces ---- */
  function hut(c) { // a snail-shell house
    const k = kit(), pale = c === '#ffffff' ? '#a9c2c6' : '#fff1d2';
    k.add(lumpy(cyl(.2, .24, .06, 10), .1, 4), ['#4d7c34', '#86b551'], { p: [0, .03, 0] });
    for (let i = 0; i < 34; i++) { // tube of overlapping balls wound into a spiral
      const t = i / 33, a = -PI / 2 + t * PI * 3.7, R = .155 * Math.exp(-t * 2), r = .125 * Math.exp(-t * 1.25);
      k.add(ball(r, 2), i % 5 === 4 ? pale : i % 2 ? c : dim(c, .88), { p: [-.02 - Math.cos(a) * R, .26 + Math.sin(a) * R, t * .05], s: [1, 1, 1.15], smooth: true });
    }
    k.add(cyl(.085, .085, .1, 12), '#f3deb4', { p: [.1, .125, .1], r: [PI / 2, 0, 0] });
    k.add(cyl(.062, .062, .02, 12), '#5a3824', { p: [.1, .125, .155], r: [PI / 2, 0, 0] });
    k.add(ball(.012, 0), '#ffd23f', { p: [.13, .125, .17] });
    k.add(cyl(.028, .022, .13, 7), BARK, { p: [-.07, .5, -.02], r: [0, 0, .15] }).add(cyl(.04, .04, .02, 7), '#4a3020', { p: [-.08, .565, -.02], r: [0, 0, .15] });
    k.add(cyl(.05, .05, .014, 12), '#ffe27a', { p: [-.1, .2, .155], r: [PI / 2, 0, 0] });
    return k.geo();
  }
  function light(c) { // a mushroom tower
    const k = kit(), dots = c === '#ffffff' ? '#8db0b8' : '#fffaf0';
    k.add(lumpy(cyl(.2, .25, .07, 10), .1, 7), ['#4d7c34', '#86b551'], { p: [0, .03, 0] });
    k.add(new THREE.LatheGeometry([[.15, 0], [.115, .1], [.09, .28], [.095, .5], [.12, .58]].map(p => new THREE.Vector2(...p)), 14), ['#e2cda3', '#fff8e8'], { p: [0, .05, 0], smooth: true });
    k.add(cyl(.29, .12, .07, 16), ['#d9b98c', '#f6e3c0'], { p: [0, .61, 0] });
    k.add(dome(.31, 18), [dim(c, .8), c], { p: [0, .64, 0], s: [1, .85, 1], smooth: true });
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4, e = i ? .45 + (i % 3) * .3 : PI / 2, v = [Math.cos(a) * Math.cos(e) * .305, .64 + Math.sin(e) * .26, Math.sin(a) * Math.cos(e) * .305];
      k.add(ball(.042 - (i % 3) * .008, 1), dots, { p: v, s: [1, .6, 1], smooth: true });
    }
    k.add(box(.08, .13, .03), '#5a3824', { p: [0, .13, .125] }).add(cyl(.04, .04, .03, 12), '#5a3824', { p: [0, .195, .125], r: [PI / 2, 0, 0] });
    for (const a of [.5, -1.4, 2.6]) k.add(cyl(.032, .032, .02, 10), '#ffe27a', { p: [Math.sin(a) * .095, .42, Math.cos(a) * .095], r: [PI / 2, 0, -a] });
    return k.geo();
  }
  function walk(c) { // painted sticks tied across two long twigs
    const k = kit(), L = .72, n = 9;
    for (const z of [-.06, .06]) k.add(cyl(.016, .02, L, 6), BARK, { p: [0, .055, z], r: [0, 0, PI / 2] });
    for (let i = 0; i < n; i++) k.add(cyl(.029, .034, .23 + hash(i, 3) * .05, 7), i % 2 ? c : dim(c), { p: [-L / 2 + (i + .5) * L / n, .092, 0], r: [PI / 2, 0, (hash(i) - .5) * .22] });
    return k.geo();
  }
  function critter(mat) { // the toad
    const g = new THREE.Group(), k = kit(), C = ['#5f6e2a', '#a8b04a'];
    k.add(ball(.21, 2), C, { s: [1.12, .78, 1], p: [0, .16, 0], smooth: true });
    k.add(ball(.16, 2), C, { s: [1.15, .68, .9], p: [0, .22, .11], smooth: true });
    k.add(ball(.17, 2), '#f0e3ac', { s: [1.02, .62, .8], p: [0, .125, .1], smooth: true });
    for (const s of [-1, 1]) {
      k.add(ball(.1, 1), C, { s: [.75, .8, 1.25], p: [s * .21, .09, -.06], smooth: true });
      k.add(ball(.05, 1), C, { s: [1.3, .45, 1.5], p: [s * .23, .025, .1] }).add(ball(.045, 1), C, { s: [1.2, .45, 1.4], p: [s * .13, .025, .22] });
      k.add(ball(.065, 2), C, { p: [s * .095, .33, .12], smooth: true }).add(ball(.05, 2), '#ffcf3a', { p: [s * .105, .34, .145], smooth: true });
      k.add(ball(.026, 1), '#1c1608', { p: [s * .112, .342, .183], s: [1.5, .8, .6] });
    }
    k.add(box(.2, .01, .012), '#3c3a14', { p: [0, .2, .252] });
    for (let i = 0; i < 9; i++) k.add(ball(.022, 0), '#7c5f27', { p: [(hash(i, 1) - .5) * .3, .29 - Math.abs(hash(i, 1) - .5) * .18, -.02 - hash(i, 2) * .13] });
    g.add(shadowed(new THREE.Mesh(k.geo(), mat)));
    const th = shadowed(new THREE.Mesh(kit().add(ball(.085, 2), '#fff3c4', { smooth: true }).geo(), mat)); th.position.set(0, .125, .2); g.add(th);
    g.tick = t => { const p = Math.max(0, Math.sin(t * 2.2)) ** 3; th.scale.setScalar(.8 + p * .6); g.children[0].scale.y = 1 + p * .05; };
    return g;
  }

  /* ---- Scenery ---- */
  function sprig(k, base, s) { // standing twig with a few leaves
    k.add(cyl(.016, .03, .38, 6), ['#56371f', '#94683f'], { p: [0, .18, 0], r: [0, 0, (hash(s) - .5) * .3], base });
    for (let i = 0; i < 3; i++) {
      const a = i * 2.1 + s, y = .17 + i * .08, d = .075;
      k.add(cyl(.009, .015, .19, 5), '#7f5733', { p: [Math.cos(a) * d * .8, y + .05, Math.sin(a) * d * .8], r: [Math.sin(a) * .8, 0, -Math.cos(a) * .8], base });
      k.add(ball(.062, 1), ['#4f8f2f', '#a5d053'], { p: [Math.cos(a) * .16, y + .13, Math.sin(a) * .16], s: [1.15, .4, .8], r: [0, -a, .35], base });
    }
  }
  function log(k, base) { k.add(cyl(.045, .052, .34, 8), ['#64422a', '#a1754a'], { p: [0, .045, 0], r: [0, 0, PI / 2], base }).add(cyl(.036, .036, .345, 8), '#e9c993', { p: [0, .045, 0], r: [0, 0, PI / 2], base }); }
  function pebbles(k, base, s) {
    const C = [['#6f7c88', '#c3ccd2'], ['#8b7f78', '#d9cfc4'], ['#56667a', '#a6b6c6']];
    for (const [x, z, r, i] of [[0, 0, .15, 0], [.17, .06, .085, 1], [-.03, .17, .07, 2]]) k.add(lumpy(ball(r, 2), .06, s), C[(s + i) % 3], { p: [x, r * .5, z], s: [1.15, .72, .95], smooth: true, base });
  }
  function clover(k, base, s) {
    const h = .2 + hash(s) * .14;
    k.add(cyl(.01, .014, h, 5), '#4c8f35', { p: [0, h / 2, 0], base });
    if (s % 4 === 1) { k.add(ball(.07, 1), ['#f08bb0', '#fff0f4'], { p: [0, h + .03, 0], base }); return; }
    for (let i = 0; i < 3; i++) {
      const a = i * PI * 2 / 3;
      for (const d of [-.36, .36]) k.add(ball(.055, 1), ['#2f8a3a', '#7fd05a'], { p: [Math.cos(a + d) * .068, h, Math.sin(a + d) * .068], s: [1.05, .28, 1.05], base });
    }
  }
  function dewy(k, gloss, base, s) { // petal cups holding dewdrops
    for (let i = 0; i < 5; i++) { const a = i * PI * 2 / 5 + s; k.add(ball(.1, 1), i % 2 ? ['#9a5fc4', '#dcb1f0'] : ['#a96bcf', '#e9c4f5'], { p: [Math.cos(a) * .1, .03, Math.sin(a) * .1], s: [1.1, .25, .62], r: [0, -a, .3], base }); }
    gloss.add(new THREE.SphereGeometry(.068 + hash(s) * .022, 16, 12), ['#6fc8ee', '#f2fdff'], { p: [0, .09, 0], s: [1, .92, 1], smooth: true, base });
  }
  function shroom(k, glow, base, s) {
    const h = .1 + hash(s, 2) * .09;
    k.add(cyl(.014, .02, h, 6), '#f3e6cb', { p: [0, h / 2, 0], base });
    glow.add(dome(.055 + hash(s, 4) * .03, 10), s % 2 ? ['#1fc2b4', '#a6fff0'] : ['#e0679a', '#ffd0e4'], { p: [0, h - .01, 0], s: [1, .9, 1], smooth: true, base });
  }
  function teacup(k, base) {
    const at = { p: [0, .05, 0], r: [.32, 0, -.42], smooth: true, base };
    const prof = [[0, 0], [.13, 0], [.14, .03], [.21, .1], [.26, .22], [.275, .34], [.255, .34], [.235, .22], [.18, .1], [0, .05]];
    k.add(new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(...p)), 24), '#fffaf2', at);
    const band = new THREE.CylinderGeometry(.277, .271, .05, 24, 1, true).translate(0, .28, 0);
    k.add(band, '#3f74c4', at);
    k.add(new THREE.TorusGeometry(.09, .022, 8, 14).translate(.3, .2, 0), '#fffaf2', at);
  }
  const caps = [['#7d5a38', '#a97f50'], ['#7f8a92', '#a9b3b8'], ['#4c9440', '#79bd55'], ['#a77cc4', '#cfa9e0']];
  function tile(h, i, x, z, { land, gloss, weed, water, glow }) {
    land.add(cyl(1, 1.16, LAND + .25, 6), SOIL, { p: [x, (LAND - .25) / 2, z] });
    land.add(cyl(.995, 1, .035, 6), ['#b98d5c', '#e0bd88'], { p: [x, LAND - .012, z] });
    if (h.type < 0) {
      land.add(new THREE.RingGeometry(.72, .89, 6, 1, PI / 6).rotateX(-PI / 2), '#6aa548', { p: [x, TOP, z] }).add(new THREE.CylinderGeometry(.89, .9, .06, 6, 1, true), '#4c7f38', { p: [x, .33, z] });
      land.add(cyl(.74, .74, .01, 6), '#3b6f72', { p: [x, LAND + .01, z] });
      water.add(new THREE.CircleGeometry(.74, 6, PI / 6).rotateX(-PI / 2), '#5fb9cc', { p: [x, TOP - .015, z] });
      teacup(land, place(x - .12, LAND + .02, z - .12, hash(i, 2) * 6, 1.15));
      for (let j = 0; j < 4; j++) { const a = hash(i, j) * 6.3; shroom(land, glow, place(x + Math.cos(a) * .79, TOP, z + Math.sin(a) * .79, 0, .9), i * 5 + j); }
      return;
    }
    land.add(cyl(.84, .89, TOP - LAND, 6), caps[h.type], { p: [x, (LAND + TOP) / 2, z] });
    const n = [8, 7, 15, 6][h.type];
    for (let j = 0; j < n; j++) {
      const a = (j + hash(i, j) * .5) / n * PI * 2 + hash(i, 77) * 6, r = h.type === 2 ? .42 + hash(i, j, 3) * .26 : .54 + hash(i, j, 3) * .08, s = i * 11 + j;
      const base = place(x + Math.cos(a) * r, TOP, z + Math.sin(a) * r, hash(i, j, 5) * 6, .8 + hash(i, j, 7) * .4);
      if (h.type === 0) j % 4 === 3 ? log(land, base) : sprig(land, base, s);
      if (h.type === 1) pebbles(land, base, s);
      if (h.type === 2) clover(weed, base, s);
      if (h.type === 3) dewy(land, gloss, base, s);
    }
    for (let j = 0; j < (h.type === 0 ? 5 : 2); j++) { const a = hash(i, j, 31) * 6.3; shroom(land, glow, place(x + Math.cos(a) * .72, TOP, z + Math.sin(a) * .7, 0, .8 + hash(j, i) * .5), i * 7 + j); }
  }
  function pier({ land }, base, seed) { // a leaf-roofed market stall down a few stepping stones
    for (let i = 0; i < 3; i++) land.add(lumpy(ball(.1, 1), .1, seed + i), ['#7f8a92', '#cfd6d8'], { p: [.2 + i * .2, .16 - i * .06, 0], s: [1, .4, 1.15], base });
    land.add(cyl(.018, .024, .42, 6), BARK, { p: [.86, .2, 0], base }).add(cyl(.13, .1, .1, 9), ['#8a5a33', '#c98f55'], { p: [.72, .06, .12], base });
    for (let i = 0; i < 6; i++) { const a = i * PI / 3; land.add(ball(.13, 1), i % 2 ? ['#e8694a', '#ffa07a'] : ['#ffe3b0', '#fff8e6'], { p: [.86 + Math.cos(a) * .12, .42, Math.sin(a) * .12], s: [1.1, .25, .62], r: [0, -a, -.35], base }); }
  }
  function bellFrame(k, seed) { // a bluebell stem; the bloom itself hangs from it and swings
    k.add(lumpy(cyl(.17, .22, .09, 9), .12, seed), ['#4d7c34', '#8cc257'], { p: [0, .035, 0] });
    for (let i = 0; i < 7; i++) { const t = i / 6, a = t * 2.1; k.add(cyl(.015, .019, .125, 6), ['#3f7d33', '#69a845'], { p: [-.16 + (1 - Math.cos(a)) * .11, .06 + Math.sin(a * .78) * .52, 0], r: [0, 0, -a * .72 + .05] }); }
    for (const s of [-1, 1]) k.add(ball(.14, 1), ['#2f7a35', '#7cc454'], { p: [-.15 + s * .07, .16, s * .05], s: [.22, 1.15, .5], r: [0, 0, -s * .5] });
  }
  const bloom = [[0, 0], [.035, 0], [.07, -.04], [.085, -.1], [.085, -.16], [.13, -.22], [.112, -.215], [.07, -.16], [.06, -.06], [0, -.03]];

  /* ---- The world beyond the board ---- */
  function ground(time, centres) {
    const m = new THREE.MeshStandardMaterial({ roughness: 1 });
    m.onBeforeCompile = s => {
      s.uniforms.uC = centres;
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vW; uniform vec2 uC[20];\nfloat hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5);} float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y);}\n' + s.fragmentShader
        .replace('#include <color_fragment>', `
          float d = 99.;
          for (int i = 0; i < 20; i++) { vec2 q = abs(vW.xz - uC[i]); d = min(d, max(q.x, q.x * .5 + q.y * .866) - .866); }
          float n = ns(vW.xz * 1.7) * .6 + ns(vW.xz * 6.) * .4;
          vec3 soil = mix(vec3(.11, .06, .03), vec3(.2, .12, .06), n), moss = mix(vec3(.05, .15, .03), vec3(.13, .29, .05), n);
          diffuseColor.rgb = mix(soil, moss, smoothstep(.15, .6, d + (n - .5) * .7));`);
    };
    return m;
  }
  function outside(world, T, S, time, kits, mats) {
    const coast = (x, z) => Math.min(...T.H.map(h => { const a = Math.abs(x - h.x), b = Math.abs(z - h.y); return Math.max(a, a * .5 + b * .866) - .866; }));
    const stalls = S.piers.map(v => { const V = T.V[v], h = T.H[V.hexes[0]]; return [V.x + (V.x - h.x) * .7, V.y + (V.y - h.y) * .7]; });
    const N = 1700, blade = new THREE.BufferGeometry(), w = .05;
    blade.setAttribute('position', new THREE.Float32BufferAttribute([-w, 0, 0, w, 0, 0, w * .8, .5, .05, -w, 0, 0, w * .8, .5, .05, -w * .8, .5, .05, -w * .8, .5, .05, w * .8, .5, .05, 0, 1, .22], 3));
    blade.setAttribute('normal', new THREE.Float32BufferAttribute(Array(9).fill([0, 1, .25]).flat(), 3));
    const gm = new THREE.MeshStandardMaterial({ roughness: .75, side: THREE.DoubleSide });
    gm.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      float ph = instanceMatrix[3][0] * .9 + instanceMatrix[3][2] * .7; transformed.z += sin(uT * 1.1 + ph) * position.y * position.y * .13;`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_maps>', 'normal = normalize(vNormal);'); }; // light both sides of a blade alike
    const grass = new THREE.InstancedMesh(blade, gm, N), M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    let n = 0;
    for (let i = 0; n < N && i < N * 6; i++) {
      const a = hash(i, 1) * PI * 2, r = 2.5 + Math.sqrt(hash(i, 2)) * 11, x = Math.cos(a) * r, z = Math.sin(a) * r, d = coast(x, z);
      if (d < .5 || stalls.some(s => Math.hypot(s[0] - x, s[1] - z) < .5)) continue;
      const h = Math.min(1.9, .16 + (d - .5) * .5) * (.6 + hash(i, 3) * .7);
      M.compose(new THREE.Vector3(x, -.02, z), q.setFromAxisAngle(up, hash(i, 4) * 6.3), new THREE.Vector3(1 + h * .7, h, 1 + h));
      grass.setMatrixAt(n, M); grass.setColorAt(n, c.setHSL(.24 + hash(i, 5) * .06, .55, .24 + hash(i, 6) * .14)); n++;
    }
    grass.count = n; grass.receiveShadow = true; grass.frustumCulled = false; world.add(grass);
    for (let i = 0, k = 0; k < 20 && i < 300; i++) { // oversized daisies and mushrooms in the lawn
      const a = hash(i, 41) * PI * 2, r = 4 + hash(i, 42) * 6, x = Math.cos(a) * r, z = Math.sin(a) * r, d = coast(x, z);
      if (d < .9 || stalls.some(s => Math.hypot(s[0] - x, s[1] - z) < .7)) continue;
      const base = place(x, 0, z, hash(i, 9) * 6, .8 + Math.min(d, 3) * .25); k++;
      if (k % 2) { for (let j = 0; j < 3; j++) shroom(kits.land, kits.glow, base.clone().multiply(place(j * .16 - .16, 0, (j % 2) * .14, 0, 1.9 + hash(i, j))), i + j); continue; }
      kits.weed.add(cyl(.018, .026, 1, 6), '#4c8f35', { p: [0, .5, 0], base }).add(ball(.1, 1), ['#e59a12', '#ffd84a'], { p: [0, 1.03, 0], s: [1, .55, 1], base });
      for (let j = 0; j < 11; j++) { const b = j * PI * 2 / 11; kits.weed.add(ball(.1, 1), '#fffdf5', { p: [Math.cos(b) * .17, 1.01, Math.sin(b) * .17], s: [1.15, .16, .42], r: [0, -b, .12], base }); }
    }
    { // a forgotten flowerpot on its side, behind the board
      const top = Math.min(...T.V.map(v => v.y)), base = new THREE.Matrix4().makeTranslation(-3.6, 1, top - 2.9), clay = ['#a4502c', '#db8553'], o = { r: [PI / 2, 0, -.5], base };
      kits.land.add(new THREE.LatheGeometry([[0, -1.1], [.72, -1.1], [1.02, .7], [1.16, .7], [1.16, 1.1], [.98, 1.1], [.9, .6], [.6, -.95], [0, -.95]].map(p => new THREE.Vector2(...p)), 26), clay, { ...o, smooth: true });
    }
    // Butterflies by day, fireflies by night
    const flies = Array.from({ length: 4 }, (_, i) => {
      const g = new THREE.Group(), wm = new THREE.MeshStandardMaterial({ color: ['#ff9f43', '#6fb7ff', '#fff1a8', '#ff8fb8'][i], side: THREE.DoubleSide, roughness: .7 });
      g.wings = [-1, 1].map(s => { const p = new THREE.Group(), m = new THREE.Mesh(new THREE.CircleGeometry(.1, 10).rotateX(-PI / 2).scale(1, 1, 1.25).translate(s * .095, 0, 0), wm); m.castShadow = true; p.add(m); g.add(p); return p; });
      world.add(g); return g;
    });
    const F = 90, fp = new Float32Array(F * 3);
    for (let i = 0; i < F; i++) { const a = hash(i, 51) * 6.3, r = Math.sqrt(hash(i, 52)) * 8; fp.set([Math.cos(a) * r, .6 + hash(i, 53) * 1.5, Math.sin(a) * r], i * 3); }
    const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.BufferAttribute(fp, 3));
    const fm = new THREE.PointsMaterial({ size: .42, map: mats.haloMap, color: '#e9ff7a', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    fm.onBeforeCompile = s => { s.uniforms.uT = time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      transformed += vec3(sin(uT * .5 + position.z * 3.), sin(uT * .8 + position.x * 5.) * .4, cos(uT * .45 + position.x * 4.)) * .45;`)
      .replace('gl_PointSize = size;', 'gl_PointSize = size * (.45 + .55 * sin(uT * 2. + position.x * 9. + position.z * 7.));'); };
    const pts = new THREE.Points(fg, fm); pts.frustumCulled = false; world.add(pts);
    return (t, night) => {
      fm.opacity = night; pts.visible = night > .05;
      flies.forEach((g, i) => {
        const a = t * (.22 + i * .04) + i * 1.7, r = 2.6 + i * .7 + Math.sin(t * .5 + i);
        g.visible = night < .6; g.position.set(Math.cos(a) * r, 1.25 + Math.sin(t * 1.3 + i) * .25, Math.sin(a) * r); g.rotation.y = -a;
        g.wings.forEach((w, s) => { w.rotation.z = (s ? 1 : -1) * (.25 + Math.abs(Math.sin(t * 9 + i)) * 1); });
      });
    };
  }
  return { hut, light, walk, critter, tile, pier, bellFrame, bloom, ground, outside, bellColor: '#6a6ff0', lamp: .47,
    sky: ['#bfe3c0', '#f3b27a', '#14213a'] };
})(Board3D.tools);
