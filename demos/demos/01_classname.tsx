import { act } from "react";
import { createRoot } from "react-dom/client";

// the same shape as BudgetBar in the shared wallet's components/Feedback.tsx
function BudgetBar({ percent }: { percent: number }) {
  const level = percent >= 100 ? "over" : percent >= 80 ? "warn" : "";
  return (
    <div className="bar">
      <div className={`bar-fill ${level}`} style={{ width: `${Math.min(percent, 100)}%` }} />
    </div>
  );
}

const root = createRoot(document.getElementById("root")!);
for (const percent of [45, 90, 110]) {
  await act(() => root.render(<BudgetBar percent={percent} />));
  console.log(`${percent}%:`.padEnd(6), document.getElementById("root")!.innerHTML);
}
