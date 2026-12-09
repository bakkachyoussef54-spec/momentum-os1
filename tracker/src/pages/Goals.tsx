import { useState, type ChangeEvent } from "react";
import { Check, Minus, Pencil, Plus, Target, Trash2 } from "lucide-react";
import { Card, ConfirmDialog, EmptyState, Modal, ProgressBar } from "../components/ui";
import { useNotify } from "../components/Celebrate";
import { MONTHS, uid, type Goal } from "../lib/defaults";
import { goalProgress, monthFor, planDay } from "../lib/stats";
import { addCategory, deleteGoal, setGoalValue, upsertGoal } from "../lib/actions";
import { allCategories, areaForCategory, categoryColor, CUSTOM, goalCategory } from "../lib/categories";
import { useStore } from "../lib/store";

const round = (n: number) => Math.round(n * 100) / 100;
const stepFor = (g: Goal) => (g.unit === "kg" ? 0.5 : 1);
const ALL = "__all";

export default function Goals({ openNew }: { openNew?: boolean }) {
  const { data, update, today } = useStore();
  const notify = useNotify();
  const [editing, setEditing] = useState<Goal | "new" | null>(openNew ? "new" : null);
  const [deleting, setDeleting] = useState<Goal | null>(null);
  const [filter, setFilter] = useState<string>(ALL);
  const currentMonth = monthFor(planDay(today)).n;
  const close = () => {
    setEditing(null);
    if (window.location.hash.endsWith("/new")) history.replaceState(null, "", "#/goals");
  };

  // Categories in dropdown order, followed by any stray names found on goals.
  const ordered = allCategories(data);
  for (const g of data.goals) if (!ordered.includes(goalCategory(g))) ordered.push(goalCategory(g));
  const counts = new Map<string, number>();
  for (const g of data.goals) counts.set(goalCategory(g), (counts.get(goalCategory(g)) ?? 0) + 1);
  const used = ordered.filter((c) => counts.has(c));
  const active = filter === ALL || counts.has(filter) ? filter : ALL;
  const shown = active === ALL ? used : [active];

  return (
    <div className="goals-layout">
      <div className="stack">
        <div className="row between">
          <p className="muted">Update values as you go. Progress is measured from start to target.</p>
          <button className="btn btn-primary" onClick={() => setEditing("new")}>
            <Plus size={16} /> New goal
          </button>
        </div>

        {data.goals.length > 0 && (
          <div className="filter-bar" role="tablist" aria-label="Filter goals by category">
            <button role="tab" aria-selected={active === ALL} className={`filter-chip ${active === ALL ? "on" : ""}`} onClick={() => setFilter(ALL)}>
              All <span className="num">{data.goals.length}</span>
            </button>
            {used.map((c) => (
              <button
                key={c}
                role="tab"
                aria-selected={active === c}
                className={`filter-chip ${active === c ? "on" : ""}`}
                style={{ ["--cat" as string]: categoryColor(c) }}
                onClick={() => setFilter(c)}
              >
                <span className="swatch" style={{ background: categoryColor(c) }} />
                {c} <span className="num">{counts.get(c)}</span>
              </button>
            ))}
          </div>
        )}

        {shown.map((cat) => {
          const goals = data.goals.filter((g) => goalCategory(g) === cat);
          if (!goals.length) return null;
          const color = categoryColor(cat);
          const avg = goals.reduce((s, g) => s + goalProgress(g.start, g.current, g.target), 0) / goals.length;
          return (
            <Card
              key={cat}
              title={<span className="area-title"><span className="swatch" style={{ background: color }} />{cat}</span>}
              subtitle={`${goals.length} goal${goals.length === 1 ? "" : "s"} · ${Math.round(avg * 100)}% average progress`}
            >
              <div className="goal-list">
                {goals.map((g) => (
                  <GoalRow
                    key={g.id}
                    goal={g}
                    color={color}
                    onEdit={() => setEditing(g)}
                    onDelete={() => setDeleting(g)}
                    onSet={(v) => update((d) => setGoalValue(d, g.id, v))}
                  />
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
              text="Goals give your habits a finish line. Add one with a category, a current value and a target."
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
            const isNew = editing === "new";
            update((d) => upsertGoal(d, g));
            close();
            notify(isNew ? "Goal added" : "Goal updated", g.name);
          }}
          onDelete={(id) => {
            const name = editing !== "new" ? editing.name : "";
            update((d) => deleteGoal(d, id));
            close();
            notify("Goal deleted", name);
          }}
        />
      )}
      {deleting && (
        <DeleteGoalDialog
          goal={deleting}
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            update((d) => deleteGoal(d, deleting.id));
            notify("Goal deleted", deleting.name);
            setDeleting(null);
          }}
        />
      )}
    </div>
  );
}

function GoalRow({ goal: g, color, onEdit, onDelete, onSet }: { goal: Goal; color: string; onEdit: () => void; onDelete: () => void; onSet: (v: number) => void }) {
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
            {g.current} / {g.target} {g.unit} · {Math.round(p * 100)}%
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
        <button className="icon-btn danger-hover" aria-label={`Delete ${g.name}`} onClick={onDelete}>
          <Trash2 size={15} />
        </button>
      </div>
    </div>
  );
}

export function DeleteGoalDialog({ goal, onCancel, onConfirm }: { goal: Goal; onCancel: () => void; onConfirm: () => void }) {
  return (
    <ConfirmDialog title="Delete goal?" message={`"${goal.name}" will be removed. This can't be undone.`} confirmLabel="Delete goal" danger onCancel={onCancel} onConfirm={onConfirm} />
  );
}

/** Add/edit a goal. Reads the category list from the store so it works anywhere (Goals, Settings). */
export function GoalModal({ goal, onClose, onSave, onDelete }: { goal: Goal | null; onClose: () => void; onSave: (g: Goal) => void; onDelete: (id: string) => void }) {
  const { data, update } = useStore();
  const categories = allCategories(data);
  const initialCat = goal ? goalCategory(goal) : "None";
  if (!categories.includes(initialCat)) categories.splice(categories.length - 1, 0, initialCat);

  const [f, setF] = useState({
    name: goal?.name ?? "",
    category: initialCat,
    newCategory: "",
    start: String(goal?.start ?? 0),
    current: String(goal?.current ?? 0),
    target: String(goal?.target ?? ""),
    unit: goal?.unit ?? "",
  });
  const [confirm, setConfirm] = useState(false);
  const nums = [f.start, f.current, f.target].map((v) => (v.trim() === "" ? NaN : Number(v)));
  const isCustom = f.category === CUSTOM;
  const customName = f.newCategory.trim();
  const customClash = isCustom && customName.toLowerCase() === CUSTOM.toLowerCase();
  const valid = f.name.trim() !== "" && nums.every(Number.isFinite) && nums[2] !== nums[0] && (!isCustom || (customName !== "" && !customClash));

  const save = () => {
    if (!valid) return;
    // Reuse an existing category if the typed name matches one (case-insensitive).
    const category = isCustom ? (categories.find((c) => c.toLowerCase() === customName.toLowerCase()) ?? customName) : f.category;
    if (isCustom) update((d) => addCategory(d, category));
    onSave({
      ...goal,
      id: goal?.id ?? uid(),
      name: f.name.trim(),
      category,
      area: areaForCategory(category, goal?.area ?? "skill"),
      start: nums[0],
      current: nums[1],
      target: nums[2],
      unit: f.unit.trim(),
    });
  };
  const set = (k: keyof typeof f) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setF({ ...f, [k]: e.target.value });

  if (confirm && goal) return <DeleteGoalDialog goal={goal} onCancel={() => setConfirm(false)} onConfirm={() => onDelete(goal.id)} />;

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
          <button className="btn btn-primary" disabled={!valid} onClick={save}>{goal ? "Save changes" : "Add goal"}</button>
        </>
      }
    >
      <form className="form" onSubmit={(e) => { e.preventDefault(); save(); }}>
        <label className="field">
          <span>Title</span>
          <input value={f.name} onChange={set("name")} placeholder="e.g. Muscle-ups" maxLength={80} />
        </label>
        <div className="form-2">
          <label className="field">
            <span>Category</span>
            <select value={f.category} onChange={set("category")}>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              <option value={CUSTOM}>Custom…</option>
            </select>
          </label>
          <label className="field">
            <span>Unit <small className="muted">(optional)</small></span>
            <input value={f.unit} onChange={set("unit")} placeholder="reps, kg, $…" maxLength={20} />
          </label>
        </div>
        {isCustom && (
          <label className="field">
            <span>New category name</span>
            <input value={f.newCategory} onChange={set("newCategory")} placeholder="e.g. Reading" maxLength={24} autoFocus />
            {customClash && <span className="error small">Pick a different name.</span>}
          </label>
        )}
        <div className="form-3">
          <label className="field"><span>Current value</span><input type="number" step="any" value={f.current} onChange={set("current")} /></label>
          <label className="field"><span>Target</span><input type="number" step="any" value={f.target} onChange={set("target")} /></label>
          <label className="field"><span>Start value</span><input type="number" step="any" value={f.start} onChange={set("start")} /></label>
        </div>
        {nums[2] === nums[0] && <span className="error small">Target must differ from the start value.</span>}
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
