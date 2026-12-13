import { act, createContext, useContext, useState } from "react";
import { createRoot } from "react-dom/client";
import { click } from "./helpers.js";

interface Wallet { id: number; name: string }
interface WalletState { wallet: Wallet; version: number; bump: () => void }

// 1. the context: a named slot that components below a provider can read
const WalletContext = createContext<WalletState | null>(null);

// 2. the hook everyone uses to read it, with a clear error outside the provider
function useWallet(): WalletState {
  const state = useContext(WalletContext);
  if (state === null) throw new Error("useWallet must be used inside <WalletLayout>");
  return state;
}

// 3. the provider: owns the state and puts it in the slot
function WalletLayout({ children }: { children: React.ReactNode }) {
  const [version, setVersion] = useState(0);
  const value = { wallet: { id: 1, name: "Flat 302" }, version, bump: () => setVersion((v) => v + 1) };
  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}

// the levels in between know nothing about the wallet
function Tabs({ children }: { children: React.ReactNode }) {
  console.log("  Tabs renders");
  return <div className="tabs">{children}</div>;
}
function AddButton() {
  const { wallet, version } = useWallet();
  console.log(`  AddButton renders: wallet ${wallet.id}, version ${version}`);
  return <a href={`/wallets/${wallet.id}/expenses/new`}>Add expense to {wallet.name} (v{version})</a>;
}
function LiveMessage() {
  const { bump } = useWallet();
  return <button id="live" onClick={bump}>a live message arrives</button>;
}

const root = createRoot(document.getElementById("root")!);
console.log("first render");
await act(() => root.render(<WalletLayout><Tabs><AddButton /></Tabs><LiveMessage /></WalletLayout>));
console.log("a live message bumps the version");
await click("#live");
console.log(document.querySelector("a")!.outerHTML);

console.log("AddButton outside any provider:");
console.error = () => {};
try {
  await act(() => createRoot(document.createElement("div")).render(<AddButton />));
} catch (error) {
  console.log("  error:", (error as Error).message);
}
