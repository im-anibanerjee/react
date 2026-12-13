import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Navigate, Outlet, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { click } from "./helpers.js";

let setUserFromOutside: (name: string | null) => void = () => {};

function RequireAuth({ user }: { user: string | null }) {
  const location = useLocation();
  if (user === null) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <Outlet />;
}

function Login() {
  const state = useLocation().state as { from?: string } | null;
  const navigate = useNavigate();
  return (
    <button id="login" onClick={() => { setUserFromOutside("ravi"); navigate(state?.from ?? "/", { replace: true }); }}>
      Log in (then go to {state?.from ?? "/"})
    </button>
  );
}

function App() {
  const [user, setUser] = useState<string | null>(null);
  setUserFromOutside = setUser;
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<RequireAuth user={user} />}>
        <Route path="/wallets/:walletId/balances" element={<h2>Balances, seen by {user}</h2>} />
      </Route>
    </Routes>
  );
}

window.history.pushState({}, "", "/wallets/1/balances");
console.log("asked for    /wallets/1/balances, not logged in");
const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<BrowserRouter><App /></BrowserRouter>));
console.log(`address now  ${window.location.pathname}, history.state.usr = ${JSON.stringify(history.state.usr)}`);
console.log(`page shows   ${document.getElementById("root")!.innerHTML}`);
await click("#login");
console.log(`after login  ${window.location.pathname}`);
console.log(`page shows   ${document.getElementById("root")!.innerHTML}`);
console.log(`history length ${history.length} (replace: true kept /login out of the back button)`);
