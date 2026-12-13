import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { click, html } from "./helpers.js";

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

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<><Checkbox id="a" label="Ravi" /><Checkbox id="b" label="Priya" /></>));
console.log("start:          ", html());
await click("#a");
console.log("click Ravi once:", html());
await click("#b");
await click("#b");
console.log("click Priya x2: ", html());
