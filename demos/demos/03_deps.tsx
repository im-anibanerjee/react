import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { click } from "./helpers.js";

function Wallet({ walletId }: { walletId: number }) {
  const [clicks, setClicks] = useState(0);
  useEffect(() => console.log(`  [no array]      runs after every render`));
  useEffect(() => console.log(`  []              runs once, after the first render`), []);
  useEffect(() => console.log(`  [walletId]      runs when walletId changes: now ${walletId}`), [walletId]);
  return <button id="b" onClick={() => setClicks(clicks + 1)}>{walletId}/{clicks}</button>;
}

const root = createRoot(document.getElementById("root")!);
console.log("1. first render, walletId=1");
await act(() => root.render(<Wallet walletId={1} />));
console.log("2. a click (state changes, walletId is still 1)");
await click("#b");
console.log("3. parent passes walletId=2");
await act(() => root.render(<Wallet walletId={2} />));
