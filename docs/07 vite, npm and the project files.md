# 07 — Vite, npm and the project files (React)

This is doc 7, the last doc of the React series. Docs [01](01%20react%20and%20typescript%20basics.md)–[06](06%20talking%20to%20the%20backend.md) were about the code you write. This doc is about everything around that code: how the tools get installed (`npm`), how the code is turned into something a browser can run (`vite`), how the types are checked (`tsc` and `tsconfig.json`), what runs first when the app starts, how the backend's address is chosen (environment variables), and how the app is packaged for production.

Every file here is in the `frontend` folder of Shared Wallet: [`package.json`](../../fast_api/project/shared_wallet/frontend/package.json), [`vite.config.ts`](../../fast_api/project/shared_wallet/frontend/vite.config.ts), [`tsconfig.json`](../../fast_api/project/shared_wallet/frontend/tsconfig.json), [`index.html`](../../fast_api/project/shared_wallet/frontend/index.html), [`.env.example`](../../fast_api/project/shared_wallet/frontend/.env.example) and [`src/main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx). Code comments in the project that say "react doc 07 section N" point here.

The outputs here are real, in the same way as doc 06: every command was run, and its printed result was pasted in. To do that safely, the experiments ran on a **copy** of the `frontend` folder (called `exp07` while writing), so a deliberately broken file or a changed `.env` could never touch the real project. Because the project's own dev server already used port 5173, the copy's dev server ran on port 5180, and the production-style server on 4173 or 4180; so a few outputs show those ports where you will see 5173. The three browser scripts are in `react/demos/browser/`: `react07_start.js` (section 4), `react07_hmr.js` (section 2) and `react07_prod.js` (section 6). They need the backend and a dev server running, as in the project's README.

The versions: Node 22.23.5, npm 10.9.9, Vite 8.4.2, TypeScript 7.0.2, React 19.3.1.

**Common questions about this doc, and where each one is answered:**

- What is npm, what is `package.json`, and what is the difference between `package.json` and `package-lock.json`? → [section 1](#1-npm-and-packagejson)
- What does `npm install` do, and why is `node_modules` so big and never put in git? → [section 1](#1-npm-and-packagejson)
- What is the difference between `npm install` and `npm ci`? → [section 1](#1-npm-and-packagejson)
- What do the four `scripts` (`dev`, `build`, `typecheck`, `preview`) run? → [section 1](#1-npm-and-packagejson)
- What is Vite, and what does it do while I develop? → [section 2](#2-vite)
- What is "hot reload" (HMR), and why did my typed text survive a code change? → [section 2](#2-vite)
- Why does the browser make dozens of requests in development? → [section 2](#2-vite) and [section 4](#4-how-the-app-starts)
- Why is the dev server pinned to port 5173, and what is `strictPort`? → [section 2](#2-vite)
- Why does Vite not report type errors, and what does `tsc` do instead? → [section 3](#3-tsconfig-and-the-type-checker)
- What does each line of `tsconfig.json` do? → [section 3](#3-tsconfig-and-the-type-checker)
- What is the very first file that runs, and what happens until the first screen? → [section 4](#4-how-the-app-starts)
- Why does opening a wallet address without logging in make no request to the backend? → [section 4](#4-how-the-app-starts)
- How does the frontend learn the backend's address, and what is `VITE_API_URL`? → [section 5](#5-environment-variables)
- Why must a secret never go in a `VITE_` variable? → [section 5](#5-environment-variables)
- What does `npm run build` produce, and how do I serve it? → [section 6](#6-building-for-production)
- Why does a refresh on `/wallets/6` give a 404 on some servers? → [section 6](#6-building-for-production)
- Why does the built app log me out of nothing and show the login page when the backend is fine? (CORS and the production address) → [section 6](#6-building-for-production)

**The `frontend` folder, with a note beside every file and folder** (everything the tools create by themselves, `node_modules/` and `dist/`, is left out and is explained in sections 1 and 6):

```
frontend/
├── package.json            the project's name, the scripts you can run, and the exact libraries it needs (section 1)
├── package-lock.json       the exact version of every library, including the libraries those libraries need (section 1)
├── index.html              the one real web page; React draws everything inside its <div id="root"> (section 4)
├── vite.config.ts          settings for Vite: the React plugin and the dev server's port (section 2)
├── tsconfig.json           the rules TypeScript checks the code against (section 3)
├── .env.example            a template for a .env file that changes the backend's address (section 5)
└── src/                    all the code that you write
    ├── main.tsx            the first file that runs; puts <App/> inside #root (section 4)
    ├── App.tsx             which address shows which screen (react doc 04)
    ├── styles.css          the look of the whole app
    ├── api/                talking to the backend (react doc 06): client.ts, endpoints.ts, types.ts
    ├── auth/               who is logged in (react doc 05): AuthContext.tsx, BellContext.tsx, RequireAuth.tsx
    ├── hooks/              reusable logic: useLoad.ts (loading data), useSocket.ts (live updates)
    ├── lib/                small helper functions: money.ts, dates.ts, roles.ts
    ├── components/         pieces used by several screens: AppLayout.tsx, Feedback.tsx, SplitEditor.tsx
    └── pages/              one file per screen: 15 of them (LoginPage.tsx, WalletsPage.tsx, DashboardPage.tsx, ...)
```

---

## 1. npm and package.json

### Simple version

Your code uses other people's code: React, the router, Vite, TypeScript. Nobody copies those into the project by hand. Instead, the project holds a **list** of what it needs (`package.json`), and a tool called **npm** reads the list and downloads everything into a folder called `node_modules`.

There are two lists. `package.json` is the one you write: "I need React 19.3.1". `package-lock.json` is the one npm writes: "here is the exact version, download address and fingerprint of every single library, including the ones your libraries need". The first is the shopping list, the second is the receipt.

### Real-life example

A kitchen. `package.json` is the recipe's ingredient list: "flour, eggs, milk". `package-lock.json` is the receipt from the shop: "flour, brand X, 1 kg bag, batch 4471; eggs, farm Y, box of 12". `node_modules` is the pantry that the shopping filled. If a friend wants to cook the exact same dish, you give them the recipe and the receipt (not the pantry), and they go to the shop and fill their own.

### Real-world use case

Every team keeps `package.json` and `package-lock.json` in git and never `node_modules`, so that a new colleague, the server that runs the tests, and the server that publishes the site each run one command and end up with the same libraries as you. The Shared Wallet [`.gitignore`](../../fast_api/project/shared_wallet/.gitignore) lists `node_modules/` and `dist/` for exactly this reason: both are files that a computer makes by itself.

### Technical deep dive

![What each tool does to the same source files: npm install fills node_modules from package.json and package-lock.json; npm run dev starts Vite, which serves each file when the browser asks and pushes changes over a websocket; npm run typecheck runs tsc --noEmit, which only reports type errors; npm run build runs tsc first and then vite build, which writes dist/ with index.html and two hashed files, which any plain web server can serve](../diagrams/react07_toolchain.png)

**How to read this diagram:**

- **Read it from the top.** The purple box is the one-time setup: `npm install` (or `npm ci`) fills `node_modules/` with the tools your files import.
- **The blue box is your own files.** Three arrows leave it: one for each of the things you do with them.
- **Amber (left) is development:** Vite serves the files one at a time to a browser at `localhost:5173` ([section 2](#2-vite)).
- **Red (middle) is the type check:** it reads the same files but only reports errors and writes nothing ([section 3](#3-tsconfig-and-the-type-checker)).
- **Green (right) is production:** the build runs the type check first (the dotted arrow), then packs everything into `dist/` ([section 6](#6-building-for-production)).

**1. The file.** From [`package.json`](../../fast_api/project/shared_wallet/frontend/package.json). The code:

```json
  1  {
  2    "name": "shared-wallet-frontend",
  3    "private": true,
  4    "version": "1.0.0",
  5    "type": "module",
  6    "scripts": {
  7      "dev": "vite",
  8      "build": "tsc --noEmit && vite build",
  9      "typecheck": "tsc --noEmit",
 10      "preview": "vite preview"
 11    },
 12    "dependencies": {
 13      "react": "19.3.1",
 14      "react-dom": "19.3.1",
 15      "react-router-dom": "7.18.7"
 16    },
 17    "devDependencies": {
 18      "@types/react": "19.3.3",
 19      "@types/react-dom": "19.3.0",
 20      "@vitejs/plugin-react": "6.3.1",
 21      "typescript": "7.0.2",
 22      "vite": "8.4.2"
 23    }
 24  }
```

What each part does:

- Line 2, `"name"` — the project's name. Only used for display (it appears in the `npm run` output below).
- Line 3, `"private": true` — a safety switch: it stops anyone from accidentally publishing this app to the public npm registry as if it were a library.
- Line 4, `"version"` — the app's own version number; nothing reads it here.
- Line 5, `"type": "module"` — says that the `.js` files in this folder use the modern `import` / `export` form (called ES modules), not the older `require(...)` form.
- Lines 6-11, `"scripts"` — nicknames for commands. `npm run dev` runs the text on the right of `"dev"`: `vite`. This is the only place those four commands are defined.
- Lines 12-16, `"dependencies"` — libraries the app's code imports: React, React DOM (the part that talks to the browser) and the router.
- Lines 17-23, `"devDependencies"` — tools used to build and check the app: the type definitions for React (`@types/...`, [doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)), Vite's React plugin, TypeScript and Vite. The split is a label for humans: by default `npm install` installs both sets.
- The versions have no `^` or `~` in front: `"19.3.1"` means exactly 19.3.1. (Without a pin, `"^19.3.1"` would allow any 19.x newer than 19.3.1.) Shared Wallet pins them so that two people installing on different days get the same code.

**2. Installing.** On a fresh copy of the folder (only the files in the tree above, no `node_modules`), `npm ci` was run:

```
added 30 packages, and audited 31 packages in 1s

10 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
```

What it shows:

- `added 30 packages` — you asked for 8 libraries, and 30 were installed: your libraries need other libraries, which need others. `npm ls --depth=0` lists only the 8 you asked for:

```
shared-wallet-frontend@1.0.0 <project folder>
+-- @types/react-dom@19.3.0
+-- @types/react@19.3.3
+-- @vitejs/plugin-react@6.3.1
+-- react-dom@19.3.1
+-- react-router-dom@7.18.7
+-- react@19.3.1
+-- typescript@7.0.2
`-- vite@8.4.2
```

- The first line of that output names the project folder (shown here as `<project folder>`); the `+--` lines are the 8 libraries from `package.json`, each with the exact version that was installed.

**3. The lock file.** `package-lock.json` has one entry per installed library. Here is the entry for React:

```json
{
  "version": "19.3.1",
  "resolved": "https://registry.npmjs.org/react/-/react-19.3.1.tgz",
  "integrity": "sha512-QNhWdt7nrgVWWQG58QuGsAR3jv3Hbe4mb4vz7w2csnHavciZJgda1CPNaldF6eVxv90ud3jUXpKlHL69gO38yw=="
}
entries in package-lock.json: 74 | marked optional: 49
```

What each part does:

- `version` — the exact version that was installed.
- `resolved` — the exact address it was downloaded from.
- `integrity` — a fingerprint (a hash) of the downloaded file. If a download does not match, npm refuses it, so nobody can swap in different code unnoticed.
- The last line counts the lock file's entries: 74, but only 30 were installed. 49 of the 74 are marked `optional`: they are the same tool compiled for other computers (for example `@rolldown/binding-win32-x64-msvc` for Windows, `...-darwin-arm64` for a Mac). npm installs only the one that matches the computer it is running on. That is why the same lock file works on your Windows laptop and on a Linux server.

**4. Adding a library, and what changes.** `npm install dayjs` (a small date library) was run on the copy:

```
10 packages are looking for funding
  run `npm fund` for details

found 0 vulnerabilities
```

`package.json` changed by exactly one line (the `>` line is the new one; `12a13` means "after line 12, add this as line 13"):

```
12a13
>     "dayjs": "^1.11.23",
```

and the lock file gained an entry (74 became 75):

```json
{
  "version": "1.11.23",
  "resolved": "https://registry.npmjs.org/dayjs/-/dayjs-1.11.23.tgz",
  "integrity": "sha512-QDTCU0M0MxR3hQfnlDJfwekQiaanm1ubOD231u73WBckQ/fsamwRLiE2GBz6D3a/xF1NgfiDLJjXBa1hYOYTtQ==",
  "license": "MIT"
}
```

Two things to notice. First, npm wrote `"^1.11.23"`, with a `^`: that is npm's default, and it means "1.11.23 or any newer 1.x". Shared Wallet's own file has no `^` because the versions were typed in exactly. Second, the lock file remembered the exact version, so even with the `^`, two people installing from the same lock file get 1.11.23.

Then `npm uninstall dayjs` removed it again:

```
after npm uninstall dayjs: package.json and package-lock.json are byte-for-byte what they were
```

**5. `npm install` against `npm ci`.** Both fill `node_modules`, but they follow different rules:

| | `npm install` | `npm ci` |
|---|---|---|
| Reads | `package.json`, and the lock file when it fits | the lock file, strictly |
| May change `package.json` or the lock file? | yes (as in step 4) | never |
| If `node_modules` already exists | updates it | deletes it first (a file I put inside `node_modules` was gone afterwards) and installs from scratch |
| Used for | your own computer, adding libraries | servers, test runs, publishing: anywhere you want the exact same result every time |

`npm ci` is strict on purpose. When `vite` in `package.json` was changed to `8.4.1` but the lock file still said `8.4.2`:

```
npm error code EUSAGE
npm error
npm error `npm ci` can only install packages when your package.json and package-lock.json or npm-shrinkwrap.json are in sync. Please update your lock file with `npm install` before continuing.
npm error
npm error Invalid: lock file's vite@8.4.2 does not satisfy vite@8.4.1
npm error Invalid: lock file's rolldown@1.4.0 does not satisfy rolldown@1.3.4
```

(only the first six lines of the error are shown.) `npm ci` refuses to guess; it stops and says that the two files disagree. That stop is what protects a server from silently installing something nobody tested.

**6. The scripts.** `npm run` with no name lists them:

```
Scripts available in shared-wallet-frontend@1.0.0 via `npm run-script`:
  dev
    vite
  build
    tsc --noEmit && vite build
  typecheck
    tsc --noEmit
  preview
    vite preview
```

What it shows:

- `npm run dev` runs `vite` ([section 2](#2-vite)).
- `npm run build` runs `tsc --noEmit` and then, only if that succeeded, `vite build`. The `&&` between them means "and then, if the first one worked" ([section 3](#3-tsconfig-and-the-type-checker) and [section 6](#6-building-for-production)).
- `npm run typecheck` runs `tsc --noEmit` alone.
- `npm run preview` runs `vite preview`, a tiny server for looking at the built app ([section 6](#6-building-for-production)).
- The commands `vite` and `tsc` are found inside `node_modules/.bin/`, which is where npm puts a shortcut for every command a library provides (that folder held `vite`, `tsc`, `rolldown` and `nanoid` here). Your terminal does not look in that folder: in the copy, typing `which vite` printed nothing. `npm run` adds `node_modules/.bin` to the places searched while the script runs, which is why `"dev": "vite"` works inside `package.json` and why you type `npm run dev` and not `vite`.

### Connecting back

`package.json` is the shopping list, `package-lock.json` is the receipt, `node_modules` is the pantry (never shared, always rebuilt). Technically, `package.json` declares dependencies by version range plus runnable scripts; the lock file pins every transitive dependency to an exact version, address and hash; `npm install` may update both files, while `npm ci` installs exactly what the lock file says and fails if the two disagree.

---

## 2. Vite

### Simple version

A browser understands three things: HTML, CSS and JavaScript. It does not understand TypeScript (`.ts`, `.tsx`), JSX, or a line like `import { useState } from "react"` (it has no idea where "react" is). **Vite** is the tool that sits between your files and the browser and fixes all of that.

While you develop, Vite is a small web server (`npm run dev`). The browser asks it for a file, and Vite turns that one file into plain JavaScript and sends it. When you save a change, Vite tells the open page, and the page swaps in the new code without reloading. When you are finished, Vite also packs the whole app for real use ([section 6](#6-building-for-production)).

### Real-life example

A restaurant kitchen at dinner time: the cook makes each dish when a table orders it, and the waiter brings it over. That is the dev server: nothing is prepared in advance, so the first plate is quick and a changed recipe shows up on the very next order. A catering company packing 200 boxed lunches the day before is the production build: everything is prepared and packed once, in advance, and the boxes are easy to carry anywhere.

### Real-world use case

Almost every React project starts with a tool like this. The feedback loop is the point: change a line of a component, press save, and see the result in the browser within a moment, without losing what you had typed or clicked. In an interview, "what does a bundler or dev server do?" has exactly this answer: it translates the code the browser cannot read, serves it, refreshes it live, and builds the final files.

### Technical deep dive

**1. The settings file.** From [`vite.config.ts`](../../fast_api/project/shared_wallet/frontend/vite.config.ts). The code:

```ts
  1  import react from "@vitejs/plugin-react";
  2  import { defineConfig } from "vite";
  3
  4  // the dev server must be on port 5173, the only address the backend's cors setting allows;
  5  // strictPort makes vite stop with an error instead of quietly moving to 5174 (react doc 07 section 2)
  6  export default defineConfig({
  7    plugins: [react()],
  8    server: { port: 5173, strictPort: true },
  9  });
```

What each part does:

- Line 1 — `react` is the plugin from `@vitejs/plugin-react`. A plugin is an add-on for Vite; this one teaches it about React. Its visible work in the dev server is the small script it adds at the top of the page (step 3 below), which makes "hot reload" keep component state.
- Line 2 — `defineConfig` does nothing at run time; it exists so your editor knows what settings are allowed and can autocomplete them.
- Lines 4-5 — the comment explains why the port matters: the backend only accepts requests from one web address (see step 7).
- Line 7 — `plugins: [react()]` switches the plugin on.
- Line 8 — `server: { port: 5173, strictPort: true }`. `port` is where the dev server listens. `strictPort: true` means "if that port is busy, stop with an error instead of choosing another one" (step 7 shows both behaviours).

**2. Starting the dev server.** `npm run dev` runs `vite`. On the copy (on port 5180 instead of 5173, as explained at the top of this doc), the first lines of output were:

```

  VITE v8.4.2  ready in 149 ms

  ➜  Local:   http://localhost:5180/
  ➜  Network: use --host to expose
```

It was ready in about 150 milliseconds, because Vite does not pack anything before it starts; it waits for the browser to ask. (The `Network: use --host to expose` line means that only this computer can open it; other computers on your network cannot.)

**3. What the browser gets for the address `/`.** `curl localhost:5180/` printed the page below. Compare it with the real [`index.html`](../../fast_api/project/shared_wallet/frontend/index.html) (shown in [section 4](#4-how-the-app-starts)):

```
  1  <!doctype html>
  2  <html lang="en">
  3    <head>
  4      <script type="module">import { injectIntoGlobalHook } from "/@react-refresh";
  5  injectIntoGlobalHook(window);
  6  window.$RefreshReg$ = () => {};
  7  window.$RefreshSig$ = () => (type) => type;</script>
  8
  9      <script type="module" src="/@vite/client"></script>
 10
 11      <meta charset="UTF-8" />
 12      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
 13      <title>Shared Wallet</title>
 14    </head>
 15    <body>
 16      <!-- react draws the whole app inside this one div (react doc 07 section 4) -->
 17      <div id="root"></div>
 18      <script type="module" src="/src/main.tsx"></script>
 19    </body>
 20  </html>
```

What it shows:

- Lines 4-7 are **not** in your `index.html`. Vite's React plugin added them: they load `/@react-refresh`, the part that lets a changed component be replaced while keeping its state.
- Line 9 is also added: `/@vite/client` is the small script that opens a websocket back to the dev server and listens for "this file changed" messages.
- Lines 11-20 are your file. Line 18 is the line that starts the app: `<script type="module" src="/src/main.tsx">`.

**4. What the browser gets for a `.ts` file.** The browser asks for [`src/lib/roles.ts`](../../fast_api/project/shared_wallet/frontend/src/lib/roles.ts). The file on disk:

```ts
  1  import type { Role } from "../api/types";
  2
  3  // the frontend hides buttons by role; the backend still checks every request (doc 1 section 3)
  4
  5  export const isOwner = (role: Role) => role === "owner";
  6
  7  // owners and members can pay, owe and add expenses; viewers only look
  8  export const canHandleMoney = (role: Role) => role === "owner" || role === "member";
```

and the answer Vite sent:

```js
// the frontend hides buttons by role; the backend still checks every request (doc 1 section 3)
export const isOwner = (role) => role === "owner";
// owners and members can pay, owe and add expenses; viewers only look
export const canHandleMoney = (role) => role === "owner" || role === "member";
```

What it shows:

- `import type { Role } ...` (line 1) and the `: Role` after each parameter are gone. Types exist only for you and for the type checker; the browser never sees them.
- Your comments are kept in development.
- Vite did **not** check anything. `role` could have been anything; a wrong type here would still be served. Checking types is a separate job ([section 3](#3-tsconfig-and-the-type-checker)).

**5. Libraries and imports.** [`src/main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx) starts with `import { createRoot } from "react-dom/client"`. A browser cannot find "react-dom/client", so Vite rewrites every import into a real address. The first lines of the answer for `main.tsx`:

```js
const StrictMode = __vite__cjsImport0_react["StrictMode"];const createRoot = __vite__cjsImport1_reactDom_client["createRoot"];const _jsxDEV = __vite__cjsImport6_react_jsxDevRuntime["jsxDEV"];import __vite__cjsImport0_react from "/node_modules/.vite/deps/react.js?v=9d06faf4";
import __vite__cjsImport1_reactDom_client from "/node_modules/.vite/deps/react-dom_client.js?v=9d06faf4";
import { BrowserRouter } from "/node_modules/.vite/deps/react-router-dom.js?v=9d06faf4";
import { App } from "/src/App.tsx";
import { AuthProvider } from "/src/auth/AuthContext.tsx";
import "/src/styles.css";
var _jsxFileName = "./src/main.tsx";
import __vite__cjsImport6_react_jsxDevRuntime from "/node_modules/.vite/deps/react_jsx-dev-runtime.js?v=9d06faf4";
// the frontend starts here: find <div id="root"> in index.html and draw the app inside it (react doc 07 section 4)
createRoot(document.getElementById("root")).render(/* @__PURE__ */ _jsxDEV(StrictMode, { children: /* @__PURE__ */ _jsxDEV(BrowserRouter, { children: /* @__PURE__ */ _jsxDEV(AuthProvider, { children: /* @__PURE__ */ _jsxDEV(App, {}, void 0, false, {
```

What it shows:

- Lines 1-3 and 8: `"react"`, `"react-dom/client"` and `"react-router-dom"` became addresses like `/node_modules/.vite/deps/react.js`. On its first start, Vite converts each library once into a single file and keeps the result in a cache folder (`node_modules/.vite/deps/`). Listing that folder on the copy:

```
1353 _metadata.json
23 package.json
40802 react-KD50BIoF.js
15031 react-dom-C6ZTrTOY.js
102 react-dom.js
911671 react-dom_client.js
405189 react-router-dom.js
90 react.js
10728 react_jsx-dev-runtime.js
11219 react_jsx-runtime.js
```

  (sizes in bytes; the `.map` files are left out). The 911,671-byte `react-dom_client.js` is React's DOM part in its development form, which includes extra checking and warnings that the production build leaves out.
- Lines 4-6: your own files, `"./App"` and `"./auth/AuthContext"`, became `"/src/App.tsx"` and `"/src/auth/AuthContext.tsx"`, with the file ending added. Each import is a separate request to the dev server ([section 4](#4-how-the-app-starts) counts them).
- Line 10: the JSX you wrote (`<StrictMode>...`) became plain function calls, `_jsxDEV(StrictMode, ...)`. This is the translation described in [doc 01 section 2](01%20react%20and%20typescript%20basics.md#2-jsx).

**6. Hot reload (HMR).** "HMR" stands for hot module replacement: swapping one changed file into the running page. The script `react07_hmr.js` opened the login page in Chromium, typed a word into the username box, then edited the page's heading in `LoginPage.tsx` on disk, without touching the browser:

```
browser console: [vite] connecting...
websocket opened: ws://localhost:5180/?token=...
browser console: [vite] connected.
heading: "Shared Wallet"
browser console: [vite] hot updated: /src/pages/LoginPage.tsx
heading after the edit, no reload: "Shared Wallet (edited)"
text typed before the edit: "typed-before-edit"
what vite sent:
  {"type":"update","updates":[{"type":"js-update","timestamp":1797187632717,"path":"/src/pages/LoginPage.tsx","acceptedPath":"/src/pages/LoginPage.tsx","explicitImportRequired":false,"isWithinCircularImport":false}]}
browser console: [vite] hot updated: /src/pages/LoginPage.tsx
LoginPage.tsx put back exactly
```

What it shows, in order:

1. `websocket opened` — when the page loaded, the `/@vite/client` script (line 9 of step 3) opened a websocket to the dev server and kept it open.
2. The heading was changed on disk. Vite noticed, and sent one small message through the websocket: `"type":"update"`, naming only `/src/pages/LoginPage.tsx`.
3. The browser fetched just that one file again, and React Fast Refresh replaced the component in place. The heading changed to `Shared Wallet (edited)` **with no page reload**.
4. The word typed into the username box before the edit is still there. The page's state survived because nothing was reloaded.
5. The script then put the file back exactly as it was (the last line), which is why the browser console printed a second `hot updated` line at the very end: restoring the file was a second change.

The dev server's own log recorded the two edits too:

```
6:47:12 PM [vite] (client) hmr update /src/pages/LoginPage.tsx
6:47:12 PM [vite] (client) hmr update /src/pages/LoginPage.tsx
```

**7. Why the port is pinned.** The backend's CORS setting ([doc 06 section 4](06%20talking%20to%20the%20backend.md#4-cors-from-the-browser-side)) allows exactly one origin, `http://localhost:5173`. The backend answered two preflight questions ("may a page from this origin send a request with an `Authorization` header?"):

```
--- preflight from http://localhost:5173
HTTP/1.1 200 OK
access-control-allow-origin: http://localhost:5173
--- preflight from http://localhost:5174
HTTP/1.1 400 Bad Request
```

A page at port 5174 is refused with a 400. If Vite quietly moved to 5174 because 5173 was busy, every request from the app would be blocked and the screen would only show vague "cannot reach the server" errors. So `vite.config.ts` has `strictPort: true`. With a busy port (a plain Python web server was holding port 5190 for this test), the two behaviours were:

Without `strictPort` (Vite chooses another port, and you would have to notice the new address):

```
Port 5190 is in use, trying another one...

  VITE v8.4.2  ready in 155 ms

  ➜  Local:   http://localhost:5191/
  ➜  Network: use --host to expose
```

With `strictPort: true` (Vite stops, and the error says why):

```
error when starting dev server:
  Error: Port 5190 is already in use
```

(the error continues with a stack trace that has been cut here.) Vite 8.4.2 also refuses to run a second dev server for the same project folder at all. A second `npm run dev` printed:

```
error when starting dev server:
  Plugin: vite:command-lock
  Error: Found another Vite dev process for this project at http://localhost:5180/ (PID 2791).
  Pass --bypass-lock to bypass this check.
```

**8. Any address that is not a file gives `index.html`.** The dev server was asked for `/wallets/1`, which is not a file:

```
200 text/html
```

It answered `200` with `index.html`. This is what makes a refresh on `/wallets/6` work: the browser asks the server for `/wallets/6`, the server answers with the one page, `main.tsx` runs, and React Router ([doc 04 section 1](04%20routing.md#1-what-a-router-is)) draws the right screen from the address. [Section 6](#6-building-for-production) shows what happens on a server that does not do this.

### Connecting back

Vite is the kitchen that cooks each file when the browser orders it. Technically, in development Vite serves your source over native ES modules: it strips types and converts JSX when a file is requested, rewrites import paths, pre-bundles the libraries once into a cache, injects the React refresh script and its own client, and pushes `update` messages over a websocket so that only the changed module is replaced. Its settings live in `vite.config.ts`; plugins add abilities such as React Fast Refresh.

---

## 3. tsconfig and the type checker

### Simple version

TypeScript is JavaScript with labels for what kind of thing each value is ("this is a number", "this is a Wallet"). The labels cost nothing at run time: they are erased before the browser sees anything ([section 2](#2-vite), step 4). Their value is that a separate program, the **type checker** (`tsc`), reads all your files and tells you about mistakes before anyone runs the app: a number used as text, a function called with the wrong arguments, a value that might be missing.

`tsconfig.json` is the rulebook that program follows: how strict to be, what the code will run on, and which files to look at.

### Real-life example

A proofreader reading a manuscript before printing. The manuscript is not changed by the proofreader, who only returns a list of mistakes with page and line numbers ("page 4, line 7: this name is spelled two ways"). The printing press (Vite) will happily print a manuscript with mistakes in it; the proofreader (`tsc`) is the person who is asked to look first. `tsconfig.json` is the style guide the proofreader was given.

### Real-world use case

The small file `oops.ts` below contains a classic mistake: a text value `"ten"` passed to a function that expects a number. Run at the browser, `formatRupees("ten")` would divide the word by 100 and print `₹NaN` ("not a number", which is what `new Intl.NumberFormat("en-IN", ...)` printed in a quick test). The proofreader catches it at your desk, in one second, with the exact line number. In a team, the type check is run automatically on every change, and the change is refused if it fails. This project's `npm run build` does the same thing on its first step.

### Technical deep dive

**1. The file.** From [`tsconfig.json`](../../fast_api/project/shared_wallet/frontend/tsconfig.json). The code:

```json
  1  {
  2    "compilerOptions": {
  3      "target": "ES2022",
  4      "lib": ["ES2022", "DOM", "DOM.Iterable"],
  5      "module": "ESNext",
  6      "moduleResolution": "bundler",
  7      "jsx": "react-jsx",
  8      "types": ["vite/client"],
  9      "strict": true,
 10      "noUnusedLocals": true,
 11      "noUnusedParameters": true,
 12      "noFallthroughCasesInSwitch": true,
 13      "verbatimModuleSyntax": true,
 14      "skipLibCheck": true,
 15      "noEmit": true
 16    },
 17    "include": ["src", "vite.config.ts"]
 18  }
```

What each part does:

- Line 3, `"target": "ES2022"` — which version of JavaScript the code is written for (and may use). Browsers released in the last few years understand ES2022.
- Line 4, `"lib"` — which built-in things TypeScript knows exist: the ES2022 language features, the `DOM` (what a web page has: `document`, `window`, `fetch`, `localStorage`) and `DOM.Iterable` (loops over DOM lists).
- Line 5, `"module": "ESNext"` — the code uses `import` / `export`.
- Line 6, `"moduleResolution": "bundler"` — "work out what an `import` means the way a bundler like Vite does". This is why `import { App } from "./App"` (line 5 of `main.tsx`) is accepted without writing `.tsx`.
- Line 7, `"jsx": "react-jsx"` — how to treat JSX. Without this line, TypeScript does not accept `.tsx` files that import other `.tsx` files:

```
src/App.tsx(3,29): error TS6142: Module './auth/RequireAuth' was resolved to 'src/auth/RequireAuth.tsx', but '--jsx' is not set.
src/App.tsx(4,27): error TS6142: Module './components/AppLayout' was resolved to 'src/components/AppLayout.tsx', but '--jsx' is not set.
```

  (the first two of the errors.) `react-jsx` is also why `main.tsx` never writes `import React from "react"`.
- Line 8, `"types": ["vite/client"]` — adds the type definitions that Vite supplies: that `import.meta.env` exists, and that `import "./styles.css"` is allowed. Remove this line and:

```
src/api/client.ts(4,44): error TS2339: Property 'env' does not exist on type 'ImportMeta'.
src/main.tsx(7,8): error TS2882: Cannot find module or type declarations for side-effect import of './styles.css'.
```

- Line 9, `"strict": true` — switches on the whole group of strict checks. The same small file was checked with `strict` on and then off:

```ts
export function firstLetter(name) {
  return name[0];
}
export const el: HTMLElement = document.getElementById("root");
```

  With `strict: true`:

```
src/lib/strictdemo.ts(1,29): error TS7006: Parameter 'name' implicitly has an 'any' type.
src/lib/strictdemo.ts(4,14): error TS2322: Type 'HTMLElement | null' is not assignable to type 'HTMLElement'.
  Type 'null' is not assignable to type 'HTMLElement'.
```

  With `strict: false`:

```
(no output: no errors)
```

  The first error: `name` has no stated type, so TypeScript will not guess `any`. The second: `getElementById` can return nothing (`null`) when no such element exists, and the line pretended it always works. Strict mode makes you handle that case (this is why `main.tsx` line 10 has a `!` after `getElementById("root")`: "I promise this element exists"). Turning strict off silences both and hides both bugs.
- Lines 10-12, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch` — report variables nobody reads, function parameters nobody reads, and a `case` that runs on into the next one by accident. Checked on a small file:

```
src/lib/more.ts(1,37): error TS6133: 'unusedPart' is declared but its value is never read.
src/lib/more.ts(7,5): error TS7029: Fallthrough case in switch.
```

- Line 13, `"verbatimModuleSyntax": true` — an `import` that only brings in a type must say so with `import type`. Step 2 below shows the error when it does not.
- Line 14, `"skipLibCheck": true` — do not type-check the type-definition files that come inside `node_modules` (they are other people's code, and re-checking them only costs time).
- Line 15, `"noEmit": true` — do not write any output files. The checker only reports. (Nothing like a `.js` file appeared next to the sources.)
- Line 17, `"include": ["src", "vite.config.ts"]` — which files to check: everything under `src/`, and the Vite settings file. On the real project, `tsc --noEmit --listFilesOnly` listed 32 of our own files (31 in `src` plus `vite.config.ts`), 2,139 lines of `.ts` and `.tsx` code in `src` in total.

**2. A run that finds mistakes.** To see the checker work, a file `src/lib/oops.ts` was added to the copy:

```ts
import { Role } from "../api/types";
import { formatRupees } from "./money";

const unused = 5;
export function demo(role: Role) {
  const n: number = "ten";
  return formatRupees(n, role.length);
}
```

and `npx tsc --noEmit` was run:

```
src/lib/oops.ts(1,10): error TS1484: 'Role' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
src/lib/oops.ts(4,7): error TS6133: 'unused' is declared but its value is never read.
src/lib/oops.ts(6,9): error TS2322: Type 'string' is not assignable to type 'number'.
src/lib/oops.ts(7,26): error TS2554: Expected 1 arguments, but got 2.
exit code: 1
```

How to read each line: `src/lib/oops.ts(6,9)` means file, line 6, column 9; `TS2322` is the error's number (searchable); then the message.

- `TS1484` (line 1) — `Role` is a type, so the line must be `import type { Role }` (rule: `verbatimModuleSyntax`).
- `TS6133` (line 4) — `unused` is never read (rule: `noUnusedLocals`).
- `TS2322` (line 6) — `"ten"` is a string, not a number: the real bug.
- `TS2554` (line 7) — `formatRupees` takes 1 argument and was given 2.
- The exit code is `1`; `0` means the check passed. That number is how `&&` in `npm run build` knows whether to continue.

**3. The type check and Vite are separate.** `npm run build` with `oops.ts` still in the folder:

```
> shared-wallet-frontend@1.0.0 build
> tsc --noEmit && vite build

src/lib/oops.ts(1,10): error TS1484: 'Role' is a type and must be imported using a type-only import when 'verbatimModuleSyntax' is enabled.
src/lib/oops.ts(4,7): error TS6133: 'unused' is declared but its value is never read.
src/lib/oops.ts(6,9): error TS2322: Type 'string' is not assignable to type 'number'.
src/lib/oops.ts(7,26): error TS2554: Expected 1 arguments, but got 2.
exit code: 1
```

It stopped at `tsc`, and `vite build` never started. But Vite on its own does not care. The dev server, asked for `oops.ts`, served it:

```js
import { Role } from "/src/api/types.ts";
import { formatRupees } from "/src/lib/money.ts";
const unused = 5;
export function demo(role) {
	const n = "ten";
	return formatRupees(n, role.length);
}
```

and `vite build` alone finished with exit code 0:

```
dist/assets/index-XuXBSoFk.js   306.32 kB │ gzip: 93.66 kB

✓ built in 154ms
exit code: 0
```

So the type check only happens when you ask for it: `npm run typecheck`, or the first half of `npm run build`. A dev server running happily does **not** mean that the types are right. Run `npm run typecheck` before you commit. After `oops.ts` was removed, the check on the real files:

```
tsc on the real files: exit code 0
```

**4. What is installed.** In TypeScript 7.0.2 the `tsc` command is a small launcher (`node_modules/typescript/lib/tsc.js`) that starts a compiled program, and that program lives in a second package made for your kind of computer: `@typescript/typescript-linux-x64` on the copy. The `typescript` package lists 20 such packages as optional (Windows, Mac, Linux, and others), and the lock file has the Windows ones (`@typescript/typescript-win32-x64` and `-arm64`), so `npm install` on Windows picks the matching one ([section 1](#1-npm-and-packagejson), step 3).

### Connecting back

`tsc` is the proofreader and `tsconfig.json` is the style guide it reads. Technically, the type checker reads the files named by `include`, applies the options (`strict`, `noUnused*`, `verbatimModuleSyntax` and so on), prints errors as `file(line,column): error TSxxxx: message` and exits with 1 when there are any; `noEmit` makes it a pure check, because Vite is the one that turns the code into JavaScript and, by itself, does no type checking.

---

## 4. How the app starts

### Simple version

Nothing starts "by magic". There is one short chain, and every link is a file you can open. The browser asks for an address; the server answers with one small HTML page; that page names one script (`main.tsx`); that script puts React inside an empty box on the page; React draws the first screen; and the first screen decides, from whether a log-in token is saved, whether to show the app or the log-in page.

### Real-life example

Opening a shop in the morning. Unlock the door (the address is answered with `index.html`). Switch on the lights and open the till (`main.tsx` runs). Put the staff at their places (`StrictMode`, `BrowserRouter`, `AuthProvider`, `App`). The first thing the staff do is check the guest list (is there a saved token, and is it still good?). A guest not on the list is shown to the entrance (the log-in page); a guest on the list is let in to the shop floor (the wallet).

### Real-world use case

When an app shows a blank white page, you ask the questions in this chain in order: was `index.html` served, did `main.tsx` load, did the console show an error before `createRoot`, did the providers run? Knowing the chain turns "it's blank" into a specific place to look. It is also a common interview question: "what is the entry point of a React app and what does `createRoot` do?".

### Technical deep dive

![The startup chain: 1. you type http://localhost:5173/wallets/6; 2. vite answers with index.html; 3. the browser reads the script tag and asks for main.tsx; 4. main.tsx runs and imports App, AuthProvider and styles.css, each import being one more request in development; 5. createRoot(#root).render puts StrictMode, BrowserRouter, AuthProvider and App on the page; 6. AuthProvider renders first and, if a token is saved, sets checking to true and its effect calls GET /auth/me; 7. the Routes in App pick RequireAuth for /wallets/6; 8a. with a saved token RequireAuth draws Loading, then the Outlet; 8b. with no token RequireAuth redirects to /login without a single backend request](../diagrams/react07_startup.png)

**How to read this diagram:**

- **Read it from the top, one box at a time.** Each box is something that happens, each arrow is "and then".
- **Blue** is you and the router choosing a screen. **Amber** is the server answering. **Purple** is your code running.
- **The last step splits in two.** Green (left) is a visitor with a saved token; red (right) is a visitor with none. They end at different screens, and only the green path talks to the backend.
- **Every box has a file behind it**; steps 1-7 are traced line by line below.

**1. The page.** From [`index.html`](../../fast_api/project/shared_wallet/frontend/index.html). The code:

```html
  1  <!doctype html>
  2  <html lang="en">
  3    <head>
  4      <meta charset="UTF-8" />
  5      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  6      <title>Shared Wallet</title>
  7    </head>
  8    <body>
  9      <!-- react draws the whole app inside this one div (react doc 07 section 4) -->
 10      <div id="root"></div>
 11      <script type="module" src="/src/main.tsx"></script>
 12    </body>
 13  </html>
```

What each part does:

- Line 1, `<!doctype html>` — tells the browser to read this as a modern web page.
- Line 2, `lang="en"` — the page's language, used by screen readers and translation tools.
- Line 4, `charset="UTF-8"` — the text encoding, so that characters such as `₹` display correctly.
- Line 5, the `viewport` line — makes the page use a phone's real width and not a zoomed-out desktop width.
- Line 6, `<title>` — the text on the browser tab.
- Line 10, `<div id="root"></div>` — an **empty box**. This is the only element the page has. React draws the entire app inside it.
- Line 11, `<script type="module" src="/src/main.tsx">` — the start button. `type="module"` allows the script to use `import`. The browser asks the server for `/src/main.tsx`. In a real page you would point at a `.js` file; in development Vite turns this `.tsx` into JavaScript on the way ([section 2](#2-vite), step 4), and in a build this line is rewritten to point at the packed file ([section 6](#6-building-for-production)).

**2. The first script.** From [`src/main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx). The code:

```tsx
  1  import { StrictMode } from "react";
  2  import { createRoot } from "react-dom/client";
  3  import { BrowserRouter } from "react-router-dom";
  4
  5  import { App } from "./App";
  6  import { AuthProvider } from "./auth/AuthContext";
  7  import "./styles.css";
  8
  9  // the frontend starts here: find <div id="root"> in index.html and draw the app inside it (react doc 07 section 4)
 10  createRoot(document.getElementById("root")!).render(
 11    <StrictMode>
 12      {/* the router reads the browser's address bar (react doc 04 section 1) */}
 13      <BrowserRouter>
 14        <AuthProvider>
 15          <App />
 16        </AuthProvider>
 17      </BrowserRouter>
 18    </StrictMode>,
 19  );
```

What each part does:

- Lines 1-3 — the libraries: `StrictMode` (React's checker, which doubles effects in development, [doc 03 section 3](03%20effects%20and%20loading%20data.md#3-cleanup)), `createRoot` (starts React on a page element), and `BrowserRouter` (the router that reads the address bar, [doc 04 section 1](04%20routing.md#1-what-a-router-is)).
- Lines 5-6 — our own code: the `App` component (which address shows which screen) and `AuthProvider` (who is logged in, [doc 05 section 3](05%20context%20and%20custom%20hooks.md#3-a-provider-component)).
- Line 7 — `import "./styles.css"`: an import with no name. It exists only so that the stylesheet is included. In development Vite serves the CSS wrapped in a small script that adds it to the page.
- Line 10 — `document.getElementById("root")!` finds the empty box from `index.html` line 10. The `!` tells TypeScript "this exists" ([section 3](#3-tsconfig-and-the-type-checker), strict mode).
- Line 10, `createRoot(...).render(...)` — tells React "you now own that box; draw this inside it". After this call, React is running.
- Lines 11-18 — the tree React draws, outermost first: `StrictMode` (checks), `BrowserRouter` (the address bar), `AuthProvider` (the logged-in user), `App` (the screens). Each one wraps the next, which is why an `AuthProvider` can be read by any screen and a screen can read the address ([doc 05 section 2](05%20context%20and%20custom%20hooks.md#2-createcontext-and-usecontext)).

**3. A real start-up, line by line.** The script `react07_start.js` created a new user and a wallet through the backend, then opened the wallet's address in Chromium twice: A) as a stranger with no saved token, and B) with a valid token saved. It recorded every request the browser made, with the time in milliseconds since the start. Only the interesting requests are printed (all files under `/src/`, apart from a selection of them, are counted instead of listed):

```
=== A. nobody logged in, open the wallet page directly
requests by kind: {"page":1,"vite":2,"src":31,"lib":6,"other":1}
    4 ms  GET /wallets/6
   30 ms  GET /@vite/client
   30 ms  GET /src/main.tsx
   30 ms  GET /@react-refresh
   46 ms  GET /src/App.tsx
   46 ms  GET /src/auth/AuthContext.tsx
  149 ms  GET /src/auth/RequireAuth.tsx
  149 ms  GET /src/pages/DashboardPage.tsx
  149 ms  GET /src/pages/LoginPage.tsx
  149 ms  GET /src/pages/WalletLayout.tsx
final address: /login | root children: 1 | h1/h2: Shared Wallet

=== B. a token is saved, open the wallet page directly
requests by kind: {"page":1,"vite":2,"src":31,"lib":6,"other":1,"api":12}
    6 ms  GET /wallets/6
   29 ms  GET /@vite/client
   29 ms  GET /src/main.tsx
   30 ms  GET /@react-refresh
   44 ms  GET /src/App.tsx
   44 ms  GET /src/auth/AuthContext.tsx
  106 ms  GET /src/auth/RequireAuth.tsx
  106 ms  GET /src/pages/DashboardPage.tsx
  107 ms  GET /src/pages/LoginPage.tsx
  107 ms  GET /src/pages/WalletLayout.tsx
  246 ms  GET api:/auth/me
  246 ms  GET api:/auth/me
  272 ms  GET api:/wallets/6
  273 ms  GET api:/wallets/6/members
  274 ms  GET api:/wallets/6/categories
  274 ms  GET api:/notifications
  274 ms  GET api:/wallets/6
  274 ms  GET api:/wallets/6/members
  274 ms  GET api:/wallets/6/categories
  274 ms  GET api:/notifications
  353 ms  GET api:/wallets/6/dashboard
  353 ms  GET api:/wallets/6/dashboard
final address: /wallets/6 | root children: 2 | h1/h2: Flat 302
```

Reading A, the stranger, in order:

1. `4 ms  GET /wallets/6` — the browser asks the dev server for the address typed. The server answers with `index.html` ([section 2](#2-vite), step 8).
2. `30 ms` — three requests start together: `/@vite/client` (hot reload, [section 2](#2-vite) step 3), `/src/main.tsx` (from `index.html` line 11), and `/@react-refresh`.
3. `46 ms  GET /src/App.tsx` and `AuthContext.tsx` — the answer for `main.tsx` has two imports of our own code (`main.tsx` lines 5 and 6), so the browser asks for both. This is why the log looks like a staircase: a file's imports are only discovered when the file arrives.
4. `149 ms  RequireAuth.tsx`, `DashboardPage.tsx`, `LoginPage.tsx`, `WalletLayout.tsx` — `App.tsx` (lines 3-19) imports **every** screen at the top of the file, so every screen's file is requested **before anything is drawn**, even though this visitor only ever sees one. (In total 31 requests start with `/src/`; the list above shows only some of them.) Only `src/api/types.ts` was never requested: it contains only types, every import of it is `import type`, and those lines are erased ([section 2](#2-vite), step 4).
5. `requests by kind: {"page":1,"vite":2,"src":31,"lib":6,"other":1}` — 1 page, 2 Vite helper scripts, 31 of our files (30 code files plus `styles.css`), 6 library files from the cache folder, and 1 other (a file of Vite's own client, `env.mjs`).
6. **No `api:` line at all.** The backend was never contacted. Here is why, line by line. `AuthProvider` ([`AuthContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx)) line 24, `useState(getToken() !== null)`, starts `checking` as `false`, because `getToken()` read nothing from `localStorage`. Its effect (lines 27-37) set up the 401 handler and then, at line 35, `if (getToken() === null) return;` stopped: no `/auth/me`. `App` matched `/wallets/:walletId` inside `<Route element={<RequireAuth />}>` ([`App.tsx`](../../fast_api/project/shared_wallet/frontend/src/App.tsx) line 28). [`RequireAuth.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/RequireAuth.tsx) saw `checking === false` (line 9 skipped) and `user === null`, so line 11 `<Navigate to="/login" replace state={{ from: ... }} />` ran, and the address changed.
7. `final address: /login` — what the person sees. (`root children: 1` is how many elements React drew directly inside `<div id="root">`.)

Reading B, with a saved token, where it differs after the files arrive:

1. Line 24 of `AuthContext.tsx` started `checking` as `true`, because `getToken()` found a token. `RequireAuth` line 9 therefore drew `Loading…` and nothing else.
2. `246 ms  GET api:/auth/me` — the effect at line 36 (`api.me()`) asked the backend who owns the token. It appears **twice**: that is `StrictMode` running effects twice in development ([doc 03 section 3](03%20effects%20and%20loading%20data.md#3-cleanup)). The built app does it once (section 6 shows 6 backend requests where development shows 12).
3. When the answer arrived, `.then(setUser)` stored the user and `.finally(() => setChecking(false))` ended the check. `RequireAuth` re-drew: line 9 no longer applies, `user` is set, so line 13 `<Outlet />` drew the matched child: [`WalletLayout`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx).
4. `272-274 ms` — four requests start together, each twice: `WalletLayout` loads the wallet, its members and its categories (lines 44-46 of [`WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx)), and the notification bell loads its count ([`BellContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/BellContext.tsx) line 19).
5. `353 ms  GET api:/wallets/6/dashboard` — `DashboardPage` is drawn inside `WalletLayout`'s `<Outlet />` and loads its numbers. It could only start once `WalletLayout` had appeared, which could only happen once `/auth/me` had answered; this staircase of "wait, then ask" is the time between the three groups: 246, then 272, then 353 milliseconds.
6. `final address: /wallets/6 ... h1/h2: Flat 302` — the dashboard of the wallet that was created.

### Connecting back

The start is a shop opening: door, lights, staff, guest list. Technically, the browser loads `index.html`, whose `<script type="module">` loads `main.tsx`; `createRoot(#root).render(...)` hands the `#root` element to React, which draws the provider tree; `AuthProvider` decides, from `localStorage`, whether a `/auth/me` check is needed; `RequireAuth` shows `Loading…` while it runs, then either the matched child route or a redirect to `/login`. In development every file is a separate request; the built app (section 6) is two files.

---

## 5. Environment variables

### Simple version

Some settings change from one place to another: on your laptop the backend is at `http://localhost:8000`, on the real website it would be at something like `https://api.mysite.com`. Typing that address into the code means editing the code every time it moves. Instead the code asks for a **setting by name** (`VITE_API_URL`), and the value is supplied from outside. If nobody supplies it, the code falls back to a default.

### Real-life example

Printing the delivery address on a parcel. The shop does not carve an address into the printing machine; each time it packs a parcel, it prints whatever address it was given that day. Once the label is printed on the box, changing the address means packing a new box. That is how Vite treats these settings: the value is read when the code is **built** and printed into the packed files ([section 6](#6-building-for-production)).

### Real-world use case

The same code often runs in three places: your laptop, a test server and the real site, each with a different backend. The standard approach is one build per place, with the address given at build time: `VITE_API_URL=https://api.mysite.com npm run build`. The code never changes; only the setting does. The same idea on the backend side is `pydantic-settings` and the backend's `.env` ([FastAPI doc 10](../../fast_api/docs/10%20fastapi%20testing%20with%20pytest%20and%20pydantic-settings_1.md)).

### Technical deep dive

![Where the value of VITE_API_URL comes from: 1 the shell, typing VITE_API_URL=... in front of the command; 2 the .env file; 3 the default in the code after the two question marks; vite takes the first one it finds, 1 then 2 then 3, and only names that start with VITE_ are written into the browser's code; other names, such as DB_PASSWORD, stay out of the browser's code](../diagrams/react07_env.png)

**How to read this diagram:**

- **The three boxes on the left are three places a value can come from**, numbered in the order Vite looks at them: 1, then 2, then 3. The first one that has a value wins.
- **The middle box is Vite choosing.**
- **Top right (green)** is where a chosen value ends up: written into the code the browser downloads.
- **Bottom right (red)** is the filter: a name that does not start with `VITE_` is never written into the browser's code, whichever place it came from.

**1. Where the code asks for it.** From [`src/api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts), lines 1-6. The code:

```ts
  1  // every request to the backend goes through request() below (react doc 06 section 1)
  2
  3  // where the backend runs; a .env file can change it (react doc 07 section 5)
  4  export const API_URL: string = import.meta.env.VITE_API_URL ?? "http://localhost:8000";
  5  // the same address with ws:// instead of http:// for websockets
  6  export const WS_URL = API_URL.replace(/^http/, "ws");
```

What each part does:

- Line 4, `import.meta.env.VITE_API_URL` — Vite's way of reading a setting. `import.meta.env` is an object that Vite fills in; `VITE_API_URL` is one of its fields.
- Line 4, `?? "http://localhost:8000"` — "or, if it is not set, this". `??` only falls back when the value is missing, so it is the default for people who set nothing. That is the third box in the diagram. (`: string` is the type; Vite's type definitions, `"types": ["vite/client"]` in [section 3](#3-tsconfig-and-the-type-checker), are what make `import.meta.env` exist for TypeScript.)
- Line 6, `API_URL.replace(/^http/, "ws")` — one setting serves both kinds of connection. A WebSocket address is the same address with `ws://` instead of `http://` ([doc 06 section 5](06%20talking%20to%20the%20backend.md#5-websockets-in-the-browser)). Checking the rule on two addresses:

```
http://localhost:8000      -> ws://localhost:8000
https://api.example.com    -> wss://api.example.com
```

  `https` becomes `wss` (the encrypted kind), because only the first four letters, `http`, are replaced.

**2. The template file.** From [`.env.example`](../../fast_api/project/shared_wallet/frontend/.env.example). The code:

```
  1  # copy to .env to point the frontend at a different backend (react doc 07 section 5)
  2  VITE_API_URL=http://localhost:8000
```

What each part does:

- Line 1 — a comment (`#`): copy this file to a file named `.env` to use it. The file in git is only an example; the real `.env` is listed in the [`.gitignore`](../../fast_api/project/shared_wallet/.gitignore) so that it is never committed.
- Line 2 — `NAME=value`, with no spaces and no quotes. This is the default address, written out so you can see the format and change it.

**3. Which source wins.** Three builds of the copy, each followed by a search of the built JavaScript file for the address:

```
--- A: VITE_API_URL=http://api.example.test:9000 SECRET_KEY=hunter2 npx vite build
✓ built in 158ms
occurrences of the new address in the bundle:
      1 http://api.example.test:9000
occurrences of the default address:
0
occurrences of hunter2:
0
```

```
--- B: a .env file with VITE_API_URL=http://from-dotenv.test:7000 and DB_PASSWORD=topsecret, then npx vite build
✓ built in 138ms
occurrences of from-dotenv.test:
      1 http://from-dotenv.test:7000
occurrences of topsecret:
0
```

```
--- C: the same .env file, plus VITE_API_URL=http://shell-wins.test:1 typed in front of the command
✓ built in 136ms
occurrences of shell-wins.test:
      1 http://shell-wins.test:1
occurrences of from-dotenv.test:
0
```

What they show:

- **A** — a value typed in front of the command (`VITE_API_URL=... npx vite build`) ended up in the packed file, and the default address `http://localhost:8000` is **gone** from it (0 occurrences). The default is replaced, not kept as a spare.
- **B** — the same happened with a `.env` file.
- **C** — with both, the shell value won, and the `.env` value (0 occurrences) did not appear. Order: shell, then `.env`, then the default in the code.

**4. The `VITE_` rule: what stays out.** In A the command also had `SECRET_KEY=hunter2`, and in B the `.env` file also had `DB_PASSWORD=topsecret`. Both searches found **0** occurrences: only names that start with `VITE_` are written into the browser's code. The development server follows the same rule. With the `.env` containing `VITE_API_URL` and `DB_PASSWORD`, this is what the browser received at the top of `client.ts` (cut at 200 characters):

```
import.meta.env = {"BASE_URL": "/", "DEV": true, "MODE": "development", "PROD": false, "SSR": false, "VITE_API_URL": "http://dev-dotenv.test:7000"};// every request to the backend goes through request
```

`import.meta.env` has the setting, plus five built-in values: `BASE_URL`, `DEV`, `MODE`, `PROD` and `SSR`. `DB_PASSWORD` is not there.

**The consequence is the most important sentence of this section: everything that is in the browser's code can be read by everyone who opens the site.** A `VITE_` variable is not a secret. Look at the first result again: the address sits in plain text in a file the browser downloads. So a database password, the backend's `SECRET_KEY` for signing tokens, or any API key that must stay private never goes into the frontend, whatever it is called. Those stay in the backend's own `.env` ([FastAPI doc 10](../../fast_api/docs/10%20fastapi%20testing%20with%20pytest%20and%20pydantic-settings_1.md)), which the browser never sees.

**5. When does a change take effect?** The `.env` was edited while the dev server was running, and the file asked for again, then once more after restarting the server:

```
--- .env says first.test:1, dev server just started:
VITE_API_URL": "http://first.test:1"
--- .env edited to second.test:2 while the server keeps running; ask again:
VITE_API_URL": "http://second.test:2"
--- after stopping and starting the dev server again:
VITE_API_URL": "http://second.test:2"
```

Vite noticed the edit by itself; no restart was needed, and the next request already had the new value. A page that is already open keeps its old value until it is reloaded. For a **build**, nothing can change after the fact: the value is printed into the packed files, so a different address means building again.

**6. Settings per mode.** Vite also reads `.env.development` (used by `npm run dev`) and `.env.production` (used by `npm run build`). The copy had these two files and no plain `.env`:

```
--- files: .env.development and .env.production (no plain .env)
npm run dev gives the browser:
VITE_API_URL": "http://from-env-development.test:1"
npm run build puts into the bundle:
      1 http://from-env-production.test:2
```

Each command read only its own file. This is handy when the development and the production address differ and you do not want to type it each time.

### Connecting back

An environment variable is the label printed on the parcel at packing time. Technically, Vite collects variables from the shell, `.env`, `.env.<mode>` files, keeps only those prefixed `VITE_`, and replaces `import.meta.env.VITE_X` in the code with the value, at build time (in development the dev server injects the object when it serves each file). Anything with that prefix is public, so secrets belong on the server.

---

## 6. Building for production

### Simple version

The dev server is for you: it translates and serves files one by one, and it carries extra helpers (hot reload, extra warnings). Real visitors need something smaller and faster. `npm run build` checks the types, then packs the whole app into a folder called `dist/` with just three files: one HTML page, one JavaScript file and one CSS file. They are ordinary files: any web server can hand them out, and no Node or Vite is needed where they are served.

### Real-life example

The boxed lunches again. During the day the cook makes each dish to order (the dev server). For 200 lunches tomorrow, the caterer cooks everything once, packs it in sealed boxes with a label that includes the day's batch number, and the delivery van needs no kitchen at all. The `dist/` folder is the pile of boxes; the web server is the van; and the label that changes whenever the lunch changes is the hash in the file name.

### Real-world use case

Deploying a React app means: run the build on a server (in the same way as on your laptop: `npm ci`, then `npm run build`), then upload `dist/` to a static host or a web server such as nginx. Three things must be right for the built app to work, and all three are demonstrated below: the server must answer unknown addresses with `index.html`, the backend must allow the site's address (CORS), and the backend's address must be set when building ([section 5](#5-environment-variables)).

### Technical deep dive

**1. The build.** `npm run build` on the copy:

```
> shared-wallet-frontend@1.0.0 build
> tsc --noEmit && vite build

vite v8.4.2 building client environment for production...
transforming...
✓ 51 modules transformed.
rendering chunks...
computing gzip size...
dist/index.html                   0.48 kB │ gzip:  0.31 kB
dist/assets/index-DXKKT-pk.css    4.58 kB │ gzip:  1.48 kB
dist/assets/index-XuXBSoFk.js   306.32 kB │ gzip: 93.66 kB

✓ built in 163ms
```

What each part does:

- `> tsc --noEmit && vite build` — the script from `package.json` line 8. `tsc` ran first and found no errors (a failing run was shown in [section 3](#3-tsconfig-and-the-type-checker), step 3); only then did `vite build` start.
- `51 modules transformed` — Vite read our files and the parts of the libraries that are used, and joined them.
- Three output files, each with its size. The second number, `gzip`, is the size of the file if it is compressed with gzip, a way of shrinking files that web servers can use when they send them. The JS file is 306.32 kB, and gzip brings it to about 94 kB. (The `gzip` command, run separately on the same file, gave 92,711 bytes; the two figures are about 1 kB apart.)

**2. What is in `dist/`.** Listing the folder, with sizes in bytes (and the compressed sizes, from running `gzip` on each file):

```
4586 dist/assets/index-DXKKT-pk.css
306320 dist/assets/index-XuXBSoFk.js
482 dist/index.html
```

```
dist/assets/index-DXKKT-pk.css  raw=4586 bytes  gzip=1499 bytes
dist/assets/index-XuXBSoFk.js  raw=306320 bytes  gzip=92711 bytes
```

Most of the JavaScript is not yours: it is React, React DOM and the router, in a form made for production (smaller, without the development warnings that the 911 KB file in section 2 had). Your own code is 2,139 lines of TypeScript, and the JavaScript is in 10 lines:

```
first 220 characters of the built js:
var e=Object.create,t=Object.defineProperty,n=Object.getOwnPropertyDescriptor,r=Object.getOwnPropertyNames,i=Object.getPrototypeOf,a=Object.prototype.hasOwnProperty,o=(e,t)=>()=>(t||(e((t={exports:{}}).exports,t,t.export
lines in the built js file: 10
my code comments ('react doc') found in the built js: 0
lines in src/ (all .ts and .tsx files): 2139
```

What it shows:

- The built JavaScript is **minified**: names are shortened to one letter (`e`, `t`, `n`) and spaces and comments are removed. It is meant for the browser, not for you to read.
- None of the project's code comments ("react doc ...") are left (0 found): they were all removed.
- The default backend address from [section 5](#5-environment-variables) is printed into the file, exactly once. Searching the file for it:

```
      1 http://localhost:8000
```

  (the `1` is the count). Everything in this file is public, as section 5 said.

**3. The page.** The file `dist/index.html` is generated from [`index.html`](../../fast_api/project/shared_wallet/frontend/index.html). With line numbers:

```html
  1  <!doctype html>
  2  <html lang="en">
  3    <head>
  4      <meta charset="UTF-8" />
  5      <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  6      <title>Shared Wallet</title>
  7      <script type="module" crossorigin src="/assets/index-XuXBSoFk.js"></script>
  8      <link rel="stylesheet" crossorigin href="/assets/index-DXKKT-pk.css">
  9    </head>
 10    <body>
 11      <!-- react draws the whole app inside this one div (react doc 07 section 4) -->
 12      <div id="root"></div>
 13    </body>
 14  </html>
```

Compared with the source file: the `<script src="/src/main.tsx">` line is gone; lines 7-8 are new and point to the packed files (`/assets/index-XuXBSoFk.js` and the CSS file). The JavaScript is loaded with `type="module"`, as before. Everything else, including the comment, is unchanged.

**4. The names with letters.** `index-XuXBSoFk.js` has a **hash** in it, letters made from the file's contents. The same source produced the same name every time it was built here. A different content gives a different name: when the same code was built with a different `VITE_API_URL`, the file became `index-CKbNb0sj.js` (the production run in step 7 below). The reason is caching. Browsers keep downloaded files; a file that never changes its name can be kept for a long time, because as soon as the content changes, the name changes too, and `index.html` (the one file with a fixed name) points to the new one. Nobody is shown stale code.

**5. Serving it.** `npm run preview` starts a small server for `dist/`. Three requests were sent to it:

```
GET /                  -> 200 text/html
GET /wallets/6         -> 200 text/html
GET /assets/nothing.js -> 200 text/html
```

Both `/` and `/wallets/6` answered with `index.html`, so a refresh on a screen works (this is the same behaviour as the dev server in [section 2](#2-vite), step 8). Notice the third line: `/assets/nothing.js`, a file that does not exist, also got `200 text/html`: the server answers **everything** that is not a file with the page. A mistyped script address therefore does not fail with a clear "not found"; the browser receives HTML where it expected JavaScript, and shows a puzzling error. If a built page is blank and the console complains about an unexpected `<`, look for this.

`vite preview` is only for looking at a build on your own computer. For a real site, the folder goes to any web server. But **not every server answers like that**. A plain static file server (Python's `http.server`, started inside `dist/`) was asked for the same kinds of address:

```
GET /                          -> 200
GET /assets/index-XuXBSoFk.js  -> 200
GET /wallets/6                 -> 404
```

The page and the JavaScript file work, but `/wallets/6` is a **404**: that server looks for a file called `wallets/6`, finds none, and has no idea that React Router is meant to handle it. Typing a screen's address or pressing refresh on any screen except `/` would break. The fix is a setting on the real server: "for any address that is not a file, answer with `index.html`" (it is called a fallback or a rewrite rule, and every hosting service and web server has one).

**6. What has to change for the built app.** Two things were set differently from development for the test in the next step:

- The built app is opened from a **different address** (`http://localhost:4173`, the preview server's), not from `http://localhost:5173`. The backend allows only 5173, so the backend's own setting has to change. It is a list, and an environment variable can carry a list written in JSON form: `CORS_ORIGINS='["http://localhost:4173"]'` (this is how the second backend below was started). (On a real site this would be the site's address, such as `https://mysite.com`.)
- The built app must be told the backend's address when it is built ([section 5](#5-environment-variables)).

**7. The built app, in a real browser.** The script `react07_prod.js` created a user, a wallet and a token, saved the token in the browser, and opened the wallet's address from the preview server, twice. First with the build as it was, the default backend address `:8000`:

```
page: /login | shows: "Shared Wallet Username Password Log in No account yet? Register"
requests that are not the api:
     7 ms  GET /wallets/7
    27 ms  GET /assets/index-XuXBSoFk.js
    27 ms  GET /assets/index-DXKKT-pk.css
api requests: 2
    90 ms  GET api:/auth/me
    92 ms  FAILED GET api:/auth/me (net::ERR_FAILED)
console errors: 2
  Access to fetch at 'http://localhost:8000/auth/me' from origin 'http://localhost:4173' has been blocked by CORS policy: Response to preflight request doesn't pass access control check: No 'Access-Control-Allow-Origin' header is pr
  Failed to load resource: net::ERR_FAILED
```

What it shows:

- Only 3 requests for files: the page and the two packed files (development needed 31 + 6 + the helpers, [section 4](#4-how-the-app-starts)).
- The single backend request, `GET /auth/me`, **failed**: the browser's console says it was blocked by CORS policy, because the page's origin `http://localhost:4173` is not in the backend's allowed list ([doc 06 section 4](06%20talking%20to%20the%20backend.md#4-cors-from-the-browser-side)). So `api.me()` failed, `AuthProvider`'s `.catch(() => undefined)` ignored the error, `user` stayed `null`, and `RequireAuth` redirected to `/login`: **the app showed the log-in page even though the token was valid and the backend was running.** This is the most common first-deployment surprise, and the console message is where to look.

Then with a second backend allowing `4173` and the frontend built with `VITE_API_URL=http://localhost:8001`:

```
page: /wallets/8 | shows: "Shared Wallet Notifications Prod Log out Flat 302 OWNER Dashboard Expe"
requests that are not the api:
     6 ms  GET /wallets/8
    35 ms  GET /assets/index-CKbNb0sj.js
    35 ms  GET /assets/index-DXKKT-pk.css
api requests: 6
    92 ms  GET api:/auth/me
   126 ms  GET api:/wallets/8
   126 ms  GET api:/wallets/8/members
   126 ms  GET api:/wallets/8/categories
   126 ms  GET api:/notifications
   237 ms  GET api:/wallets/8/dashboard
console errors: 0
```

What it shows:

- It opened the wallet directly: `page: /wallets/8`.
- **6** backend requests, where development made **12** for the same screen. `StrictMode` doubles effects in development only ([doc 03 section 3](03%20effects%20and%20loading%20data.md#3-cleanup)), and the built app does everything once.
- 0 console errors.
- The file name is different (`index-CKbNb0sj.js`), because the content is different: the address `:8001` is inside it.

**8. Development and production, side by side** (all the figures were measured above):

| | `npm run dev` | built `dist/` |
|---|---|---|
| Who serves it | Vite's dev server | any web server |
| File requests for the first screen | 41 in all: 1 page, 2 Vite helper scripts, 31 of our files, 6 library files, 1 more Vite file | 3 (page, JS, CSS) |
| Backend requests for the wallet's dashboard (valid token) | 12 | 6 |
| Types checked | no | yes, by the build's first step (`tsc`) |
| Hot reload | yes | no |
| Code | readable, with comments | minified, no comments |

### Connecting back

The build is the boxed lunch: cooked once, labelled, delivered by a van that needs no kitchen. Technically, `npm run build` type-checks with `tsc`, then `vite build` bundles the modules into `dist/` with content-hashed file names and minified code; the output is static files, so it needs a server that falls back to `index.html` for unknown addresses (for client-side routing), a backend whose CORS list includes the site's origin, and a `VITE_API_URL` supplied at build time, because the value is printed into the files.

---

## 7. Interview questions about this doc

- **What is `package-lock.json` and why is it committed?** — It records the exact version, address and hash of every installed library, so every machine installs the same code ([section 1](#1-npm-and-packagejson)).
- **`npm install` against `npm ci`?** — `install` may change `package.json` and the lock file; `ci` deletes `node_modules`, installs exactly from the lock file, and fails if the two files disagree. Use `ci` on servers and in automated runs ([section 1](#1-npm-and-packagejson)).
- **Why is `node_modules` never committed?** — It is big, it is generated from `package.json` and the lock file, and parts of it are made for one operating system ([section 1](#1-npm-and-packagejson)).
- **What does Vite do?** — In development it serves the source as ES modules, strips types, converts JSX, rewrites imports, pre-bundles libraries, and pushes hot updates; for production it bundles, minifies and hashes the files ([section 2](#2-vite) and [section 6](#6-building-for-production)).
- **What is HMR?** — Hot module replacement: Vite sends a message through a websocket naming the changed module, the browser swaps just that module, and component state (such as text typed in a box) is kept ([section 2](#2-vite)).
- **Does Vite check types?** — No. It only strips them. `tsc --noEmit` checks; `npm run build` runs it first and stops on errors ([section 3](#3-tsconfig-and-the-type-checker)).
- **What does `strict` do?** — Turns on the strictest group of checks, such as no implicit `any` and forcing you to handle `null` ([section 3](#3-tsconfig-and-the-type-checker)).
- **What is the entry point of a React app?** — `index.html` has an empty `#root` and a script tag for `main.tsx`; `createRoot(root).render(<App/>)` hands the box to React ([section 4](#4-how-the-app-starts)).
- **Why does the dev app make every request twice?** — `StrictMode` runs effects twice in development to expose missing cleanup; the build does not ([section 4](#4-how-the-app-starts) and [section 6](#6-building-for-production)).
- **Where does the frontend get the backend's address?** — `import.meta.env.VITE_API_URL`, from the shell, `.env` or the code's default, printed into the built files at build time ([section 5](#5-environment-variables)).
- **Can I put an API key in a `VITE_` variable?** — No. Everything in the frontend's code can be read by every visitor; secrets stay on the server ([section 5](#5-environment-variables)).
- **A refresh on a screen address gives 404 in production. Why?** — The static server looks for a file with that name; it needs a fallback that answers unknown addresses with `index.html` ([section 6](#6-building-for-production)).
- **The built app shows the log-in page though the backend is up. Why?** — Check the browser's console for a CORS error: the backend's allowed origins must include the site's address ([section 6](#6-building-for-production)).
