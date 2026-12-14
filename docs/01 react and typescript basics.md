# 01 — React and TypeScript basics (React)

This is doc 1 of the React series. It was written next to the Shared Wallet frontend (`fast_api/project/shared_wallet/frontend`), and every comment in that code that says "react doc 01 section N" points to a section of this doc. So you can read this doc on its own, or jump here from a line of the project and come back.

This doc is about the words you meet on the very first screen of any React code: **React**, **component**, **JSX**, **props**, **TypeScript types**, **lists and keys**, **conditions** and **className**. Nothing here needs a backend or a database. Docs 02–07 build on it: state and events (doc 02), effects and loading data (doc 03), routing (doc 04), context and custom hooks (doc 05), talking to the backend (doc 06), and Vite, npm and the project files (doc 07).

Every output below is real. Each demo was run with React 19.3.1 and TypeScript 7.0.2, inside a pretend browser page, and the printed result was pasted here unchanged. [Section 8](#8-how-the-outputs-in-this-doc-were-produced) shows how, so you can run them yourself.

**Common questions about this doc, and where each one is answered:**

- What is React, and what problem does it solve that plain HTML doesn't? → [section 1](#1-what-react-is)
- What is the DOM, and what does "render" mean? → [section 1](#1-what-react-is)
- What is JSX, and is it HTML? → [section 2](#2-jsx)
- What do the curly braces `{ }` inside JSX do? → [section 2](#2-jsx)
- What is a component, and why is its name capitalised? → [section 3](#3-components-and-props)
- What are props, and which way do they flow? → [section 3](#3-components-and-props)
- Why TypeScript instead of plain JavaScript, and what is a type or an interface? → [section 4](#4-typescript-types)
- What does `paise: number` or `signed?: boolean` mean in a component? → [section 4](#4-typescript-types)
- How do I show a list from an array, and what is `key` for? → [section 5](#5-lists-and-keys)
- How do I show something only sometimes, and why can a `0` appear on screen? → [section 6](#6-conditional-rendering)
- Why `className` and not `class`, and how does `style={{ }}` work? → [section 7](#7-styling-with-classname)
- How were the outputs in this doc produced, and how do I run them? → [section 8](#8-how-the-outputs-in-this-doc-were-produced)

---

## 1. What React is

### Simple version

A web page is made of pieces: headings, buttons, boxes, tables. The browser keeps all these pieces in a tree it calls the **DOM** (Document Object Model). "DOM" is just the browser's name for "everything currently on the page, in the order it's nested".

Plain JavaScript changes a page by reaching into that tree by hand: "find the box with id `balance`, change its text to `₹300`". In a small page that's fine. In an app like Shared Wallet, one new expense changes the balance, the budget bar, the latest-expenses table and the bell, and you'd have to remember every one of those by hand.

**React** is a JavaScript library that turns this around. You don't tell the page *how* to change. You write a function that says *what the screen should look like* for the data you have right now. When the data changes, React calls your function again and updates only the parts of the page that are different. Drawing the screen from data like this is called **rendering**.

### Real-life example

Think of a scoreboard at a cricket match. One way: an operator watches the game and, after every ball, climbs up and swaps the right number tiles by hand. Miss one tile and the board is wrong.

The React way: the board is a screen connected to a computer that knows the score. The operator only types "4 runs". The screen redraws itself from the score, and it is always right, because it is always drawn from the one true score.

### Real-world use case

In Shared Wallet, when Ravi adds an expense, Priya's open dashboard changes by itself: her balance, the budget bar, the alert banner and the latest-expenses table. Nobody wrote code that says "now change these four things". The dashboard is one function, `DashboardPage`, that draws the screen from the data it loaded. When fresh data arrives, React calls it again and updates whatever came out different.

### Technical deep dive

The diagram shows the four steps between your code and the page:

![How React gets from your code to the page: 1. your component, a function that returns <h1>Hello, Ravi</h1>; 2. before running, the compiler (tsc or Vite) turns the JSX into a function call, _jsx("h1", { children: "Hello, Ravi" }); 3. when it runs, that call returns a React element, a plain object describing the screen, { type: "h1", props: { children: "Hello, Ravi" } }; 4. render: react-dom creates the real page element <h1>Hello, Ravi</h1> inside <div id="root">](../diagrams/react01_how_react_draws.png)

**How to read this diagram:**

- **Read left to right; each box is one step.** The words on the arrows say when that step happens.
- **Box 1 (blue)** is what you write: a function that returns something that looks like HTML.
- **Box 2 (purple)** happens before the code ever runs. The HTML-looking part (JSX, [section 2](#2-jsx)) is not real JavaScript, so a compiler rewrites it into a normal function call.
- **Box 3 (amber)** is what that call gives back: a small JavaScript object that *describes* an `h1`. It is not on the page yet; it's a plan.
- **Box 4 (green)** is `react-dom`, the part of React that knows about browsers. It reads the plan and creates the real `<h1>` on the page, inside the empty `<div id="root">` that `index.html` provides.

**1. The smallest React program.** A page with an empty `root` box; React draws one heading into it.

The code:

```tsx
// demos/01_first_component.tsx
import { act } from "react";
import { createRoot } from "react-dom/client";

// a component: a function that returns what should appear on the screen
function Greeting() {
  return <h1>Hello, Ravi</h1>;
}

console.log("before react:", document.getElementById("root")!.outerHTML);
const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<Greeting />));
console.log("after react: ", document.getElementById("root")!.outerHTML);
```

What each part does:

- `import { createRoot } from "react-dom/client"` — brings in the browser part of React. `react` itself knows about components; `react-dom` knows about web pages.
- `function Greeting() { return <h1>Hello, Ravi</h1>; }` — a **component**: a function whose return value is what should be on the screen ([section 3](#3-components-and-props)).
- `document.getElementById("root")!` — finds the empty `<div id="root">` on the page. The `!` tells TypeScript "I know this exists, don't make me check for null" ([section 4](#4-typescript-types)).
- `createRoot(...)` — tells React "you are in charge of everything inside this div from now on".
- `root.render(<Greeting />)` — "draw `Greeting` in there". `<Greeting />` is how you *use* a component: its name written like an HTML tag.
- `await act(() => ...)` — only needed in this demo, outside a real browser: it waits until React has finished drawing before the next line runs. The real app never calls `act`.

Real output:

```
before react: <div id="root"></div>
after react:  <div id="root"><h1>Hello, Ravi</h1></div>
```

The `div` was empty; after `render`, React has put a real `<h1>` inside it. That is the whole job of React in one line.

**2. Where this happens in Shared Wallet.** The real app does the same thing once, in [`src/main.tsx`](../../fast_api/project/shared_wallet/frontend/src/main.tsx), except that it draws `<App />` (every screen) instead of one heading:

```tsx
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <AuthProvider>
        <App />
      </AuthProvider>
    </BrowserRouter>
  </StrictMode>,
);
```

What each part does:

- `createRoot(document.getElementById("root")!)` — the same empty `div`, from the project's `index.html` (doc 07 section 4 follows the whole start-up).
- `.render(...)` — called once, when the page opens. After that, React redraws parts by itself whenever data changes (doc 02).
- `<StrictMode>`, `<BrowserRouter>`, `<AuthProvider>` — components that wrap the app. `StrictMode` adds extra checks while developing (doc 03 section 3), `BrowserRouter` reads the address bar (doc 04 section 1), `AuthProvider` remembers who is logged in (doc 05 section 3).

### Connecting back

"React draws the screen from data" is the scoreboard drawn from the score. The technical words for it: your component returns **React elements** (box 3, a description), and **`react-dom` renders** them into the **DOM** (box 4, the real page). When data changes, React calls your component again, compares the new description with the old one, and changes only what is different on the page, which is why Priya's dashboard can update four places at once without anyone writing four updates.

---

## 2. JSX

### Simple version

**JSX** is the HTML-looking part inside React code: `<h1>Hello, Ravi</h1>`. It looks like HTML so it's easy to read, but it is not HTML and the browser can't run it. Before the code runs, a compiler rewrites every piece of JSX into a normal JavaScript function call.

Inside JSX, curly braces `{ }` mean "stop writing text, run this bit of JavaScript and put its value here". `Hello, {name}` shows `Hello, Ravi` when `name` is `"Ravi"`.

### Real-life example

A wedding invitation printer gives you a template: "Dear ____, you're invited". The blank isn't part of the printed text; it says "put the guest's name here". JSX is the template, and `{name}` is the blank. The printer (the compiler and React) fills it in for each guest.

### Real-world use case

In Shared Wallet, the my-wallets screen fills one card per wallet with JSX like `<h2>{wallet.name}</h2>` and `{wallet.member_count} people`. The same few lines of JSX draw "Flat 302 · 3 people" for one wallet and "Goa trip · 5 people" for another.

### Technical deep dive

**1. What JSX turns into.** One line of JSX, and the real JavaScript `tsc` wrote for it.

The code:

```tsx
// demos/01_jsx_compiled.tsx
const name = "Ravi";
export const heading = <h1 className="title">Hello, {name}</h1>;
console.log(heading.type, heading.props);
```

The compiled file `out/01_jsx_compiled.js`, exactly as `tsc` wrote it:

```js
import { jsxs as _jsxs } from "react/jsx-runtime";
// one line of jsx; tsc turns it into plain javascript (look at out/01_jsx_compiled.js)
const name = "Ravi";
export const heading = _jsxs("h1", { className: "title", children: ["Hello, ", name] });
console.log(heading.type, heading.props);
```

What each part does:

- `import { jsxs as _jsxs } from "react/jsx-runtime"` — the compiler adds this import by itself. Every `<tag>` becomes a call to this function.
- `_jsxs("h1", {...})` — the first argument is the tag name, the second is an object with everything written on the tag (`className`) plus `children`: what's between the opening and closing tags.
- `children: ["Hello, ", name]` — the text and the `{name}` became two pieces of an array. `{name}` became just `name`: the braces were JavaScript all along.

Real output:

```
h1 { className: 'title', children: [ 'Hello, ', 'Ravi' ] }
```

The result is a plain object with a `type` and `props`: the "React element" from box 3 of [section 1](#1-what-react-is)'s diagram.

**2. The JSX rules that differ from HTML.** Because JSX is JavaScript underneath:

- `className`, not `class` — `class` is a reserved word in JavaScript ([section 7](#7-styling-with-classname)).
- Every tag must close: `<input />`, `<br />`, not `<input>`.
- A component returns **one** outer element. To return several things side by side without an extra box, wrap them in `<>...</>`, a **fragment** (used in the demo in [section 3](#3-components-and-props)).
- Inside `{ }` you can put any *expression* (something that has a value): a variable, `a + b`, a function call, a ternary `x ? a : b`. You can't put a statement like `if` or `for` there; [section 5](#5-lists-and-keys) and [section 6](#6-conditional-rendering) show what to use instead.
- JSX comments are `{/* like this */}`, because a comment is put inside braces like everything else that isn't text.
- Event and attribute names are camelCase: `onClick`, `onChange`, `maxLength`, `htmlFor` (doc 02 section 2).

**3. In Shared Wallet.** From [`src/pages/WalletsPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletsPage.tsx):

```tsx
<h2>{wallet.name}</h2>
<p className="muted">{wallet.description}</p>
<p><span className={`role ${wallet.my_role}`}>{wallet.my_role}</span> · {wallet.member_count} people{wallet.archived && " · archived"}</p>
```

What each part does:

- `{wallet.name}` — the wallet's name from the backend's JSON, put into the heading.
- `` className={`role ${wallet.my_role}`} `` — the braces hold a JavaScript template string; for an owner it becomes `"role owner"`, which picks the blue badge style ([section 7](#7-styling-with-classname)).
- `{wallet.archived && " · archived"}` — adds the words only for an archived wallet ([section 6](#6-conditional-rendering)).

### Connecting back

JSX is the invitation template, and `{ }` is the blank. Technically, the compiler turns each `<tag>` into a `_jsx("tag", props)` call, `{expression}` stays plain JavaScript, and the result is a React element object. That's why JSX has JavaScript's rules (`className`, closing every tag, only expressions in braces): underneath, it *is* JavaScript.

---

## 3. Components and props

### Simple version

A **component** is a reusable piece of screen, written as a function. You write it once and use it in many places, like a custom HTML tag: `<Money paise={90050} />`.

**Props** (short for "properties") are the values you hand to a component when you use it, written like HTML attributes: `paise={90050}`. The component receives them as one object and uses them to decide what to draw. The same `Money` component draws `₹900.50` or `₹1,600.00` depending on the `paise` prop it's given.

Props go one way only: **down**, from the component that uses another component (the **parent**) to the one being used (the **child**). A child never changes its own props.

### Real-life example

A rubber stamp that says "PAID ₹____". The stamp (the component) is made once. Each time you use it, you write a different amount in the blank (the prop). The stamp can't decide its own amount; whoever holds it chooses.

### Real-world use case

Shared Wallet shows money in a dozen places: balances, budgets, expenses, payments. Every one of them uses the same `Money` component from [`src/components/Feedback.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/Feedback.tsx), so every amount looks the same everywhere (Indian commas, green when positive, red when negative). Changing how money looks means changing one function.

### Technical deep dive

Components use other components, which use others, so a screen is a **tree** of components. Here is part of the tree behind Priya's dashboard:

![The component tree behind the dashboard: App (the routes) contains AppLayout (top bar and bell), which contains WalletLayout (wallet name and tabs), which contains DashboardPage; DashboardPage passes props down to BalanceText with paise -30000, to BudgetBar with percent 90, and to Money with paise 90000; BalanceText passes props down to its own Money with paise 30000](../diagrams/react01_component_tree.png)

**How to read this diagram:**

- **Each box is one component; an arrow means "draws this one inside itself".** `App` is the top; everything else is nested inside it.
- **The purple boxes are frames** shared by many screens: the top bar ([`AppLayout`](../../fast_api/project/shared_wallet/frontend/src/components/AppLayout.tsx)) and the wallet's tabs ([`WalletLayout`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx)). Doc 04 section 3 explains how a frame draws the page inside it.
- **The amber box is the screen itself**, `DashboardPage`.
- **The green boxes are small pieces** that receive their data as props; the labels show the actual prop values for Priya's dashboard (paise are hundredths of a rupee, so `-30000` is −₹300).
- **Every "props" arrow points down.** Data goes from parent to child, never back up. When a child needs to tell its parent something, the parent hands it a function as a prop (doc 02 section 4).

**1. A component with props.** The same shape as Shared Wallet's `Money`, used three times by another component.

The code:

```tsx
// demos/01_props.tsx
function Money({ paise, signed = false }: { paise: number; signed?: boolean }) {
  const text = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
  const tone = !signed || paise === 0 ? "" : paise > 0 ? "positive" : "negative";
  return <span className={`money ${tone}`}>{(signed && paise > 0 ? "+" : "") + text}</span>;
}

function BalanceRow({ name, paise }: { name: string; paise: number }) {
  return <p>{name}: <Money paise={paise} signed /></p>;
}

root.render(
  <>
    <BalanceRow name="Ravi" paise={160000} />
    <BalanceRow name="Priya" paise={-20000} />
    <BalanceRow name="Arjun" paise={0} />
  </>,
);
```

What each part does:

- `function Money(...)` — a component. Its name **must start with a capital letter**: that's how JSX tells `<Money />` (your component) from `<span>` (a browser tag).
- `{ paise, signed = false }` — React calls the component with **one** argument, an object holding all the props. These braces pull two values out of it ("destructuring"). `signed = false` means "if nobody passes `signed`, use `false`".
- `: { paise: number; signed?: boolean }` — the TypeScript description of that props object ([section 4](#4-typescript-types)).
- `new Intl.NumberFormat("en-IN", ...)` — the browser's built-in money formatter, Indian style (₹1,600.00).
- `const tone = ...` — works out the colour word: empty when not signed or zero, else `"positive"` or `"negative"`.
- `<Money paise={paise} signed />` — `BalanceRow` uses `Money` and passes props down. `paise={paise}` passes a number (braces, because it's JavaScript). Writing just `signed` is short for `signed={true}`.
- `name="Ravi"` — a text prop can use plain quotes; anything else (numbers, booleans, objects, functions) uses braces.
- `<>...</>` — a **fragment**: groups the three rows without adding an extra box to the page ([section 2](#2-jsx)).

Real output (the page's HTML, one row per line):

```
<p>Ravi: <span class="money positive">+₹1,600.00</span></p>
<p>Priya: <span class="money negative">-₹200.00</span></p>
<p>Arjun: <span class="money ">₹0.00</span></p>
```

Three uses, three different results, one component. Two small things worth seeing: `paise={0}` gave `class="money "` with a space at the end (the empty `tone`), which is harmless; and the fragment `<>` left no trace in the HTML.

**2. The real `Money` and `BalanceText` in Shared Wallet.** From [`src/components/Feedback.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/Feedback.tsx):

```tsx
export function Money({ paise, signed = false }: { paise: number; signed?: boolean }) {
  const tone = !signed || paise === 0 ? "" : paise > 0 ? "positive" : "negative";
  return <span className={`money ${tone}`}>{(signed && paise > 0 ? "+" : "") + formatRupees(paise)}</span>;
}

export function BalanceText({ paise }: { paise: number }) {
  if (paise === 0) return <span className="muted">you're even</span>;
  return paise > 0 ? <span>you are owed <Money paise={paise} signed /></span> : <span>you owe <Money paise={-paise} /></span>;
}
```

What each part does:

- `export function Money` — `export` lets other files `import { Money }`. The demo's version is the same, except the formatting lives in [`src/lib/money.ts`](../../fast_api/project/shared_wallet/frontend/src/lib/money.ts) as `formatRupees`, because non-screen code uses it too.
- `BalanceText` — a component that uses another component. For `-30000` it draws "you owe ₹300.00", passing `-paise` (a positive number) down to `Money`. That is the arrow from `BalanceText` to `Money` in the diagram.
- `if (paise === 0) return ...` — a component is a normal function, so it can return early ([section 6](#6-conditional-rendering)).

### Connecting back

The component is the rubber stamp, and props are what you write in its blank. Technically: a component is a capitalised function that takes one **props object** and returns React elements; the parent passes props as JSX attributes; props flow **down** the component tree and are read-only in the child. Because `Money` is one function used everywhere, every amount in the app looks the same.

---

## 4. TypeScript types

### Simple version

**JavaScript** is the language browsers run. It lets any variable hold anything: a number now, some text later. Mistakes like passing the text `"900.50"` where a number was expected only show up when the code runs, maybe on a user's screen.

**TypeScript** is JavaScript plus **types**: little labels that say what kind of value something must be, like `paise: number`. A program called the TypeScript compiler (`tsc`) reads the labels and complains *before the code runs* if something doesn't fit. Then the labels are stripped off and plain JavaScript is left for the browser.

So React is the toolkit for drawing screens, and TypeScript is the language the code is written in, with safety labels. (FastAPI and Python have the same relationship: FastAPI is the toolkit, Python the language, and Python's type hints play a similar role.)

### Real-life example

A railway reservation form has boxes marked "Age (number)" and "Name". The clerk checks the form *before* printing the ticket: if you wrote "twenty" in the age box, it goes back to you at the counter, not to the ticket checker on the train. TypeScript is that clerk, checking the form before the ticket (the running app) exists.

### Real-world use case

The backend sends money as whole paise (integers), because decimals can be slightly off in computers. If one screen accidentally passed `"900.50"` (text in rupees) to `Money`, it would show nonsense. In Shared Wallet, every prop and every API answer has a type, and `npm run typecheck` checks every file in about a second. The demo below shows `tsc` catching exactly this mistake.

### Technical deep dive

**1. TypeScript catching wrong props.** One component, three uses: one right, two wrong.

The code:

```tsx
// errors/01_types_error.tsx
function Money({ paise }: { paise: number }) {
  return <span>{paise / 100}</span>;
}

export const ok = <Money paise={90050} />;
export const wrong = <Money paise="900.50" />;
export const missing = <Money />;
```

What each part does:

- `{ paise: number }` — the type of the props object: it must have a `paise`, and it must be a number.
- `<Money paise={90050} />` — fits the type.
- `<Money paise="900.50" />` — text, not a number.
- `<Money />` — `paise` is missing.

Real output of `tsc` (nothing was run; this is the checker reading the file):

```
01_types_error.tsx(7,29): error TS2322: Type 'string' is not assignable to type 'number'.
01_types_error.tsx(8,25): error TS2741: Property 'paise' is missing in type '{}' but required in type '{ paise: number; }'.
```

What each part means:

- `(7,29)` — line 7, column 29: the exact spot of the mistake.
- `TS2322` — "this value is the wrong type". `'string'` (text) was given where `'number'` was required.
- `TS2741` — "a required property is missing".
- Line 6 (`ok`) has no error. Only the two mistakes are reported, before anything runs.

**2. The words of TypeScript you'll see in Shared Wallet.** All from [`src/api/types.ts`](../../fast_api/project/shared_wallet/frontend/src/api/types.ts) and the components:

```ts
export type Role = "owner" | "member" | "viewer";

export interface Member {
  user_id: number;
  username: string;
  display_name: string;
  role: Role;
  balance_paise: number;
}

export interface WalletCard extends Wallet {
  my_balance_paise: number;
  member_count: number;
}
```

What each part does:

- `number`, `string`, `boolean` — the basic types: numbers, text, true/false.
- `type Role = "owner" | "member" | "viewer"` — a **type alias** with a **union** (`|` means "or"): a `Role` must be one of exactly these three texts. Writing `"admin"` anywhere a `Role` is expected is an error.
- `interface Member { ... }` — an **interface** describes the shape of an object: which keys it has and the type of each. `Member` matches, key for key, the backend's `MemberOut` pydantic schema, so the frontend and backend agree on the JSON.
- `interface WalletCard extends Wallet` — "a `WalletCard` has everything a `Wallet` has, plus these two keys", the same as `class WalletCard(WalletOut)` in the backend's schemas.
- `signed?: boolean` (in `Money`) — the `?` means "optional": the prop may be left out.
- `Member[]` — an array of `Member`s. `Page<Expense>` — a **generic**: one `Page` shape, filled in with a type, like `Page[ExpenseOut]` in the backend.
- `number | null` — "a number, or nothing yet". TypeScript then insists you check for `null` before doing maths with it.
- `value!` — the `!` after a value says "trust me, this isn't null". Used sparingly, e.g. `document.getElementById("root")!` in [section 1](#1-what-react-is).

**3. Where the types disappear.** Types exist only for checking. The browser never sees them: when Vite builds the app, every `: number` and `interface` is removed (doc 07 section 3). That's why TypeScript can't check values that arrive *while running*, like the backend's JSON. The app's types promise the shape; the backend's pydantic schemas are what really guarantee it.

### Connecting back

TypeScript is the reservation clerk: it checks the form (your code) against the labels (types) before the ticket (the running app) is printed. Technically, `tsc` reads type annotations, interfaces, unions and generics, reports mismatches like `TS2322`, and the types are erased from the JavaScript the browser runs. In Shared Wallet, `types.ts` mirrors the backend's schemas, so a frontend that compiles is a frontend that sends and reads the JSON the backend expects.

---

## 5. Lists and keys

### Simple version

Most screens show lists: wallets, expenses, people. The data arrives as an **array** (a list of values). You turn each item of the array into a piece of JSX with the array's `.map()` method: "for each wallet, make an `<li>`".

Each item in the list needs a **`key`**: a value that is different for every item and stays the same for that item, like its id from the database. React uses the key to tell items apart when the list changes.

### Real-life example

A school assembly line. If students are known only by their position ("the third one"), then when a new student joins at the front, everyone's "position" changes and the teacher's notes get attached to the wrong children. If each student has a roll number, it doesn't matter who joins or leaves; the notes stay with the right roll number. The `key` is the roll number.

### Real-world use case

In Shared Wallet, the expenses list changes all the time: new ones appear at the top, deleted ones disappear, a filter hides some. With `key={e.id}` on each row, React knows that "expense 42" is still expense 42 after a new one is added above it, so it moves the existing row down instead of rewriting every row on the page.

### Technical deep dive

**1. A list with and without keys.** The same two wallets drawn twice; React's warning caught instead of printed.

The code:

```tsx
// demos/01_lists.tsx
const wallets = [{ id: 1, name: "Flat 302" }, { id: 2, name: "Goa trip" }];

function WithKeys() {
  return <ul>{wallets.map((w) => <li key={w.id}>{w.name}</li>)}</ul>;
}

function WithoutKeys() {
  return <ul>{wallets.map((w) => <li>{w.name}</li>)}</ul>;
}
```

What each part does:

- `wallets.map((w) => <li ...>{w.name}</li>)` — `.map` calls the little arrow function once per item and collects the results into a new array: here an array of two `<li>` elements. JSX draws an array by drawing each element in order.
- `(w) => ...` — an **arrow function**: a short way to write a function. `w` is one wallet.
- `key={w.id}` — the wallet's database id, unique and stable.
- `WithoutKeys` — the same, but no `key`.

Real output:

```
with keys:    <ul><li>Flat 302</li><li>Goa trip</li></ul> | warnings: 0
without keys: <ul><li>Flat 302</li><li>Goa trip</li></ul> | warnings: 1
the warning:  Each child in a list should have a unique "key" prop.
```

The HTML is identical: the `key` never appears on the page, it's only for React. Without it, React warns, because the next time the list changes it can only match items by position, which is the "third student" mistake from the example. Bugs from missing keys show up as the wrong row keeping typed text or a ticked box after the list reorders.

**2. Choosing a key.** Use the database id. Don't use the item's position in the array (`map((w, index) => <li key={index}>`): the position changes when items are added or removed, which is the exact thing keys are meant to survive. Keys only need to be unique among siblings in the same list, not across the whole app.

**3. In Shared Wallet.** Lists are everywhere; from [`src/pages/ExpensesPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpensesPage.tsx) and [`src/components/SplitEditor.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/SplitEditor.tsx):

```tsx
{data.items.map((e) => (
  <tr key={e.id} className={e.deleted ? "deleted" : ""}>
    ...
  </tr>
))}

{rows.map((row) => (
  <div className="row" key={row.user_id}>
    ...
  </div>
))}
```

What each part does:

- `key={e.id}` — each expense row keyed by its id.
- `key={row.user_id}` — each person in the split editor keyed by their user id. This matters here: each row has a checkbox and a text box, and the key keeps Priya's typed amount with Priya.
- In [`ImportPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ImportPage.tsx), each import produces *two kinds* of rows (the import and its problems). The `map` returns a `<Fragment key={job.id}>` around them, because the key must go on the outermost thing `map` returns, and the short `<>` form can't take a key.

### Connecting back

The key is the roll number: it lets React follow each item even when the list changes order. Technically, `array.map()` turns data into an array of elements, and the `key` prop gives each element a stable identity so React's comparison of old and new lists (called **reconciliation**) can move, add and remove the right rows. The key isn't in the HTML; it only guides React.

---

## 6. Conditional rendering

### Simple version

Often part of a screen should appear only sometimes: an error message only when there's an error, the "Add expense" button only for owners and members. In JSX you can't write `if` inside braces ([section 2](#2-jsx)), so there are three tools:

- `condition && <thing />` — "if the condition is true, draw the thing; otherwise draw nothing".
- `condition ? <a /> : <b />` — "if true draw `a`, else draw `b`" (the **ternary**).
- A normal `if` *before* the `return`, choosing what to return.

Returning `null` means "draw nothing".

### Real-life example

A shop's sign: "OPEN" in the morning, "CLOSED" at night (the ternary: always one or the other). A "Sale!" poster that's only put up during a sale (`&&`: either the poster or nothing).

### Real-world use case

Doc 1 of the project says viewers can look at everything but never see buttons that change anything. In Shared Wallet that's `{canMoney && <Link className="button" ...>Add expense</Link>}`: for a viewer, `canMoney` is false and the button is simply not drawn. (The backend still refuses a viewer's request with `403`; hiding the button is for comfort, not security.)

### Technical deep dive

**1. `&&`, the ternary, and the `0` trap.** Two components, each drawn with 2 invites and with 0.

The code:

```tsx
// demos/01_conditional.tsx
function Invites({ count }: { count: number }) {
  return (
    <div>
      {count > 0 && <p>You have {count} invites</p>}
      {count === 0 ? <p>No invites</p> : null}
    </div>
  );
}

// the trap: a number on the left of && is drawn when it is 0
function Trap({ count }: { count: number }) {
  return <div>{count && <p>You have {count} invites</p>}</div>;
}
```

What each part does:

- `count > 0 && <p>...</p>` — `count > 0` is `true` or `false`. JavaScript's `&&` gives back the left side if it's false-like, else the right side. React draws nothing for `false`, so this shows the `<p>` only when there are invites.
- `count === 0 ? <p>No invites</p> : null` — the ternary: one thing or the other. `null` draws nothing.
- `count && <p>...</p>` in `Trap` — the left side is the number itself. When `count` is `0`, `&&` gives back `0`, and React draws numbers.

Real output:

```
Invites count=2:       <div><p>You have 2 invites</p></div>
Invites count=0:       <div><p>No invites</p></div>
Trap count=2:          <div><p>You have 2 invites</p></div>
Trap count=0:          <div>0</div>
```

The last line is the trap: a stray `0` on the screen. React skips `false`, `null` and `undefined`, but draws `0`. The fix is to always put a real true/false on the left: `count > 0 &&`, never `count &&`.

**2. In Shared Wallet.** All three tools appear in the project:

```tsx
// src/pages/WalletsPage.tsx: a true/false on the left of &&, avoiding the trap
{invites.data && invites.data.length > 0 && (
  <section className="card">...</section>
)}

// src/components/Feedback.tsx: return null to draw nothing
export function ErrorBox({ message }: { message: string | null | undefined }) {
  if (!message) return null;
  return <p className="error">{message}</p>;
}

// src/pages/RecurringPage.tsx: the ternary picks one of two buttons
{b.status === "active"
  ? <button className="link" onClick={() => setStatus(b, "paused")}>Pause</button>
  : <button className="link" onClick={() => setStatus(b, "active")}>Resume</button>}
```

What each part does:

- `invites.data && invites.data.length > 0 && (...)` — first "has the data loaded?" (it is `null` until it arrives, doc 03 section 5), then "is the list non-empty?" (`> 0`, a real true/false). Only then the card.
- `if (!message) return null;` — `ErrorBox` is used on every screen, often with no error. `!message` is true for `null`, `undefined` and `""`, and the component then draws nothing.
- The ternary — an active bill offers "Pause", a paused one offers "Resume", never both.

### Connecting back

`&&` is the sale poster (there or not), the ternary is OPEN/CLOSED (always one of two), and an early `return null` is taking the sign down. Technically, JSX can only hold expressions, so conditions are written with `&&`, `? :` or an `if` before `return`; React draws nothing for `false`, `null` and `undefined` but does draw `0`, which is why the left side of `&&` should always be a real boolean.

---

## 7. Styling with className

### Simple version

The look of a page (colours, sizes, spacing) is written in **CSS**, in a stylesheet. CSS picks elements by their **class** name: `.error { color: red }` colours every element with class `error`. In JSX the attribute is called `className`, because `class` is a reserved word in JavaScript ([section 2](#2-jsx)).

Because `className` is just a value, it can be worked out with JavaScript: `className={percent >= 100 ? "over" : ""}` picks a style from the data.

For the rare value that has to be computed exactly (like a bar's width as a percentage), there's also `style={{ width: "90%" }}`.

### Real-life example

School uniforms by house: the rule book (CSS) says "Red house wears red ties". Each student just carries a label saying which house they're in (the class name). To change all Red house ties to maroon, you change one rule, not every student.

### Real-world use case

Shared Wallet has one stylesheet, [`src/styles.css`](../../fast_api/project/shared_wallet/frontend/src/styles.css). Components only choose class names: `"money positive"`, `"role owner"`, `"bar-fill warn"`. The budget bar turns orange at 80% and red at 100% (doc 1 of the project, section 10) purely by picking a different class.

### Technical deep dive

**1. A class chosen from data, and a computed style.** The same shape as Shared Wallet's `BudgetBar`, drawn at 45%, 90% and 110%.

The code:

```tsx
// demos/01_classname.tsx
function BudgetBar({ percent }: { percent: number }) {
  const level = percent >= 100 ? "over" : percent >= 80 ? "warn" : "";
  return (
    <div className="bar">
      <div className={`bar-fill ${level}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}
```

What each part does:

- `const level = ...` — two ternaries in a row: `"over"` from 100%, `"warn"` from 80%, else nothing.
- `className="bar"` — a fixed class: the grey track.
- `` className={`bar-fill ${level}`} `` — a template string with `${...}` inside; gives `"bar-fill warn"` at 90%. An element can have several classes, separated by spaces.
- `style={{ width: ... }}` — two pairs of braces: the outer ones mean "JavaScript here", the inner ones are a JavaScript object of CSS properties. Property names are camelCase (`backgroundColor`, not `background-color`).
- `Math.min(percent, 100)` — the bar never grows wider than its track, even at 110%.

Real output:

```
45%:   <div class="bar"><div class="bar-fill " style="width: 45%;"></div></div>
90%:   <div class="bar"><div class="bar-fill warn" style="width: 90%;"></div></div>
110%:  <div class="bar"><div class="bar-fill over" style="width: 100%;"></div></div>
```

`className` became the HTML attribute `class`, and the style object became a normal `style="width: 90%;"`. The matching rules in Shared Wallet's stylesheet:

```css
.bar-fill { height: 100%; background: var(--green); }
.bar-fill.warn { background: var(--orange); }
.bar-fill.over { background: var(--red); }
```

What each part does:

- `.bar-fill` — every fill is green by default.
- `.bar-fill.warn` — an element with *both* classes (`bar-fill` and `warn`) is orange instead.
- `var(--green)` — a CSS variable defined once at the top of the stylesheet, so all greens match.

**2. Why one stylesheet.** React has many styling approaches (CSS modules, Tailwind, styled-components). Shared Wallet uses the plainest: one CSS file imported once in `main.tsx` (`import "./styles.css";`, doc 07 section 4), and `className` everywhere. It keeps the focus on React itself, and it's exactly how CSS works without React, so nothing extra to learn.

### Connecting back

Class names are the house labels and the stylesheet is the rule book. Technically, `className` becomes the HTML `class` attribute, CSS selectors like `.bar-fill.warn` style any element with those classes, and `style={{ }}` takes a JavaScript object for values that must be computed, like a width. Choosing the class from data is what makes the budget bar change colour by itself.

---

## 8. How the outputs in this doc were produced

### Simple version

React normally runs in a browser. To print exactly what React produced, the demos were run with Node (JavaScript outside the browser) plus **jsdom**, a pretend browser page written in JavaScript. React can't tell the difference: it draws into jsdom's page, and the demo prints that page's HTML.

### Real-life example

A flight simulator: real controls, real instruments, but no real plane. Pilots can practise and you can see exactly what each control does. jsdom is the simulator; React is the real pilot.

### Real-world use case

The project itself was also checked in a real browser (Chromium, through Playwright), clicking through 19 steps as three people. The demos here are smaller: one idea each, with the exact HTML printed.

### Technical deep dive

The demo files were kept in a `react/demos/` folder that is no longer part of this repo: the code of every demo is shown in the doc that uses it, so nothing is missing from the docs, and the commands below are how the demos were run. Each demo is a `.tsx` file; `tsc` compiles them to JavaScript, and Node runs one with a small file that creates the pretend page first:

```
cd react/demos
npm install
npx tsc -p .
node --import ./dom.mjs out/01_props.js
```

What each part does:

- `npm install` — downloads React 19.3.1, TypeScript 7.0.2 and jsdom into `node_modules` (doc 07 section 1).
- `npx tsc -p .` — compiles every demo in `demos/` into `out/`.
- `node --import ./dom.mjs` — runs `dom.mjs` first, which creates the pretend page with an empty `<div id="root">` and makes `document` and `window` available like in a browser.
- `out/01_props.js` — the demo to run.

`act()` in the demos waits for React to finish drawing before printing; the real app never needs it. The demo for [section 4](#4-typescript-types) lives in `errors/` and is only type-checked (`npx tsc -p errors`), because its whole point is that it doesn't compile.

### Connecting back

jsdom is the flight simulator: React draws into it exactly as it would into a browser, so the printed HTML is what a browser would show. Every output in this doc came from these runs.

---

## 9. Interview questions about this doc

- **What is React, and what is the virtual DOM?** — A library for building screens from components. Components return a description of the screen (React elements); React compares the new description with the previous one and updates only what changed in the real DOM. "Virtual DOM" is the common name for that description.
- **Is JSX HTML?** — No. It's JavaScript syntax that compiles to `_jsx(type, props)` calls returning element objects ([section 2](#2-jsx)). That's why it uses `className` and camelCase event names.
- **What's the difference between props and state?** — Props come from the parent and are read-only in the child. State is data a component owns and can change (doc 02 section 1).
- **Why does React need keys?** — To match list items between renders by identity rather than position, so items keep their state when the list changes ([section 5](#5-lists-and-keys)). Use a stable id, not the array index.
- **Why might a `0` appear on the screen?** — `count && <X />` returns `0` when count is 0, and React renders numbers. Use `count > 0 && <X />` ([section 6](#6-conditional-rendering)).
- **Why TypeScript with React?** — Typed props and API shapes catch mistakes like a string where a number belongs before the code runs ([section 4](#4-typescript-types)); the types are erased at build time.
- **Why must component names be capitalised?** — JSX treats lowercase tags as browser elements (`div`) and capitalised ones as components (`Money`).
