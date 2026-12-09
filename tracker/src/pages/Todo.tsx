import { useState } from "react";
import { CheckCheck, ListTodo } from "lucide-react";
import { Card, EmptyState, StatCard } from "../components/ui";
import { sortTodos, TodoAddForm, TodoItem } from "../components/Todos";
import { addDays } from "../lib/dates";
import type { Todo } from "../lib/defaults";
import { useStore } from "../lib/store";

type Filter = "all" | "today" | "upcoming" | "nodate" | "done";

export default function TodoPage() {
  const { data, update, today } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const todos = data.todos ?? [];
  const open = todos.filter((t) => !t.done);
  const overdue = open.filter((t) => t.date && t.date < today);
  const dueToday = open.filter((t) => t.date === today);
  const done = todos.filter((t) => t.done);

  const match: Record<Filter, (t: Todo) => boolean> = {
    all: () => true,
    today: (t) => !t.done && t.date != null && t.date <= today,
    upcoming: (t) => !t.done && t.date != null && t.date > today,
    nodate: (t) => !t.done && t.date == null,
    done: (t) => t.done,
  };
  const tabs: { id: Filter; label: string; n: number }[] = [
    { id: "all", label: "All", n: todos.length },
    { id: "today", label: "Today & overdue", n: dueToday.length + overdue.length },
    { id: "upcoming", label: "Upcoming", n: open.filter(match.upcoming).length },
    { id: "nodate", label: "No date", n: open.filter(match.nodate).length },
    { id: "done", label: "Completed", n: done.length },
  ];
  const list = sortTodos(todos.filter(match[filter]));
  const weekAhead = open.filter((t) => t.date && t.date > today && t.date <= addDays(today, 7)).length;

  return (
    <div className="stack">
      <div className="grid-4">
        <StatCard icon={<ListTodo size={16} />} label="Open tasks" value={open.length} sub={`${weekAhead} due in the next 7 days`} />
        <StatCard icon={<ListTodo size={16} />} tone="#f97316" label="Due today" value={dueToday.length} sub={dueToday.length ? "Finish these first" : "Nothing due today"} />
        <StatCard icon={<ListTodo size={16} />} tone="#ef4444" label="Overdue" value={overdue.length} sub={overdue.length ? "Reschedule or finish" : "You're on track"} />
        <StatCard
          icon={<CheckCheck size={16} />}
          tone="#22c55e"
          label="Completed"
          value={<>{done.length}<span className="of">/{todos.length}</span></>}
          progress={todos.length ? done.length / todos.length : 0}
          sub="To-dos never count toward habit completion"
        />
      </div>

      <Card title="Add a task" subtitle="One-off tasks, separate from your daily habits">
        <TodoAddForm />
      </Card>

      <Card
        title="Tasks"
        action={
          done.length > 0 && (
            <button className="btn btn-sm" onClick={() => update((d) => ({ ...d, todos: (d.todos ?? []).filter((t) => !t.done) }))}>
              Clear completed
            </button>
          )
        }
      >
        <div className="filter-bar" role="tablist" aria-label="Filter tasks">
          {tabs.map((t) => (
            <button key={t.id} role="tab" aria-selected={filter === t.id} className={`filter-chip ${filter === t.id ? "on" : ""}`} onClick={() => setFilter(t.id)}>
              {t.label} <span className="num">{t.n}</span>
            </button>
          ))}
        </div>
        {list.length ? (
          <ul className="todo-list">
            {list.map((t) => (
              <TodoItem key={t.id} todo={t} />
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<ListTodo size={20} />}
            title={todos.length ? "Nothing here" : "No tasks yet"}
            text={todos.length ? "No tasks match this filter." : "Add a task above. Give it a date and a priority so the important ones rise to the top."}
          />
        )}
      </Card>
    </div>
  );
}
