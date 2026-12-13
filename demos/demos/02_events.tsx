import { act, useState, type FormEvent, type MouseEvent } from "react";
import { createRoot } from "react-dom/client";
import { click, submit } from "./helpers.js";

function Events() {
  const [log, setLog] = useState<string[]>([]);
  const note = (text: string) => setLog((lines) => [...lines, text]);

  // an event handler receives an event object describing what happened
  const onDelete = (event: MouseEvent<HTMLButtonElement>) => note(`click on <${event.currentTarget.tagName.toLowerCase()}> "${event.currentTarget.textContent}"`);
  const onSave = (event: FormEvent) => {
    event.preventDefault();
    note(`submit, default prevented: ${event.defaultPrevented}`);
  };

  return (
    <form id="form" onSubmit={onSave}>
      <button type="button" id="delete" onClick={onDelete}>Delete</button>
      <ul>{log.map((line, i) => <li key={i}>{line}</li>)}</ul>
    </form>
  );
}

const root = createRoot(document.getElementById("root")!);
await act(() => root.render(<Events />));
await click("#delete");
await submit("#form");
for (const li of document.querySelectorAll("li")) console.log(li.textContent);
