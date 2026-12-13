# 03 — Effects and loading data (React)

This is doc 3 of the React series. [Doc 02](02%20state%20and%20events.md) changed the screen in answer to clicks and typing. But a real screen also has to do things nobody clicked: load the wallet from the backend when the page opens, open a live connection, set the page title. Those jobs reach *outside* React, and they go in an **effect**.

This doc covers `useEffect`, its dependency array, its cleanup function, `async`/`await` with `fetch`, and the loading/error pattern that every Shared Wallet screen uses through one small custom hook, [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts). Code comments in the project that say "react doc 03 section N" point here.

Every output below is real, from React 19.3.1 in a pretend browser page ([doc 01 section 8](01%20react%20and%20typescript%20basics.md#8-how-the-outputs-in-this-doc-were-produced)). The loading demos talk to a real tiny HTTP server started inside the demo, so the `fetch` calls and their timings are genuine.

**Common questions about this doc, and where each one is answered:**

- What is an effect, and why can't I just load data in the component body? → [section 1](#1-useeffect)
- When does an effect run: before or after the page updates? → [section 1](#1-useeffect)
- What do `[]`, `[walletId]` and no array at all mean at the end of `useEffect`? → [section 2](#2-the-dependency-array)
- What is the function an effect returns, and when does it run? → [section 3](#3-cleanup)
- Why does everything run twice while developing (StrictMode)? → [section 3](#3-cleanup)
- What are `async`, `await` and a Promise, and how does `fetch` work? → [section 4](#4-async-await-and-fetch)
- Why can't the effect function itself be `async`? → [section 4](#4-async-await-and-fetch)
- How can an old, slow answer overwrite the screen, and how does `stale` stop it? → [section 4](#4-async-await-and-fetch)
- How does a screen show "Loading…", then the data, or an error? → [section 5](#5-loading-and-error-states)
- How does `useLoad` reload when something changes? → [section 5](#5-loading-and-error-states)

---

## 1. useEffect

### Simple version

A component's job is to *describe* the screen ([doc 01 section 1](01%20react%20and%20typescript%20basics.md#1-what-react-is)). React may call it many times, at moments you don't choose, and it should give the same description for the same props and state. So it must not do things like sending a request or opening a connection while it's describing; those would happen again on every draw.

Work that reaches outside React (the network, a timer, the page title, a WebSocket) is called a **side effect**. You put it in `useEffect(() => { ... })`. React runs that function **after** it has put the drawing on the page, not during it.

### Real-life example

An architect draws the plan for a house (render). Drawing it again, or ten versions of it, costs nothing and builds nothing. Ordering bricks (an effect) is different: you do it only after the plan is final, and only when the plan says you need more. `useEffect` is "after the plan is approved, place the order".

### Real-world use case

When you open a wallet in Shared Wallet, three things must happen that nobody clicked: load the wallet, its people and its categories from the backend, and open a live connection to `/ws/wallets/{id}`. All of them are effects, inside the hooks [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts) and [`useSocket`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts) used by [`WalletLayout`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx).

### Technical deep dive

**1. When an effect runs.** A button whose count is copied into the page title by an effect.

The code:

```tsx
// demos/03_effect_order.tsx
function Title() {
  const [count, setCount] = useState(0);
  console.log(`render: count=${count}, page title is "${document.title}"`);
  // runs after react has put this render on the page
  useEffect(() => {
    document.title = `Clicked ${count} times`;
    console.log(`effect: set the page title to "${document.title}"`);
  });
  return <button id="b" onClick={() => setCount(count + 1)}>{count}</button>;
}
```

What each part does:

- `useEffect(() => { ... })` — hands React a function to run later. Calling `useEffect` itself does nothing visible; it registers the function.
- `document.title = ...` — the browser tab's title: something outside React, so it's a side effect.
- The `console.log` in the body — shows what the title is *during* render.

Real output:

```
render: count=0, page title is ""
effect: set the page title to "Clicked 0 times"
-- click
render: count=1, page title is "Clicked 0 times"
effect: set the page title to "Clicked 1 times"
```

The order is always render first, effect after. During the second render the title still says "Clicked 0 times"; the effect then brings it up to date. That's the rule: render describes, the effect does.

**2. Where effects live in Shared Wallet.** The project has only a few effects, almost all inside two custom hooks (doc 05 section 4), so pages never write `useEffect` themselves:

- [`hooks/useLoad.ts`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts) — loads data from the backend ([section 5](#5-loading-and-error-states)).
- [`hooks/useSocket.ts`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts) — opens and closes a WebSocket (doc 06 section 5).
- [`auth/AuthContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx) — at start-up, asks the backend who the saved token belongs to.
- [`pages/ExpenseFormPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpenseFormPage.tsx) — when editing, loads the expense once and copies it into the form's state.

### Connecting back

Render is the architect's drawing; the effect is placing the order once the plan is final. Technically, the component body must be **pure** (same props and state in, same JSX out, no side effects), and `useEffect` schedules a function to run **after** React has committed the render to the DOM. That's where fetching, sockets, timers and anything else outside React belong.

---

## 2. The dependency array

### Simple version

By default an effect runs after **every** render. Usually that's too often: you don't want to reload the wallet every time a checkbox is ticked. So `useEffect` takes a second argument, an array of the values the effect uses, called its **dependencies**. React re-runs the effect only when one of them has changed since the last render.

- `useEffect(fn)` — no array: after every render.
- `useEffect(fn, [])` — empty array: once, after the first render only.
- `useEffect(fn, [walletId])` — after the first render, and again whenever `walletId` changes.

### Real-life example

A newspaper subscription. "Deliver every day" is no array. "Deliver once, the launch issue" is `[]`. "Deliver whenever there's a new edition" is `[edition]`: the paper boy checks the edition number, and only comes if it changed.

### Real-world use case

Shared Wallet's wallet screen loads with `useLoad(() => api.wallet(walletId), [walletId, metaVersion])`. Ticking a box doesn't reload it. Switching to another wallet does (`walletId` changed), and so does a live message saying the wallet's people changed (`metaVersion` went up).

### Technical deep dive

**1. Three effects, three arrays.** A component with all three kinds; then a click (state changes) and then a new `walletId` prop.

The code:

```tsx
// demos/03_deps.tsx
function Wallet({ walletId }: { walletId: number }) {
  const [clicks, setClicks] = useState(0);
  useEffect(() => console.log(`  [no array]      runs after every render`));
  useEffect(() => console.log(`  []              runs once, after the first render`), []);
  useEffect(() => console.log(`  [walletId]      runs when walletId changes: now ${walletId}`), [walletId]);
  return <button id="b" onClick={() => setClicks(clicks + 1)}>{walletId}/{clicks}</button>;
}
```

What each part does:

- The first `useEffect` has no second argument.
- The second has `[]`: nothing to watch, so it never needs to run again.
- The third has `[walletId]`: React keeps the last `walletId` and compares.

Real output:

```
1. first render, walletId=1
  [no array]      runs after every render
  []              runs once, after the first render
  [walletId]      runs when walletId changes: now 1
2. a click (state changes, walletId is still 1)
  [no array]      runs after every render
3. parent passes walletId=2
  [no array]      runs after every render
  [walletId]      runs when walletId changes: now 2
```

All three ran after the first render. The click caused a render, but `walletId` didn't change, so only the no-array effect ran. The new prop ran the no-array effect and the `[walletId]` one; the `[]` effect never ran again.

**2. How React compares.** For each dependency, React checks whether it's the *same value* as last time (`Object.is`). Numbers and text compare by value: `1` is `1`. Objects and arrays compare by identity: a new `{}` is always "different", even with the same contents. That's why Shared Wallet uses plain numbers and strings as dependencies, like `wallet.id` and `params.toString()`, never whole objects.

**3. The rule: list everything the effect uses.** If the effect reads `walletId` but doesn't list it, it keeps using the `walletId` from the render it was created in, and silently shows the old wallet after you switch. A lint tool (eslint's `react-hooks/exhaustive-deps`) warns about this; Shared Wallet doesn't install eslint, so it's kept by hand. In [`ExpensesPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpensesPage.tsx):

```tsx
const { data, error } = useLoad(() => api.expenses(wallet.id, filters, page), [wallet.id, params.toString(), version]);
```

What each part does:

- `wallet.id` — a different wallet means different expenses.
- `params.toString()` — the filters and page number live in the address (`?q=milk&page=2`, doc 04 section 7). Turning them into one text means "reload when any filter or the page changes", using a value that compares correctly.
- `version` — goes up on every live message from the wallet's socket, so the list reloads when someone else adds an expense (doc 05 section 4).

### Connecting back

The dependency array is the subscription's rule for when the paper comes. Technically, after each render React compares every dependency with its previous value using `Object.is` and runs the effect only if one changed (or always, with no array; once, with `[]`). Every value from props or state that the effect reads belongs in the array, as a number or string when possible.

---

## 3. Cleanup

### Simple version

Some effects start something that keeps going: a live connection, a timer, a request on its way. When the screen moves on, those must be stopped, or they'll keep running for a screen nobody's looking at.

So an effect can **return a function**, called its **cleanup**. React runs it:

- before running the same effect again (because a dependency changed), and
- when the component disappears from the page (it **unmounts**).

### Real-life example

Renting a hotel room. When you change rooms, you check out of the old one before checking into the new one; when you leave the hotel, you check out of the last one. Checking out is the cleanup. Forget it and you keep paying for a room you're not in.

### Real-world use case

While you have a wallet open, Shared Wallet keeps one WebSocket to it, opened by the wallet's frame and shared by all its tabs. When you switch from Flat 302 to the Goa trip, the cleanup in [`useSocket`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts) closes Flat 302's socket before the effect opens Goa trip's. Without it, every wallet you ever opened would keep its connection open, and their live messages would reload the wrong screen.

### Technical deep dive

![When effects and cleanups run: when the page opens (mount), React renders, react-dom updates the page, then the effect runs (open the socket, start the fetch); when walletId changes from 1 to 2, React renders with walletId 2, react-dom updates the page, then the cleanup of the OLD effect runs (close wallet 1's socket), then the effect runs again (open wallet 2's socket); when the page closes (unmount), the last cleanup runs (close wallet 2's socket)](../diagrams/react03_effect_lifecycle.png)

**How to read this diagram:**

- **Three dashed boxes, three moments** in a component's life: it appears, a dependency changes, it disappears.
- **Blue then green is always the same**: React renders, then the page is updated.
- **Amber is your effect; red is its cleanup.**
- **In the middle box, the order matters**: the *old* effect's cleanup runs (with the old `walletId` = 1) and only then the new effect (with 2). So there's never a moment with both sockets open.
- **The last box has no new effect**: the component is gone, so only the final cleanup runs.

**1. Open and close, like a socket.** A component that "opens a connection" for a wallet; then the wallet changes; then the page closes; then the same thing inside `StrictMode`.

The code:

```tsx
// demos/03_cleanup.tsx
function LiveWallet({ walletId }: { walletId: number }) {
  useEffect(() => {
    console.log(`  open connection to wallet ${walletId}`);
    return () => console.log(`  close connection to wallet ${walletId}`);
  }, [walletId]);
  return <p>wallet {walletId}</p>;
}
```

What each part does:

- `return () => ...` — the effect returns a function: the cleanup. It's created together with the effect, so it remembers *that* effect's `walletId`.
- `[walletId]` — the effect (and its cleanup) re-run when the wallet changes.

Real output:

```
1. show wallet 1
  open connection to wallet 1
2. switch to wallet 2
  close connection to wallet 1
  open connection to wallet 2
3. leave the page (unmount)
  close connection to wallet 2
4. the same component inside <StrictMode>, as in main.tsx while developing
  open connection to wallet 1
  close connection to wallet 1
  open connection to wallet 1
```

Steps 1–3 are the diagram exactly. Step 4 is new: inside `<StrictMode>`, React opened, closed and opened again.

**2. Why StrictMode runs effects twice.** Shared Wallet's [`main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx) wraps the app in `<StrictMode>`. While developing (not in the built app), StrictMode mounts each component, immediately unmounts it, and mounts it again. It's a deliberate test: if your cleanup is missing or wrong, you'll see the problem now (two sockets, two timers) instead of months later. An effect with a correct cleanup survives it, as step 4 shows: one connection open at the end.

This test found a real detail while building Shared Wallet. StrictMode's quick close came while the first socket was still *connecting*, and the browser printed "WebSocket is closed before the connection is established" for every page. Harmless, but noisy, so `useSocket`'s cleanup was changed to wait:

```ts
// in development react runs every effect twice on purpose; a socket still connecting is closed once it opens
if (socket?.readyState === WebSocket.CONNECTING) socket.onopen = () => socket?.close();
else socket?.close();
```

What each part does:

- `socket.readyState === WebSocket.CONNECTING` — the socket has been created but isn't connected yet.
- `socket.onopen = () => socket?.close()` — instead of closing now, close it the moment it opens.
- `else socket?.close()` — an open socket closes straight away. After this change, the browser test showed no socket warnings at all.

### Connecting back

Cleanup is checking out of the old hotel room before checking into the new one. Technically, the function an effect returns runs before the effect re-runs (with the *old* values it captured) and when the component unmounts; `StrictMode` deliberately mounts, unmounts and remounts in development to prove the cleanup is right.

---

## 4. async, await and fetch

### Simple version

Asking the backend for data takes time: the request travels over the network, the backend queries PostgreSQL, the answer travels back. JavaScript doesn't stop and wait. A slow operation instead gives you a **Promise**: a ticket that says "the answer will be here later". With `await`, a function pauses at that point until the answer is ready, and the rest of the page keeps working meanwhile. A function that uses `await` must be marked `async`.

`fetch(url)` is the browser's built-in way to send an HTTP request. It returns a Promise of a **Response**, and `await response.json()` reads its body as JSON.

### Real-life example

A token at a busy food counter. You order, get token 42 (the Promise), and go sit down; the counter keeps serving others. When 42 is called, you collect your food (`await` gives you the value). If the order went wrong, the counter calls you to say so (the Promise is **rejected**: an error).

### Real-world use case

Every Shared Wallet screen loads through `fetch`, wrapped once in [`api/client.ts`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts) (doc 06 section 1). For example, the dashboard calls `api.dashboard(wallet.id)`, which `fetch`es `GET /wallets/1/dashboard` with the token, waits, and gives back the JSON as a `Dashboard` object.

### Technical deep dive

**1. Reading an answer.** From the loading demo, the plain version of what [`request()`](../../fast_api/project/shared_wallet/frontend/src/api/client.ts) does:

```ts
async function getWallet(id: number): Promise<{ id: number; name: string }> {
  const response = await fetch(`http://localhost:8765/wallets/${id}`);
  const body = await response.json();
  if (!response.ok) throw new Error(body.detail);
  return body;
}
```

What each part does:

- `async function ... : Promise<...>` — an `async` function always returns a Promise; the type says what it will hold.
- `await fetch(...)` — pause here until the server's answer arrives. `response.status` is the HTTP code, `response.ok` is true for 200–299.
- `await response.json()` — the body arrives separately and is parsed from JSON text into an object.
- `if (!response.ok) throw ...` — `fetch` does **not** fail on a 404 or 500; it only fails if the network itself fails. Checking `ok` and throwing is your job. Shared Wallet's `request()` does this once for every call and throws an `ApiError` with the backend's `detail` message (doc 06 section 3).

**2. Why the effect itself isn't `async`.** An effect must return either nothing or a cleanup function. An `async` function always returns a Promise, which React would take for a cleanup and complain. So effects start the async work with `.then()`, or call an async function from inside, and return a normal cleanup:

```ts
useEffect(() => {
  let stale = false;
  load().then((result) => { if (!stale) setData(result); });
  return () => { stale = true; };
}, deps);
```

What each part does:

- `load().then(...)` — "when the Promise has its value, run this". The same as `await`, written as a callback.
- `let stale = false` / `stale = true` in the cleanup — explained by the race below.

**3. The race: a slow old answer.** Two answers can come back in a different order than the requests went out. In the demo, wallet 1's server answer takes 300 ms and wallet 2's takes 50 ms. The person opens wallet 1, then switches to wallet 2 quickly. Two components load the wallet name: one ignores the problem, one uses a `stale` flag.

The code:

```tsx
// demos/03_race.tsx
// no cleanup: whichever answer arrives last wins, even if it's for the old wallet
function Careless({ walletId }: { walletId: number }) {
  const [name, setName] = useState("…");
  useEffect(() => {
    fetch(`http://localhost:8765/wallets/${walletId}`).then((r) => r.json()).then((w) => {
      console.log(`${at()}  careless: answer for wallet ${w.id} arrived, showing it`);
      setName(w.name);
    });
  }, [walletId]);
  return <h1 id="careless">{name}</h1>;
}

// with cleanup: an answer for a wallet we've left is ignored
function Careful({ walletId }: { walletId: number }) {
  const [name, setName] = useState("…");
  useEffect(() => {
    let stale = false;
    fetch(`http://localhost:8765/wallets/${walletId}`).then((r) => r.json()).then((w) => {
      console.log(`${at()}  careful:  answer for wallet ${w.id} arrived, ${stale ? "stale, ignored" : "showing it"}`);
      if (!stale) setName(w.name);
    });
    return () => { stale = true; };
  }, [walletId]);
  return <h1 id="careful">{name}</h1>;
}
```

What each part does:

- `Careless` — starts a fetch every time `walletId` changes and shows whatever arrives.
- `Careful` — the same, plus a `stale` variable that belongs to *this one run* of the effect. When `walletId` changes, React runs this run's cleanup, which sets *its* `stale` to true. The old request still finishes, but its answer is ignored.
- `at()` — prints milliseconds since the demo started.

Real output:

```
wallet 1 answers in 300ms, wallet 2 in 50ms
   4ms  open wallet 1
  56ms  quickly switch to wallet 2
 123ms  careless: answer for wallet 2 arrived, showing it
 124ms  careful:  answer for wallet 2 arrived, showing it
 357ms  careless: answer for wallet 1 arrived, showing it
 361ms  careful:  answer for wallet 1 arrived, stale, ignored
on screen now (we are on wallet 2):
  careless shows "Flat 302"
  careful  shows "Goa trip"
```

![The race, as a timeline: at 4 ms wallet 1 is opened and /wallets/1 is fetched (slow, 300 ms); at 56 ms the person switches to wallet 2, the cleanup marks wallet 1's request stale, and /wallets/2 is fetched (fast, 50 ms); at 123 ms wallet 2's answer arrives and both show Goa trip; at 357 ms wallet 1's late answer arrives; without a cleanup, the careless version shows Flat 302, the wrong wallet on screen; with a cleanup, the careful version has stale = true, ignores it and still shows Goa trip](../diagrams/react03_race.png)

**How to read this diagram:**

- **Read left to right along the time line.** The times are from the real run above.
- **The purple box is the key moment**: switching wallets runs the old effect's cleanup, marking wallet 1's request as stale, before wallet 2's request starts.
- **The green box at 123 ms**: so far both versions are right.
- **The amber box is the trap**: wallet 1's answer was slow, so it arrives *after* wallet 2's.
- **The two boxes on the right are the outcomes.** Without the cleanup (red), the late answer overwrites the screen: you're on the Goa trip, but it says Flat 302. With it (green), the late answer is ignored.

This is exactly why Shared Wallet's [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts) has its `stale` flag ([section 5](#5-loading-and-error-states)).

### Connecting back

`await` is waiting for your token number; `fetch` is placing the order. Technically, `fetch` returns a Promise of a Response (rejected only for network failure, so `response.ok` must be checked), `await` pauses an `async` function until a Promise settles, effects start async work without being `async` themselves, and a per-run `stale` flag set by the cleanup stops an out-of-order answer from overwriting newer data.

---

## 5. Loading and error states

### Simple version

Data from the backend isn't there on the first draw. It arrives a moment later, or something goes wrong. So every screen that loads data needs three pieces of state:

- **data** — the answer, `null` until it arrives;
- **error** — a message if it failed, `null` otherwise;
- **loading** — true while a request is on its way.

The screen then draws one of three things: "Loading…", the error, or the data.

### Real-life example

Tracking a parcel. The app shows "on its way" (loading), then "delivered" with the details (data), or "delivery failed: address not found" (error). It never shows an empty box with no explanation.

### Real-world use case

Shared Wallet has 14 screens, and nearly all of them load something. Instead of writing the same three `useState`s and the same effect fourteen times, the project has one custom hook, [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts), and each screen uses it in one line. For example, the dashboard: `const { data, error } = useLoad(() => api.dashboard(wallet.id), [wallet.id, version]);`

### Technical deep dive

**1. Three states on screen.** The demo uses `useLoad`, trimmed to the essentials, against the tiny server: wallet 2 exists, wallet 9 doesn't (404).

The code:

```tsx
// demos/03_loading.tsx: the shared wallet's hooks/useLoad.ts, trimmed to the essentials
function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let stale = false;
    setLoading(true);
    load()
      .then((result) => { if (!stale) { setData(result); setError(null); } })
      .catch((err: Error) => { if (!stale) setError(err.message); })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, deps);
  return { data, error, loading };
}

function WalletName({ walletId }: { walletId: number }) {
  const { data, error, loading } = useLoad(() => getWallet(walletId), [walletId]);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  return <h1>{data.name}{loading ? " (refreshing)" : ""}</h1>;
}
```

What each part does:

- `function useLoad<T>(...)` — a **generic** custom hook ([doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)): `T` is whatever type `load` returns, so `data` is typed correctly for every screen.
- `load: () => Promise<T>` — the screen passes a function that does the request; `useLoad` decides *when* to call it.
- `deps` — passed straight into the effect's dependency array ([section 2](#2-the-dependency-array)).
- `.then` / `.catch` / `.finally` — success, failure, and "either way"; each checks `stale` first ([section 4](#4-async-await-and-fetch)).
- In `WalletName`: error first, then "nothing yet", then the data. While a reload is running, the old data stays on screen with "(refreshing)", instead of flashing back to "Loading…".

Real output:

```
right after the first render:  <p>Loading…</p>
after the answer arrived:      <h1>Goa trip</h1>
after asking for wallet 9:     <p class="error">Wallet not found</p>
```

The first render can only say "Loading…": the effect starts the request after that render. When the answer arrives, `setData` causes a new render with the name. For wallet 9 the server answered 404, `getWallet` threw `Wallet not found` (the server's `detail`), and the hook put it in `error`.

**2. The real hook adds `reload`.** The full [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts) has one extra piece:

```ts
// bumping this number re-runs the effect, which is how reload() works
const [attempt, setAttempt] = useState(0);
...
}, [...deps, attempt]);

return { data, error, loading, reload: () => setAttempt((n) => n + 1), setData };
```

What each part does:

- `attempt` — a counter that's in the dependency array but means nothing else. Changing it re-runs the effect: a reload.
- `[...deps, attempt]` — the screen's dependencies plus the counter.
- `reload` — for example, after accepting an invite, [`WalletsPage`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletsPage.tsx) calls `invites.reload()` and `wallets.reload()` so both lists are fresh.

**3. What a screen looks like with it.** From [`src/pages/DashboardPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/DashboardPage.tsx):

```tsx
const { data, error } = useLoad(() => api.dashboard(wallet.id), [wallet.id, version]);
if (error) return <ErrorBox message={error} />;
if (!data) return <p>Loading…</p>;
```

What each part does:

- One line loads the dashboard and keeps it fresh: `version` goes up on each live message, so the dashboard reloads when someone else adds an expense. That's how Priya's dashboard updated by itself in the browser test.
- Two early returns cover the error and loading cases ([doc 01 section 6](01%20react%20and%20typescript%20basics.md#6-conditional-rendering)); everything after them can safely use `data`.

### Connecting back

The parcel tracker always says "on its way", "delivered" or "failed". Technically, a loading screen keeps `data`, `error` and `loading` in state, starts the request in an effect, and renders one of the three; `useLoad` packages that pattern once, with a `stale` flag against races and a `reload()` built from a counter in the dependency array.

---

## 6. Interview questions about this doc

- **What is `useEffect` for?** — Side effects: work outside React (fetching, subscriptions, timers, the DOM). It runs after the render is committed ([section 1](#1-useeffect)).
- **What does the dependency array do?** — Re-runs the effect only when a listed value changes (`Object.is`); `[]` means once; no array means every render ([section 2](#2-the-dependency-array)).
- **What is the cleanup function for, and when does it run?** — To undo the effect (close, unsubscribe, cancel); it runs before the effect re-runs and on unmount ([section 3](#3-cleanup)).
- **Why do effects run twice in development?** — `StrictMode` mounts, unmounts and remounts to expose missing cleanups ([section 3](#3-cleanup)).
- **Why can't you pass an `async` function to `useEffect`?** — It returns a Promise, but React expects nothing or a cleanup function ([section 4](#4-async-await-and-fetch)).
- **What's a race condition in data fetching, and how do you prevent it?** — An older, slower response arriving after a newer one; ignore it with a flag set in the cleanup, or cancel it with an `AbortController` ([section 4](#4-async-await-and-fetch)).
- **Does `fetch` throw on a 404?** — No; only on network failure. Check `response.ok` ([section 4](#4-async-await-and-fetch)).
- **How would you avoid repeating loading/error code on every page?** — A custom hook like `useLoad`, or a library like TanStack Query that adds caching ([section 5](#5-loading-and-error-states)).
