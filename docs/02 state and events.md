# 02 — State and events (React)

This is doc 2 of the React series. [Doc 01](01%20react%20and%20typescript%20basics.md) drew screens that never changed: the same props in, the same HTML out. This doc is about screens that *react*: you click, you type, and the screen changes. Two ideas make that happen. **State** is data a component remembers between draws, and changing it makes React draw again. **Events** are what the browser reports when you click, type or submit, and your **event handlers** are the functions that run when they happen.

Every Shared Wallet form uses both: the log-in form, the expense form with its split editor, the filters on the expenses list. Code comments in the project that say "react doc 02 section N" point here.

Every output below is real: each demo was run with React 19.3.1 in a pretend browser page, with a helper that clicks and types the way a person does ([doc 01 section 8](01%20react%20and%20typescript%20basics.md#8-how-the-outputs-in-this-doc-were-produced) shows how to run them).

**Common questions about this doc, and where each one is answered:**

- What is state, and why doesn't a normal variable work? → [section 1](#1-usestate)
- What do `const [count, setCount] = useState(0)` and its two names mean? → [section 1](#1-usestate)
- Why does `setCount(count + 1)` twice only add 1, and what is `setCount((n) => n + 1)`? → [section 1](#1-usestate)
- What is an event handler, what is `onClick`, and what is the `event` object? → [section 2](#2-events)
- Why does every form call `event.preventDefault()`? → [section 2](#2-events)
- Why `onClick={() => save()}` and not `onClick={save()}`? → [section 2](#2-events)
- What is a controlled input, and how does a text box stay in sync with state? → [section 3](#3-controlled-form-inputs)
- How does a child component change its parent's data? → [section 4](#4-passing-callbacks-down)
- What does "lifting state up" mean? → [section 4](#4-passing-callbacks-down)
- When should a value be state, and when should it just be calculated? → [section 5](#5-values-worked-out-during-render)

---

## 1. useState

### Simple version

A component is a function, and React calls it again every time it needs to draw. A normal variable inside it is created fresh on every call, so it forgets. A variable outside it remembers, but React doesn't know when it changes, so the screen never updates.

**State** solves both. `useState` asks React to keep a value *for* the component, outside the function, and gives you two things back:

- the current value (for example `count`), and
- a function to change it (for example `setCount`).

Calling `setCount(1)` does two things: React stores the new value, and React calls the component again so the screen shows it.

`useState` is a **hook**: a special function whose name starts with `use` and which can only be called at the top of a component (not inside an `if` or a loop).

### Real-life example

A restaurant waiter (the component) forgets everything after each trip to a table. So the restaurant keeps a notepad at the counter (React's state). Each trip, the waiter reads the notepad first (`useState` gives `count`). To change an order, the waiter doesn't scribble on a napkin (a plain variable nobody reads); they update the notepad (`setCount`), and that tells the kitchen to prepare the table again (a redraw).

### Real-world use case

The Shared Wallet log-in screen keeps what you've typed in state: `const [username, setUsername] = useState("")`. The expense form keeps the amount, description, date, category, payer, split type and the split rows in state. Each keystroke updates state, and the screen (the text box, the "About ₹300.00 each" hint) follows.

### Technical deep dive

The diagram shows one turn of the state cycle:

![The state cycle: 1. React calls Counter(), useState gives count = 0, and it returns a button saying Clicked 0 times; react-dom updates the DOM, so 2. the page shows Clicked 0 times; an event: 3. you click, onClick runs setCount(0 + 1); 4. React stores count = 1 and schedules a redraw; it calls Counter() again, and now useState gives 1](../diagrams/react02_state_cycle.png)

**How to read this diagram:**

- **Follow the numbers; it's a loop.** Every click goes once round it.
- **Box 1 (blue) is the only place the screen is decided**: React calling your component. `useState` hands it the value React has stored.
- **Box 2 (green)** is the page the person sees.
- **Box 3 (amber)** is the event: your `onClick` function runs and calls the setter. It does *not* touch the page itself.
- **Box 4 (purple)** is React storing the new value. The long arrow back to box 1 is the important part: React calls the component *again*, and this time `useState` returns the new value.

**1. A plain variable vs state.** Two buttons, each clicked twice; every draw prints a line.

The code:

```tsx
// demos/02_usestate.tsx
// a plain variable: changes, but react never draws again
let plainClicks = 0;
function Plain() {
  console.log(`  Plain renders, plainClicks=${plainClicks}`);
  return <button id="plain" onClick={() => { plainClicks += 1; console.log(`  clicked, plainClicks is now ${plainClicks}`); }}>Clicked {plainClicks} times</button>;
}

// state: changing it makes react call the component again with the new value
function Counter() {
  const [count, setCount] = useState(0);
  console.log(`  Counter renders, count=${count}`);
  return <button id="state" onClick={() => setCount(count + 1)}>Clicked {count} times</button>;
}
```

What each part does:

- `let plainClicks = 0` — a normal variable, outside the component so it isn't reset.
- `plainClicks += 1` — the click changes it, but nothing tells React.
- `const [count, setCount] = useState(0)` — `useState(0)` means "keep a number for me, starting at 0". It returns an array of two things, and the square brackets name them ("array destructuring"). The names are your choice; the convention is `thing` and `setThing`.
- `onClick={() => setCount(count + 1)}` — on a click, ask React to store `count + 1`.
- `console.log(...)` at the top of each component — prints a line every time React calls (draws) it.

Real output:

```
1. first draw of Plain
  Plain renders, plainClicks=0
2. click Plain twice
  clicked, plainClicks is now 1
  clicked, plainClicks is now 2
   page: <button id="plain">Clicked 0 times</button>
3. first draw of Counter
  Counter renders, count=0
4. click Counter twice
  Counter renders, count=1
  Counter renders, count=2
   page: <button id="state">Clicked 2 times</button>
```

The plain variable really did reach 2, but `Plain` was drawn only once, so the page still says "Clicked 0 times". With state, each click made React call `Counter` again (`count=1`, `count=2`), and the page says "Clicked 2 times".

**2. The setter doesn't change the value right away.** A button that tries to add 2 by calling the setter twice.

The code:

```tsx
// demos/02_batching.tsx
function TwiceWrong() {
  const [count, setCount] = useState(0);
  const add2 = () => {
    setCount(count + 1);
    setCount(count + 1);
    console.log(`  inside the click, count is still ${count}`);
  };
  return <button id="wrong" onClick={add2}>wrong: {count}</button>;
}

function TwiceRight() {
  const [count, setCount] = useState(0);
  // the function form gets the newest value each time
  const add2 = () => {
    setCount((n) => n + 1);
    setCount((n) => n + 1);
  };
  return <button id="right" onClick={add2}>right: {count}</button>;
}
```

What each part does:

- `setCount(count + 1)` twice — `count` is the value from *this* draw, 0. Both calls say "store 0 + 1".
- `console.log(... count ...)` after the calls — shows that `count` didn't change inside the click.
- `setCount((n) => n + 1)` — the **function form**: instead of a value, you give a function. React calls it with the newest value, including changes queued a moment ago.

Real output:

```
  inside the click, count is still 0
after one click each: <button id="wrong">wrong: 1</button><button id="right">right: 2</button>
```

`count` is a snapshot: a normal constant for that draw. The setter only *requests* a new value for the *next* draw, and React groups the requests from one event into one redraw (called **batching**). Use the function form whenever the new value depends on the old one.

**3. In Shared Wallet.** From [`src/pages/LoginPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/LoginPage.tsx) and [`src/pages/WalletLayout.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/WalletLayout.tsx):

```tsx
const [username, setUsername] = useState("");
const [error, setError] = useState<string | null>(null);
const [busy, setBusy] = useState(false);

// a live message arrived: bump the version so every tab reloads
setVersion((v) => v + 1);
```

What each part does:

- `useState("")` — the username box starts empty.
- `useState<string | null>(null)` — the `<string | null>` tells TypeScript this state can hold text *or* nothing ([doc 01 section 4](01%20react%20and%20typescript%20basics.md#4-typescript-types)). It starts as `null`: no error yet.
- `useState(false)` — `busy` is true while the log-in request is on its way, so the button can say "Logging in…" and be disabled.
- `setVersion((v) => v + 1)` — the function form, because live messages can arrive quickly one after another, and each must add 1 to the newest value (doc 05 section 4 shows how `version` makes pages reload).

### Connecting back

State is the notepad at the counter: the component forgets between draws, React remembers for it. Technically, `useState(initial)` returns `[value, setter]`; the value is a snapshot for this render; calling the setter stores a new value and schedules a re-render, batched with any other updates from the same event; and the function form `setX((old) => new)` is how to build on the latest value.

---

## 2. Events

### Simple version

The browser notices everything you do: a click, a key press, a form being sent. Each of these is an **event**. You tell React "when this event happens on this element, run this function" by passing the function as a prop named after the event: `onClick`, `onChange`, `onSubmit`. That function is an **event handler**.

React calls your handler with an **event object** that describes what happened: which element, what's in a text box, and so on.

One special case: when a form is submitted, the browser's own habit is to reload the whole page. A React app doesn't want that, so every form handler starts with `event.preventDefault()`: "browser, don't do your usual thing; I'll handle it".

### Real-life example

A doorbell. Pressing it is the event. The wiring you installed decides what happens: the bell rings (your handler). Without wiring, pressing does nothing. `preventDefault` is like the old habit of a guest walking straight in when nobody answers; you're saying "please wait, I'll open the door myself".

### Real-world use case

Every button in Shared Wallet is an `onClick`, every text box an `onChange`, every form an `onSubmit` that starts with `event.preventDefault()` and then calls the backend. For example, the log-in form's `submit` handler calls `login(username, password)` and then moves you to the page you came from.

### Technical deep dive

**1. A click and a submit.** A form with a button; each event adds a line to a list.

The code:

```tsx
// demos/02_events.tsx
function Events() {
  const [log, setLog] = useState<string[]>([]);
  const note = (text: string) => setLog((lines) => [...lines, text]);

  // an event handler receives an event object describing what happened
  const onDelete = (event: MouseEvent<HTMLButtonElement>) => note(`click on <${event.currentTarget.tagName.toLowerCase()}> "${event.currentTarget.textContent}"`);
  const onSave = (event: FormEvent) => {
    event.preventDefault();
    note(`submit, default prevented: ${event.defaultPrevented}`);
  };

  return (
    <form id="form" onSubmit={onSave}>
      <button type="button" id="delete" onClick={onDelete}>Delete</button>
      <ul>{log.map((line, i) => <li key={i}>{line}</li>)}</ul>
    </form>
  );
}
```

What each part does:

- `[...lines, text]` — a *new* array with everything in `lines` plus `text` at the end. State is never changed in place ([section 4](#4-passing-callbacks-down) explains why).
- `(event: MouseEvent<HTMLButtonElement>)` — the handler's parameter: the event object, typed as "a mouse event on a button" (these types come from React, imported at the top of the demo).
- `event.currentTarget` — the element the handler is attached to: here the button. `.textContent` is its text.
- `onSubmit={onSave}` — the form's submit event, fired by pressing Enter in a box or clicking a submit button.
- `event.preventDefault()` — stops the browser from reloading the page.
- `type="button"` — buttons inside a form are submit buttons unless told otherwise; this one is just a button.
- `key={i}` — the line's position as a key, acceptable here because lines are only ever added at the end and never reordered ([doc 01 section 5](01%20react%20and%20typescript%20basics.md#5-lists-and-keys)).

Real output:

```
click on <button> "Delete"
submit, default prevented: true
```

**2. Pass the function, don't call it.** The most common beginner mistake:

```tsx
<button onClick={save}>Save</button>            // right: React calls save on a click
<button onClick={() => remove(e.id)}>Delete</button>  // right: a small function that calls remove with an argument
<button onClick={save()}>Save</button>          // wrong: calls save while drawing, and passes its result
```

What each part does:

- `onClick={save}` — passes the function itself. React keeps it and calls it on each click.
- `onClick={() => remove(e.id)}` — when the handler needs an argument, wrap it in an arrow function. The arrow function is passed; `remove(e.id)` runs only inside it, on a click.
- `onClick={save()}` — the brackets *call* `save` right now, during drawing, and `onClick` receives whatever `save` returned. If `save` changes state, this can loop forever.

**3. In Shared Wallet.** From [`src/pages/LoginPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/LoginPage.tsx):

```tsx
const submit = async (event: FormEvent) => {
  event.preventDefault();
  setBusy(true);
  setError(null);
  try {
    await login(username, password);
    navigate(state?.from ?? "/", { replace: true });
  } catch (err) {
    setError((err as Error).message);
  } finally {
    setBusy(false);
  }
};

<form onSubmit={submit}>
```

What each part does:

- `async (event: FormEvent) => {...}` — an `async` handler, because it waits for the backend (`await`, doc 03 section 4).
- `event.preventDefault()` — no page reload.
- `setBusy(true)` / `setError(null)` — before the request: show "Logging in…" and clear any old error.
- `await login(...)` — sends the username and password (doc 06 section 1); if it fails, the `catch` shows the backend's message, like "Incorrect username or password".
- `navigate(...)` — moves to another screen (doc 04 section 5).
- `finally { setBusy(false) }` — runs whether it worked or not, so the button comes back.

### Connecting back

The event is the doorbell, and your handler is the wiring. Technically: React attaches your function to the element through props like `onClick`, `onChange` and `onSubmit`, calls it with a typed event object, and `preventDefault()` cancels the browser's default action (a page reload for forms). Pass the function itself (`onClick={save}`) or wrap it (`onClick={() => remove(id)}`), never call it while drawing.

---

## 3. Controlled form inputs

### Simple version

A text box on a web page normally remembers its own text. In React we usually want the text in *state* instead, so the rest of the component can use it (to send it, check it, or show a hint). So we tie the two together:

- the box always shows the state: `value={amount}`, and
- every keystroke updates the state: `onChange={(e) => setAmount(e.target.value)}`.

A box tied to state like this is a **controlled input**: React's state is in control, and the box is only a window onto it. A neat side effect: if the handler decides not to update the state, the box doesn't change, so you can refuse bad input.

### Real-life example

A bank passbook. You don't write in it yourself; you tell the clerk what to enter (the change event), and the clerk writes it in the bank's ledger (state) and prints the passbook from the ledger (the box shows `value`). If the clerk refuses an entry, the passbook doesn't change.

### Real-world use case

Shared Wallet's amount boxes accept rupees as text ("900.50") and only later turn them into paise. The log-in, register, profile, filters and expense forms are all controlled inputs, so when you press Save, the handler simply reads the state; it never has to dig the values out of the page.

### Technical deep dive

**1. A controlled amount box that refuses bad input.** Six things typed in a row.

The code:

```tsx
// demos/02_controlled.tsx
function AmountBox() {
  const [amount, setAmount] = useState("");
  console.log(`  render: amount=${JSON.stringify(amount)}`);
  return (
    <input id="amount" value={amount}
           onChange={(e) => {
             // only digits and one dot with up to 2 decimals are allowed in
             if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setAmount(e.target.value);
           }} />
  );
}
```

What each part does:

- `value={amount}` — the box shows exactly what's in state.
- `onChange={(e) => ...}` — React's `onChange` fires on *every keystroke* (not only when you leave the box, unlike plain HTML's `change` event).
- `e.target.value` — the text the box *would* have after this keystroke.
- `/^\d*(\.\d{0,2})?$/.test(...)` — a regular expression check: digits, then optionally a dot and up to 2 digits. Only then is state updated.

Real output:

```
  render: amount=""
type "9"
  render: amount="9"
  the box now shows "9"
type "90"
  render: amount="90"
  the box now shows "90"
type "900.5"
  render: amount="900.5"
  the box now shows "900.5"
type "900.50"
  render: amount="900.50"
  the box now shows "900.50"
type "900.505"
  the box now shows "900.50"
type "9x"
  the box now shows "900.50"
```

Each accepted keystroke caused a render, and the box shows the state. For `"900.505"` and `"9x"` the handler didn't call the setter, so there was no render, and React put the box back to the state's value, `"900.50"`. The state, not the box, decides.

**2. One state object for a whole form.** From [`src/pages/RegisterPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/RegisterPage.tsx):

```tsx
const [form, setForm] = useState({ username: "", display_name: "", email: "", password: "" });

const field = (name: keyof typeof form) => (e: ChangeEvent<HTMLInputElement>) => setForm({ ...form, [name]: e.target.value });

<input value={form.username} onChange={field("username")} pattern="[A-Za-z0-9_]{3,30}" required />
```

What each part does:

- `useState({ ... })` — the whole form in one object instead of four separate states.
- `keyof typeof form` — TypeScript for "one of this object's key names" (`"username" | "display_name" | ...`), so `field("usernme")` would be a type error.
- `field("username")` — a function that *returns* a handler for that one field.
- `{ ...form, [name]: e.target.value }` — a copy of the form object with one key replaced. `[name]` uses the variable's value as the key.
- `pattern` and `required` — the browser's own checks; it won't submit the form until they pass. The backend checks again (`422` if not).

**3. Checkboxes and dropdowns.** The same idea with different properties, from [`src/components/SplitEditor.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/SplitEditor.tsx) and [`src/pages/ExpenseFormPage.tsx`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpenseFormPage.tsx):

```tsx
<input type="checkbox" checked={row.included} onChange={(e) => update(row.user_id, { included: e.target.checked })} />

<select value={categoryId} onChange={(e) => setCategoryId(Number(e.target.value))}>
```

What each part does:

- `checked={...}` / `e.target.checked` — a checkbox is controlled through `checked` (true/false), not `value`.
- `<select value={categoryId}>` — React selects the `<option>` whose value matches state.
- `Number(e.target.value)` — a box's value is always text; the category id is a number, so it's converted.

The one exception is a file input (`<input type="file">`): browsers don't let code set which file is chosen, so it can't be controlled. Shared Wallet's import screen just reads the chosen file in `onChange` (doc 06 section 6).

### Connecting back

The controlled input is the passbook printed from the bank's ledger. Technically, `value` (or `checked`) binds the element to state, `onChange` fires on every keystroke with `e.target.value`, and the setter decides what gets in. Because state is the single source of truth, a form's submit handler just reads its state variables.

---

## 4. Passing callbacks down

### Simple version

Props only go down ([doc 01 section 3](01%20react%20and%20typescript%20basics.md#3-components-and-props)). So how does a child, like the split editor, change data that belongs to its parent, the expense form?

The parent keeps the state, and passes the child two props: the data, and a **function** that changes it. When something happens in the child, it calls that function. A function passed in for someone else to call later is a **callback**.

Putting the state in the parent (the nearest component that needs it) instead of in the child is called **lifting state up**. It's how two parts of a screen stay in agreement: there's only one copy of the data.

### Real-life example

A child in a shop wants a toy. The child doesn't hold the money (state); the parent does. The parent gives the child a way to ask: "point at it and call me" (the callback). The child points, calls, and the parent decides and pays. The shop counter (the rest of the screen) sees one bill, from one wallet.

### Real-world use case

In Shared Wallet, the expense form needs the split rows to save them, and the split editor needs them to draw the checkboxes and boxes. So [`ExpenseFormPage`](../../fast_api/project/shared_wallet/frontend/src/pages/ExpenseFormPage.tsx) owns `rows` in state and passes `rows={rows}` and `onRows={setRows}` to [`SplitEditor`](../../fast_api/project/shared_wallet/frontend/src/components/SplitEditor.tsx). The recurring-bill form uses the same `SplitEditor` with its own state, which is the payoff: one editor, two owners.

### Technical deep dive

![Data down, events up: ExpenseForm (the parent) owns the state rows, with const [rows, setRows] = useState(...); it passes props down to PeoplePicker (the child) as rows={rows} and onRows={setRows}; PeoplePicker owns nothing, draws the rows and reports clicks; a dashed orange arrow goes back up from PeoplePicker to ExpenseForm labelled onRows(newRows) on a click; ExpenseForm also draws a paragraph Split between: Ravi, Priya, worked out from rows during render](../diagrams/react02_data_down_events_up.png)

**How to read this diagram:**

- **The blue box is the one owner of the data.** Only it has `useState`.
- **The solid arrow down is props**: the child receives both the rows to draw and a function to call.
- **The dashed orange arrow up is the callback being called.** The child doesn't change anything itself; it hands a new list of rows to the parent's function.
- **The amber box** is another part of the parent's screen. Because the data has one owner, it always agrees with the checkboxes: no syncing needed.

**1. A child that changes its parent's state.** A tiny version of the split editor.

The code:

```tsx
// demos/02_callbacks.tsx
interface Row { user_id: number; name: string; included: boolean }

// the child: draws the rows and reports a change upward; it owns no state
function PeoplePicker({ rows, onRows }: { rows: Row[]; onRows: (rows: Row[]) => void }) {
  console.log(`  PeoplePicker renders with ${rows.filter((r) => r.included).length} ticked`);
  return (
    <div>
      {rows.map((row) => (
        <button key={row.user_id} id={`p${row.user_id}`}
                onClick={() => onRows(rows.map((r) => (r.user_id === row.user_id ? { ...r, included: !r.included } : r)))}>
          {row.included ? "[x]" : "[ ]"} {row.name}
        </button>
      ))}
    </div>
  );
}

// the parent: owns the state and hands the child a function to change it
function ExpenseForm() {
  const [rows, setRows] = useState<Row[]>([
    { user_id: 1, name: "Ravi", included: true },
    { user_id: 2, name: "Priya", included: true },
    { user_id: 3, name: "Arjun", included: true },
  ]);
  console.log(`  ExpenseForm renders`);
  const people = rows.filter((r) => r.included).map((r) => r.name).join(", ");
  return (
    <>
      <PeoplePicker rows={rows} onRows={setRows} />
      <p>Split between: {people}</p>
    </>
  );
}
```

What each part does:

- `onRows: (rows: Row[]) => void` — the type of a function prop: takes a list of rows, returns nothing.
- `rows.map((r) => (r.user_id === row.user_id ? { ...r, included: !r.included } : r))` — builds a **new** array where only the clicked person's row is a new object with `included` flipped; the others are the same objects as before.
- `onRows(...)` — the child calls the parent's function with the new array. Here that function *is* `setRows`.
- `<PeoplePicker rows={rows} onRows={setRows} />` — the parent passes its state and its setter down.
- `people` — worked out from `rows` during each render ([section 5](#5-values-worked-out-during-render)).

Real output:

```
first draw
  ExpenseForm renders
  PeoplePicker renders with 3 ticked
click Arjun
  ExpenseForm renders
  PeoplePicker renders with 2 ticked
<div>
<button id="p1">[x] Ravi</button>
<button id="p2">[x] Priya</button>
<button id="p3">[ ] Arjun</button></div>
<p>Split between: Ravi, Priya</p>
```

The click happened in the child, but the parent re-rendered first (its state changed), and then the child, with the new rows as props. The paragraph outside the child updated too.

**2. Why a new array, never the old one changed.** React decides whether state changed by checking whether it's the *same object* as before (`Object.is`). If you change the old array in place (`rows[2].included = false; setRows(rows)`), it's still the same array, React sees no change, and nothing redraws. So state is always replaced with new objects and arrays: `[...old, item]`, `{ ...old, key: value }`, `old.map(...)`, `old.filter(...)`. This is called treating state as **immutable** (not changed in place).

**3. The real one.** From [`src/components/SplitEditor.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/SplitEditor.tsx):

```tsx
// the parent owns the rows; this component only reports changes upward (react doc 02 section 4)
const update = (userId: number, change: Partial<SplitRow>) =>
  onRows(rows.map((r) => (r.user_id === userId ? { ...r, ...change } : r)));
```

What each part does:

- `change: Partial<SplitRow>` — `Partial` is TypeScript for "some of `SplitRow`'s keys": just `{ included: false }` or just `{ text: "300" }`.
- `{ ...r, ...change }` — a copy of the row with the changed keys laid on top.
- `onRows(...)` — the same callback pattern as the demo. In `ExpenseFormPage` it's `setRows`; in the recurring-bill form, that form's own `setRows`.

### Connecting back

The parent holds the money, and the child calls to ask. Technically, the parent owns the state ("lifting state up"), passes data and a callback down as props, and the child calls the callback with a *new* value; React re-renders the parent and every child that depends on it. Replacing state with new objects (never changing it in place) is what lets React notice the change.

---

## 5. Values worked out during render

### Simple version

Not everything on the screen needs its own state. If a value can be **calculated** from state you already have, calculate it while drawing, every time. The split editor's hint "Adds up to ₹850.00 of ₹900.00" is calculated from the boxes; it is never stored.

Storing it as a second piece of state would mean two copies of the truth, and you'd have to remember to update both on every change. Forget once, and they disagree.

### Real-life example

A shopping bill. You write down each item's price (the state). The total at the bottom isn't something you remember separately; you add it up whenever you look. If you kept a separate "total" in your head and forgot to add one item, the bill would be wrong.

### Real-world use case

In Shared Wallet, the split editor's running total, the "Split between" list, the filtered list of people who can pay (`members.filter((m) => m.role !== "viewer")`), and the dashboard's list of budgets over 80% are all calculated during render. None of them has a `useState`.

### Technical deep dive

**1. A running total that's always right.** Two boxes; the hint is recalculated on every render.

The code:

```tsx
// demos/02_derived.tsx
function ExactSplit() {
  const [ravi, setRavi] = useState("");
  const [priya, setPriya] = useState("");
  const toPaise = (text: string) => Math.round(Number(text || 0) * 100);
  const typed = toPaise(ravi) + toPaise(priya);
  const amount = 90000;
  return (
    <>
      <input id="ravi" value={ravi} onChange={(e) => setRavi(e.target.value)} />
      <input id="priya" value={priya} onChange={(e) => setPriya(e.target.value)} />
      <p id="hint">Adds up to ₹{(typed / 100).toFixed(2)} of ₹{(amount / 100).toFixed(2)}{typed === amount ? " - ok" : ""}</p>
    </>
  );
}
```

What each part does:

- Two pieces of state — the only things the person types.
- `const typed = ...` — calculated from them, a plain `const`, recalculated each time React calls the component.
- `typed === amount ? " - ok" : ""` — also calculated, never stored.

Real output:

```
start:           Adds up to ₹0.00 of ₹900.00
ravi 600:        Adds up to ₹600.00 of ₹900.00
priya 250:       Adds up to ₹850.00 of ₹900.00
priya 300:       Adds up to ₹900.00 of ₹900.00 - ok
```

Each keystroke changed one state, React called the component again, and the total was simply recalculated. There's no code path where it could fall behind.

**2. The question to ask.** For each value on a screen: "could I work this out from props or state I already have?" If yes, calculate it in the component body. Only things that can't be calculated get `useState`: what the person typed or chose, and data loaded from the backend (doc 03). If a calculation is genuinely slow (thousands of items), React has `useMemo` to remember the result between renders; Shared Wallet's lists are small, so it doesn't need it.

**3. The real one.** From [`src/components/SplitEditor.tsx`](../../fast_api/project/shared_wallet/frontend/src/components/SplitEditor.tsx):

```tsx
// a running total worked out during render, never stored in state (react doc 02 section 5)
const chosen = rows.filter((r) => r.included);
const typed = chosen.reduce((sum, r) => sum + ((splitType === "exact" ? rupeesToPaise(r.text) : percentToBasisPoints(r.text)) ?? 0), 0);
```

What each part does:

- `rows.filter((r) => r.included)` — only the ticked people.
- `.reduce((sum, r) => sum + ..., 0)` — adds up a list: start at 0, and for each row add its amount.
- `rupeesToPaise(r.text)` — "300.50" becomes 30050; for text that isn't a valid amount it returns `null`, and `?? 0` turns that into 0 so a half-typed box doesn't break the total.

### Connecting back

The bill's total is added up when you look, never remembered separately. Technically, any value derivable from props and state is computed in the component body during render, so it can't go out of sync; `useState` is only for the true source data (what the person entered, or what was loaded), and `useMemo` exists for the rare expensive calculation.

---

## 6. Interview questions about this doc

- **Why can't you use a normal variable for data that changes the screen?** — React doesn't know it changed, and a variable inside the component is recreated on each render. `useState` stores the value with React and its setter triggers a re-render ([section 1](#1-usestate)).
- **Is `setState` synchronous?** — No. It schedules a re-render; the current render's value is a snapshot. Updates in one event are batched. Use the function form when the new value depends on the old ([section 1](#1-usestate)).
- **What are the rules of hooks?** — Call hooks only at the top level of a component or custom hook, never inside conditions, loops or nested functions, so React sees them in the same order every render.
- **What's a controlled component?** — A form element whose value comes from state and changes only through `onChange` updating that state ([section 3](#3-controlled-form-inputs)).
- **How does a child update its parent?** — The parent passes a callback prop; the child calls it ([section 4](#4-passing-callbacks-down)). That's "lifting state up".
- **Why must state be updated immutably?** — React compares the old and new state by identity; changing an array or object in place keeps the same identity, so React skips the re-render ([section 4](#4-passing-callbacks-down)).
- **Why `onClick={() => f(id)}` and not `onClick={f(id)}`?** — The second calls `f` during render ([section 2](#2-events)).
- **When should something not be state?** — When it can be computed from existing props or state ([section 5](#5-values-worked-out-during-render)).
