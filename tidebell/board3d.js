// The 3D board. Everything is modelled here from simple shapes and merged into a
// few meshes with per-vertex colour, so a whole island costs only a handful of draws.
// World units: one tile is 1 from centre to corner, y is up, the sea is y = 0.
const Board3D = (() => {
  const LAND = .3, TOP = .36;
  const PI = Math.PI;
  function hash(a, b = 0, c = 0) { const x = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return x - Math.floor(x); }

  /* ---- Modelling helpers ---- */
  function kit() {
    const pos = [], nor = [], col = [], c = new THREE.Color(), c2 = new THREE.Color(), v = new THREE.Vector3();
    const api = {
      // color: '#hex', or ['#low', '#high'] shaded by height
      add(geo, color, { p = [0, 0, 0], r = [0, 0, 0], s = 1, smooth = false, base = null } = {}) {
        let g = geo.index ? geo.toNonIndexed() : geo.clone();
        g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s)));
        if (base) g.applyMatrix4(base);
        if (!smooth) g.computeVertexNormals();
        const P = g.attributes.position, N = g.attributes.normal;
        g.computeBoundingBox();
        const lo = g.boundingBox.min.y, span = g.boundingBox.max.y - lo || 1;
        const two = Array.isArray(color);
        c.set(two ? color[0] : color); if (two) c2.set(color[1]);
        for (let i = 0; i < P.count; i++) {
          pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
          if (two) { const t = (P.getY(i) - lo) / span; col.push(c.r + (c2.r - c.r) * t, c.g + (c2.g - c.g) * t, c.b + (c2.b - c.b) * t); }
          else col.push(c.r, c.g, c.b);
        }
        g.dispose();
        return api;
      },
      geo() {
        const g = new THREE.BufferGeometry();
        for (const [n, a] of [['position', pos], ['normal', nor], ['color', col]]) g.setAttribute(n, new THREE.Float32BufferAttribute(a, 3));
        return g;
      },
    };
    return api;
  }
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n);
  const ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);
  function lumpy(geo, amount, seed) { // push vertices about, keeping shared corners together
    const P = geo.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const k = 1 + (hash(Math.round(P.getX(i) * 99), Math.round(P.getY(i) * 99), Math.round(P.getZ(i) * 99) + seed) - .5) * amount;
      P.setXYZ(i, P.getX(i) * k, P.getY(i) * k, P.getZ(i) * k);
    }
    return geo;
  }
  const place = (x, y, z, ry = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, ry, 0)), new THREE.Vector3(s, s, s));

  /* ---- Scenery ---- */
  function mangrove(k, base, seed) {
    for (let i = 0; i < 4; i++) { const a = i * PI / 2 + seed; k.add(cyl(.012, .018, .17, 5), '#7a4b30', { p: [Math.cos(a) * .045, .07, Math.sin(a) * .045], r: [Math.sin(a) * .6, 0, -Math.cos(a) * -.6], base }); }
    k.add(cyl(.02, .03, .18, 6), '#8a5738', { p: [0, .19, 0], base });
    k.add(lumpy(ball(.16), .3, seed), ['#1d6a45', '#58b56c'], { p: [0, .34, 0], s: [1, .72, 1], base });
    k.add(lumpy(ball(.1), .3, seed + 3), ['#2b8150', '#84d183'], { p: [.07, .43, .03], s: [1, .75, 1], base });
  }
  function crag(k, base, seed) {
    k.add(lumpy(new THREE.DodecahedronGeometry(.19), .5, seed), ['#625a84', '#d9d4ea'], { p: [0, .1, 0], s: [.85, 1.35, .85], base });
    k.add(lumpy(new THREE.DodecahedronGeometry(.11), .5, seed + 5), ['#6c648e', '#c7c1dc'], { p: [.16, .04, .07], base });
  }
  function frond(k, base, seed) {
    const n = 5; let x = 0;
    for (let i = 0; i < n; i++) {
      k.add(box(.045, .1, .02), ['#0c6a55', '#25a46c'], { p: [x, .05 + i * .085, 0], r: [0, 0, Math.sin(i * 1.7 + seed) * .35], base });
      if (i) for (const s of [-1, 1]) k.add(new THREE.ConeGeometry(.055, .18, 4), ['#3cc486', '#c3f59a'], { p: [x + s * .055, .06 + i * .085, 0], r: [0, 0, -s * 1], s: [1, 1, .35], base });
      x += Math.sin(i * 1.7 + seed) * -.02;
    }
  }
  function clam(k, gloss, base) {
    const shell = new THREE.SphereGeometry(.13, 9, 4, 0, PI * 2, 0, PI / 2);
    k.add(shell, ['#d4584f', '#ff9488'], { p: [0, .05, 0], r: [PI, 0, 0], s: [1, .5, .85], base });
    k.add(shell, ['#ffd0c6', '#ff8d80'], { p: [0, .11, -.09], r: [-1.05, 0, 0], s: [1, .5, .85], base });
    k.add(cyl(.115, .115, .012, 12), '#fff0ea', { p: [0, .052, 0], s: [1, 1, .85], base });
    gloss.add(new THREE.SphereGeometry(.052, 14, 10), '#fffaf3', { p: [0, .1, .015], smooth: true, base });
  }
  function boat(k, base) {
    k.add(new THREE.CylinderGeometry(.1, .05, .09, 8), ['#8a4a2e', '#d08a55'], { s: [1.9, 1, .8], p: [0, .03, 0], base });
    k.add(cyl(.009, .012, .42, 5), '#6b4129', { p: [0, .24, 0], base });
    const sail = new THREE.BufferGeometry();
    sail.setAttribute('position', new THREE.Float32BufferAttribute([.015, .44, 0, .015, .11, 0, .2, .13, .03, .2, .13, .03, .015, .11, 0, .015, .44, 0], 3));
    sail.computeVertexNormals();
    k.add(sail, '#fff8e6', { base });
  }

  /* ---- Pieces ---- */
  const WOOD = '#8a5738', DARK = '#173f4c';
  function hutGeo(c) {
    const k = kit();
    for (const x of [-.11, .11]) for (const z of [-.11, .11]) k.add(cyl(.018, .022, .2, 6), '#6b4129', { p: [x, .08, z] });
    k.add(box(.34, .03, .34), '#b97b4c', { p: [0, .17, 0] });
    k.add(box(.24, .17, .24), ['#f2dcb3', '#fff6df'], { p: [0, .265, 0] });
    k.add(box(.075, .12, .02), DARK, { p: [0, .245, .122] });
    k.add(box(.02, .06, .07), '#ffdc6b', { p: [.122, .275, 0] }).add(box(.02, .06, .07), '#ffdc6b', { p: [-.122, .275, 0] });
    k.add(new THREE.ConeGeometry(.26, .2, 4), c, { p: [0, .45, 0], r: [0, PI / 4, 0] });
    k.add(box(.05, .1, .05), '#6b4129', { p: [.08, .47, -.05] });
    k.add(box(.05, .018, .12), WOOD, { p: [0, .09, .22], r: [.9, 0, 0] });
    return k.geo();
  }
  function lightGeo(c) {
    const k = kit(), pale = c === '#ffffff' ? '#7fb0ba' : '#fffaf0', ring = (y0, y1, col) => {
      const r = y => .155 - y * .1;
      k.add(cyl(r(y1), r(y0), y1 - y0, 12), col, { p: [0, .08 + (y0 + y1) / 2, 0] });
    };
    k.add(lumpy(cyl(.21, .25, .12, 9), .12, 2), ['#8d86a8', '#cfc9de'], { p: [0, .03, 0] });
    ring(0, .17, c); ring(.17, .3, pale); ring(.3, .45, c); ring(.45, .56, pale);
    k.add(cyl(.15, .12, .035, 12), DARK, { p: [0, .655, 0] });
    for (let i = 0; i < 4; i++) k.add(box(.014, .13, .014), DARK, { p: [Math.cos(i * PI / 2) * .075, .735, Math.sin(i * PI / 2) * .075] });
    k.add(new THREE.ConeGeometry(.13, .12, 12), c, { p: [0, .855, 0] }).add(ball(.02, 0), '#f2b51d', { p: [0, .925, 0] });
    k.add(box(.07, .1, .03), DARK, { p: [0, .14, .145] });
    return k.geo();
  }
  function walkGeo(c) { // runs along x, centred
    const k = kit(), L = .7, n = 8, shade = new THREE.Color(c).multiplyScalar(.72).getStyle();
    for (const z of [-.055, .055]) k.add(box(L, .025, .025), '#5f3b25', { p: [0, .06, z] });
    for (let i = 0; i < n; i++) k.add(box(L / n * .82, .028, .19), i % 2 ? c : shade, { p: [-L / 2 + (i + .5) * L / n, .086, 0], r: [0, (hash(i) - .5) * .1, 0] });
    for (const x of [-.31, 0, .31]) for (const z of [-.1, .1]) k.add(cyl(.014, .016, .2, 5), '#6b4129', { p: [x, .07, z] });
    return k.geo();
  }
  function crabMesh(mat) {
    const g = new THREE.Group(), k = kit(), C = ['#d8432a', '#ff8a66'];
    k.add(ball(.2, 1), C, { s: [1.15, .6, .85], p: [0, .14, 0] });
    for (const s of [-1, 1]) {
      for (let i = 0; i < 3; i++) k.add(cyl(.014, .02, .2, 5), '#c13a22', { p: [s * .25, .08, -.08 + i * .08], r: [0, 0, s * 1] });
      k.add(cyl(.018, .018, .12, 6), DARK, { p: [s * .065, .28, .08] });
      k.add(ball(.048, 1), '#ffffff', { p: [s * .065, .35, .08] }).add(ball(.024, 1), '#0d1f26', { p: [s * .06, .355, .12] });
    }
    k.add(box(.09, .014, .01), '#7c1d0d', { p: [0, .135, .172] });
    g.add(shadowed(new THREE.Mesh(k.geo(), mat)));
    g.claws = [-1, 1].map(s => {
      const c = kit();
      c.add(cyl(.025, .03, .16, 6), '#d8432a', { p: [s * .04, .05, .02], r: [0, 0, -s * .7] });
      c.add(ball(.085, 1), C, { p: [s * .11, .15, .04], s: [.85, 1.1, .7] });
      c.add(new THREE.ConeGeometry(.04, .13, 5), '#ff8a66', { p: [s * .15, .26, .04], r: [0, 0, s * .3] });
      c.add(new THREE.ConeGeometry(.032, .11, 5), '#ffa588', { p: [s * .07, .25, .04], r: [0, 0, -s * .2] });
      const m = shadowed(new THREE.Mesh(c.geo(), mat)); m.position.set(s * .19, .14, .1); g.add(m); return m;
    });
    return g;
  }
  const clampUnit = v => Math.min(1, Math.max(0, v));
  const shadowed = m => { m.castShadow = m.receiveShadow = true; return m; };

  function create(host, { reduced = false, onPick, onHover }) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = .98;
    const el = renderer.domElement;
    el.tabIndex = 0; el.setAttribute('role', 'application');
    el.setAttribute('aria-label', 'Game board. Drag to turn, scroll or pinch to zoom. Arrow keys step through the legal spots and Enter chooses one.');
    host.prepend(el);

    const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, .1, 120);
    scene.background = new THREE.Color('#9fdcdf'); scene.fog = new THREE.Fog('#9fdcdf', 26, 62);
    const hemi = new THREE.HemisphereLight('#dff6ff', '#3c7f86', 1.05); scene.add(hemi);
    const sun = new THREE.DirectionalLight('#ffe6bd', 3.3);
    sun.position.set(-7, 11, 5); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
    sun.shadow.bias = -.0006; sun.shadow.normalBias = .02;
    scene.add(sun, sun.target);

    const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 });
    const sailMat = mat;
    const shiny = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .05 });
    const gold = new THREE.MeshStandardMaterial({ color: '#f5b21c', roughness: .3, metalness: .35 });
    const petal = new THREE.MeshStandardMaterial({ color: '#6a6ff0', emissive: '#4d55ff', emissiveIntensity: .1, roughness: .5 });
    const pool = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .12, transparent: true, opacity: .86 });
    const glowMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .5 }); // caps that light up after dark
    glowMat.onBeforeCompile = s => { s.uniforms.uN = glowLevel; s.fragmentShader = 'uniform float uN;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * vColor * uN * 2.4;'); };
    const pieceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); // pieces keep their true colour after dark
    pieceMat.onBeforeCompile = s => { s.uniforms.uN = glowLevel; s.fragmentShader = 'uniform float uN;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vColor * uN * .62;'); };
    const haloMap = (() => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.25, 'rgba(255,255,255,.45)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c);
    })();
    const haloMat = new THREE.SpriteMaterial({ map: haloMap, color: '#ffc766', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, fog: false });
    const lampMat = new THREE.MeshBasicMaterial({ color: '#fff0a0' });
    const beamMat = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .2, depthWrite: false, side: THREE.DoubleSide });
    { // a tiny painted sky for wet and shiny things to reflect
      const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 24, 16), P = g.attributes.position, c = new THREE.Color(), cols = [];
      for (let i = 0; i < P.count; i++) { const y = P.getY(i) / 10; c.set('#2d6f78').lerp(new THREE.Color('#e8f7f4'), clampUnit(y * 2 + .6)).lerp(new THREE.Color('#5fb4e6'), clampUnit(y * 1.4 - .2)); cols.push(c.r, c.g, c.b); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(cols, 3)); s.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 7.5, 5) })); lamp.position.set(-5, 7, 3.5); s.add(lamp);
      const pm = new THREE.PMREMGenerator(renderer), tex = pm.fromScene(s, .02).texture; pm.dispose();
      for (const m of [shiny, gold, pool]) m.envMap = tex;
    }
    const time = { value: 0 }, glowLevel = { value: 0 };
    const sway = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6 });
    sway.onBeforeCompile = s => {
      s.uniforms.uT = time;
      s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        float lift = max(0., position.y - ${TOP}); transformed.x += sin(uT * 1.6 + position.x * 3. + position.z * 2.) * lift * .22; transformed.z += cos(uT * 1.3 + position.x * 2.) * lift * .12;`);
    };

    /* Sea: a lit plane whose colour and foam follow the coastline */
    const centres = { value: Array.from({ length: 20 }, () => new THREE.Vector2(0, 0)) };
    const seaMat = new THREE.MeshStandardMaterial({ roughness: .22, metalness: 0 });
    seaMat.onBeforeCompile = s => {
      s.uniforms.uT = time; s.uniforms.uC = centres;
      s.vertexShader = 'varying vec3 vW;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.)).xyz;');
      s.fragmentShader = 'varying vec3 vW; uniform float uT; uniform vec2 uC[20];\n' + s.fragmentShader
        .replace('#include <color_fragment>', `
          float d = 99.;
          for (int i = 0; i < 20; i++) { vec2 q = abs(vW.xz - uC[i]); d = min(d, max(q.x, q.x * .5 + q.y * .866) - .866); }
          float w = sin(vW.x * 3.1 + uT * .7) * .5 + sin(vW.z * 3.7 - uT * .6 + vW.x) * .5;
          vec3 c = mix(vec3(.05, .5, .5), vec3(.008, .2, .29), smoothstep(.1, 1.5, d + w * .1));
          c = mix(c, vec3(.004, .1, .18), smoothstep(1.2, 6.5, d + w * .3));
          float foam = smoothstep(.075, .03, abs(d - .2 - .05 * w - .05 * sin(uT * .9)));
          foam += .45 * smoothstep(.045, .01, abs(d - .5 - .09 * w - .08 * sin(uT * .7 + 1.)));
          float ripple = sin(vW.x * 5. + sin(vW.z * 3. + uT * .5) * 1.6) * sin(vW.z * 6. + sin(vW.x * 2.6 - uT * .4) * 1.8);
          foam += .05 * smoothstep(.9, .99, ripple) * smoothstep(.6, 1.6, d);
          diffuseColor.rgb = mix(c, vec3(.93, 1., .97), clamp(foam, 0., 1.));`)
        .replace('#include <normal_fragment_maps>', `
          vec2 g = vec2(cos(vW.x * 4. + vW.z * 1.3 + uT * 1.1) + .6 * cos(vW.x * 9. - vW.z * 5. + uT * 1.7), cos(vW.z * 4.6 - vW.x * 1.7 - uT) + .6 * cos(vW.z * 10. + vW.x * 4. - uT * 1.5)) * .05;
          normal = normalize((viewMatrix * vec4(-g.x, 1., -g.y, 0.)).xyz);`);
    };
    const sea = new THREE.Mesh(new THREE.CircleGeometry(90, 48).rotateX(-PI / 2), seaMat);
    sea.receiveShadow = true; scene.add(sea);

    let world = null, mapKey = '', T = null, tokens = [], bells = [], boats = [], pieces = new Map(), rings = [], spots = [], hover = -1, ghost = null;
    let theme = null, themeName = null, ticker = null, crab = null;
    const grounds = { beach: seaMat };
    let crabFrom = null, crabTo = null, crabT = 1;
    const spotGroup = new THREE.Group(); scene.add(spotGroup);
    const geos = {}; // finished models by kind and colour
    const model = (kind, c) => (geos[themeName + kind + c] ??= (theme?.[kind] || { hut: hutGeo, light: lightGeo, walk: walkGeo }[kind])(c));

    /* Number discs */
    function tokenTexture(n, copies) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
      t.redraw = () => {
        const x = c.getContext('2d'), ink = copies === 3 ? '#c22f12' : '#0d3440';
        x.fillStyle = '#fffaf0'; x.fillRect(0, 0, 128, 128);
        x.strokeStyle = '#e0c48a'; x.lineWidth = 5; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.stroke();
        x.fillStyle = ink; x.font = '74px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText(n, 64, 82);
        for (let i = 0; i < copies; i++) { x.beginPath(); x.arc(64 + (i - (copies - 1) / 2) * 19, 101, 7, 0, 7); x.fill(); }
        t.needsUpdate = true;
      };
      t.redraw(); return t;
    }
    function labelSprite(text) {
      const c = document.createElement('canvas'); c.width = c.height = 128;
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      t.redraw = () => {
        const x = c.getContext('2d'); x.clearRect(0, 0, 128, 128);
        x.fillStyle = '#fffaf0'; x.strokeStyle = '#0d3440'; x.lineWidth = 8; x.beginPath(); x.arc(64, 64, 56, 0, 7); x.fill(); x.stroke();
        x.fillStyle = '#0d3440'; x.font = '50px "Lilita One", sans-serif'; x.textAlign = 'center'; x.fillText(text, 64, 82); t.needsUpdate = true;
      };
      t.redraw();
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, fog: false, toneMapped: false })); s.scale.setScalar(.46); return s;
    }
    const redrawText = () => world?.traverse(o => o.material?.map?.redraw?.());
    document.fonts?.load('40px "Lilita One"').then(redrawText, () => {});

    /* ---- Build one island ---- */
    function buildWorld(S) {
      if (world) { scene.remove(world); world.traverse(o => { if (o.isMesh && !Object.values(geos).includes(o.geometry)) o.geometry.dispose(); o.material?.map?.dispose?.(); }); }
      world = new THREE.Group(); scene.add(world);
      tokens = []; bells = []; boats = []; rings = []; pieces.clear(); crabTo = null;
      T = Tidebell.topo(S);
      centres.value = Array.from({ length: 20 }, (_, i) => { const h = T.H[i] || T.H[0]; return new THREE.Vector2(h.x, h.y); }); // the shader expects 20
      const land = kit(), gloss = kit(), weed = kit(), water = kit(), glow = kit(), kits = { land, gloss, weed, water, glow };
      ticker = null;
      if (crab) scene.remove(crab);
      crab = theme ? theme.critter(mat) : crabMesh(mat); crab.scale.setScalar(1.15); crab.down = true; scene.add(crab);
      sea.material = grounds[themeName] ??= theme.ground(time, centres);
      S.hexes.forEach((h, i) => {
        const { x, y: z } = T.H[i], col = [['#2f7f50', '#4aa868'], ['#8a83a6', '#aea8c6'], ['#e9cf95', '#f6e3b4'], ['#ee8f85', '#ffb3a8'], ['#eed59c', '#fbe9bd']][h.type < 0 ? 4 : h.type];
        if (theme) { theme.tile(h, i, x, z, kits); if (h.type >= 0) token(); return; }
        land.add(cyl(1, 1.2, LAND + .25, 6), ['#d9b878', '#ffe7ae'], { p: [x, (LAND - .25) / 2, z] });
        const wet = h.type === 2 || h.type < 0;
        if (!wet) land.add(cyl(.84, .89, TOP - LAND, 6), col, { p: [x, (LAND + TOP) / 2, z] });
        else {
          const rim = new THREE.RingGeometry(.72, .89, 6, 1, PI / 6).rotateX(-PI / 2);
          land.add(rim, col[1], { p: [x, TOP, z] }).add(new THREE.CylinderGeometry(.89, .9, .06, 6, 1, true), col, { p: [x, .33, z] });
          land.add(cyl(.74, .74, .01, 6), h.type < 0 ? '#1795a3' : '#0a6a62', { p: [x, LAND + .005, z] });
          water.add(new THREE.CircleGeometry(.74, 6, PI / 6).rotateX(-PI / 2), h.type < 0 ? '#2fc4cc' : '#0b9485', { p: [x, TOP - .015, z] });
        }
        if (h.type < 0) {
          const k = kit(); boat(k, new THREE.Matrix4());
          const m = shadowed(new THREE.Mesh(k.geo(), sailMat.clone())); m.material.side = THREE.DoubleSide;
          m.position.set(x - .1, TOP - .02, z - .1); m.rotation.y = hash(i, 2) * 6; m.scale.setScalar(1.15); world.add(m); boats.push(m);
          for (let j = 0; j < 3; j++) { const a = hash(i, j) * 6.3; land.add(lumpy(new THREE.DodecahedronGeometry(.07), .5, j), ['#8d86a8', '#d9d4ea'], { p: [x + Math.cos(a) * .7, TOP, z + Math.sin(a) * .7] }); }
          return;
        }
        const n = [8, 6, 9, 5][h.type];
        for (let j = 0; j < n; j++) {
          const a = (j + hash(i, j) * .5) / n * PI * 2 + hash(i, 77) * 6, r = .55 + hash(i, j, 3) * .08;
          const base = place(x + Math.cos(a) * r, h.type === 2 ? LAND : TOP - .01, z + Math.sin(a) * r, hash(i, j, 5) * 6, .78 + hash(i, j, 7) * .4);
          if (h.type === 0) mangrove(land, base, i * 9 + j);
          if (h.type === 1) crag(land, base, i * 9 + j);
          if (h.type === 2) frond(weed, base, i * 9 + j);
          if (h.type === 3) clam(land, gloss, place(x + Math.cos(a) * r, TOP, z + Math.sin(a) * r, (hash(i, j, 5) - .5) * 1.4, .95 + hash(i, j, 7) * .3));
        }
        token();
        function token() {
        const copies = Tidebell.COPIES(h.num), g = new THREE.Group();
        g.add(shadowed(new THREE.Mesh(new THREE.CylinderGeometry(.27, .27, .05, 28).rotateX(PI / 2), new THREE.MeshStandardMaterial({ color: '#d9b36c', roughness: .7 }))));
        const face = new THREE.Mesh(new THREE.CircleGeometry(.255, 28), new THREE.MeshBasicMaterial({ map: tokenTexture(h.num, copies), toneMapped: false }));
        face.position.z = .027; g.add(face);
        g.position.set(x, TOP + .22, z); g.rotation.order = 'YXZ'; world.add(g);
        tokens.push({ g, num: h.num, hex: i, kick: 9 });
        }
      });
      for (const v of S.piers) {
        const V = T.V[v]; let dx = 0, dz = 0;
        for (const h of V.hexes) { dx += V.x - T.H[h].x; dz += V.y - T.H[h].y; }
        const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const base = place(V.x, 0, V.y, Math.atan2(-dz, dx));
        if (theme) theme.pier(kits, base, v);
        else { for (let j = 0; j < 9; j++) land.add(box(.075, .03, .24), j % 2 ? '#c08552' : '#a86f43', { p: [.18 + j * .09, .24, 0], base });
        for (const x of [.3, .62, .92]) for (const z of [-.11, .11]) land.add(cyl(.022, .025, .5, 6), '#5f3b25', { p: [x, .1, z], base }); }
        const s = labelSprite('2:1'); s.position.set(V.x + dx * .85, theme ? .78 : .62, V.y + dz * .85); world.add(s);
      }
      const bellGeo = new THREE.LatheGeometry((theme?.bloom || [[0, 0], [.03, 0], [.055, -.03], [.07, -.1], [.085, -.14], [.115, -.17], [.1, -.17], [0, -.15]]).map(p => new THREE.Vector2(...p)), 18);
      S.bells.forEach(b => {
        const V = T.V[b.v], g = new THREE.Group(), k = kit();
        if (theme) theme.bellFrame(k, b.v);
        else { k.add(lumpy(cyl(.2, .24, .1, 9), .1, b.v), ['#8d86a8', '#d9d4ea'], { p: [0, .04, 0] });
        for (const s of [-1, 1]) k.add(box(.035, .42, .05), WOOD, { p: [s * .15, .28, 0] });
        k.add(box(.42, .045, .07), '#6b4129', { p: [0, .5, 0] }); }
        g.add(shadowed(new THREE.Mesh(k.geo(), mat)));
        const bell = shadowed(new THREE.Mesh(bellGeo, theme ? petal : gold)); bell.position.set(theme ? .08 : 0, theme ? .55 : .47, 0); bell.material.side = THREE.DoubleSide; g.add(bell);
        const flag = shadowed(new THREE.Mesh(kit().add(cyl(.008, .008, .24, 5), DARK, { p: [0, .12, 0] }).geo(), mat)); flag.position.set(theme ? -.02 : 0, theme ? .55 : .52, 0);
        const cloth = new THREE.Mesh(box(.2, .12, .012), new THREE.MeshStandardMaterial({ roughness: .8 })); cloth.position.set(.1, .18, 0); flag.add(cloth);
        flag.visible = false; g.add(flag); g.position.set(V.x, LAND, V.y); world.add(g);
        bells.push({ g, bell, flag, cloth, owner: null, swing: 0 });
      });
      if (theme) ticker = theme.outside(world, T, S, time, kits, { haloMap });
      for (const [k, m, cast] of [[glow, glowMat, false], [land, mat, true], [gloss, shiny, true], [weed, sway, true], [water, pool, false]]) {
        const mesh = new THREE.Mesh(k.geo(), m); mesh.castShadow = cast; mesh.receiveShadow = true; world.add(mesh);
      }
      const ringGeo = new THREE.RingGeometry(.8, .93, 6, 1, PI / 6).rotateX(-PI / 2);
      rings = T.H.map(h => { const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#fff2a8', transparent: true, opacity: 0, depthWrite: false, toneMapped: false })); m.position.set(h.x, TOP + .012, h.y); m.visible = false; world.add(m); return m; });
    }

    /* ---- Particles: dust, sparkles, petals and confetti share one pool ---- */
    const MAX = 420, bits = [], pg = new THREE.BufferGeometry(), pa = {};
    for (const [k, n] of [['position', 3], ['tint', 3], ['look', 2]]) pg.setAttribute(k, pa[k] = new THREE.BufferAttribute(new Float32Array(MAX * n), n).setUsage(THREE.DynamicDrawUsage));
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { uS: { value: 500 } },
      vertexShader: 'attribute vec3 tint; attribute vec2 look; uniform float uS; varying vec3 vT; varying float vA; void main(){ vT = tint; vA = look.y; vec4 m = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * m; gl_PointSize = look.x * uS / -m.z; }',
      fragmentShader: 'varying vec3 vT; varying float vA; void main(){ float d = length(gl_PointCoord - .5); if (d > .5) discard; gl_FragColor = vec4(vT, vA * smoothstep(.5, .36, d)); \n#include <colorspace_fragment>\n}' });
    const cloud = new THREE.Points(pg, pm); cloud.frustumCulled = false; cloud.renderOrder = 8; scene.add(cloud);
    const tint = new THREE.Color(), R = (a, b) => a + Math.random() * (b - a);
    function emit(p, v, color, { size = .06, life = 1, grav = 2.5, drag = 1, flutter = 0 } = {}) {
      if (reduced) return; if (bits.length >= MAX) bits.shift();
      tint.set(color); bits.push({ p, v, c: [tint.r, tint.g, tint.b], size, life, age: 0, grav, drag, flutter, seed: Math.random() * 9 });
    }
    function burst(x, y, z, colors, n, { speed = 1, up = 1, ...o } = {}) {
      for (let i = 0; i < n; i++) { const a = Math.random() * PI * 2, s = R(.4, 1) * speed; emit([x + Math.cos(a) * .1, y, z + Math.sin(a) * .1], [Math.cos(a) * s, R(.3, 1) * up, Math.sin(a) * s], colors[i % colors.length], { ...o, size: (o.size || .06) * R(.6, 1.3), life: (o.life || 1) * R(.7, 1.2) }); }
    }
    let party = null, drift = 0, shake = 0;
    function stepBits(dt, t) {
      drift -= dt;
      if (drift < 0 && theme && nightNow < .6) { drift = .32; emit([R(-6, 6), R(1.6, 3), R(-5, 5)], [R(.1, .3), R(-.05, .05), R(-.1, .1)], ['#ffffff', '#ffd9e8', '#fff3b0'][Math.floor(R(0, 3))], { size: .05, life: 6, grav: .06, drag: .1, flutter: .4 }); }
      if (party) { party.t += dt; party.n += dt * (party.t < 7 ? 42 : 7); while (party.n > 1) { party.n--; emit([home.x + R(-5, 5), R(3.5, 5), R(-4, 4)], [R(-.3, .3), -.3, R(-.3, .3)], party.colors[Math.floor(R(0, party.colors.length))], { size: .11, life: 4.5, grav: .5, drag: .9, flutter: 1.4 }); } }
      for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; b.age += dt; if (b.age > b.life) bits.splice(i, 1); }
      bits.forEach((b, i) => {
        const k = Math.exp(-b.drag * dt); b.v[1] -= b.grav * dt; for (let j = 0; j < 3; j++) { b.v[j] *= k; b.p[j] += b.v[j] * dt; }
        if (b.flutter) { b.p[0] += Math.sin(t * 2.3 + b.seed) * b.flutter * dt * .5; b.p[2] += Math.cos(t * 1.9 + b.seed) * b.flutter * dt * .5; }
        if (b.p[1] < .04) { b.p[1] = .04; b.v[0] *= .8; b.v[2] *= .8; }
        const q = b.age / b.life; pa.position.setXYZ(i, ...b.p); pa.tint.setXYZ(i, ...b.c); pa.look.setXY(i, b.size, Math.min(1, q * 8) * Math.min(1, (1 - q) * 2.5));
      });
      pg.setDrawRange(0, bits.length); for (const k in pa) pa[k].needsUpdate = true;
    }

    /* ---- Bring the scene in line with the game state ---- */
    let pulse = 9, called = null, nightGoal = 0, nightNow = null;
    const edgePose = e => { const a = T.V[T.E[e].a], b = T.V[T.E[e].b]; return [(a.x + b.x) / 2, (a.y + b.y) / 2, -Math.atan2(b.y - a.y, b.x - a.x)]; };
    function sync(S, { list, kind, fresh, newTide, color, look = 'beach', night = 0 }) {
      themeName = look; theme = Board3D.themes[look] || null; nightGoal = night; if (nightNow === null) nightNow = night;
      const key = look + S.hexes.map(h => h.q + ',' + h.r + ',' + h.type + ',' + h.num).join(';');
      const isNew = key !== mapKey;
      if (isNew) { mapKey = key; party = null; bits.length = 0; buildWorld(S); fit(); if (!reduced) { cur.az = goal.az + .9; cur.zoom = 1.9; } }
      const want = new Map();
      S.edges.forEach((p, e) => { if (p !== null) want.set('e' + e + ':' + p, { kind: 'walk', p, e }); });
      S.verts.forEach((x, v) => { if (x) want.set('v' + v + ':' + x.p + ':' + x.lvl, { kind: x.lvl === 2 ? 'light' : 'hut', p: x.p, v }); });
      for (const [k, o] of pieces) if (!want.has(k)) { world.remove(o.g); pieces.delete(k); }
      for (const [k, w] of want) if (!pieces.has(k)) {
        const g = new THREE.Group(); g.add(shadowed(new THREE.Mesh(model(w.kind, color(w.p)), pieceMat)));
        if (w.kind === 'walk') { const [x, z, a] = edgePose(w.e); g.position.set(x, LAND, z); g.rotation.y = a; }
        else { g.position.set(T.V[w.v].x, LAND, T.V[w.v].y); g.scale.setScalar(1.12); }
        const o = { g, y: LAND, s: w.kind === 'walk' ? 1 : 1.12, heavy: w.kind, c: color(w.p), t: !isNew && !reduced && k.startsWith(fresh + ':') ? 0 : 1 };
        if (w.kind !== 'walk') { const s = new THREE.Sprite(haloMat); s.scale.setScalar(w.kind === 'light' ? 1.3 : .8); s.position.set(0, w.kind === 'light' ? (theme ? .5 : .74) : .2, theme && w.kind === 'hut' ? .2 : 0); g.add(s); }
        if (w.kind === 'light' && !theme) {
          const lamp = new THREE.Mesh(new THREE.SphereGeometry(.055, 10, 8), lampMat); lamp.position.y = .735; g.add(lamp);
          o.beam = new THREE.Group(); o.beam.position.y = .735;
          for (const s of [-1, 1]) { const b = new THREE.Mesh(new THREE.ConeGeometry(.13, .75, 14, 1, true), beamMat); b.rotation.z = s * PI / 2; b.position.x = s * .42; o.beam.add(b); }
          g.add(o.beam);
        }
        world.add(g); pieces.set(k, o);
      }
      S.bells.forEach((b, i) => {
        const o = bells[i];
        if (o.owner !== b.owner) { o.owner = b.owner; o.flag.visible = b.owner !== null; if (b.owner !== null) { o.cloth.material.color.set(color(b.owner)); if (!isNew) { o.swing = 1; const p = o.g.position; setTimeout(() => burst(p.x, LAND + .6, p.z, [color(b.owner), '#ffe27a', '#ffffff'], 34, { speed: 1.2, up: 2.6, size: .07, life: 1.3 }), 260); } } }
      });
      if (crabTo !== S.crab) { crabFrom = crabTo; crabTo = S.crab; crabT = crabFrom === null || reduced ? 1 : 0; }
      called = S.tide;
      rings.forEach((r, i) => { r.visible = !!called && S.hexes[i].num === called && i !== S.crab; });
      if (newTide) { pulse = 0; tokens.forEach(t => { if (t.num === called && t.hex !== S.crab) t.kick = 0; }); bells.forEach(b => { b.swing = Math.max(b.swing, .35); }); }
      setSpots(list, kind, color(S.turn));
    }

    /* ---- Legal spots ---- */
    const flat = (c, o) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthTest: false, depthWrite: false, toneMapped: false, fog: false });
    const sm = { rim: flat('#0d3440', .9), on: flat('#ffffff', .95), hot: flat('#ffd23f', 1), hex: flat('#ffffff', .1), hexHot: flat('#fff2a8', .5), ring: flat('#ffffff', .9) };
    const sg = { dot: new THREE.CircleGeometry(.11, 24).rotateX(-PI / 2), dotRim: new THREE.CircleGeometry(.15, 24).rotateX(-PI / 2), ring: new THREE.RingGeometry(.27, .35, 32).rotateX(-PI / 2),
      bar: new THREE.PlaneGeometry(.42, .11).rotateX(-PI / 2), barRim: new THREE.PlaneGeometry(.5, .19).rotateX(-PI / 2), hex: new THREE.CircleGeometry(.89, 6, PI / 6).rotateX(-PI / 2) };
    function setSpots(list, kind, c) {
      spotGroup.clear(); spots = []; hover = -1; dropGhost();
      el.style.cursor = '';
      for (const s of list) {
        const g = new THREE.Group(); let top;
        const put = (geo, m, order) => { const x = new THREE.Mesh(geo, m); x.renderOrder = order; g.add(x); return x; };
        if (s.k === 'h') { top = put(sg.hex, sm.hex, 5); g.position.set(T.H[s.id].x, TOP + .02, T.H[s.id].y); }
        else if (s.k === 'e') { const [x, z, a] = edgePose(s.id); put(sg.barRim, sm.rim, 5); top = put(sg.bar, sm.on, 6); g.position.set(x, LAND + .06, z); g.rotation.y = a; }
        else if (kind === 'light') { top = put(sg.ring, sm.ring, 6); g.position.set(T.V[s.id].x, LAND + .05, T.V[s.id].y); }
        else { put(sg.dotRim, sm.rim, 5); top = put(sg.dot, sm.on, 6); g.position.set(T.V[s.id].x, LAND + .06, T.V[s.id].y); }
        spotGroup.add(g); spots.push({ ...s, g, top, rest: top.material, kind, c });
      }
    }
    function dropGhost() { if (ghost) { scene.remove(ghost); ghost.material.dispose(); ghost = null; } }
    function setHover(i) {
      if (i === hover) return;
      if (spots[hover]) spots[hover].top.material = spots[hover].rest;
      dropGhost(); hover = i;
      const s = spots[i]; el.style.cursor = s ? 'pointer' : '';
      if (!s) return;
      s.top.material = s.k === 'h' ? sm.hexHot : sm.hot;
      if (s.k === 'h') return;
      ghost = new THREE.Mesh(model(s.kind, s.c), new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: .7 }));
      ghost.position.copy(s.g.position); ghost.position.y = LAND; ghost.rotation.y = s.g.rotation.y; if (s.k === 'v') ghost.scale.setScalar(1.12);
      scene.add(ghost);
    }
    const vec = new THREE.Vector3(), ray = new THREE.Raycaster();
    let W = 1, H = 1;
    const project = (x, y, z) => { vec.set(x, y, z).project(cam); return [(vec.x + 1) / 2 * W, (1 - vec.y) / 2 * H]; };
    function pickAt(px, py, reach) {
      if (!spots.length) return -1;
      if (spots[0].k === 'h') {
        ray.setFromCamera(new THREE.Vector2(px / W * 2 - 1, 1 - py / H * 2), cam);
        const hit = ray.intersectObjects(spots.map(s => s.top))[0];
        return hit ? spots.findIndex(s => s.top === hit.object) : -1;
      }
      let best = -1, bd = reach;
      spots.forEach((s, i) => { const [x, y] = project(...s.g.position); const d = Math.hypot(x - px, y - py); if (d < bd) { bd = d; best = i; } });
      return best;
    }

    /* ---- Camera: smooth orbit, zoom and pan ---- */
    const goal = { az: 0, el: .92, zoom: 1, x: 0, z: 0 }, cur = { ...goal };
    let home = { d: 14, x: 0, z: 0 }, moved = false;
    const aim = o => {
      const d = home.d * o.zoom, c = Math.cos(o.el);
      cam.position.set(o.x + Math.sin(o.az) * c * d, LAND + Math.sin(o.el) * d, o.z + Math.cos(o.az) * c * d);
      cam.lookAt(o.x, LAND, o.z); cam.updateMatrixWorld();
    };
    const reach = (v, h) => 1.1 / Math.hypot(v.x - h.x, v.y - h.y); // how far the piers reach past the coast
    function fit(elev) { // frame the whole island, leaving room for the status line
      if (!T) return;
      const o = { az: 0, el: elev ?? (W < H ? 1.08 : .92), zoom: 1, x: 0, z: 0 };
      const top = 1 - 2 * 58 / H, bottom = -1 + 2 * (W < 640 ? 54 : 20) / H, pts = T.V.flatMap(v => [[v.x, 0, v.y], [v.x, .9, v.y]]);
      const sp = T.V.length ? T.V : []; for (const v of sp) if (v.hexes.length < 3) { const h = T.H[v.hexes[0]]; const o = reach(v, h); pts.push([v.x + o * (v.x - h.x), 1, v.y + o * (v.y - h.y)], [v.x + o * (v.x - h.x), .3, v.y + o * (v.y - h.y)]); }
      home.d = 14;
      for (let i = 0; i < 24; i++) {
        aim(o);
        let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
        for (const p of pts) { vec.set(...p).project(cam); x0 = Math.min(x0, vec.x); x1 = Math.max(x1, vec.x); y0 = Math.min(y0, vec.y); y1 = Math.max(y1, vec.y); }
        const hh = Math.tan(cam.fov * PI / 360) * home.d;
        o.x += (x0 + x1) / 2 * hh * cam.aspect * .8;
        o.z -= ((y0 + y1) - (top + bottom)) / 2 * hh / Math.sin(o.el) * .8;
        home.d *= 1 + (Math.max((x1 - x0) / 1.92, (y1 - y0) / (top - bottom)) - 1) * .8;
      }
      home.x = o.x; home.z = o.z;
      Object.assign(goal, o); moved = false;
      sun.target.position.set(o.x * .5, 0, 0);
    }
    const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
    function tidy() { goal.el = clamp(goal.el, .35, 1.5); goal.zoom = clamp(goal.zoom, .3, 1.5); goal.x = clamp(goal.x, home.x - 5, home.x + 5); goal.z = clamp(goal.z, home.z - 5, home.z + 5); moved = true; }
    function pan(dx, dy) {
      const k = 2 * Math.tan(cam.fov * PI / 360) * home.d * goal.zoom / H, a = goal.az, v = dy * k / Math.sin(goal.el), u = dx * k;
      goal.x -= Math.cos(a) * u + Math.sin(a) * v; goal.z -= -Math.sin(a) * u + Math.cos(a) * v;
    }
    const ptr = new Map(); let drag = 0, pinch = null;
    const local = e => { const r = el.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    el.addEventListener('contextmenu', e => e.preventDefault());
    el.addEventListener('pointerdown', e => {
      try { el.setPointerCapture(e.pointerId); } catch {}
      const [x, y] = local(e); if (!ptr.size) drag = 0;
      ptr.set(e.pointerId, { x, y, sx: x, sy: y, right: e.button === 2 || e.shiftKey }); pinch = null;
      if (ptr.size > 1) drag = 99;
    });
    el.addEventListener('pointermove', e => {
      const [x, y] = local(e), p = ptr.get(e.pointerId);
      if (!p) { if (e.pointerType === 'mouse') setHover(pickAt(x, y, 30)); return; }
      const dx = x - p.x, dy = y - p.y; p.x = x; p.y = y;
      drag = Math.max(drag, Math.hypot(x - p.sx, y - p.sy));
      if (ptr.size === 2) {
        const [a, b] = [...ptr.values()], n = { d: Math.hypot(a.x - b.x, a.y - b.y), x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, r: Math.atan2(a.y - b.y, a.x - b.x) };
        if (pinch) { goal.zoom *= pinch.d / Math.max(20, n.d); let r = n.r - pinch.r; if (r > PI) r -= 2 * PI; if (r < -PI) r += 2 * PI; goal.az += r; pan(n.x - pinch.x, n.y - pinch.y); tidy(); }
        pinch = n;
      } else if (drag > 7) { setHover(-1); if (p.right) pan(dx, dy); else { goal.az -= dx * .006; goal.el += dy * .005; } tidy(); }
    });
    const up = e => {
      const p = ptr.get(e.pointerId); ptr.delete(e.pointerId); pinch = null;
      if (!p || ptr.size || e.type === 'pointercancel' || drag > 7 || p.right) return;
      const i = pickAt(p.x, p.y, e.pointerType === 'mouse' ? 30 : 38);
      if (i >= 0) onPick(spots[i]);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { if (!ptr.size) setHover(-1); });
    el.addEventListener('wheel', e => { e.preventDefault(); goal.zoom *= Math.exp(clamp(e.deltaY, -120, 120) * .0014); tidy(); }, { passive: false });
    el.addEventListener('keydown', e => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (step && spots.length) { e.preventDefault(); setHover((hover + step + spots.length + (hover < 0 && step < 0 ? 1 : 0)) % spots.length); onHover?.(spots[hover]); }
      if ((e.key === 'Enter' || e.key === ' ') && spots[hover]) { e.preventDefault(); onPick(spots[hover]); }
    });

    /* ---- Frame loop, which eases off on slow machines ---- */
    let ratio = Math.min(devicePixelRatio || 1, 2), slow = 0, last = 0;
    function size() {
      const r = host.getBoundingClientRect(); if (!r.width || !r.height) return;
      const first = W === 1; W = r.width; H = r.height;
      renderer.setPixelRatio(ratio); renderer.setSize(W, H); cam.aspect = W / H; pm.uniforms.uS.value = H * ratio / (2 * Math.tan(cam.fov * PI / 360)); cam.updateProjectionMatrix();
      if (!moved) { fit(); if (!first) Object.assign(cur, goal); }
    }
    // Day, sunset, night: light, sky and glow all follow one number from 0 to 1
    const col = (a, b, c) => [a, b, c].map(x => new THREE.Color(x)), tmp = new THREE.Color();
    const SUN = col('#ffe6bd', '#ffb877', '#c3d2f5'), TOPL = col('#dff6ff', '#ffe0cf', '#8fa6d8'), LOW = col('#3c7f86', '#7d8468', '#2b4250');
    const skies = { beach: col('#9fdcdf', '#f5b58a', '#101d38') }; let shown = '';
    function daylight(n) {
      if (shown === themeName + n.toFixed(3)) return; shown = themeName + n.toFixed(3);
      const a = n < .5 ? 0 : 1, f = n < .5 ? n * 2 : n * 2 - 1, mix = s => tmp.copy(s[a]).lerp(s[a + 1], f), num = (x, y, z) => { const v = [x, y, z]; return v[a] + (v[a + 1] - v[a]) * f; };
      sun.color.copy(mix(SUN)); sun.intensity = num(3.3, 3.7, 1.25); hemi.color.copy(mix(TOPL)); hemi.groundColor.copy(mix(LOW)); hemi.intensity = num(1.05, 1.35, .85);
      sun.position.set(num(-7, -10, 6), num(11, 7.5, 11), num(5, 3, 4)); seaMat.roughness = num(.22, .3, .55);
      const sky = mix(skies[themeName] ??= col(...theme.sky)); scene.background.copy(sky); scene.fog.color.copy(sky);
      glowLevel.value = Math.max(0, n - .3) * 1.4; haloMat.opacity = Math.max(0, n - .35) * 1.2; petal.emissiveIntensity = .1 + n * .9;
      for (const m of [shiny, gold, pool]) m.envMapIntensity = 1 - n * .75;
      beamMat.opacity = .12 + n * .25;
    }
    const bounce = t => t < .6 ? 1 - (t / .6) ** 2 : .12 * Math.sin((t - .6) / .4 * PI);
    function spot(h) { const a = cur.az; return [T.H[h].x + Math.sin(a) * .42, T.H[h].y + Math.cos(a) * .42]; }
    function frame(now) {
      requestAnimationFrame(frame);
      if (document.hidden || !T) { last = now; return; }
      const real = now - last, dt = Math.min(.05, real / 1000); last = now;
      if (real < 400) slow = real > 30 ? slow + 1 : Math.max(0, slow - 2);
      if (slow > 45) { slow = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .5); size(); } else if (sun.castShadow && sun.shadow.mapSize.x > 1024) { sun.shadow.mapSize.set(1024, 1024); sun.shadow.map?.dispose(); sun.shadow.map = null; } }
      if (!reduced) time.value += dt;
      const t = time.value, e = reduced ? 1 : 1 - Math.exp(-dt * 7);
      if (party && !ptr.size && !reduced) goal.az += dt * .14;
      for (const k in goal) cur[k] += (goal[k] - cur[k]) * e;
      aim(cur);
      if (shake > .001 && !reduced) { shake *= Math.exp(-dt * 9); cam.position.y += Math.sin(now * .07) * shake; cam.updateMatrixWorld(); }
      if (!reduced) stepBits(dt, t);
      pulse += dt;
      nightNow += (nightGoal - nightNow) * (reduced ? 1 : 1 - Math.exp(-dt * 1.3)); if (Math.abs(nightGoal - nightNow) < .002) nightNow = nightGoal;
      daylight(nightNow); haloMat.opacity = Math.max(0, nightNow - .35) * 1.2 * (1 + Math.sin(t * 5.1) * .04 + Math.sin(t * 8.7) * .03); ticker?.(t, nightNow);
      const glow = pulse < 2.4 && !reduced ? .55 + .45 * Math.cos(pulse * 7) : .5;
      rings.forEach(r => { r.material.opacity = glow; });
      for (const k of tokens) {
        k.kick += dt; const b = k.kick < .7 && !reduced ? Math.sin(k.kick / .7 * PI) : 0;
        k.g.rotation.set(-cur.el * .8, cur.az, 0); k.g.position.y = TOP + .22 + Math.max(0, .9 - cur.el) * .75 + b * .35; // rises above the trees at low angles k.g.scale.setScalar(1 + b * .3);
      }
      for (const o of pieces.values()) {
        if (o.t < 1) { // fall, then squash on landing
          const was = o.t; o.t = Math.min(1, o.t + dt * 1.9); o.g.position.y = o.y + bounce(o.t) * 1.6;
          const q = o.t > .6 ? Math.sin((o.t - .6) / .4 * PI * 2) * (1 - o.t) * .55 : -.1; o.g.scale.set(o.s * (1 + q * .6), o.s * (1 - q), o.s * (1 + q * .6));
          if (was < .6 && o.t >= .6) { const p = o.g.position, big = o.heavy !== 'walk'; burst(p.x, LAND + .06, p.z, theme ? ['#b98d5c', '#e0bd88', '#86b551'] : ['#ffe7ae', '#fff8e6', '#d9b878'], big ? 22 : 10, { speed: big ? 1.3 : .8, up: .9, size: .085, life: .7, grav: 1.6, drag: 3 }); if (o.heavy === 'light') burst(p.x, LAND + .8, p.z, [o.c, '#ffe27a', '#ffffff'], 30, { speed: 1, up: 1.8, size: .06, life: 1.3 }); shake = big ? .05 : .018; }
          if (o.t === 1) o.g.scale.setScalar(o.s);
        }
        if (o.beam) o.beam.rotation.y = t * .8;
      }
      for (const b of bells) {
        b.swing *= Math.exp(-dt * .9); b.bell.rotation.x = reduced ? 0 : Math.sin(t * 7) * b.swing * .8; b.g.rotation.y = cur.az; b.cloth.rotation.y = Math.sin(t * 3) * .25;
      }
      boats.forEach((b, i) => { b.rotation.z = Math.sin(t * 1.3 + i) * .07; b.position.y = TOP - .02 + Math.sin(t * 1.7 + i) * .012; });
      if (crabTo !== null) {
        crabT = Math.min(1, crabT + dt * 1.25);
        const [x, z] = spot(crabTo), [fx, fz] = crabT < 1 ? spot(crabFrom) : [x, z], k = crabT * crabT * (3 - 2 * crabT);
        crab.position.set(fx + (x - fx) * k, TOP + .04 + Math.sin(k * PI) * 1.5 + Math.abs(Math.sin(t * 2.4)) * .02, fz + (z - fz) * k);
        if (crabT === 1 && !crab.down) { crab.down = true; burst(x, TOP + .05, z, theme ? ['#b98d5c', '#86b551'] : ['#ffe7ae', '#fff8e6'], 14, { speed: 1, up: .9, size: .08, life: .6, drag: 3 }); shake = .035; } if (crabT < 1) crab.down = false;
        crab.rotation.y = cur.az + Math.sin(t * .8) * .15;
        crab.tick?.(t); crab.claws?.forEach((c, i) => { c.rotation.z = Math.sin(t * 3 + i * 2) * .18; });
      }
      const p = reduced ? 1 : 1 + Math.sin(now / 190) * .13;
      for (const s of spots) if (s.k !== 'h') s.g.scale.setScalar(p);
      renderer.render(scene, cam);
    }
    new ResizeObserver(size).observe(host); size();
    requestAnimationFrame(frame);
    return {
      sync, el,
      celebrate(colors) { party = { t: 0, n: 0, colors }; },
      hexOnScreen: h => project(T.H[h].x, TOP + .3, T.H[h].y),
      reset() { fit(); },
      top() { fit(1.5); },
      vertexOnScreen: v => project(T.V[v].x, LAND + .6, T.V[v].y),
      spotsOnScreen: () => spots.map(s => ({ k: s.k, id: s.id, at: project(...s.g.position) })),
      stats: () => ({ ...renderer.info.render, ratio }),
    };
  }
  return { create, themes: {}, tools: { kit, box, cyl, ball, lumpy, place, hash, shadowed, LAND, TOP } };
})();
