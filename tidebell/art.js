// All Tidebell artwork, drawn as SVG strings. Light falls from the upper left.
const Art = (() => {
  const COLORS = [{ n: 'Coral', c: '#f0443a' }, { n: 'Indigo', c: '#4a3fc4' }, { n: 'Sunflower', c: '#ffc21a' }, { n: 'White', c: '#ffffff' }];
  const INK = '#0d3440';
  const FILL = ['#3f9a62', '#9d97b5', '#1fa79a', '#f59c93'], CARD = ['#8fd19a', '#cfc9de', '#8fdccb', '#ffc6bd'];
  const icons = [
    `<path d="M5 20 20 7l7 7-15 13z" fill="#a5673f"/><path d="M5 20 20 7l3 3L8 23z" fill="#c98a58"/><ellipse cx="8.500" cy="23.500" rx="3" ry="5.200" transform="rotate(-45 8.500 23.500)" fill="#f3d3a0"/><path d="m19 8-2-5 5 1z" fill="#3f9a62"/>`,
    `<path d="M4 25 8 12l9-7 9 8 2 12z" fill="#7d769c"/><path d="m8 12 9-7 1 9-8 5z" fill="#c9c3dd"/><path d="m18 14 8-1 2 12H15z" fill="#5f587e"/>`,
    `<path d="M15 29C9 22 19 18 13 11 11 8 13 5 15 3c0 5 6 7 5 13-1 5-4 7-2 13z" fill="#0c7d6b"/><path d="M14 22c-6 0-8-4-8-8 5 0 8 3 8 8zM18 17c5 0 8-4 8-8-5 0-8 3-8 8z" fill="#35b985"/>`,
    `<path d="M3 17c0 8 6 11 13 11s13-3 13-11z" fill="#d9655d"/><path d="M3 15C4 6 10 3 16 3s12 3 13 12z" fill="#ffafa3"/><path d="M10 14 8 6M16 14V4M22 14l2-8" stroke="#d9655d" stroke-width="1.500"/><circle cx="16" cy="17" r="5.500" fill="#fffdf6"/><circle cx="14" cy="15" r="1.600" fill="#fff"/><path d="M12 20a5.500 5.500 0 0 0 9-1 7 7 0 0 1-9 1z" fill="#dccfe0"/>`];
  const garden = [
    `<path d="M4 27 24 7l3 3L7 29z" fill="#7b5231"/><path d="M4 27 24 7l1.500 1.500L5.500 28z" fill="#b5834f"/><path d="m14 17-2-9M19 12l8 1" stroke="#7b5231" stroke-width="2.500" stroke-linecap="round"/><path d="M12 9C6 9 5 4 6 2c5 0 7 3 6 7zM26 13c1 5 4 5 5 4 0-4-2-5-5-4z" fill="#5da43a"/>`,
    `<ellipse cx="13" cy="20" rx="11" ry="8" fill="#6f7c88"/><ellipse cx="11" cy="17.500" rx="7" ry="4" fill="#b9c5cd"/><ellipse cx="24" cy="24" rx="6.500" ry="4.500" fill="#93877e"/><ellipse cx="23" cy="22.500" rx="3.500" ry="2" fill="#d9cfc4"/>`,
    `<path d="M16 17c0 6 1 9 4 13" stroke="#3b7d2f" stroke-width="2.500" fill="none"/><path d="M16 17C8 14 8 5 12 4c2-.5 4 2 4 3 0-1 2-3.500 4-3 4 1 4 10-4 13z" fill="#6cc04e"/><path d="M16 17C8 21 2 17 3 13c.5-2 4-3 5-2 4 1 7 3 8 6zM16 17c8 4 14 0 13-4-.5-2-4-3-5-2-4 1-7 3-8 6z" fill="#3f9a3c"/>`,
    `<path d="M16 3C10 12 7 15 7 20a9 9 0 0 0 18 0c0-5-3-8-9-17z" fill="#5db9e8"/><path d="M16 3C10 12 7 15 7 20c0 2 1 4 2 5.500C10 17 15 12 16 3z" fill="#a9e3fb"/><ellipse cx="12.500" cy="20" rx="2" ry="3.500" fill="#fff"/>`];
  const toad = `<ellipse cy="5" rx="21" ry="13" fill="#7d8c37" stroke="${INK}" stroke-width="2"/><ellipse cy="10" rx="14" ry="7" fill="#f0e3ac"/><circle cx="-9" cy="-9" r="7" fill="#7d8c37" stroke="${INK}" stroke-width="2"/><circle cx="9" cy="-9" r="7" fill="#7d8c37" stroke="${INK}" stroke-width="2"/><circle cx="-9" cy="-9" r="4.500" fill="#ffcf3a"/><circle cx="9" cy="-9" r="4.500" fill="#ffcf3a"/><path d="M-12-9h6M6-9h6" stroke="#1c1608" stroke-width="2.500"/><path d="M-13 3q13 7 26 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  let look = 'beach';
  const icon = r => `<svg viewBox="0 0 32 32" aria-hidden="true">${(look === 'garden' ? garden : icons)[r]}</svg>`;
  const at = (x, y, k, g, cls = '') => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${k})"><g class="${cls}">${g}</g></g>`;

  const mangrove = `<path d="M-1 12C-2 5-1 0 0-5M0 4c-4 2-6 5-7 9M0 4c4 2 6 5 7 9" stroke="#7a4b30" stroke-width="2.500" fill="none"/><path d="M-13-3C-14-13-6-19 0-18c8-1 14 6 13 15-4 4-8 1-13 3-5-1-9 1-13-3z" fill="#1f6f47"/><path d="M-12-6c0-8 6-12 12-11 3 0 5 1 7 3-6 0-13 3-19 8z" fill="#69c07a"/>`;
  const rock = `<path d="M-17 12-12-5-3-15 6-8l8 6 4 14z" fill="#736c93"/><path d="m-12-5 9-10 2 12-9 7z" fill="#d6d1e6"/><path d="m-1-3 7-5 8 6 4 14H1z" fill="#58517a"/>`;
  const frond = `<path d="M0 14C-7 7 5 2-1-5c-3-4 0-9 2-12 0 6 7 8 5 15C5 4 1 6 3 14z" fill="#0b6f63"/><path d="M-1 6c-6 0-9-4-9-9 6 0 9 4 9 9zM4 0c5 0 9-4 9-9-6 0-9 4-9 9z" fill="#7fe0a8"/>`;
  const clam = icons[3];
  const scenes = [
    (x, y) => at(x - 21, y - 14, .85, mangrove) + at(x + 21, y - 16, .95, mangrove) + at(x, y - 27, .75, mangrove),
    (x, y) => at(x - 19, y - 16, .85, rock) + at(x + 17, y - 19, 1, rock),
    (x, y) => `<path d="M${x - 30} ${y - 5}q7-5 14 0t14 0 14 0 14 0" stroke="#a5efe0" stroke-width="2" fill="none"/>` + at(x - 20, y - 15, .9, frond) + at(x + 1, y - 27, .85, frond) + at(x + 21, y - 15, .95, frond),
    (x, y) => `<ellipse cx="${x}" cy="${y - 12}" rx="33" ry="13" fill="#ffc6bd"/>` + at(x - 30, y - 30, .85, clam) + at(x + 3, y - 34, .85, clam)];
  const pts = (x, y, r) => [0, 1, 2, 3, 4, 5].map(k => { const a = Math.PI / 180 * (60 * k - 30); return (x + r * Math.cos(a)).toFixed(1) + ',' + (y + r * Math.sin(a)).toFixed(1); }).join(' ');

  function tile(h, x, y, copies) {
    if (h.type < 0) return `<polygon points="${pts(x, y, 49)}" fill="#ffe9b8"/><polygon points="${pts(x, y, 41)}" fill="#7fdcd8"/><ellipse cx="${x}" cy="${y}" rx="25" ry="19" fill="#4cc3c7"/><path d="M${x - 14} ${y - 4}q5-4 10 0t10 0M${x - 8} ${y + 6}q5-4 10 0t10 0" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/>`;
    const dots = Array.from({ length: copies }, (_, i) => `<circle cx="${x + (i - (copies - 1) / 2) * 6}" cy="${y + 13}" r="2" fill="${copies === 3 ? '#c22f12' : INK}"/>`).join('');
    return `<polygon points="${pts(x, y, 49)}" fill="#ffe9b8"/><polygon points="${pts(x, y, 45)}" fill="${FILL[h.type]}"/>${scenes[h.type](x, y - 6)}<circle cx="${x}" cy="${y + 5}" r="16.500" fill="#0d344055"/><circle cx="${x}" cy="${y + 3}" r="16.500" fill="#fffdf6"/><text x="${x}" y="${y + 8}" font-size="20" fill="${copies === 3 ? '#c22f12' : INK}">${h.num}</text>${dots}`;
  }
  const hut = c => `<ellipse cy="11" rx="14" ry="4" fill="#0d344055"/><path d="M-8 2v9M8 2v9M0 3v9" stroke="#6b4129" stroke-width="3"/><path d="M-10-7H10V4H-10z" fill="#fff3d6" stroke="${INK}" stroke-width="2"/><path d="M-3-4h6v8h-6z" fill="${INK}"/><path d="M-14-6 0-18 14-6z" fill="${c}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/>`;
  const light = c => `<ellipse cy="11" rx="15" ry="4.500" fill="#0d344055"/><path d="M3-25 27-32V-16zM-3-25-27-32V-16z" fill="#fff6c2" opacity=".75"/><path d="M-9 11-6-18H6L9 11z" fill="${c}" stroke="${INK}" stroke-width="2.200" stroke-linejoin="round"/><path d="M-7.200-6H7.200l.9 8H-8.100z" fill="${c === '#ffffff' ? '#8fb6bd' : '#fff'}"/><path d="M-6-30H6v11H-6z" fill="#ffe26b" stroke="${INK}" stroke-width="2"/><path d="M-9-29 0-38 9-29z" fill="${INK}"/>`;
  const bell = c => `<circle r="16" fill="${c || '#0f7f93'}" stroke="${INK}" stroke-width="2.500"/><path d="M-9 6c3-3 2-6 3-10 1-5 11-5 12 0 1 4 0 7 3 10z" fill="#f2b51d" stroke="${INK}" stroke-width="1.800" stroke-linejoin="round"/><circle cy="8" r="2.600" fill="${INK}"/><path d="M-3-3c0-2 1-3 2-3" stroke="#fff" stroke-width="1.800" fill="none"/>`;
  const crab = `<ellipse cy="13" rx="20" ry="4" fill="#0d344055"/><path d="M-13 5-22 11M-12 9-18 15M13 5l9 6M12 9l6 6" stroke="#b32a12" stroke-width="3" stroke-linecap="round"/><path d="M-14-2C-22-5-26-12-20-18c0 4 3 5 5 3 2 5 1 9-1 13zM14-2c8-3 12-10 6-16 0 4-3 5-5 3-2 5-1 9 1 13z" fill="#ff6b4a" stroke="${INK}" stroke-width="1.800"/><ellipse cy="3" rx="17" ry="11" fill="#ff6b4a" stroke="${INK}" stroke-width="2"/><path d="M-12-1C-8-7 3-7 8-5-1-4-7-2-12-1z" fill="#ffa58c"/><path d="M-5-7v-6M5-7v-6" stroke="${INK}" stroke-width="2"/><circle cx="-5" cy="-14" r="4" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="5" cy="-14" r="4" fill="#fff" stroke="${INK}" stroke-width="1.500"/><circle cx="-4" cy="-13.500" r="1.700"/><circle cx="6" cy="-13.500" r="1.700"/><path d="M-6 6q6 4 12 0" stroke="${INK}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  const pier = (x, y, dx, dy) => {
    const X = x + dx * 30, Y = y + dy * 30;
    return `<path d="M${x} ${y}L${X} ${Y}" stroke="${INK}" stroke-width="12"/><path d="M${x} ${y}L${X} ${Y}" stroke="#c98a58" stroke-width="8"/><path d="M${x} ${y}L${X} ${Y}" stroke="#7a4b30" stroke-width="8" stroke-dasharray="1.500 5"/><circle cx="${X}" cy="${Y}" r="13" fill="#fffdf6" stroke="${INK}" stroke-width="2.500"/><text x="${X}" y="${Y + 5}" font-size="14" fill="${INK}">2:1</text>`;
  };
  return { COLORS, INK, CARD, icon, icons, at, tile, pts, hut, light, bell, crab, pier, get crabIcon() { return `<svg viewBox="-27 -21 54 40" aria-label="${look === 'garden' ? 'toad' : 'crab'}">${look === 'garden' ? toad : crab}</svg>`; }, setLook(l) { look = l; } };
})();
