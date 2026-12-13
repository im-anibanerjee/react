import { act } from "react";
import { createRoot } from "react-dom/client";

// the same shape as Money in the shared wallet's components/Feedback.tsx
function Money({ paise, signed = false }: { paise: number; signed?: boolean }) {
  const text = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR" }).format(paise / 100);
  const tone = !signed || paise === 0 ? "" : paise > 0 ? "positive" : "negative";
  return <span className={`money ${tone}`}>{(signed && paise > 0 ? "+" : "") + text}</span>;
}

function BalanceRow({ name, paise }: { name: string; paise: number }) {
  return <p>{name}: <Money paise={paise} signed /></p>;
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(
  <>
    <BalanceRow name="Ravi" paise={160000} />
    <BalanceRow name="Priya" paise={-20000} />
    <BalanceRow name="Arjun" paise={0} />
  </>,
));
console.log(document.getElementById("root")!.innerHTML.replaceAll("</p>", "</p>\n"));
