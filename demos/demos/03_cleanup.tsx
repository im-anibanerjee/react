import { StrictMode, act, useEffect } from "react";
import { createRoot } from "react-dom/client";

// the same shape as the wallet socket: open something, and close it in the cleanup
function LiveWallet({ walletId }: { walletId: number }) {
  useEffect(() => {
    console.log(`  open connection to wallet ${walletId}`);
    return () => console.log(`  close connection to wallet ${walletId}`);
  }, [walletId]);
  return <p>wallet {walletId}</p>;
}

const root = createRoot(document.getElementById("root")!);
console.log("1. show wallet 1");
await act(() => root.render(<LiveWallet walletId={1} />));
console.log("2. switch to wallet 2");
await act(() => root.render(<LiveWallet walletId={2} />));
console.log("3. leave the page (unmount)");
await act(() => root.unmount());

console.log("4. the same component inside <StrictMode>, as in main.tsx while developing");
const strict = createRoot(document.getElementById("root")!);
await act(() => strict.render(<StrictMode><LiveWallet walletId={1} /></StrictMode>));
