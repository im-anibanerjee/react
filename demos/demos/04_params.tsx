import { act } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Route, Routes, useParams } from "react-router-dom";

function ExpenseForm() {
  const params = useParams();
  const { walletId, expenseId } = params;
  console.log("  useParams() gives", JSON.stringify(params));
  console.log(`  typeof walletId: ${typeof walletId}; Number(walletId) + 1 = ${Number(walletId) + 1}; (walletId ?? "") + 1 = "${(walletId ?? "") + 1}"`);
  return <h2>{expenseId === undefined ? "Add expense" : `Edit expense ${expenseId}`} in wallet {walletId}</h2>;
}

function App() {
  return (
    <Routes>
      <Route path="/wallets/:walletId/expenses/new" element={<ExpenseForm />} />
      <Route path="/wallets/:walletId/expenses/:expenseId" element={<ExpenseForm />} />
    </Routes>
  );
}

for (const address of ["/wallets/1/expenses/42", "/wallets/7/expenses/new"]) {
  console.log(address);
  window.history.pushState({}, "", address);
  const root = createRoot(document.getElementById("root")!);
  await act(() => root.render(<BrowserRouter><App /></BrowserRouter>));
  console.log("  shows", document.getElementById("root")!.innerHTML);
  await act(() => root.unmount());
}
