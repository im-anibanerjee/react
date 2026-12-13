import { act } from "react";
import { createRoot } from "react-dom/client";

function Invites({ count }: { count: number }) {
  return (
    <div>
      {count > 0 && <p>You have {count} invites</p>}
      {count === 0 ? <p>No invites</p> : null}
    </div>
  );
}

// the trap: a number on the left of && is drawn when it is 0
function Trap({ count }: { count: number }) {
  return <div>{count && <p>You have {count} invites</p>}</div>;
}

const root = createRoot(document.getElementById("root")!);
for (const element of [<Invites count={2} />, <Invites count={0} />, <Trap count={2} />, <Trap count={0} />]) {
  await act(() => root.render(element));
  console.log(`${(element.type as { name: string }).name} count=${element.props.count}:`.padEnd(22), document.getElementById("root")!.innerHTML);
}
