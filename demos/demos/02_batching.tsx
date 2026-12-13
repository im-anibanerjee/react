import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { click, html } from "./helpers.js";

function TwiceWrong() {
  const [count, setCount] = useState(0);
  const add2 = () => {
    setCount(count + 1);
    setCount(count + 1);
    console.log(`  inside the click, count is still ${count}`);
  };
  return <button id="wrong" onClick={add2}>wrong: {count}</button>;
}

function TwiceRight() {
  const [count, setCount] = useState(0);
  // the function form gets the newest value each time
  const add2 = () => {
    setCount((n) => n + 1);
    setCount((n) => n + 1);
  };
  return <button id="right" onClick={add2}>right: {count}</button>;
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<><TwiceWrong /><TwiceRight /></>));
await click("#wrong");
await click("#right");
console.log("after one click each:", html());
