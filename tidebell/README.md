# Tidebell

An original hex settlement and trading game for 1-4 players, against bots or passing one device round. No build step: open `index.html`.

- `engine.js`: rules, map generator and bots. No DOM; the state is plain JSON.
- `art.js`: icons and the flat fallback board, as SVG strings.
- `board3d.js`: the 3D board: models, sea, camera and picking. Uses `three.min.js` (three.js 0.160.0, MIT).
- `garden3d.js`: the tiny garden theme. A theme supplies models through the same hooks; `WORDS` in `ui.js` renames things.
- `audio.js`: all sound, synthesised live: effects, ambience and the generated tune.
- `ui.js`, `style.css`: the screen. Without WebGL it falls back to a flat board drawn by `art.js`.
- `engine.test.js`: run `node --test engine.test.js`. It also prints game length and win rates by seat, for balancing.
