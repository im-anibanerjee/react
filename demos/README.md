# React docs: the demos

Every output in `react/docs` came from these files.

- `demos/` — one small React program per idea, named after the doc and topic (`01_props.tsx` is for doc 01).
- `errors/` — the demo that is meant to fail type-checking (doc 01 section 4).
- `browser/` — doc 06's scripts, run in real Chromium against the running Shared Wallet app.
- `dom.mjs` — creates a pretend browser page (jsdom) before a demo runs.

```powershell
cd react\demos
npm install
npx tsc -p .                          # compiles demos\*.tsx into out\
node --import ./dom.mjs out/01_props.js
npx tsc -p errors                     # shows the two type errors from doc 01 section 4
```
