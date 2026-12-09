import { useState, type ChangeEvent } from "react";
import { Check, Minus, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Card, ConfirmDialog, EmptyState, Modal, ProgressBar } from "../components/ui";
import { AREAS, AREA_IDS, MONTHS, uid, type AreaId, type Goal } from "../lib/defaults";
import { goalProgress, monthFor, planDay } from "../lib/stats";
import { setGoalValue } from "../lib/actions";
import { useStore } from "../lib/store";

const round = (n: number) => Math.round(n * 100) / 100;
const stepFor = (g: Goal) => (g.unit === "kg" ? 0.5 : 1);

export default function Goals({ openNew }: { openNew?: boolean }) {
  const { data, update, today } = useStore();
  const [editing, setEditing] = useState<Goal | "new" | null>(openNew ? "new" : null);
  const currentMonth = monthFor(planDay(today)).n;
  const close = () => {
    setEditing(null);
    if (window.location.hash.endsWith("/new")) history.replaceState(null, "", "#/goals");
  };

  return (
    <div className="goals-layout">
      <div className="stack">
        <div className="row between">
          <p className="muted">Update values as you go. Progress is measured from start to target.</p>
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> New goal
          </button>
        </div>
        {AREA_IDS.map((area) => {
          const goals = data.goals.filter((g) => g.area === area);
          if (!goals.length) return null;
          const color = AREAS[area].color;
          return (
            <Card
              key={area}
              title={<span className="area-title"><span className="swatch" style={{ background: color }} />{AREAS[area].name}</span>}
              subtitle={`${goals.length} goal${goals.length === 1 ? "" : "s"} · ${Math.round((goals.reduce((s, g) => s + goalProgress(g.start, g.current, g.target), 0) / goals.length) * 100)}% average progress`}
            >
              <div className="goal-list">
                {goals.map((g) => (
                  <GoalRow key={g.id} goal={g} color={color} onEdit={() => setEditing(g)} onSet={(v) => update((d) => setGoalValue(d, g.id, v))} />
                ))}
              </div>
            </Card>
          );
        })}
        {!data.goals.length && (
          <Card>
            <EmptyState
              icon={<Target size={20} />}
              title="No goals yet"
              text="Goals give your habits a finish line. Add one with a start value, a target and a unit."
              action={<button className="btn btn-primary" onClick={() => setEditing("new")}><Plus size={16} /> Create your first goal</button>}
            />
          </Card>
        )}
      </div>

      <aside className="stack">
        {MONTHS.map((m) => {
          const items = data.milestones.filter((x) => x.month === m.n);
          const done = items.filter((x) => x.done).length;
          return (
            <Card
              key={m.n}
              className={m.n === currentMonth ? "month-current" : ""}
              title={
                <span className="month-title">
                  Month {m.n}
                  {m.n === currentMonth && <span className="pill pill-accent">Now</span>}
                </span>
              }
              subtitle={`${m.theme} · days ${m.from}–${m.to}`}
              action={<span className="pill num">{done}/{items.length} done</span>}
            >
              <ProgressBar value={items.length ? done / items.length : 0} thin label={`Month ${m.n} milestones`} />
              <ul className="milestones">
                {!items.length && <li className="muted small">No milestones for this month.</li>}
                {items.map((x) => (
                  <li key={x.id}>
                    <button
                      className={`milestone ${x.done ? "done" : ""}`}
                      role="checkbox"
                      aria-checked={x.done}
                      onClick={() => update((d) => ({ ...d, milestones: d.milestones.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)) }))}
                    >
                      <span className="checkbox small-box" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
                      <span>{x.text}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          );
        })}
      </aside>

      {editing && (
        <GoalModal
          goal={editing === "new" ? null : editing}
          onClose={close}
          onSave={(g) => {
            update((d) => ({ ...d, goals: d.goals.some((x) => x.id === g.id) ? d.goals.map((x) => (x.id === g.id ? g : x)) : [...d.goals, g] }));
            close();
          }}
          onDelete={(id) => {
            update((d) => ({ ...d, goals: d.goals.filter((x) => x.id !== id) }));
            close();
          }}
        />
      )}
    </div>
  );
}

function GoalRow({ goal: g, color, onEdit, onSet }: { goal: Goal; color: string; onEdit: () => void; onSet: (v: number) => void }) {
  const [draft, setDraft] = useState<string | null>(null);
  const p = goalProgress(g.start, g.current, g.target);
  const step = stepFor(g);
  const commit = () => {
    if (draft != null && draft.trim() !== "" && Number.isFinite(Number(draft))) onSet(round(Number(draft)));
    setDraft(null);
  };
  return (
    <div className="goal-row">
      <div className="goal-info">
        <div className="glance-top">
          <span className="goal-name">{g.name}</span>
          <span className="muted small num">
            {g.start !== 0 && <>{g.start} → </>}
            {g.target} {g.unit} · {Math.round(p * 100)}%
          </span>
        </div>
        <ProgressBar value={p} color={color} label={g.name} />
      </div>
      <div className="goal-controls">
        <button className="icon-btn bordered" aria-label={`Decrease ${g.name}`} onClick={() => onSet(round(g.current - step))}>
          <Minus size={15} />
        </button>
        <input
          className="goal-input num"
          type="number"
          step={step}
          aria-label={`${g.name} current value`}
          value={draft ?? g.current}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === "Enter" && (e.target as HTMLInputElement).blur()}
        />
        <button className="icon-btn bordered" aria-label={`Increase ${g.name}`} onClick={() => onSet(round(g.current + step))}>
          <Plus size={15} />
        </button>
        <button className="icon-btn" aria-label={`Edit ${g.name}`} onClick={onEdit}>
          <Pencil size={15} />
        </button>
      </div>
    </div>
  );
}

export function GoalModal({ goal, onClose, onSave, onDelete }: { goal: Goal | null; onClose: () => void; onSave: (g: Goal) => void; onDelete: (id: string) => void }) {
  const [f, setF] = useState({
    name: goal?.name ?? "",
    area: goal?.area ?? ("din" as AreaId),
    start: String(goal?.start ?? 0),
    current: String(goal?.current ?? 0),
    target: String(goal?.target ?? ""),
    unit: goal?.unit ?? "",
  });
  const [confirm, setConfirm] = useState(false);
  const nums = [f.start, f.current, f.target].map((v) => (v.trim() === "" ? NaN : Number(v)));
  const valid = f.name.trim() !== "" && nums.every(Number.isFinite) && nums[2] !== nums[0];
  const save = () =>
    valid &&
    onSave({ id: goal?.id ?? uid(), name: f.name.trim(), area: f.area, start: nums[0], current: nums[1], target: nums[2], unit: f.unit.trim() });
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  if (confirm && goal)
    return (
      <ConfirmDialog
        title="Delete goal?"
        message={`"${goal.name}" will be removed.`}
        confirmLabel="Delete"
        danger
        onCancel={() => setConfirm(false)}
        onConfirm={() => onDelete(goal.id)}
      />
    );

  return (
    <Modal
      title={goal ? "Edit goal" : "New goal"}
      onClose={onClose}
      footer={
        <>
          {goal && (
            <button className="btn btn-ghost-danger push-left" onClick={() => setConfirm(true)}>
              <Trash2 size={15} /> Delete
            </button>
          )}
          <button className="btn" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={!valid} onClick={save}>Save</button>
        </>
      }
    >
      <form className="form" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>Name</span>
          <input value={f.name} onChange={set("name")} placeholder="e.g. Muscle-ups" maxLength={80} />
        </label>
        <div className="form-2">
          <label className="field">
            <span>Area</span>
            <select value={f.area} onChange={set("area")}>
              {AREA_IDS.map((a) => <option key={a} value={a}>{AREAS[a].name}</option>)}
            </select>
          </label>
          <label className="field">
            <span>Unit</span>
            <input value={f.unit} onChange={set("unit")} placeholder="reps, kg, $…" maxLength={20} />
          </label>
        </div>
        <div className="form-3">
          <label className="field"><span>Start</span><input type="number" step="any" value={f.start} onChange={set("start")} /></label>
          <label className="field"><span>Current</span><input type="number" step="any" value={f.current} onChange={set("current")} /></label>
          <label className="field"><span>Target</span><input type="number" step="any" value={f.target} onChange={set("target")} /></label>
        </div>
        {nums[2] === nums[0] && <span className="error small">Target must differ from start.</span>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
