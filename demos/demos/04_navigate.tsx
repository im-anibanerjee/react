import { act } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Link, NavLink, Route, Routes, useNavigate } from "react-router-dom";
import { click } from "./helpers.js";

function Tabs() {
  return (
    <nav>
      <NavLink to="/wallets/1" end>Dashboard</NavLink>
      <NavLink to="/wallets/1/expenses">Expenses</NavLink>
    </nav>
  );
}

function Expenses() {
  const navigate = useNavigate();
  return (
    <>
      <Tabs />
      <Link id="add" to="/wallets/1/expenses/new">Add expense</Link>
      <button id="saved" onClick={() => navigate("/wallets/1")}>pretend we saved</button>
    </>
  );
}

function App() {
  return (
    <Routes>
      <Route path="/wallets/1" element={<><Tabs /><h2>Dashboard</h2></>} />
      <Route path="/wallets/1/expenses" element={<Expenses />} />
      <Route path="/wallets/1/expenses/new" element={<button id="back" onClick={() => history.back()}>Back</button>} />
    </Routes>
  );
}

// a full page load would create a brand-new window object; this marker shows we're still on the same one
(window as unknown as { marker: string }).marker = "same page, never reloaded";
const say = (step: string) => console.log(`${step.padEnd(24)} ${window.location.pathname.padEnd(24)} ${(window as unknown as { marker: string }).marker}`);
window.history.pushState({}, "", "/wallets/1/expenses");
const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<BrowserRouter><App /></BrowserRouter>));
say("start");
console.log("  tabs:", document.querySelector("nav")!.innerHTML);
await click("#add");
say("click the Link");
await act(async () => { history.back(); await new Promise((r) => setTimeout(r, 20)); });
say("browser back");
await click("#saved");
say("navigate() after save");
console.log("  tabs:", document.querySelector("nav")!.innerHTML);
