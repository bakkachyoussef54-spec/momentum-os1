import { useState } from "react";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { Card, ConfirmDialog, Modal, ProgressBar } from "./ui";
import { useNotify } from "./Celebrate";
import { MONTHS, type Milestone } from "../lib/defaults";
import { addMilestone, deleteMilestone, toggleMilestone, updateMilestone } from "../lib/actions";
import { useStore } from "../lib/store";

type MonthInfo = (typeof MONTHS)[number];

/** One month's milestones: toggle, add, edit and delete, all saved immediately. */
export function MilestoneCard({ month: m, current }: { month: MonthInfo; current: boolean }) {
  const { data, update } = useStore();
  const notify = useNotify();
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const [editing, setEditing] = useState<Milestone | null>(null);
  const [deleting, setDeleting] = useState<Milestone | null>(null);
  const items = data.milestones.filter((x) => x.month === m.n);
  const done = items.filter((x) => x.done).length;

  const add = () => {
    const text = draft.trim();
    if (!text) return;
    update((d) => addMilestone(d, m.n, text));
    setDraft("");
    notify("Milestone added", text);
  };

  return (
    <Card
      className={current ? "month-current" : ""}
      title={
        <span className="month-title">
          Month {m.n}
          {current && <span className="pill pill-accent">Now</span>}
        </span>
      }
      subtitle={`${m.theme} · days ${m.from}–${m.to}`}
      action={
        <div className="row gap">
          <span className="pill num" aria-live="polite">
            {done}/{items.length} done
          </span>
          <button
            className={`icon-btn bordered ${adding ? "on" : ""}`}
            aria-label={`Add milestone to Month ${m.n}`}
            aria-expanded={adding}
            title="Add milestone"
            onClick={() => setAdding((a) => !a)}
          >
            <Plus size={16} />
          </button>
        </div>
      }
    >
      <ProgressBar value={items.length ? done / items.length : 0} thin label={`Month ${m.n} milestones`} />
      <ul className="milestones">
        {!items.length && !adding && <li className="muted small">No milestones yet. Press + to add one.</li>}
        {items.map((x) => (
          <li key={x.id} className="milestone-row">
            <button
              className={`milestone ${x.done ? "done" : ""}`}
              role="checkbox"
              aria-checked={x.done}
              aria-label={x.text}
              onClick={() => update((d) => toggleMilestone(d, x.id))}
            >
              <span className="checkbox small-box" aria-hidden="true">
                <Check size={12} strokeWidth={3} />
              </span>
              <span>{x.text}</span>
            </button>
            <span className="milestone-actions">
              <button className="icon-btn" aria-label={`Edit milestone: ${x.text}`} title="Edit" onClick={() => setEditing(x)}>
                <Pencil size={14} />
              </button>
              <button className="icon-btn danger-hover" aria-label={`Delete milestone: ${x.text}`} title="Delete" onClick={() => setDeleting(x)}>
                <Trash2 size={14} />
              </button>
            </span>
          </li>
        ))}
      </ul>
      {adding && (
        <form
          className="milestone-add"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={`New Month ${m.n} milestone…`}
            aria-label={`New Month ${m.n} milestone`}
            maxLength={120}
            autoFocus
            onKeyDown={(e) => e.key === "Escape" && setAdding(false)}
          />
          <button className="btn btn-primary btn-sm" type="submit" disabled={!draft.trim()}>
            <Plus size={14} /> Add
          </button>
        </form>
      )}

      {editing && (
        <MilestoneModal
          milestone={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            update((d) => updateMilestone(d, editing.id, patch));
            setEditing(null);
            notify("Milestone updated", patch.text);
          }}
          onDelete={() => {
            setDeleting(editing);
            setEditing(null);
          }}
        />
      )}
      {deleting && (
        <ConfirmDialog
          title="Delete milestone?"
          message={`"${deleting.text}" will be removed from Month ${deleting.month}.`}
          confirmLabel="Delete milestone"
          danger
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            update((d) => deleteMilestone(d, deleting.id));
            notify("Milestone deleted", deleting.text);
            setDeleting(null);
          }}
        />
      )}
    </Card>
  );
}

function MilestoneModal({ milestone, onClose, onSave, onDelete }: {
  milestone: Milestone;
  onClose: () => void;
  onSave: (patch: { text: string; month: 1 | 2 | 3; done: boolean }) => void;
  onDelete: () => void;
}) {
  const [text, setText] = useState(milestone.text);
  const [month, setMonth] = useState<1 | 2 | 3>(milestone.month);
  const [done, setDone] = useState(milestone.done);
  const valid = text.trim().length > 0;
  const save = () => valid && onSave({ text: text.trim(), month, done });
  return (
    <Modal
      title="Edit milestone"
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
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <label className="field">
          <span>Milestone</span>
          <input value={text} onChange={(e) => setText(e.target.value)} maxLength={120} />
        </label>
        <div className="form-2">
          <label className="field">
            <span>Month</span>
            <select value={month} onChange={(e) => setMonth(Number(e.target.value) as 1 | 2 | 3)}>
              {MONTHS.map((x) => (
                <option key={x.n} value={x.n}>
                  Month {x.n}: {x.theme}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select value={done ? "done" : "open"} onChange={(e) => setDone(e.target.value === "done")}>
              <option value="open">Not done</option>
              <option value="done">Done</option>
            </select>
          </label>
        </div>
        <button type="submit" hidden />
      </form>
    </Modal>
  );
}
