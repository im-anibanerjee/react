import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { $, type } from "./helpers.js";

// the running total is worked out from the boxes on every render, never stored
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

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<ExactSplit />));
console.log("start:          ", $("#hint").textContent);
await type("#ravi", "600");
console.log("ravi 600:       ", $("#hint").textContent);
await type("#priya", "250");
console.log("priya 250:      ", $("#hint").textContent);
await type("#priya", "300");
console.log("priya 300:      ", $("#hint").textContent);
