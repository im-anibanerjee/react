import { act, useCallback, useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { click } from "./helpers.js";

// a stand-in for a websocket: something that calls you back later
const listeners: Array<() => void> = [];
const fakeSocket = { listen: (fn: () => void) => listeners.push(fn), message: () => listeners.forEach((fn) => fn()) };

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
const seen: Array<() => void> = [];
function Identity() {
  const [n, setN] = useState(0);
  const plain = () => setN(n + 1);
  const remembered = useCallback(() => setN((x) => x + 1), []);
  seen.push(plain, remembered);
  return <button id="i" onClick={plain}>{n}</button>;
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<><Stale /><Fresh /><RenderCounter /><Identity /></>));
console.log("a message arrives, filter is still \"all\":");
await act(async () => fakeSocket.message());
await click("#s");
await click("#f");
console.log("change both filters to \"groceries\", then another message arrives:");
await act(async () => fakeSocket.message());
await click("#c");
await click("#c");
console.log("RenderCounter after 2 clicks:", document.getElementById("c")!.textContent);
await click("#i");
console.log(`useCallback across 2 renders: plain is the same object? ${seen[0] === seen[2]}; remembered is the same object? ${seen[1] === seen[3]}`);
