import { act } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, useSearchParams } from "react-router-dom";
import { click } from "./helpers.js";

function Expenses() {
  const [params, setParams] = useSearchParams();
  const page = Number(params.get("page") ?? 1);
  const q = params.get("q") ?? "";
  return (
    <>
      <p>searching "{q}", page {page}</p>
      <button id="search" onClick={() => setParams({ q: "milk" })}>search milk</button>
      <button id="next" onClick={() => setParams({ ...Object.fromEntries(params), page: String(page + 1) })}>next page</button>
    </>
  );
}

window.history.pushState({}, "", "/wallets/1/expenses");
const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<BrowserRouter><Expenses /></BrowserRouter>));
const say = (step: string) => console.log(`${step.padEnd(14)} ${(window.location.pathname + window.location.search).padEnd(34)} ${document.querySelector("p")!.textContent}`);
say("start");
await click("#search");
say("search milk");
await click("#next");
say("next page");
await click("#next");
say("next page");
console.log("reload the page with the same address:");
await act(() => root.unmount());
const again = createRoot(document.getElementById("root")!);
await act(() => again.render(<BrowserRouter><Expenses /></BrowserRouter>));
say("after reload");
