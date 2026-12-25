import { CircleAlert, Check, CircleCheck, Lightbulb, TriangleAlert } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";

import type { Todo } from "../../lib/todo";

const STORAGE_KEY = "documind.done-tasks";
const REMEMBERED = 100;

function loadDone(): string[] {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

const TONES = {
  danger: { icon: CircleAlert, look: "bg-danger-soft text-danger" },
  warn: { icon: TriangleAlert, look: "bg-warn-soft text-warn" },
  info: { icon: Lightbulb, look: "bg-primary-soft text-primary" },
} as const;

const ACTION =
  "flex h-8 shrink-0 items-center rounded-lg border border-line-strong bg-surface px-3 text-sm font-medium text-ink transition-colors hover:bg-hover";

/** What needs the user's attention. A task marked as done stays away until something new happens. */
export default function TodoList({ todos, onUpload }: { todos: Todo[]; onUpload: () => void }) {
  const [done, setDone] = useState(loadDone);
  const open = todos.filter((todo) => !done.includes(todo.id));

  function save(ids: string[]) {
    setDone(ids);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ids.slice(-REMEMBERED)));
    } catch {
      // It stays hidden for this visit.
    }
  }

  const hidden = todos.length - open.length;
  return (
    <section aria-labelledby="todo-title" className="rounded-xl border border-line bg-surface p-5 shadow-card">
      <div className="flex items-center justify-between gap-3">
        <h3 id="todo-title" className="text-base font-semibold text-ink">
          To do
          {open.length > 0 && <span className="ml-2 font-normal text-ink-3 tabular-nums">{open.length}</span>}
        </h3>
        {hidden > 0 && (
          <button
            type="button"
            onClick={() => save(done.filter((id) => !todos.some((todo) => todo.id === id)))}
            className="rounded-lg px-2 py-1 text-xs font-medium text-ink-2 hover:bg-hover"
          >
            Show {hidden} done
          </button>
        )}
      </div>
      {open.length === 0 ? (
        <p className="mt-3 flex items-center gap-2 text-sm text-ink-2">
          <CircleCheck className="size-4.5 text-ok" />
          Nothing needs your attention.
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-line">
          {open.map((todo) => {
            const { icon: Icon, look } = TONES[todo.tone];
            return (
              <li key={todo.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3 last:pb-0">
                <span className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${look}`}>
                  <Icon className="size-4" />
                </span>
                <div className="min-w-0 flex-1 basis-52">
                  <p className="text-sm font-medium wrap-anywhere text-ink">{todo.title}</p>
                  <p className="line-clamp-2 text-sm wrap-anywhere text-ink-3">{todo.detail}</p>
                </div>
                <div className="flex items-center gap-1 max-sm:ml-11">
                  {todo.to === "upload" ? (
                    <button type="button" onClick={onUpload} className={ACTION}>
                      {todo.action}
                    </button>
                  ) : (
                    <Link to={todo.to} className={ACTION}>
                      {todo.action}
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={() => save([...done, todo.id])}
                    aria-label={`Mark as done: ${todo.title}`}
                    title="Mark as done"
                    className="flex size-8 items-center justify-center rounded-lg text-ink-3 hover:bg-hover hover:text-ink"
                  >
                    <Check className="size-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
