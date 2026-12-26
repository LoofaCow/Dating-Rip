# Tidebell

An original hex settlement and trading game for 1-4 players, against bots or passing one device round. No build step: open `index.html`.

- `engine.js`: rules, map generator and bots. No DOM; the state is plain JSON.
- `art.js`: all artwork, as SVG strings.
- `ui.js`, `style.css`: the screen.
- `engine.test.js`: run `node --test engine.test.js`. It also prints game length and win rates by seat, for balancing.
