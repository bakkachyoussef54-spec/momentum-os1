import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Download, FileSpreadsheet, MonitorSmartphone, Pencil, Plus, Rocket, RotateCcw, Save, Sparkles } from "lucide-react";
import { AreaTag, Card, ConfirmDialog, Modal } from "./ui";
import { useNotify } from "./Celebrate";
import { replayTour } from "./Onboarding";
import { HabitModal } from "../pages/Habits";
import { GoalModal } from "../pages/Goals";
import { type Goal, type Habit } from "../lib/defaults";
import { deleteGoal, deleteHabit, moveHabit, resetPlan, setStartDate, upsertGoal, upsertHabit } from "../lib/actions";
import { fmt, isDateKey } from "../lib/dates";
import { allCsv, CSV_SECTIONS, downloadText, sectionCsv } from "../lib/csv";
import { goalProgress, planDay } from "../lib/stats";
import { allCategories, categoryColor, goalCategory } from "../lib/categories";
import { usePwaInstall } from "../lib/pwa";
import { useStore } from "../lib/store";

const DAY_LETTERS = ["S", "M", "T", "W", "T", "F", "S"];
const daysLabel = (days: number[]) =>
  days.length === 7 ? "Every day" : [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d)).map((d) => DAY_LETTERS[d]).join(" ");

export function HabitManager() {
  const { data, update } = useStore();
  const [editing, setEditing] = useState<Habit | "new" | null>(null);
  const [moved, setMoved] = useState<string | null>(null);
  const move = (id: string, delta: number) => {
    update((d) => moveHabit(d, id, delta));
    setMoved(id);
  };

  return (
    <Card
      title="Habits"
      subtitle="Edit, reorder or add habits. Order is used on the Dashboard and Habits pages."
      action={<button className="btn btn-sm" onClick={() => setEditing("new")}><Plus size={15} /> Add</button>}
    >
      {data.habits.length ? (
        <ol className="manage-list">
          {data.habits.map((h, i) => (
            <li key={h.id} className={`manage-row ${moved === h.id ? "moved" : ""}`} onAnimationEnd={() => setMoved(null)}>
              <span className="manage-index num">{i + 1}</span>
              <div className="manage-main">
                <span className="manage-name">{h.name}</span>
                <span className="manage-meta">
                  <AreaTag area={h.area} />
                  <span className="muted small">{daysLabel(h.days)}</span>
                </span>
              </div>
              <div className="manage-actions">
                <button className="icon-btn" aria-label={`Move ${h.name} up`} disabled={i === 0} onClick={() => move(h.id, -1)}>
                  <ArrowUp size={15} />
                </button>
                <button className="icon-btn" aria-label={`Move ${h.name} down`} disabled={i === data.habits.length - 1} onClick={() => move(h.id, 1)}>
                  <ArrowDown size={15} />
                </button>
                <button className="icon-btn" aria-label={`Edit ${h.name}`} onClick={() => setEditing(h)}>
                  <Pencil size={15} />
                </button>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="muted small">No habits yet. Add one to start tracking.</p>
      )}
      {editing && (
        <HabitModal
          habit={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(h) => {
            update((d) => upsertHabit(d, h));
            setEditing(null);
          }}
          onDelete={(id) => {
            update((d) => deleteHabit(d, id));
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}

export function GoalManager() {
  const { data, update } = useStore();
  const [editing, setEditing] = useState<Goal | "new" | null>(null);
  const order = allCategories(data);
  const rank = (g: Goal) => { const i = order.indexOf(goalCategory(g)); return i < 0 ? order.length : i; };
  const goals = [...data.goals].sort((a, b) => rank(a) - rank(b));

  return (
    <Card
      title="Goals"
      subtitle="Change a goal's title, category, current value or target."
      action={<button className="btn btn-sm" onClick={() => setEditing("new")}><Plus size={15} /> Add</button>}
    >
      {goals.length ? (
        <ul className="manage-list">
          {goals.map((g) => (
            <li key={g.id} className="manage-row">
              <span className="swatch manage-swatch" style={{ background: categoryColor(goalCategory(g)) }} title={goalCategory(g)} />
              <div className="manage-main">
                <span className="manage-name">{g.name}</span>
                <span className="muted small num">
                  {goalCategory(g)} · {g.current} / {g.target} {g.unit} · {Math.round(goalProgress(g.start, g.current, g.target) * 100)}%
                </span>
              </div>
              <div className="manage-actions">
                <button className="icon-btn" aria-label={`Edit goal ${g.name}`} onClick={() => setEditing(g)}>
                  <Pencil size={15} />
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="muted small">No goals yet.</p>
      )}
      {editing && (
        <GoalModal
          goal={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSave={(g) => {
            update((d) => upsertGoal(d, g));
            setEditing(null);
          }}
          onDelete={(id) => {
            update((d) => deleteGoal(d, id));
            setEditing(null);
          }}
        />
      )}
    </Card>
  );
}

export function PlanStartCard() {
  const { data, update, today, started } = useStore();
  const notify = useNotify();
  const [date, setDate] = useState<string>(data.startDate ?? today);
  const [confirmClear, setConfirmClear] = useState(false);
  useEffect(() => setDate(data.startDate ?? today), [data.startDate, today]);

  const valid = isDateKey(date);
  const checksBefore = valid ? Object.keys(data.checks).filter((k) => k < date && data.checks[k].length > 0).length : 0;
  const dirty = valid && date !== data.startDate;

  return (
    <Card title="Plan start date" subtitle="Day 1 of your 90 days">
      <div className="settings-actions">
        <div>
          <h3>{started ? `Started ${fmt(data.startDate!, { weekday: "short", month: "long", day: "numeric", year: "numeric" })}` : "Not started yet"}</h3>
          <p className="muted small">
            {started
              ? `Today is Day ${planDay(today)} of 90. Changing the start date never deletes check-ins; days before it just stop counting.`
              : "You're on Day 1 until you press Start or check in your first habit. You can also pick a date."}
          </p>
        </div>
        {!started && (
          <button className="btn btn-primary" onClick={() => { update((d) => setStartDate(d, today)); notify("Your 90 days have started", "Day 1 is today. Make it count."); }}>
            <Rocket size={16} /> Start today
          </button>
        )}
      </div>
      <form
        className="start-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!dirty) return;
          update((d) => setStartDate(d, date));
          notify("Start date updated", `Day 1 is now ${fmt(date, { month: "long", day: "numeric" })}.`);
        }}
      >
        <label className="field">
          <span>Start date</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <button className="btn" type="submit" disabled={!dirty}>
          <Save size={16} /> Save date
        </button>
        {started && (
          <button className="btn btn-ghost" type="button" onClick={() => setConfirmClear(true)}>
            Un-start
          </button>
        )}
      </form>
      {dirty && checksBefore > 0 && (
        <p className="warn small">
          {checksBefore} day{checksBefore === 1 ? "" : "s"} of check-ins are before this date. They're kept, but won't count toward your 90 days.
        </p>
      )}
      {confirmClear && (
        <ConfirmDialog
          title="Mark the plan as not started?"
          message="Your check-ins and other data are kept. The header goes back to Day 1 until you press Start or check in again."
          confirmLabel="Un-start"
          onCancel={() => setConfirmClear(false)}
          onConfirm={() => {
            update((d) => setStartDate(d, null));
            setConfirmClear(false);
            notify("Plan reset to not started");
          }}
        />
      )}
    </Card>
  );
}

const RESET_WORD = "RESET";

/** Type-to-confirm reset. Clears check-ins, reviews and body logs; keeps the to-do list. */
export function ResetDialog({ onCancel, onDone }: { onCancel: () => void; onDone: () => void }) {
  const { update } = useStore();
  const [text, setText] = useState("");
  const ok = text.trim() === RESET_WORD;
  const confirm = () => {
    if (!ok) return;
    update((d) => resetPlan(d));
    onDone();
  };
  return (
    <Modal
      title="Reset to the default plan?"
      onClose={onCancel}
      footer={
        <>
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className="btn btn-danger" disabled={!ok} onClick={confirm}>
            <RotateCcw size={15} /> Reset everything
          </button>
        </>
      }
    >
      <form className="form" onSubmit={(e) => { e.preventDefault(); confirm(); }}>
        <div className="reset-warning">
          <p>This permanently deletes:</p>
          <ul>
            <li>All habit check-ins and streaks</li>
            <li>All weekly reviews</li>
            <li>All body logs</li>
          </ul>
          <p>Habits, goals and milestones go back to the defaults and the plan returns to <strong>Day 1</strong> (not started). Your to-do list is kept.</p>
        </div>
        <label className="field">
          <span>
            Type <code>{RESET_WORD}</code> to confirm
          </span>
          <input value={text} onChange={(e) => setText(e.target.value)} autoComplete="off" spellCheck={false} aria-label={`Type ${RESET_WORD} to confirm`} />
        </label>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}

export function CsvExport() {
  const { data, today } = useStore();
  const [done, setDone] = useState("");
  return (
    <Card title="Export to CSV" subtitle="Open in Excel, Numbers or Google Sheets">
      <div className="settings-actions">
        <div>
          <h3>All data</h3>
          <p className="muted small">One file with check-ins, goals, body log, weekly reviews and milestones.</p>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => {
            downloadText(allCsv(data, today), `90-day-tracker-${today}.csv`, "text/csv;charset=utf-8");
            setDone("Exported all data.");
          }}
        >
          <FileSpreadsheet size={16} /> Export all
        </button>
      </div>
      <div className="settings-actions">
        <div>
          <h3>Single table</h3>
          <p className="muted small">Download one section as its own CSV.</p>
        </div>
        <div className="chip-row">
          {CSV_SECTIONS.map((s) => (
            <button
              key={s.id}
              className="btn btn-sm"
              onClick={() => {
                downloadText(sectionCsv(data, today, s.id), `90-day-tracker-${s.id}-${today}.csv`, "text/csv;charset=utf-8");
                setDone(`Exported ${s.label.toLowerCase()}.`);
              }}
            >
              <Download size={14} /> {s.label}
            </button>
          ))}
        </div>
      </div>
      {done && <p className="success small" role="status">{done}</p>}
    </Card>
  );
}

export function AppCard() {
  const { canInstall, installed, install } = usePwaInstall();
  return (
    <Card title="App" subtitle="Install it and use it offline">
      <div className="settings-actions">
        <div>
          <h3>Install 90-Day Tracker</h3>
          <p className="muted small">
            {installed
              ? "Installed. It opens in its own window and works offline."
              : canInstall
                ? "Add it to your home screen or desktop. Works offline after the first visit."
                : "Use your browser's \"Install app\" or \"Add to Home Screen\" option. Works offline after the first visit."}
          </p>
        </div>
        <button className="btn" onClick={install} disabled={!canInstall || installed}>
          <MonitorSmartphone size={16} /> {installed ? "Installed" : "Install"}
        </button>
      </div>
      <div className="settings-actions">
        <div>
          <h3>Welcome tour</h3>
          <p className="muted small">Replay the 3-step intro to Day 1, Strong Days and the weekly review.</p>
        </div>
        <button className="btn" onClick={replayTour}>
          <Sparkles size={16} /> Replay tour
        </button>
      </div>
    </Card>
  );
}
