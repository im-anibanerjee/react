import { act, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { click } from "./helpers.js";

function Title() {
  const [count, setCount] = useState(0);
  console.log(`render: count=${count}, page title is "${document.title}"`);
  // runs after react has put this render on the page
  useEffect(() => {
    document.title = `Clicked ${count} times`;
    console.log(`effect: set the page title to "${document.title}"`);
  });
  return <button id="b" onClick={() => setCount(count + 1)}>{count}</button>;
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<Title />));
console.log("-- click");
await click("#b");
