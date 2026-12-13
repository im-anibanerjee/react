# 05 — Context and custom hooks (React)

This is doc 5 of the React series. By now a screen can draw from props ([doc 01](01%20react%20and%20typescript%20basics.md)), remember with state ([doc 02](02%20state%20and%20events.md)), and load data with effects ([doc 03](03%20effects%20and%20loading%20data.md)). This doc is about **sharing**: how many components, at different depths, can use the same data (the logged-in user, the open wallet) without passing it through every level, and how the same *logic* (loading, live sockets) can be reused by many components.

The two tools are **context** and **custom hooks**, plus two smaller hooks they lean on, `useRef` and `useCallback`. Shared Wallet has three contexts ([`AuthContext`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx), [`BellContext`](../../fast_api/project/shared_wallet/frontend/src/auth/BellContext.tsx), and the wallet context in [`WalletLayout`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx)) and two custom hooks of its own ([`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts), [`useSocket`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts)). Code comments in the project that say "react doc 05 section N" point here.

Every output below is real, from React 19.3.1 in a pretend browser page ([doc 01 section 8](01%20react%20and%20typescript%20basics.md#8-how-the-outputs-in-this-doc-were-produced)).

**Common questions about this doc, and where each one is answered:**

- What is prop drilling, and why is it a problem? → [section 1](#1-the-prop-drilling-problem)
- What do `createContext` and `useContext` do? → [section 2](#2-createcontext-and-usecontext)
- Why does each context come with its own hook like `useWallet()` that throws an error? → [section 2](#2-createcontext-and-usecontext)
- What is a provider, and what happens when its value changes? → [section 3](#3-a-provider-component)
- Which contexts does Shared Wallet have, and who reads each one? → [section 3](#3-a-provider-component)
- What is a custom hook, and do two components using it share state? → [section 4](#4-custom-hooks)
- How does a live message make every wallet tab reload (the `version` number)? → [section 4](#4-custom-hooks)
- What is `useRef`, and how is it different from state? → [section 5](#5-useref-and-usecallback)
- What is a "stale closure", and how does `useSocket` avoid it? → [section 5](#5-useref-and-usecallback)
- What is `useCallback`, and why doesn't Shared Wallet need it? → [section 5](#5-useref-and-usecallback)

---

## 1. The prop-drilling problem

### Simple version

Props go from parent to child ([doc 01 section 3](01%20react%20and%20typescript%20basics.md#3-components-and-props)). If a component five levels down needs a value that only the top has, every level in between has to accept it and pass it on, even though none of them use it. This is called **prop drilling**.

It works, but it's tiring and fragile: every middle component's props get cluttered with values that aren't theirs, and adding one new shared value means editing every level.

### Real-life example

Passing a note to a friend at the back of a cinema. Each person in between has to take it and pass it along, though it's not for them. If a row changes seats, the chain breaks. It would be easier if the note were pinned on a board that your friend could just look at.

### Real-world use case

In Shared Wallet, the logged-in user is needed by the top bar (your name), the log-in guard, the profile screen and the wallet frame (to know which expenses are "yours"). They sit at very different depths of the component tree. Drilling `user` through every frame, route and page in between would touch almost every file.

### Technical deep dive

**1. Drilling a value through three levels that don't use it.** Each component prints whether it uses `wallet` or only passes it on.

The code:

```tsx
// demos/05_drilling.tsx
// every level must accept and pass on "wallet", even the ones that never use it
function WalletLayout({ wallet }: { wallet: Wallet }) {
  console.log(`WalletLayout   gets wallet, uses it: no,  passes it on`);
  return <section><Tabs wallet={wallet} /></section>;
}
function Tabs({ wallet }: { wallet: Wallet }) {
  console.log(`Tabs           gets wallet, uses it: no,  passes it on`);
  return <div><Dashboard wallet={wallet} /></div>;
}
function Dashboard({ wallet }: { wallet: Wallet }) {
  console.log(`Dashboard      gets wallet, uses it: no,  passes it on`);
  return <div><AddButton wallet={wallet} /></div>;
}
function AddButton({ wallet }: { wallet: Wallet }) {
  console.log(`AddButton      gets wallet, uses it: YES`);
  return <a href={`/wallets/${wallet.id}/expenses/new`}>Add expense to {wallet.name}</a>;
}
```

What each part does:

- `{ wallet }: { wallet: Wallet }` — every one of the four components declares the prop.
- `<Tabs wallet={wallet} />`, `<Dashboard wallet={wallet} />`, `<AddButton wallet={wallet} />` — every level passes it down by hand.

Real output:

```
WalletLayout   gets wallet, uses it: no,  passes it on
Tabs           gets wallet, uses it: no,  passes it on
Dashboard      gets wallet, uses it: no,  passes it on
AddButton      gets wallet, uses it: YES
<section><div><div><a href="/wallets/1/expenses/new">Add expense to Flat 302</a></div></div></section>
```

Four components handled `wallet`; one used it. [Section 2](#2-createcontext-and-usecontext) does the same with context.

**2. When drilling is fine.** One or two levels of props is normal and clearer than context: you can see exactly where data comes from. Shared Wallet still passes props for anything local, like `rows` and `onRows` into `SplitEditor` ([doc 02 section 4](02%20state%20and%20events.md#4-passing-callbacks-down)). Context is for values needed *across* many screens and depths.

### Connecting back

Prop drilling is passing the note along the cinema row. Technically, it's threading a prop through intermediate components that don't use it, which couples them to data that isn't theirs; context ([section 2](#2-createcontext-and-usecontext)) is the pinned board.

---

## 2. createContext and useContext

### Simple version

A **context** is a named slot that a component can fill with a value, and that any component *inside* it, at any depth, can read directly, skipping the middle.

- `createContext(...)` makes the slot (once, outside any component).
- `<SomeContext.Provider value={...}>` fills it for everything inside ([section 3](#3-a-provider-component)).
- `useContext(SomeContext)` reads it, from any component below.

Shared Wallet wraps each `useContext` in a small hook with a clear name, like `useWallet()`, which also complains loudly if it's used outside its provider.

### Real-life example

The notice board on a floor of an office. The manager pins the week's plan once (the provider fills the slot). Anyone on that floor can read it whenever they need (`useContext`), without it being forwarded desk to desk. People on another floor see their own floor's board, or none.

### Real-world use case

Every wallet tab in Shared Wallet starts with one line like `const { wallet, version, canMoney } = useWallet();`. The wallet frame loaded the wallet, its people and categories once; each tab reads them from the context instead of receiving them as props or loading them again.

### Technical deep dive

![Prop drilling compared with context: on the left, WalletLayout has the wallet and passes wallet={wallet} to Tabs, which doesn't use it, which passes it to Dashboard, which doesn't use it, which passes it to AddButton, which uses it; on the right, WalletLayout fills WalletContext.Provider with a value; Tabs and Dashboard know nothing about it; AddButton calls useWallet() and reads the value directly, shown by a dashed orange arrow from WalletLayout to AddButton](../diagrams/react05_drilling_vs_context.png)

**How to read this diagram:**

- **The two dashed boxes are the same four components**, wired two ways.
- **Left**: the dark arrows each carry `wallet={wallet}`; the grey middle boxes have to take part though they don't use it.
- **Right**: the grey arrows are just "draws inside"; they carry nothing. The dashed orange arrow is `useWallet()`: `AddButton` reaches the value directly, and the middle boxes never see it.

**1. A context, a provider, and a reader.** The same four levels, rewritten with context; then a "live message" changes the value; then the reader is used outside any provider.

The code:

```tsx
// demos/05_context.tsx
interface WalletState { wallet: Wallet; version: number; bump: () => void }

// 1. the context: a named slot that components below a provider can read
const WalletContext = createContext<WalletState | null>(null);

// 2. the hook everyone uses to read it, with a clear error outside the provider
function useWallet(): WalletState {
  const state = useContext(WalletContext);
  if (state === null) throw new Error("useWallet must be used inside <WalletLayout>");
  return state;
}

// 3. the provider: owns the state and puts it in the slot
function WalletLayout({ children }: { children: React.ReactNode }) {
  const [version, setVersion] = useState(0);
  const value = { wallet: { id: 1, name: "Flat 302" }, version, bump: () => setVersion((v) => v + 1) };
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

// the levels in between know nothing about the wallet
function Tabs({ children }: { children: React.ReactNode }) {
  console.log("  Tabs renders");
  return <div className="tabs">{children}</div>;
}
function AddButton() {
  const { wallet, version } = useWallet();
  console.log(`  AddButton renders: wallet ${wallet.id}, version ${version}`);
  return <a href={`/wallets/${wallet.id}/expenses/new`}>Add expense to {wallet.name} (v{version})</a>;
}
function LiveMessage() {
  const { bump } = useWallet();
  return <button id="live" onClick={bump}>a live message arrives</button>;
}

root.render(<WalletLayout><Tabs><AddButton /></Tabs><LiveMessage /></WalletLayout>);
```

What each part does:

- `createContext<WalletState | null>(null)` — makes the slot. The type says what it holds; `null` is the **default**, what a reader gets when there's no provider above it.
- `useContext(WalletContext)` — reads the value of the nearest provider above this component.
- `if (state === null) throw ...` — turns "forgot the provider" into a clear error instead of a confusing crash later. It also tells TypeScript that after this line `state` can't be `null`.
- `{children}` — a special prop: whatever JSX was written *between* the component's tags. `WalletLayout` and `Tabs` draw their children without knowing what they are.
- `AddButton` and `LiveMessage` take no props at all; they read what they need.

Real output:

```
first render
  Tabs renders
  AddButton renders: wallet 1, version 0
a live message bumps the version
  AddButton renders: wallet 1, version 1
<a href="/wallets/1/expenses/new">Add expense to Flat 302 (v1)</a>
AddButton outside any provider:
  error: useWallet must be used inside <WalletLayout>
```

What it shows:

- The value reached `AddButton` without `Tabs` passing anything.
- When the version changed, **only `AddButton` re-rendered**; `Tabs` didn't. React re-renders the components that *read* a context when its value changes, and `Tabs` reads nothing. (`Tabs` and `AddButton` were created as `children` outside `WalletLayout`, so `WalletLayout`'s own re-render didn't recreate them either.)
- Outside a provider, the hook's own error message appears, naming the fix.

**2. The real one.** From [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx):

```tsx
const WalletContext = createContext<WalletState | null>(null);

// how every tab reads the wallet, its people and categories (react doc 05 section 4)
export function useWallet(): WalletState {
  const state = useContext(WalletContext);
  if (state === null) throw new Error("useWallet must be used inside <WalletLayout>");
  return state;
}
```

What each part does:

- The same three steps as the demo. `WalletState` holds `wallet`, `members`, `categories`, `version`, `lastMessage`, `canMoney`, `owner`, `me` and `reloadAll`.
- `export function useWallet` — only the hook is exported, not the context itself, so every file reads it the same, checked way.
- `useAuth()` in [`AuthContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx) and `useBell()` in [`BellContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/BellContext.tsx) follow the identical pattern.

### Connecting back

Context is the floor's notice board: pinned once, read by anyone on that floor. Technically, `createContext` creates a context object with a default value, a `Provider` supplies a value to its subtree, and `useContext` returns the nearest provider's value and subscribes the component to changes; wrapping it in a named hook that throws outside the provider gives clear errors and non-null types.

---

## 3. A provider component

### Simple version

The provider is usually its own component that **owns** the shared data: it keeps it in state, loads it, updates it, and puts it into the context together with functions to change it. Its job is "be the one keeper of this data for everything inside me".

When the provider's value changes, every component that reads that context re-renders with the new value.

### Real-life example

A building's reception desk keeps the visitor book (the state) and answers questions about it. Everyone in the building asks reception rather than keeping their own copy. When a visitor signs in, reception's answer changes for everyone at once.

### Real-world use case

Shared Wallet's three providers each keep one kind of shared data, at the depth where it's needed:

![Shared Wallet's three contexts: main.tsx wraps the whole app in AuthProvider (auth/AuthContext.tsx), which holds user, checking, expired, login() and logout(), and is read with useAuth() by RequireAuth, LoginPage, TopBar, ProfilePage and WalletLayout; for logged-in screens, BellProvider (inside AppLayout) holds unread, version and refresh(), read with useBell() by TopBar, WalletsPage and NotificationsPage; for one wallet's screens, WalletContext.Provider (inside WalletLayout) holds wallet, members, categories, version, canMoney, owner and me, read with useWallet() by every wallet tab: Dashboard, Expenses, Balances, Budgets, Recurring, Import, Members, Activity](../diagrams/react05_contexts_map.png)

**How to read this diagram:**

- **The coloured boxes down the left are providers**, nested inside each other: each solid arrow says which screens they wrap.
- **Blue, AuthProvider, wraps the whole app**: even the log-in screen needs to know whether you're logged in.
- **Purple, BellProvider, wraps only the logged-in screens** (it's inside `AppLayout`), because only they have a bell.
- **Amber, the wallet context, wraps only one wallet's screens** (it's inside `WalletLayout`), and only while that wallet is open.
- **The green boxes list who reads each one** (dashed arrows): these are the only components that re-render when that provider's value changes.

### Technical deep dive

**1. The auth provider.** From [`src/auth/AuthContext.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/AuthContext.tsx), the parts that make it a provider:

```tsx
// wraps the app and holds who is logged in (react doc 05 section 3)
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(getToken() !== null);
  const [expired, setExpired] = useState(false);
  ...
  const login = async (username: string, password: string) => {
    const { access_token } = await api.login(username, password);
    setToken(access_token);
    setUser(await api.me());
    setExpired(false);
  };
  ...
  return <AuthContext.Provider value={{ user, checking, expired, login, logout, setUser }}>{children}</AuthContext.Provider>;
}
```

What each part does:

- Three `useState`s — the provider owns the data.
- `useState(getToken() !== null)` — `checking` starts true only if a token was saved, because only then does the app need to ask the backend who it belongs to (an effect does that, [doc 03 section 1](03%20effects%20and%20loading%20data.md#1-useeffect)).
- `login` — the provider also owns the *actions*: anyone can call `login(...)` from `useAuth()`, and the provider updates its own state, so every reader sees the new user.
- `value={{ ... }}` — the double braces are "JavaScript here" plus an object, as with `style` ([doc 01 section 7](01%20react%20and%20typescript%20basics.md#7-styling-with-classname)).
- `{children}` — `main.tsx` puts `<App />` here.

**2. A provider that's also a frame.** `WalletLayout` is both: it draws the wallet's name, banners and tabs, *and* provides the wallet context. From [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx):

```tsx
const wallet = useLoad(() => api.wallet(walletId), [walletId, metaVersion]);
const members = useLoad(() => api.members(walletId), [walletId, metaVersion]);
const categories = useLoad(() => api.categories(walletId), [walletId, metaVersion]);
...
const state: WalletState = {
  wallet: wallet.data, members: members.data, categories: categories.data, version, lastMessage,
  canMoney: canHandleMoney(role) && !wallet.data.archived, owner: isOwner(role), me: user.id,
  reloadAll: () => { setMetaVersion((v) => v + 1); setVersion((v) => v + 1); },
};

return (
  <WalletContext.Provider value={state}>
    ...tabs...
    <Outlet />
  </WalletContext.Provider>
);
```

What each part does:

- Three `useLoad`s ([doc 03 section 5](03%20effects%20and%20loading%20data.md#5-loading-and-error-states)) — loaded once per wallet, not once per tab.
- `canMoney: canHandleMoney(role) && !wallet.data.archived` — worked out once here ([doc 02 section 5](02%20state%20and%20events.md#5-values-worked-out-during-render)): may this person add expenses right now? Every tab uses it to hide buttons.
- `<Outlet />` inside the provider — the tab's page ([doc 04 section 3](04%20routing.md#3-nested-routes-and-outlet)) is drawn inside, so it can call `useWallet()`.

### Connecting back

The provider is the reception desk: the one keeper of the visitor book, answering everyone. Technically, a provider component owns state (and the functions that change it), passes them as the context's `value`, and renders `children` (or an `<Outlet />`) inside the `Provider`; when its state changes, every `useContext` reader below re-renders.

---

## 4. Custom hooks

### Simple version

A **custom hook** is your own function whose name starts with `use` and which calls other hooks (`useState`, `useEffect`, another custom hook). It packages a piece of *behaviour* so many components can use it in one line.

Important: a custom hook shares **logic**, not **data**. Each component that calls `useToggle()` gets its own separate state, exactly as if it had written the `useState` itself. To share *data*, use context ([section 2](#2-createcontext-and-usecontext)); to share *behaviour*, use a custom hook.

### Real-life example

A recipe. Two cooks follow the same recipe for dal (the hook) and each makes their own pot (their own state). Changing the salt in one pot doesn't change the other. The recipe is shared; the dal isn't.

### Real-world use case

Shared Wallet's [`useLoad`](../../fast_api/project/shared_wallet/frontend/src/hooks/useLoad.ts) packages "load this, track loading and errors, ignore stale answers, allow reload" ([doc 03 section 5](03%20effects%20and%20loading%20data.md#5-loading-and-error-states)). It's used 18 times across the screens, each with its own data. [`useSocket`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts) packages "open a WebSocket, pass on its messages, reconnect after a drop, close it on cleanup" and is used twice: by the bell and by the wallet frame.

### Technical deep dive

**1. One hook, two separate states.** A tiny hook, used by two checkboxes.

The code:

```tsx
// demos/05_custom_hook.tsx
// a custom hook: a function starting with "use" that uses other hooks
function useToggle(start = false) {
  const [on, setOn] = useState(start);
  return { on, toggle: () => setOn((value) => !value) };
}

// two components using the same hook get two separate pieces of state
function Checkbox({ id, label }: { id: string; label: string }) {
  const { on, toggle } = useToggle();
  return <button id={id} onClick={toggle}>{on ? "[x]" : "[ ]"} {label}</button>;
}
```

What each part does:

- `function useToggle(start = false)` — just a function. The `use` prefix tells React (and people) that it calls hooks, so the rules of hooks apply: call it at the top of a component, never inside an `if` ([doc 02 section 6](02%20state%20and%20events.md#6-interview-questions-about-this-doc)).
- `return { on, toggle }` — a hook can return anything; an object with names is easiest to read.

Real output:

```
start:           <button id="a">[ ] Ravi</button><button id="b">[ ] Priya</button>
click Ravi once: <button id="a">[x] Ravi</button><button id="b">[ ] Priya</button>
click Priya x2:  <button id="a">[x] Ravi</button><button id="b">[ ] Priya</button>
```

Clicking Ravi ticked only Ravi; clicking Priya twice ticked and unticked only Priya. Same hook, two separate pots.

**2. Hooks and context together: the `version` number.** How does one live message make whichever tab you're on reload? The wallet frame counts messages, and each tab's `useLoad` depends on the count:

```tsx
// in WalletLayout: every message from /ws/wallets/{id} bumps the version (doc 06 section 5)
useSocket(wallet.data ? `/ws/wallets/${walletId}` : null, (message) => {
  ...
  setVersion((v) => v + 1);
});

// in DashboardPage: version is a dependency, so a new version reloads the dashboard
const { wallet, version, canMoney } = useWallet();
const { data, error } = useLoad(() => api.dashboard(wallet.id), [wallet.id, version]);
```

What each part does:

- `useSocket(path, onMessage)` — a custom hook (the socket); `setVersion` runs for each message.
- `version` travels through the wallet context ([section 2](#2-createcontext-and-usecontext)) to every tab.
- `[wallet.id, version]` — a dependency of `useLoad`'s effect ([doc 03 section 2](03%20effects%20and%20loading%20data.md#2-the-dependency-array)): a new number means "load again".

That chain (socket → `setVersion` → context → dependency → effect → fetch → render) is how Priya's open dashboard updated by itself in the browser test when Ravi added an expense. Doc 04 of the project (`04 frontend to backend.md`) traces it line by line.

### Connecting back

A custom hook is a recipe: shared steps, separate pots. Technically, a custom hook is a function named `use...` that composes built-in hooks; every call gets its own state and effects. Sharing *data* is context's job; combining the two (a provider's `version` in a hook's dependency array) is how Shared Wallet reloads the visible tab on every live message.

---

## 5. useRef and useCallback

### Simple version

**`useRef`** gives a component a small box, `{ current: ... }`, that keeps its contents between renders, like state, but changing it does **not** redraw anything. It's for values the component needs to remember that aren't shown on screen: a timer's id, the newest version of a function.

**`useCallback`** keeps the *same function object* from one render to the next, instead of creating a new one each time, until one of its dependencies changes. It matters only when something compares functions by identity.

### Real-life example

`useRef` is a sticky note inside your desk drawer: you can update it any time, and nobody is told when you do. State is the notice board: change it, and everyone who reads it is told to look again. `useCallback` is keeping the same phone number instead of getting a new SIM every morning: people who saved your number don't need to update their contacts.

### Real-world use case

Shared Wallet's `useSocket` uses a ref for the message handler. The socket is opened once and must keep running, but the page's handler is a new function on every render (it may mention newer state). The ref lets the long-lived socket always call the *newest* handler. Shared Wallet doesn't use `useCallback` anywhere; the demo below shows when you would.

### Technical deep dive

**1. The stale-closure problem, and the ref that fixes it.** A fake socket calls back whoever listens. Two components subscribe once (`[]`) and print their `filter` state when a message arrives; both then change `filter`; another message arrives. Also: a render counter in a ref, and function identity with and without `useCallback`.

The code:

```tsx
// demos/05_ref.tsx
// without a ref: the effect runs once ([]), so it keeps the handler from the FIRST render forever
function Stale() {
  const [filter, setFilter] = useState("all");
  useEffect(() => { fakeSocket.listen(() => console.log(`  stale handler sees filter = "${filter}"`)); }, []);
  return <button id="s" onClick={() => setFilter("groceries")}>stale</button>;
}

// with a ref: the effect still runs once, but always calls the newest handler
function Fresh() {
  const [filter, setFilter] = useState("all");
  const handler = useRef(() => {});
  handler.current = () => console.log(`  fresh handler sees filter = "${filter}"`);
  useEffect(() => { fakeSocket.listen(() => handler.current()); }, []);
  return <button id="f" onClick={() => setFilter("groceries")}>fresh</button>;
}

// a ref also keeps a value between renders without causing one
function RenderCounter() {
  const renders = useRef(0);
  const [, setTick] = useState(0);
  renders.current += 1;
  return <button id="c" onClick={() => setTick((t) => t + 1)}>rendered {renders.current} times</button>;
}

// useCallback: the same function object across renders, unless a dependency changes
function Identity() {
  const [n, setN] = useState(0);
  const plain = () => setN(n + 1);
  const remembered = useCallback(() => setN((x) => x + 1), []);
  seen.push(plain, remembered);
  return <button id="i" onClick={plain}>{n}</button>;
}
```

What each part does:

- In `Stale`, the arrow function given to `listen` was created during the **first** render, when `filter` was `"all"`. A function remembers the variables around it when it was made (a **closure**); since the effect never runs again, the socket keeps that first function forever.
- `useRef(() => {})` — a box whose `current` starts as an empty function.
- `handler.current = ...` — on **every** render, put the newest handler in the box. This doesn't cause a render.
- `listen(() => handler.current())` — the socket gets a small function that, when called, looks in the box *at that moment*.
- `renders.current += 1` — counts renders without causing one (changing state here would loop forever).
- `useCallback(fn, [])` — returns the same function on every render because nothing in `[]` changes.

Real output:

```
a message arrives, filter is still "all":
  stale handler sees filter = "all"
  fresh handler sees filter = "all"
change both filters to "groceries", then another message arrives:
  stale handler sees filter = "all"
  fresh handler sees filter = "groceries"
RenderCounter after 2 clicks: rendered 3 times
useCallback across 2 renders: plain is the same object? false; remembered is the same object? true
```

What it shows:

- After the change, the stale handler still sees `"all"`: it's stuck with the first render's world. The fresh one sees `"groceries"`.
- The counter says 3 (the first render plus two clicks); the ref kept counting without causing renders of its own.
- A plain arrow function is a new object every render; the `useCallback` one is the same object.

**2. The real ref.** From [`src/hooks/useSocket.ts`](../../fast_api/project/shared_wallet/frontend/src/hooks/useSocket.ts):

```ts
// a ref keeps the newest onMessage without reopening the socket on every render (react doc 05 section 5)
const handler = useRef(onMessage);
handler.current = onMessage;

useEffect(() => {
  ...
  socket.onmessage = (event) => handler.current(JSON.parse(event.data) as LiveMessage);
  ...
}, [path]);
```

What each part does:

- Exactly the `Fresh` pattern. The socket's effect depends only on `[path]`, so it reconnects only when the wallet changes, yet each message reaches the handler from the latest render.
- The alternative, putting `onMessage` in the dependency array, would close and reopen the WebSocket on every render of the wallet frame.

**3. When `useCallback` would matter.** Only when a function's identity is compared: when it's in some effect's dependency array, or passed to a child wrapped in `React.memo` (a component that skips re-rendering if its props are the same objects). Shared Wallet does neither with its functions (the socket uses a ref instead, and no component uses `memo`), so `useCallback` would add code without changing anything. Reaching for it everywhere "for speed" is a common habit; the honest rule is to use it when you can name what compares the function.

### Connecting back

A ref is the sticky note in your drawer; `useCallback` is keeping the same phone number. Technically, `useRef` returns a mutable `{ current }` object that persists across renders without triggering them, which is how a long-lived subscription can call the latest callback and avoid a stale closure; `useCallback(fn, deps)` returns a referentially stable function, useful only when something compares functions by identity.

---

## 6. Interview questions about this doc

- **What is prop drilling, and how do you avoid it?** — Passing props through components that don't use them; avoid it with context for widely shared data, or by restructuring with `children` ([section 1](#1-the-prop-drilling-problem)).
- **What happens when a context's value changes?** — Every component that calls `useContext` for it re-renders ([section 2](#2-createcontext-and-usecontext)). Putting fast-changing data in a widely read context can cause many re-renders; split contexts by how often they change.
- **Context vs a state library (Redux, Zustand)?** — Context passes values down; a library adds a store with its own update rules, selectors and devtools. Shared Wallet's three contexts and plain state are enough for its size.
- **Do two components using the same custom hook share state?** — No; each call has its own state. Custom hooks share logic, context shares data ([section 4](#4-custom-hooks)).
- **What's the difference between `useRef` and `useState`?** — Both persist across renders; changing a ref doesn't re-render ([section 5](#5-useref-and-usecallback)).
- **What is a stale closure?** — A callback that captured old state because it was created in an earlier render and never replaced; fix with correct dependencies or a ref holding the latest callback ([section 5](#5-useref-and-usecallback)).
- **When do you need `useCallback`?** — When a function's identity matters: in a dependency array or as a prop to a memoized child ([section 5](#5-useref-and-usecallback)).
