import { act } from "react";
import { createRoot } from "react-dom/client";

// a component: a function that returns what should appear on the screen
function Greeting() {
  return <h1>Hello, Ravi</h1>;
}

console.log("before react:", document.getElementById("root")!.outerHTML);
const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<Greeting />));
console.log("after react: ", document.getElementById("root")!.outerHTML);
