import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { $, type } from "./helpers.js";

// the box shows the state, and typing changes the state (a controlled input)
function AmountBox() {
  const [amount, setAmount] = useState("");
  console.log(`  render: amount=${JSON.stringify(amount)}`);
  return (
    <input id="amount" value={amount}
           onChange={(e) => {
             // only digits and one dot with up to 2 decimals are allowed in
             if (/^\d*(\.\d{0,2})?$/.test(e.target.value)) setAmount(e.target.value);
           }} />
  );
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<AmountBox />));
for (const text of ["9", "90", "900.5", "900.50", "900.505", "9x"]) {
  console.log(`type ${JSON.stringify(text)}`);
  await type("#amount", text);
  console.log(`  the box now shows ${JSON.stringify(($("#amount") as HTMLInputElement).value)}`);
}
