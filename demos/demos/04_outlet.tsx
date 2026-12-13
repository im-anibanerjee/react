import { act } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Outlet, Route, Routes } from "react-router-dom";

// a frame: its own bits, and the matched child page where <Outlet /> is
function AppLayout() {
  return <div className="frame"><header>top bar</header><main><Outlet /></main></div>;
}
function WalletLayout() {
  return <section><nav>tabs</nav><Outlet /></section>;
}

function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>Log in</h1>} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<h1>My wallets</h1>} />
        <Route path="/wallets/:walletId" element={<WalletLayout />}>
          <Route index element={<h2>Dashboard</h2>} />
          <Route path="expenses" element={<h2>Expenses</h2>} />
        </Route>
      </Route>
    </Routes>
  );
}

for (const address of ["/login", "/", "/wallets/1", "/wallets/1/expenses"]) {
  window.history.pushState({}, "", address);
  const root = createRoot(document.getElementById("root")!);
  await act(() => root.render(<BrowserRouter><App /></BrowserRouter>));
  console.log(`${address.padEnd(20)} ${document.getElementById("root")!.innerHTML}`);
  await act(() => root.unmount());
}
