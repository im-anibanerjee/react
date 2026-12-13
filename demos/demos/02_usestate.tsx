import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { click, html } from "./helpers.js";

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

const root = createRoot(document.getElementById("root")!);
console.log("1. first draw of Plain");
await act(() => root.render(<Plain />));
console.log("2. click Plain twice");
await click("#plain");
await click("#plain");
console.log("   page:", html());

console.log("3. first draw of Counter");
await act(() => root.render(<Counter />));
console.log("4. click Counter twice");
await click("#state");
await click("#state");
console.log("   page:", html());
