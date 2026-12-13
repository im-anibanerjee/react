import { format } from "node:util";
import { act } from "react";
import { createRoot } from "react-dom/client";

const wallets = [{ id: 1, name: "Flat 302" }, { id: 2, name: "Goa trip" }];

function WithKeys() {
  return <ul>{wallets.map((w) => <li key={w.id}>{w.name}</li>)}</ul>;
}

function WithoutKeys() {
  return <ul>{wallets.map((w) => <li>{w.name}</li>)}</ul>;
}

// catch react's warning instead of letting it print a long stack
const warnings: string[] = [];
console.error = (...args: unknown[]) => warnings.push(format(...args).split("\n")[0]);

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<WithKeys />));
console.log("with keys:   ", document.getElementById("root")!.innerHTML, "| warnings:", warnings.length);
await act(() => root.render(<WithoutKeys />));
console.log("without keys:", document.getElementById("root")!.innerHTML, "| warnings:", warnings.length);
console.log("the warning: ", warnings[0]);
