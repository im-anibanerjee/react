# 04 — Routing (React)

This is doc 4 of the React series. Shared Wallet has 14 screens, but it's one web page: the browser loads `index.html` once, and from then on React swaps screens without the browser ever loading a new page. The part that decides *which screen goes with which address* (`/login`, `/wallets/1/expenses`) is the **router**. The project uses **React Router** (`react-router-dom` 7.18.7).

This doc covers what a router is, the route table in [`App.tsx`](../../fast_api/project/shared_wallet/frontend/src/App.tsx), frames with `<Outlet />`, reading the address with `useParams` and `useSearchParams`, moving with `Link` and `useNavigate`, and the guard that sends you to log in. Code comments in the project that say "react doc 04 section N" point here.

Every output below is real: each demo ran with React 19.3.1 and React Router 7.18.7 in a pretend browser page whose address bar the demos read ([doc 01 section 8](01%20react%20and%20typescript%20basics.md#8-how-the-outputs-in-this-doc-were-produced)).

**Common questions about this doc, and where each one is answered:**

- What is a router, and what is a single-page app? → [section 1](#1-what-a-router-is)
- What does `<BrowserRouter>` do? → [section 1](#1-what-a-router-is)
- How does `<Routes>` pick which screen to show, and what does `path="*"` do? → [section 2](#2-routes)
- How can a top bar and tabs stay on screen while the page inside changes? → [section 3](#3-nested-routes-and-outlet)
- What is `<Outlet />`, and what is an `index` route? → [section 3](#3-nested-routes-and-outlet)
- How does a page read the `1` out of `/wallets/1`? → [section 4](#4-useparams)
- Why is `walletId` text and not a number? → [section 4](#4-useparams)
- What's the difference between `<Link>`, `<NavLink>` and `useNavigate`, and why not a plain `<a>`? → [section 5](#5-link-and-usenavigate)
- How does the app send you to log in and then back to where you were? → [section 6](#6-protected-routes)
- What does `replace: true` do? → [section 6](#6-protected-routes)
- Why do the expense filters live in the address bar? → [section 7](#7-usesearchparams)

---

## 1. What a router is

### Simple version

On an old-style website, every address is a separate file on the server: going to `/profile` makes the browser fetch and load a whole new page, and the screen goes blank for a moment.

A **single-page app** (SPA) loads one page once. After that, when you click a link, JavaScript changes the address bar *itself* (without asking the server) and draws the matching screen. A **router** is the piece of code that does this: it watches the address, and shows the screen that belongs to it.

React Router gives you this as components. `<BrowserRouter>` wraps the app and keeps track of the browser's address bar; everything inside it can then ask "what's the address?" or say "go to this address".

### Real-life example

A TV with a remote. Changing the channel doesn't swap the television for a different one (a page load); the same TV shows a different programme (a screen). The channel number on the corner of the screen is the address bar. The router is the tuner that says "channel 5 means this programme".

### Real-world use case

In Shared Wallet, going from the dashboard to the Expenses tab changes the address to `/wallets/1/expenses` and swaps only the part under the tabs. The top bar, the wallet's name, the open WebSocket and the loaded people and categories all stay. A full page load would throw all of that away and reload it.

### Technical deep dive

**1. Where the router starts.** From [`src/main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx):

```tsx
// the router reads the browser's address bar (react doc 04 section 1)
<BrowserRouter>
  <AuthProvider>
    <App />
  </AuthProvider>
</BrowserRouter>
```

What each part does:

- `<BrowserRouter>` — uses the browser's **History API** (`history.pushState`, `history.back`, and the `popstate` event the browser fires on the back button) to change and follow the address without a page load. Everything inside it can use the router's hooks.
- `<AuthProvider>` is inside the router so that, if it ever needed to, it could use the router's hooks too (doc 05 section 3).
- `<App />` — holds the route table ([section 2](#2-routes)).

**2. How the server takes part.** Only once, at the start: whatever address you open (`/wallets/1/expenses`), the server sends the same `index.html` and JavaScript, and the router reads the address and draws the right screen. Vite's development server does this for you; a production server is configured to answer every unknown address with `index.html` (doc 07 section 6).

### Connecting back

The router is the TV's tuner: the address is the channel, and the screen is the programme. Technically, a single-page app changes the URL with the History API instead of loading a new document, and `<BrowserRouter>` connects that URL to React, so components can match it ([section 2](#2-routes)) and change it ([section 5](#5-link-and-usenavigate)).

---

## 2. Routes

### Simple version

The route table is a list of pairs: "this address shows this screen". `<Routes>` looks at the current address, finds the pair that fits, and shows only that screen. A `<Route path="/profile" element={<ProfilePage />} />` means "at `/profile`, draw `ProfilePage`".

`path="*"` matches any address nothing else matched. Shared Wallet uses it to send unknown addresses to the home screen.

### Real-life example

The board at a hospital's entrance: "Cardiology: 2nd floor. Radiology: ground floor. Anything else: reception." You find your department on the board and go there. `<Routes>` reads the board for the address; `*` is "anything else: reception".

### Real-world use case

[`App.tsx`](../../fast_api/project/shared_wallet/frontend/src/App.tsx) lists all 14 screens of the project's doc 1 in one place. To know which code draws `/wallets/1/balances`, you read one line of that file: `<Route path="balances" element={<BalancesPage />} />` (inside the wallet's route).

### Technical deep dive

**1. Four addresses, one route table.** The same table opened at four addresses.

The code:

```tsx
// demos/04_routes.tsx
function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>Log in</h1>} />
      <Route path="/" element={<h1>My wallets</h1>} />
      <Route path="/profile" element={<h1>Profile</h1>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
```

What each part does:

- `<Routes>` — picks the **best** matching `<Route>` for the current address and draws only its `element`. The order in the list doesn't decide; the most specific match wins.
- `path="/login"` — matches exactly `/login`.
- `element={...}` — what to draw: any JSX, usually a page component.
- `path="*"` — matches anything, but only wins when nothing more specific does.
- `<Navigate to="/" replace />` — a component that, when drawn, changes the address ([section 6](#6-protected-routes) explains `replace`).

Real output:

```
typed /              -> address bar /         shows <h1>My wallets</h1>
typed /login         -> address bar /login    shows <h1>Log in</h1>
typed /profile       -> address bar /profile  shows <h1>Profile</h1>
typed /no-such-page  -> address bar /         shows <h1>My wallets</h1>
```

The last line: `/no-such-page` matched only `*`, whose element is `<Navigate to="/" />`, so the address bar became `/` and the home screen appeared.

**2. Shared Wallet's table.** From [`src/App.tsx`](../../fast_api/project/shared_wallet/frontend/src/App.tsx), shortened (the `import` lines and some wallet tabs left out):

```tsx
<Routes>
  <Route path="/login" element={<LoginPage />} />
  <Route path="/register" element={<RegisterPage />} />
  {/* everything below needs a logged-in user */}
  <Route element={<RequireAuth />}>
    <Route element={<AppLayout />}>
      <Route path="/" element={<WalletsPage />} />
      <Route path="/notifications" element={<NotificationsPage />} />
      <Route path="/profile" element={<ProfilePage />} />
      <Route path="/wallets/:walletId" element={<WalletLayout />}>
        <Route index element={<DashboardPage />} />
        <Route path="expenses" element={<ExpensesPage />} />
        <Route path="expenses/new" element={<ExpenseFormPage />} />
        <Route path="expenses/:expenseId" element={<ExpenseFormPage />} />
        ...
      </Route>
    </Route>
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes>
```

What each part does:

- `/login` and `/register` — at the top level: no frame, no log-in needed.
- `<Route element={<RequireAuth />}>` with no `path` — a **layout route**: it adds no part to the address, but everything inside it goes through `RequireAuth` first ([section 6](#6-protected-routes)).
- `<Route element={<AppLayout />}>` — another layout route: the top bar ([section 3](#3-nested-routes-and-outlet)).
- `/wallets/:walletId` — a path with a **parameter** ([section 4](#4-useparams)), and its own children for the tabs.
- `expenses/new` and `expenses/:expenseId` — both match `/wallets/1/expenses/new`, but `new` is a fixed word, more specific than a parameter, so it wins. That's how one `ExpenseFormPage` serves "add" and "edit".

### Connecting back

The route table is the hospital's direction board. Technically, `<Routes>` ranks every `<Route>` against the current URL and renders the best match's `element`; fixed segments beat parameters, and `*` is the fallback. Routes without a `path` are layout routes that wrap their children without changing the URL.

---

## 3. Nested routes and Outlet

### Simple version

Many screens share a frame: every logged-in screen has the top bar, and every wallet screen has the wallet's name and tabs. Instead of copying the frame into each screen, routes are **nested**: a frame's route contains its pages' routes.

The frame component marks where the page goes with `<Outlet />`: "the matched child route's screen goes here". An **index route** (`<Route index ...>`) is the child shown when the address stops exactly at the parent's path: `/wallets/1` shows the dashboard.

### Real-life example

A photo frame on a wall. The frame stays; you slide a different photo into it. `<Outlet />` is the empty space in the frame. Frames can be inside frames: the wall (top bar), the frame (wallet tabs), the photo (the page).

### Real-world use case

When you click from Dashboard to Expenses in Shared Wallet, only the photo changes. [`WalletLayout`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx) stays on screen, so its loaded wallet, people, categories and its WebSocket stay too, and every tab reads them from it (doc 05 section 3) instead of loading them again.

### Technical deep dive

![How one address matches nested routes: the address /wallets/1/expenses; React Router looks for the chain of routes that fits; first the route with element RequireAuth, which has no path so it always matches and draws its Outlet if logged in; through its Outlet, the route with element AppLayout, no path, top bar and bell, Outlet in main; through that Outlet, the route with path /wallets/:walletId and element WalletLayout, which matches /wallets/1 with walletId = "1", draws the name and tabs, then its Outlet; through that Outlet, the route with path expenses and element ExpensesPage, which matches the rest of the address, expenses](../diagrams/react04_nested_match.png)

**How to read this diagram:**

- **The grey note at the top is the address being matched.** Everything below is one chain of routes, chosen together.
- **Each box is one `<Route>` from `App.tsx`**, with what it adds to the screen.
- **The red box is the guard** ([section 6](#6-protected-routes)); the **purple boxes are frames**; the **amber box is the page**.
- **Each "Outlet" arrow** means "the box below is drawn where the box above put `<Outlet />`". So the page ends up inside the wallet frame, inside the top-bar frame, inside the guard.
- **The address is used up piece by piece**: `/wallets/1` by the purple wallet route, `expenses` by the page route.

**1. Frames inside frames.** A smaller version of Shared Wallet's table, opened at four addresses.

The code:

```tsx
// demos/04_outlet.tsx
// a frame: its own bits, and the matched child page where <Outlet /> is
function AppLayout() {
  return <div className="frame"><header>top bar</header><main><Outlet /></main></div>;
}
function WalletLayout() {
  return <section><nav>tabs</nav><Outlet /></section>;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>Log in</h1>} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<h1>My wallets</h1>} />
        <Route path="/wallets/:walletId" element={<WalletLayout />}>
          <Route index element={<h2>Dashboard</h2>} />
          <Route path="expenses" element={<h2>Expenses</h2>} />
        </Route>
      </Route>
    </Routes>
  );
}
```

What each part does:

- `<Outlet />` in `AppLayout` — where the child page goes, inside `<main>`.
- `<Route element={<AppLayout />}>` — no path: a frame for the routes inside it.
- `<Route index element={...}>` — shown at `/wallets/1` itself.
- `path="expenses"` — no leading `/`: a **relative** path, added to the parent's, so it means `/wallets/:walletId/expenses`.

Real output:

```
/login               <h1>Log in</h1>
/                    <div class="frame"><header>top bar</header><main><h1>My wallets</h1></main></div>
/wallets/1           <div class="frame"><header>top bar</header><main><section><nav>tabs</nav><h2>Dashboard</h2></section></main></div>
/wallets/1/expenses  <div class="frame"><header>top bar</header><main><section><nav>tabs</nav><h2>Expenses</h2></section></main></div>
```

`/login` is outside the frame: no top bar. `/` has one frame. The two wallet addresses have both frames, and only the innermost part differs.

**2. The real frames.** From [`src/components/AppLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/AppLayout.tsx) and [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx):

```tsx
// the frame around every logged-in page; the page itself appears where <Outlet /> is (react doc 04 section 3)
export function AppLayout() {
  return (
    <BellProvider>
      <TopBar />
      <main className="page">
        <Outlet />
      </main>
    </BellProvider>
  );
}

// in WalletLayout's return: the name, the banners, the tabs, then the tab's page
<nav className="tabs">...</nav>
<Outlet />
```

What each part does:

- `<BellProvider>` — the frame also holds the bell's live count, which every page inside can read (doc 05 section 3).
- `<TopBar />` — the brand, Notifications with its badge, your name, and Log out.
- `<Outlet />` in `WalletLayout` — the tab's page, below the tabs. `WalletLayout` wraps it in a context provider, so each tab can read the wallet it already loaded.

### Connecting back

Frames stay on the wall; only the photo changes. Technically, nested `<Route>`s render their parent's `element`, and the parent renders the matched child through `<Outlet />`; layout routes (no `path`) add a frame without adding to the URL, and an `index` route is the default child. Because the frame component stays mounted, its state and effects survive moving between its pages.

---

## 4. useParams

### Simple version

Some parts of an address change: `/wallets/1`, `/wallets/7`. In the route, that part is written with a colon: `path="/wallets/:walletId"`. The `:walletId` is a **URL parameter**: a named blank that matches anything in that position.

Inside the page, `useParams()` gives back the values that filled the blanks: `{ walletId: "1" }`. They are always **text**, because an address is text. When you need a number, convert it: `Number(walletId)`.

### Real-life example

A building directory says "Flat ___ is on floor ___". The flat number you type into the lift is the parameter. The lift reads it as typed characters ("302") and works out the floor from them.

### Real-world use case

In Shared Wallet, the same `WalletLayout` serves every wallet: it reads `walletId` from the address and loads that wallet. The same `ExpenseFormPage` serves "add" and "edit": if the address has an `expenseId`, it loads that expense; if not (`/expenses/new`), it shows an empty form.

### Technical deep dive

**1. Reading the blanks.** One component on two routes: edit (with `:expenseId`) and add (`new`).

The code:

```tsx
// demos/04_params.tsx
function ExpenseForm() {
  const params = useParams();
  const { walletId, expenseId } = params;
  console.log("  useParams() gives", JSON.stringify(params));
  console.log(`  typeof walletId: ${typeof walletId}; Number(walletId) + 1 = ${Number(walletId) + 1}; (walletId ?? "") + 1 = "${(walletId ?? "") + 1}"`);
  return <h2>{expenseId === undefined ? "Add expense" : `Edit expense ${expenseId}`} in wallet {walletId}</h2>;
}

<Route path="/wallets/:walletId/expenses/new" element={<ExpenseForm />} />
<Route path="/wallets/:walletId/expenses/:expenseId" element={<ExpenseForm />} />
```

What each part does:

- `useParams()` — an object with one key per `:name` in the matched path.
- `const { walletId, expenseId } = params` — destructuring ([doc 01 section 3](01%20react%20and%20typescript%20basics.md#3-components-and-props)).
- `Number(walletId) + 1` — turns the text into a number first.
- `(walletId ?? "") + 1` — what happens without converting: `+` joins text.
- `expenseId === undefined` — on the `new` route there is no `:expenseId`, so it's missing.

Real output:

```
/wallets/1/expenses/42
  useParams() gives {"walletId":"1","expenseId":"42"}
  typeof walletId: string; Number(walletId) + 1 = 2; (walletId ?? "") + 1 = "11"
  shows <h2>Edit expense 42 in wallet 1</h2>
/wallets/7/expenses/new
  useParams() gives {"walletId":"7"}
  typeof walletId: string; Number(walletId) + 1 = 8; (walletId ?? "") + 1 = "71"
  shows <h2>Add expense in wallet 7</h2>
```

`"1"` plus 1 is `"11"`: the classic mistake. On the `new` route, `expenseId` isn't in the object at all.

**2. TypeScript helps here.** The first version of this demo wrote `walletId + 1`, and `tsc` refused to compile it:

```
demos/04_params.tsx(9,121): error TS18048: 'walletId' is possibly 'undefined'.
```

What it means: React Router types every parameter as `string | undefined` ([doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)), because the same component might be used on a route without that parameter. TypeScript makes you decide what happens when it's missing.

**3. In Shared Wallet.** From [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx) and [`src/pages/ExpenseFormPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpenseFormPage.tsx):

```tsx
// the :walletId part of the url (react doc 04 section 4)
const walletId = Number(useParams().walletId);

// "new" for the add form, otherwise the expense's id (react doc 04 section 4)
const { expenseId } = useParams();
const isNew = expenseId === undefined;
```

What each part does:

- `Number(useParams().walletId)` — converted once, at the top, so the rest of the file works with a number (`api.wallet(walletId)` expects one).
- `isNew` — the whole add/edit difference: the title, whether to load an expense, `POST` or `PUT`.

### Connecting back

The parameter is the flat number typed into the lift. Technically, `:name` in a route path captures that URL segment, `useParams()` returns the captured values as strings (typed `string | undefined`), and they must be converted with `Number(...)` before doing maths or passing them to code that expects numbers.

---

## 5. Link and useNavigate

### Simple version

There are two ways to move to another screen:

- **When the person clicks something that is a link**, use `<Link to="/profile">Profile</Link>`. It looks and behaves like a normal link (you can even open it in a new tab), but clicking it changes the screen without reloading the page. `<NavLink>` is a `Link` that also knows whether it points to the current page, so the active tab can be highlighted.
- **When your code decides to move**, for example after saving a form, use `navigate("/wallets/1")`, where `navigate` comes from `useNavigate()`. `navigate(-1)` is the browser's Back.

A plain `<a href="/profile">` would work too, but it makes the browser load the whole page again, throwing away everything React had loaded.

### Real-life example

`<Link>` is a door with a sign on it: people see where it leads and choose to walk through. `navigate()` is a guide who, after you've finished at the counter, walks you to the next room without asking.

### Real-world use case

In Shared Wallet, the tabs are `NavLink`s (the current one is underlined), wallet cards and expense rows are `Link`s, and forms call `navigate(...)` after a successful save: adding an expense returns you to the list with ``navigate(`/wallets/${wallet.id}/expenses`)``.

### Technical deep dive

**1. Moving around without a page load.** The demo puts a marker on the `window` object at the start. A real page load creates a new `window`, so if the marker survives, the page was never reloaded.

The code:

```tsx
// demos/04_navigate.tsx
function Tabs() {
  return (
    <nav>
      <NavLink to="/wallets/1" end>Dashboard</NavLink>
      <NavLink to="/wallets/1/expenses">Expenses</NavLink>
    </nav>
  );
}

function Expenses() {
  const navigate = useNavigate();
  return (
    <>
      <Tabs />
      <Link id="add" to="/wallets/1/expenses/new">Add expense</Link>
      <button id="saved" onClick={() => navigate("/wallets/1")}>pretend we saved</button>
    </>
  );
}
```

What each part does:

- `<NavLink to="/wallets/1" end>` — `end` means "active only on exactly this address", otherwise the Dashboard tab would also light up on `/wallets/1/expenses` (which starts with `/wallets/1`).
- `<Link to=...>` — becomes a real `<a href>`; React Router catches the click and moves without a reload.
- `useNavigate()` — gives a function to move from code.
- The demo then clicks the link, presses the browser's Back (`history.back()`), and clicks the button.

Real output:

```
start                    /wallets/1/expenses      same page, never reloaded
  tabs: <a class="" href="/wallets/1" data-discover="true">Dashboard</a><a aria-current="page" class="active" href="/wallets/1/expenses" data-discover="true">Expenses</a>
click the Link           /wallets/1/expenses/new  same page, never reloaded
browser back             /wallets/1/expenses      same page, never reloaded
navigate() after save    /wallets/1               same page, never reloaded
  tabs: <a aria-current="page" class="active" href="/wallets/1" data-discover="true">Dashboard</a><a class="" href="/wallets/1/expenses" data-discover="true">Expenses</a>
```

What it shows:

- The address changed four times, and the marker was there every time: no page load.
- `NavLink` rendered real `<a href>` tags. The tab for the current address got `class="active"` and `aria-current="page"` (the second one tells screen readers "you are here"). After `navigate`, the active class moved to Dashboard by itself. (`data-discover` is an attribute React Router adds for its own use.)
- The browser's Back button worked, because each move was recorded in the browser's history.

**2. In Shared Wallet.** From [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx) and [`src/pages/ExpenseFormPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpenseFormPage.tsx):

```tsx
// NavLink adds class "active" to the tab of the page you're on (react doc 04 section 5)
<NavLink key={path} to={`/wallets/${walletId}/${path}`} end={path === ""}>{label}</NavLink>

// after a successful save
navigate(`/wallets/${wallet.id}/expenses`);

// the Back button and the 409 "reload the latest version" button
<button type="button" className="secondary" onClick={() => navigate(-1)}>Back</button>
<button type="button" className="secondary" onClick={() => navigate(0)}>Reload the latest version</button>
```

What each part does:

- `end={path === ""}` — only the Dashboard tab (path `""`) needs `end`; the stylesheet underlines `.tabs a.active`.
- `navigate(-1)` — one step back in history, like the browser's Back.
- `navigate(0)` — reloads the current page, used when someone else saved the expense first and you need their version.

### Connecting back

`Link` is a signed door; `navigate` is a guide. Technically, `<Link>` renders an `<a href>` but intercepts the click and calls `history.pushState`; `<NavLink>` adds `active` and `aria-current` when its `to` matches the current URL (`end` makes the match exact); and `useNavigate()` returns a function for moving from code (a path, or a number to move through history).

---

## 6. Protected routes

### Simple version

Most Shared Wallet screens need you to be logged in. Instead of checking on every screen, one **guard** component sits around all of them in the route table. If there's no logged-in user, the guard draws `<Navigate to="/login" />`, which moves you to the log-in screen. It also writes down where you were going (`from`), so after logging in the app can take you there.

`replace: true` means "change this history entry instead of adding a new one", so pressing Back afterwards doesn't land you on the log-in screen again.

### Real-life example

A building's security desk. Any door upstairs is behind the desk. Without a badge, the guard sends you to reception and notes "visitor for floor 4". Once you have a badge, reception sends you straight to floor 4, not to the lobby. And the guard doesn't make you walk back through reception when you leave.

### Real-world use case

In the Shared Wallet browser test, a person whose token had expired opened `/wallets/1/balances`. The app took them to log in with "Your session ended", and after logging in, straight back to `/wallets/1/balances`. Building this surfaced a real bug, described below.

### Technical deep dive

![The protected-route round trip: 1. you open /wallets/1/balances; 2. RequireAuth sees user is null and draws Navigate to /login, with replace, and state from = /wallets/1/balances; 3. LoginPage reads state.from; 4. log in works, and it calls navigate(state.from, { replace: true }); 5. RequireAuth now sees the user is set, and its Outlet draws BalancesPage](../diagrams/react04_protected_flow.png)

**How to read this diagram:**

- **Read left to right: one round trip** from asking for a protected page to seeing it.
- **The red box is the guard turning you away**, carrying a note (`state.from`) with the page you wanted.
- **The amber and purple boxes are the log-in screen**: it reads the note, and after a successful log-in, sends you to that page.
- **The green box is the guard again**, this time letting you through.
- **Both moves use `replace`**, so the browser's history never fills up with `/login`.

**1. A guard, a note, and the way back.** A cut-down version of the real `RequireAuth` and `LoginPage`.

The code:

```tsx
// demos/04_protected.tsx
function RequireAuth({ user }: { user: string | null }) {
  const location = useLocation();
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function Login() {
  const state = useLocation().state as { from?: string } | null;
  const navigate = useNavigate();
  return (
    <button id="login" onClick={() => { setUserFromOutside("ravi"); navigate(state?.from ?? "/", { replace: true }); }}>
      Log in (then go to {state?.from ?? "/"})
    </button>
  );
}

<Route path="/login" element={<Login />} />
<Route element={<RequireAuth user={user} />}>
  <Route path="/wallets/:walletId/balances" element={<h2>Balances, seen by {user}</h2>} />
</Route>
```

What each part does:

- `useLocation()` — the current address as an object: `pathname` (`/wallets/1/balances`), `search` (`?q=milk`) and `state`.
- `<Navigate to="/login" replace state={{ from: ... }} />` — moves to `/login`, replacing the current history entry, and attaches an invisible note. The note travels with the history entry, not in the address.
- `useLocation().state as { from?: string } | null` — reads the note. The `as` tells TypeScript what shape to expect, because a note could be anything.
- `state?.from ?? "/"` — `?.` reads `from` only if `state` isn't null; `??` gives `"/"` if there's no note.
- `setUserFromOutside("ravi")` — the demo's stand-in for a real log-in.

Real output:

```
asked for    /wallets/1/balances, not logged in
address now  /login, history.state.usr = {"from":"/wallets/1/balances"}
page shows   <button id="login">Log in (then go to /wallets/1/balances)</button>
after login  /wallets/1/balances
page shows   <h2>Balances, seen by ravi</h2>
history length 2 (replace: true kept /login out of the back button)
```

What it shows:

- The guard moved the address to `/login`, and the browser's history entry holds the note (React Router keeps your `state` under `usr`).
- After logging in, the address went back to the page originally asked for, and the guard let it through.
- History has 2 entries: the blank page the demo started on, and the current one. The two `replace` moves changed entries instead of adding them; without `replace`, Back would take you to `/login`.

**2. The real guard, and the bug it fixed.** From [`src/auth/RequireAuth.tsx`](../../fast_api/project/shared_wallet/frontend/src/auth/RequireAuth.tsx):

```tsx
// a guard around every logged-in page: no user means go to log in, remembering this page (react doc 04 section 6)
export function RequireAuth() {
  const { user, checking, expired } = useAuth();
  const location = useLocation();
  if (checking) return <p className="page">Loading…</p>;
  // the one place that redirects to log in, so "from" is always the page you were really on
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname, expired }} />;
  // Outlet draws whichever child route matched (react doc 04 section 3)
  return <Outlet />;
}
```

What each part does:

- `useAuth()` — reads the logged-in user from the auth context (doc 05 section 2).
- `checking` — true while the app asks the backend who a saved token belongs to. Without this line, a page refresh would flash the log-in screen for a moment before the user loaded.
- `expired` — set when the backend rejected the token (`401`); the note carries it so the log-in screen can say "Your session ended".

In the first version, two places redirected to log in: this guard, and the code that handles a `401` (doc 06 section 3). The browser test caught the result: sometimes the "session ended" message was missing, and sometimes `from` was `/login` itself, so after logging in you landed on the log-in page again. Two redirects were racing, and React's development double-run (doc 03 section 3) made it worse. The fix was to make this guard the **only** place that redirects: a `401` now just forgets the user and sets `expired`, and the guard, which always knows the real page, does the rest. After the fix, four runs in a row all recorded the right page and the message.

### Connecting back

The guard is the security desk with a visitor's note. Technically, a layout route renders a guard component that returns `<Navigate>` (with `replace` and a `state` holding `from`) when there's no user, and `<Outlet />` when there is; the log-in page reads `location.state.from` and calls `navigate(from, { replace: true })`. Having exactly one component responsible for that redirect is what keeps `from` correct.

---

## 7. useSearchParams

### Simple version

The part of an address after `?` is the **query string**: `/wallets/1/expenses?q=milk&page=2`. It's a list of `name=value` pairs, often used for search filters and page numbers.

`useSearchParams()` works like `useState`, but the value lives in the address bar: you read the pairs with `params.get("q")`, and `setParams({ q: "milk" })` changes the address (and the screen). Because the filters are in the address, a refresh keeps them, the Back button undoes them, and you can send someone the link.

### Real-life example

A library's catalogue search that prints the search on your receipt: "fiction, author = R. K. Narayan, page 2". Hand the receipt to a friend, and they see exactly the same results. Filters kept only in your head (normal state) are lost the moment you turn away.

### Real-world use case

Shared Wallet's expenses list keeps its filters and page in the address. Searching "milk", going to page 2 and refreshing the browser shows the same results; and the list reloads whenever the query string changes, because `params.toString()` is in `useLoad`'s dependency array ([doc 03 section 2](03%20effects%20and%20loading%20data.md#2-the-dependency-array)).

### Technical deep dive

**1. Filters that survive a reload.** A search button, a next-page button, then a "reload" (the component thrown away and created again from the same address).

The code:

```tsx
// demos/04_searchparams.tsx
function Expenses() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? 1);
  const q = params.get("q") ?? "";
  return (
    <>
      <p>searching "{q}", page {page}</p>
      <button id="search" onClick={() => setParams({ q: "milk" })}>search milk</button>
      <button id="next" onClick={() => setParams({ ...Object.fromEntries(params), page: String(page + 1) })}>next page</button>
    </>
  );
}
```

What each part does:

- `useSearchParams()` — `[params, setParams]`, like `useState` ([doc 02 section 1](02%20state%20and%20events.md#1-usestate)). `params` is a `URLSearchParams` object, the browser's built-in reader for query strings.
- `params.get("page") ?? 1` — `get` returns the text or `null` if missing; `?? 1` defaults to page 1; `Number(...)` converts the text.
- `setParams({ q: "milk" })` — replaces the whole query string with `?q=milk` (so a new search starts again at page 1).
- `{ ...Object.fromEntries(params), page: ... }` — keeps every existing pair and changes only `page`.

Real output:

```
start          /wallets/1/expenses                searching "", page 1
search milk    /wallets/1/expenses?q=milk         searching "milk", page 1
next page      /wallets/1/expenses?q=milk&page=2  searching "milk", page 2
next page      /wallets/1/expenses?q=milk&page=3  searching "milk", page 3
reload the page with the same address:
after reload   /wallets/1/expenses?q=milk&page=3  searching "milk", page 3
```

After the "reload", there was no state left at all: the new component read everything back from the address.

**2. In Shared Wallet.** From [`src/pages/ExpensesPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpensesPage.tsx):

```tsx
// the filters live in the url (?q=milk&page=2), so a refresh or a shared link keeps them (react doc 04 section 7)
const [params, setParams] = useSearchParams();
const page = Number(params.get("page") ?? 1);
// the boxes' text before "Search" is pressed
const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(FIELDS.map((f) => [f, params.get(f) ?? ""])));
```

What each part does:

- Two layers: `draft` is normal state for what's typed in the filter boxes; only pressing Search copies it into the address with `setParams`. Otherwise every keystroke would reload the list.
- `useState(() => ...)` — passing a *function* to `useState` means "work out the starting value only once" (on the first render), here from the address, so the boxes start filled after a refresh.
- `Record<string, string>` — TypeScript for "an object with text keys and text values".

### Connecting back

The query string is the search printed on your library receipt. Technically, `useSearchParams()` reads and writes the URL's query string through a `URLSearchParams` object, so filter state survives reloads, Back/Forward and shared links; the values are text and need converting, and pages that load data list `params.toString()` as a dependency so they reload when it changes.

---

## 8. Interview questions about this doc

- **What is client-side routing?** — Changing the URL with the History API and rendering a matching component, without a full page load ([section 1](#1-what-a-router-is)).
- **What's the difference between `<Link>` and `<a>`?** — `<Link>` renders an `<a>` but navigates without reloading the page, keeping React's state ([section 5](#5-link-and-usenavigate)).
- **What does `<Outlet />` do?** — Renders the matched child route inside a parent route's element; it's how shared layouts work ([section 3](#3-nested-routes-and-outlet)).
- **How do you protect routes?** — A guard layout route that renders `<Navigate to="/login" replace state={{ from }} />` when unauthenticated and `<Outlet />` otherwise. The backend must still check every request ([section 6](#6-protected-routes)).
- **What does `replace` do?** — Replaces the current history entry instead of pushing a new one, so Back skips it ([section 6](#6-protected-routes)).
- **What type are URL params?** — Strings (`string | undefined`); convert before arithmetic ([section 4](#4-useparams)).
- **Where should filter state live?** — In the URL (search params) when it should survive refresh and be shareable ([section 7](#7-usesearchparams)).
- **Why does a production server need a fallback to `index.html`?** — Deep links like `/wallets/1` don't exist as files; the server must return the app, and the router draws the screen ([section 1](#1-what-a-router-is)).
