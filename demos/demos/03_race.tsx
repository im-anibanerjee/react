import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { DELAYS, sleep, startServer } from "./server.js";

const t0 = Date.now();
const at = () => `${String(Date.now() - t0).padStart(4)}ms`;

// no cleanup: whichever answer arrives last wins, even if it's for the old wallet
function Careless({ walletId }: { walletId: number }) {
  const [name, setName] = useState("…");
  useEffect(() => {
    fetch(`http://localhost:8765/wallets/${walletId}`).then((r) => r.json()).then((w) => {
      console.log(`${at()}  careless: answer for wallet ${w.id} arrived, showing it`);
      setName(w.name);
    });
  }, [walletId]);
  return <h1 id="careless">{name}</h1>;
}

// with cleanup: an answer for a wallet we've left is ignored
function Careful({ walletId }: { walletId: number }) {
  const [name, setName] = useState("…");
  useEffect(() => {
    let stale = false;
    fetch(`http://localhost:8765/wallets/${walletId}`).then((r) => r.json()).then((w) => {
      console.log(`${at()}  careful:  answer for wallet ${w.id} arrived, ${stale ? "stale, ignored" : "showing it"}`);
      if (!stale) setName(w.name);
    });
    return () => { stale = true; };
  }, [walletId]);
  return <h1 id="careful">{name}</h1>;
}

const server = await startServer();
console.log(`wallet 1 answers in ${DELAYS["1"]}ms, wallet 2 in ${DELAYS["2"]}ms`);
const root = createRoot(document.getElementById("root")!);
console.log(`${at()}  open wallet 1`);
await act(() => root.render(<><Careless walletId={1} /><Careful walletId={1} /></>));
await act(() => sleep(20));
console.log(`${at()}  quickly switch to wallet 2`);
await act(() => root.render(<><Careless walletId={2} /><Careful walletId={2} /></>));
await act(() => sleep(500));
console.log(`on screen now (we are on wallet 2):`);
console.log(`  careless shows "${document.getElementById("careless")!.textContent}"`);
console.log(`  careful  shows "${document.getElementById("careful")!.textContent}"`);
server.close();
