import { useState } from "react";
import { ArrowDown, ArrowUp, Download, FileSpreadsheet, MonitorSmartphone, Pencil, Plus, Sparkles } from "lucide-react";
import { AreaTag, Card } from "./ui";
import { replayTour } from "./Onboarding";
import { HabitModal } from "../pages/Habits";
import { GoalModal } from "../pages/Goals";
import { AREAS, AREA_IDS, type Goal, type Habit } from "../lib/defaults";
import { deleteGoal, deleteHabit, moveHabit, upsertGoal, upsertHabit } from "../lib/actions";
import { allCsv, CSV_SECTIONS, downloadText, sectionCsv } from "../lib/csv";
import { goalProgress } from "../lib/stats";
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
  const goals = AREA_IDS.flatMap((a) => data.goals.filter((g) => g.area === a));

  return (
    <Card
      title="Goals"
      subtitle="Change a goal's name, area, start, target or unit."
      action={<button className="btn btn-sm" onClick={() => setEditing("new")}><Plus size={15} /> Add</button>}
    >
      {goals.length ? (
        <ul className="manage-list">
          {goals.map((g) => (
            <li key={g.id} className="manage-row">
              <span className="swatch manage-swatch" style={{ background: AREAS[g.area].color }} />
              <div className="manage-main">
                <span className="manage-name">{g.name}</span>
                <span className="muted small num">
                  {g.current} / {g.target} {g.unit} · {Math.round(goalProgress(g.start, g.current, g.target) * 100)}%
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
