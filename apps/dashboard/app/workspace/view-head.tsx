import type { ReactNode } from "react";

export function ViewHead({ title, note, children }: { title: string; note?: ReactNode; children?: ReactNode }): JSX.Element {
  return (
    <header className="w-head">
      <div>
        <h1>{title}</h1>
        {note ? <p>{note}</p> : null}
      </div>
      {children ? <div className="w-head-actions">{children}</div> : null}
    </header>
  );
}
