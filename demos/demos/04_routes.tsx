import { act } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";

function App() {
  return (
    <Routes>
      <Route path="/login" element={<h1>Log in</h1>} />
      <Route path="/" element={<h1>My wallets</h1>} />
      <Route path="/profile" element={<h1>Profile</h1>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

for (const address of ["/", "/login", "/profile", "/no-such-page"]) {
  window.history.pushState({}, "", address);
  const root = createRoot(document.getElementById("root")!);
  await act(() => root.render(<BrowserRouter><App /></BrowserRouter>));
  console.log(`typed ${address.padEnd(14)} -> address bar ${window.location.pathname.padEnd(9)} shows ${document.getElementById("root")!.innerHTML}`);
  await act(() => root.unmount());
}
