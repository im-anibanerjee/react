import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { sleep, startServer } from "./server.js";

// the shared wallet's hooks/useLoad.ts, trimmed to the essentials
function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let stale = false;
    setLoading(true);
    load()
      .then((result) => { if (!stale) { setData(result); setError(null); } })
      .catch((err: Error) => { if (!stale) setError(err.message); })
      .finally(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, deps);
  return { data, error, loading };
}

async function getWallet(id: number): Promise<{ id: number; name: string }> {
  const response = await fetch(`http://localhost:8765/wallets/${id}`);
  const body = await response.json();
  if (!response.ok) throw new Error(body.detail);
  return body;
}

function WalletName({ walletId }: { walletId: number }) {
  const { data, error, loading } = useLoad(() => getWallet(walletId), [walletId]);
  if (error) return <p className="error">{error}</p>;
  if (!data) return <p>Loading…</p>;
  return <h1>{data.name}{loading ? " (refreshing)" : ""}</h1>;
}

const server = await startServer();
const root = createRoot(document.getElementById("root")!);
const show = (label: string) => console.log(label.padEnd(30), document.getElementById("root")!.innerHTML);
await act(() => root.render(<WalletName walletId={2} />));
show("right after the first render:");
await act(() => sleep(100));
show("after the answer arrived:");
await act(() => root.render(<WalletName walletId={9} />));
await act(() => sleep(50));
show("after asking for wallet 9:");
server.close();
