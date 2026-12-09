import { useState } from "react";
import { CalendarDays, Check, Pencil, Plus, Trash2, X } from "lucide-react";
import { ConfirmDialog, Modal } from "./ui";
import { useNotify } from "./Celebrate";
import { addDays, fmt, isDateKey, type DateKey } from "../lib/dates";
import type { Priority, Todo } from "../lib/defaults";
import { addTodo, deleteTodo, toggleTodo, updateTodo } from "../lib/actions";
import { useStore } from "../lib/store";

export const PRIORITIES: { id: Priority; label: string }[] = [
  { id: "high", label: "High" },
  { id: "medium", label: "Medium" },
  { id: "low", label: "Low" },
];
const RANK: Record<Priority, number> = { high: 0, medium: 1, low: 2 };

/** Open first, then by due date (undated last), then priority, then creation order. */
export function sortTodos(list: Todo[]): Todo[] {
  return [...list].sort(
    (a, b) =>
      Number(a.done) - Number(b.done) ||
      (a.date ?? "9999").localeCompare(b.date ?? "9999") ||
      RANK[a.priority] - RANK[b.priority] ||
      a.createdAt - b.createdAt,
  );
}

export function dueLabel(date: DateKey | null, today: DateKey): { text: string; tone: "" | "overdue" | "today" } {
  if (!date) return { text: "No date", tone: "" };
  if (date === today) return { text: "Today", tone: "today" };
  if (date === addDays(today, 1)) return { text: "Tomorrow", tone: "" };
  if (date === addDays(today, -1)) return { text: "Yesterday", tone: "overdue" };
  return { text: fmt(date, { weekday: "short", month: "short", day: "numeric" }), tone: date < today ? "overdue" : "" };
}

export function TodoItem({ todo, compact }: { todo: Todo; compact?: boolean }) {
  const { update, today } = useStore();
  const notify = useNotify();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const due = dueLabel(todo.date, today);
  const overdue = !todo.done && due.tone === "overdue";
  return (
    <li className={`todo ${todo.done ? "done" : ""} p-${todo.priority}`}>
      <button
        className="todo-check"
        role="checkbox"
        aria-checked={todo.done}
        aria-label={`${todo.done ? "Mark not done" : "Mark done"}: ${todo.title}`}
        onClick={() => update((d) => toggleTodo(d, todo.id))}
      >
        <Check size={13} strokeWidth={3} />
      </button>
      <span className="todo-main">
        <span className="todo-title">{todo.title}</span>
        <span className="todo-meta">
          <span className={`prio prio-${todo.priority}`}>{PRIORITIES.find((p) => p.id === todo.priority)!.label}</span>
          {(!compact || todo.date !== today) && (
            <span className={`due ${overdue ? "overdue" : due.tone}`}>
              <CalendarDays size={12} /> {overdue && due.text !== "Yesterday" ? `Overdue · ${due.text}` : due.text}
            </span>
          )}
        </span>
      </span>
      <span className="todo-actions">
        <button className="icon-btn" aria-label={`Edit task: ${todo.title}`} title="Edit" onClick={() => setEditing(true)}>
          <Pencil size={15} />
        </button>
        <button className="icon-btn todo-delete" aria-label={`Delete task: ${todo.title}`} title="Delete" onClick={() => setDeleting(true)}>
          <X size={16} strokeWidth={2.5} />
        </button>
      </span>
      {editing && (
        <TodoEditModal
          todo={todo}
          onClose={() => setEditing(false)}
          onSave={(patch) => {
            update((d) => updateTodo(d, todo.id, patch));
            setEditing(false);
            notify("Task updated", patch.title);
          }}
          onDelete={() => {
            setEditing(false);
            setDeleting(true);
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete task?"
          message={`"${todo.title}" will be removed. This can't be undone.`}
          confirmLabel="Delete task"
          danger
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            update((d) => deleteTodo(d, todo.id));
            setDeleting(false);
            notify("Task deleted", todo.title);
          }}
        />
      )}
    </li>
  );
}

function TodoEditModal({ todo, onClose, onSave, onDelete }: {
  todo: Todo;
  onClose: () => void;
  onSave: (patch: { title: string; date: DateKey | null; priority: Priority }) => void;
  onDelete: () => void;
}) {
  const [title, setTitle] = useState(todo.title);
  const [date, setDate] = useState<string>(todo.date ?? "");
  const [priority, setPriority] = useState<Priority>(todo.priority);
  const valid = title.trim().length > 0 && (date === "" || isDateKey(date));
  const save = () => valid && onSave({ title: title.trim(), date: date || null, priority });
  return (
    <Modal
      title="Edit task"
      onClose={onClose}
      footer={
        <>
          <button className="btn btn-ghost-danger push-left" onClick={onDelete}>
            <Trash2 size={15} /> Delete
          </button>
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid} onClick={save}>Save changes</button>
        </>
      }
    >
      <form className="form" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>Title</span>
          <input value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>
        <div className="form-2">
          <label className="field">
            <span>Priority</span>
            <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              {PRIORITIES.map((p) => <option key={p.id} value={p.id}>{p.label}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Due date <small className="muted">(optional)</small></span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

/** Title + date + priority. `compact` hides the date (defaults to today) for the Dashboard card. */
export function TodoAddForm({ compact }: { compact?: boolean }) {
  const { update, today } = useStore();
  const [title, setTitle] = useState("");
  const [date, setDate] = useState<string>(today);
  const [priority, setPriority] = useState<Priority>("medium");
  const submit = () => {
    const t = title.trim();
    if (!t) return;
    update((d) => addTodo(d, { title: t, date: date || null, priority }));
    setTitle("");
  };
  return (
    <form
      className={`todo-form ${compact ? "compact" : ""}`}
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      <input
        className="todo-input"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={compact ? "Add a task for today…" : "What needs to be done?"}
        aria-label="Task title"
        maxLength={120}
      />
      {!compact && <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Due date" className="todo-date" />}
      <select value={priority} onChange={(e) => setPriority(e.target.value as Priority)} aria-label="Priority" className="todo-prio">
        {PRIORITIES.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <button className="btn btn-primary" type="submit" disabled={!title.trim()} aria-label="Add task">
        <Plus size={16} /> {compact ? "" : "Add task"}
      </button>
    </form>
  );
}
