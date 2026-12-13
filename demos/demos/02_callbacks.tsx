import { act, useState } from "react";
import { createRoot } from "react-dom/client";
import { click, html } from "./helpers.js";

interface Row { user_id: number; name: string; included: boolean }

// the child: draws the rows and reports a change upward; it owns no state
function PeoplePicker({ rows, onRows }: { rows: Row[]; onRows: (rows: Row[]) => void }) {
  console.log(`  PeoplePicker renders with ${rows.filter((r) => r.included).length} ticked`);
  return (
    <div>
      {rows.map((row) => (
        <button key={row.user_id} id={`p${row.user_id}`}
                onClick={() => onRows(rows.map((r) => (r.user_id === row.user_id ? { ...r, included: !r.included } : r)))}>
          {row.included ? "[x]" : "[ ]"} {row.name}
        </button>
      ))}
    </div>
  );
}

// the parent: owns the state and hands the child a function to change it
function ExpenseForm() {
  const [rows, setRows] = useState<Row[]>([
    { user_id: 1, name: "Ravi", included: true },
    { user_id: 2, name: "Priya", included: true },
    { user_id: 3, name: "Arjun", included: true },
  ]);
  console.log(`  ExpenseForm renders`);
  const people = rows.filter((r) => r.included).map((r) => r.name).join(", ");
  return (
    <>
      <PeoplePicker rows={rows} onRows={setRows} />
      <p>Split between: {people}</p>
    </>
  );
}

const root = createRoot(document.getElementById("root")!);
console.log("first draw");
await act(() => root.render(<ExpenseForm />));
console.log("click Arjun");
await click("#p3");
console.log(html().replaceAll("<button", "\n<button").replace("<p>", "\n<p>"));
