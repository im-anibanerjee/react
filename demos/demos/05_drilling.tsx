import { act } from "react";
import { createRoot } from "react-dom/client";

interface Wallet { id: number; name: string }

// every level must accept and pass on "wallet", even the ones that never use it
function WalletLayout({ wallet }: { wallet: Wallet }) {
  console.log(`WalletLayout   gets wallet, uses it: no,  passes it on`);
  return <section><Tabs wallet={wallet} /></section>;
}
function Tabs({ wallet }: { wallet: Wallet }) {
  console.log(`Tabs           gets wallet, uses it: no,  passes it on`);
  return <div><Dashboard wallet={wallet} /></div>;
}
function Dashboard({ wallet }: { wallet: Wallet }) {
  console.log(`Dashboard      gets wallet, uses it: no,  passes it on`);
  return <div><AddButton wallet={wallet} /></div>;
}
function AddButton({ wallet }: { wallet: Wallet }) {
  console.log(`AddButton      gets wallet, uses it: YES`);
  return <a href={`/wallets/${wallet.id}/expenses/new`}>Add expense to {wallet.name}</a>;
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<WalletLayout wallet={{ id: 1, name: "Flat 302" }} />));
console.log(document.getElementById("root")!.innerHTML);
