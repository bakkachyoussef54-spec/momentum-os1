import { useState } from "react";
import { Check, ChevronLeft, ChevronRight, ListChecks, Pencil, Plus, Trash2 } from "lucide-react";
import { AreaTag, Card, ConfirmDialog, EmptyState, Modal } from "../components/ui";
import { useToggleHabit } from "../components/Celebrate";
import { addDays, fmt, fmtShort, maxKey, minKey, range, type DateKey } from "../lib/dates";
import { AREAS, AREA_IDS, EVERY_DAY, PLAN_END, PLAN_START, uid, type AreaId, type Habit } from "../lib/defaults";
import { bestStreak, currentStreak, fmtPct, habitRate, isDone, isScheduled } from "../lib/stats";
import { deleteHabit } from "../lib/actions";
import { useStore } from "../lib/store";

const WEEKDAYS = [
  { d: 1, s: "Mon" },
  { d: 2, s: "Tue" },
  { d: 3, s: "Wed" },
  { d: 4, s: "Thu" },
  { d: 5, s: "Fri" },
  { d: 6, s: "Sat" },
  { d: 0, s: "Sun" },
];

export default function Habits({ openNew }: { openNew?: boolean }) {
  const { data, update, today } = useStore();
  const toggle = useToggleHabit();
  const latest = minKey(maxKey(today, addDays(PLAN_START, 6)), PLAN_END);
  const [end, setEnd] = useState<DateKey>(latest);
  const days = range(addDays(end, -6), end);
  const [editing, setEditing] = useState<Habit | "new" | null>(openNew ? "new" : null);
  const [popped, setPopped] = useState<string | null>(null);
  const close = () => {
    setEditing(null);
    if (window.location.hash.endsWith("/new")) history.replaceState(null, "", "#/habits");
  };

  return (
    <div className="stack">
      <Card
        title="Last 7 days"
        subtitle={`${fmtShort(days[0])} – ${fmtShort(end)} · ${data.habits.length} habit${data.habits.length === 1 ? "" : "s"}`}
        action={
          <div className="row gap">
            <div className="day-nav">
              <button className="icon-btn bordered" aria-label="Previous week" disabled={days[0] <= PLAN_START} onClick={() => setEnd(maxKey(addDays(end, -7), addDays(PLAN_START, 6)))}>
                <ChevronLeft size={18} />
              </button>
              <button className="icon-btn bordered" aria-label="Next week" disabled={end >= latest} onClick={() => setEnd(minKey(addDays(end, 7), latest))}>
                <ChevronRight size={18} />
              </button>
            </div>
            <button className="btn btn-primary" onClick={() => setEditing("new")}>
              <Plus size={16} /> Add habit
            </button>
          </div>
        }
      >
        {!data.habits.length ? (
          <EmptyState
            icon={<ListChecks size={20} />}
            title="No habits yet"
            text="Habits are the daily actions behind your goals. Add one, pick its area and the days it's scheduled."
            action={<button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Add your first habit</button>}
          />
        ) : (
        <>
        <div className="table-scroll">
          <table className="habit-grid">
            <thead>
              <tr>
                <th className="left">Habit</th>
                {days.map((k) => (
                  <th key={k} className={k === today ? "is-today" : ""}>
                    <span className="th-day">{fmt(k, { weekday: "short" })}</span>
                    <span className="th-date num">{fmt(k, { day: "numeric" })}</span>
                  </th>
                ))}
                <th title="Current streak">Streak</th>
                <th title="Best streak">Best</th>
                <th title="Completion over the last 30 days">30d</th>
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {data.habits.map((h) => {
                const color = AREAS[h.area].color;
                return (
                  <tr key={h.id}>
                    <td className="left">
                      <div className="habit-cell">
                        <span className="habit-name">{h.name}</span>
                        <AreaTag area={h.area} />
                      </div>
                    </td>
                    {days.map((k) => {
                      const sched = isScheduled(h, k);
                      const done = isDone(data, h.id, k);
                      const locked = k > today || k < PLAN_START;
                      const label = `${h.name}, ${fmt(k, { weekday: "long", month: "short", day: "numeric" })}${sched ? "" : " (rest day)"}`;
                      return (
                        <td key={k} className={k === today ? "is-today" : ""}>
                          <button
                            className={`dot-btn ${done ? "done" : ""} ${sched ? "" : "rest"} ${done && popped === h.id + k ? "pop" : ""}`}
                            style={{ ["--area" as string]: color }}
                            role="checkbox"
                            aria-checked={done}
                            aria-label={label}
                            title={sched ? undefined : "Rest day"}
                            disabled={locked}
                            onClick={() => {
                              setPopped(h.id + k);
                              toggle(h.id, k);
                            }}
                          >
                            <Check size={13} strokeWidth={3} />
                          </button>
                        </td>
                      );
                    })}
                    <td className="num">{currentStreak(data, h, today)}</td>
                    <td className="num muted">{bestStreak(data, h, today)}</td>
                    <td className="num muted">{fmtPct(habitRate(data, h, today))}</td>
                    <td>
                      <button className="icon-btn" aria-label={`Edit ${h.name}`} onClick={() => setEditing(h)}>
                        <Pencil size={15} />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="muted small grid-hint">Faded dashed circles are rest days. They never break a streak.</p>
        </>
        )}
      </Card>

      {editing && (
        <HabitModal
          habit={editing === "new" ? null : editing}
          onClose={close}
          onSave={(h) => {
            update((d) => ({
              ...d,
              habits: d.habits.some((x) => x.id === h.id) ? d.habits.map((x) => (x.id === h.id ? h : x)) : [...d.habits, h],
            }));
            close();
          }}
          onDelete={(id) => {
            update((d) => deleteHabit(d, id));
            close();
          }}
        />
      )}
    </div>
  );
}

export function HabitModal({ habit, onClose, onSave, onDelete }: { habit: Habit | null; onClose: () => void; onSave: (h: Habit) => void; onDelete: (id: string) => void }) {
  const [name, setName] = useState(habit?.name ?? "");
  const [area, setArea] = useState<AreaId>(habit?.area ?? "din");
  const [days, setDays] = useState<number[]>(habit?.days ?? EVERY_DAY);
  const [confirm, setConfirm] = useState(false);
  const valid = name.trim().length > 0 && days.length > 0;

  if (confirm && habit)
    return (
      <ConfirmDialog
        title="Delete habit?"
        message={`"${habit.name}" and all its check-ins will be removed. This can't be undone.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => onDelete(habit.id)}
      />
    );

  return (
    <Modal
      title={habit ? "Edit habit" : "New habit"}
      onClose={onClose}
      footer={
        <>
          {habit && (
            <button className="btn btn-ghost-danger push-left" onClick={() => setConfirm(true)}>
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button className="btn" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-primary"
            disabled={!valid}
            onClick={() => onSave({ id: habit?.id ?? uid(), name: name.trim(), area, days: [...days].sort((a, b) => a - b) })}
          >
            Save
          </button>
        </>
      }
    >
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) onSave({ id: habit?.id ?? uid(), name: name.trim(), area, days: [...days].sort((a, b) => a - b) });
        }}
      >
        <label className="field">
          <span>Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Read 20 pages" maxLength={80} />
        </label>
        <label className="field">
          <span>Area</span>
          <select value={area} onChange={(e) => setArea(e.target.value as AreaId)}>
            {AREA_IDS.map((a) => (
              <option key={a} value={a}>{AREAS[a].name}</option>
            ))}
          </select>
        </label>
        <fieldset className="field">
          <legend>Scheduled days</legend>
          <div className="weekday-picker">
            {WEEKDAYS.map(({ d, s }) => {
              const on = days.includes(d);
              return (
                <button
                  type="button"
                  key={d}
                  className={`wd ${on ? "on" : ""}`}
                  aria-pressed={on}
                  onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])}
                >
                  {s}
                </button>
              );
            })}
          </div>
          {!days.length && <span className="error small">Pick at least one day.</span>}
        </fieldset>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
