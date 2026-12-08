import { useState, type FormEvent } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Save, Trash2 } from "lucide-react";
import { Card, ConfirmDialog, NumberField } from "../components/ui";
import { fmtShort, isDateKey } from "../lib/dates";
import { uid, type BodyLog } from "../lib/defaults";
import { saveBodyLog } from "../lib/actions";
import { useStore } from "../lib/store";

type Num = number | "";
const toVal = (v: Num) => (v === "" ? null : v);

const SERIES = [
  { key: "pullups", name: "Pull-ups", color: "#f97316" },
  { key: "dips", name: "Dips", color: "#a78bfa" },
  { key: "pushups", name: "Push-ups", color: "#60a5fa" },
] as const;

export default function Body() {
  const { data, update, today } = useStore();
  const [date, setDate] = useState(today);
  const [weight, setWeight] = useState<Num>("");
  const [pullups, setPullups] = useState<Num>("");
  const [dips, setDips] = useState<Num>("");
  const [pushups, setPushups] = useState<Num>("");
  const [flash, setFlash] = useState("");
  const [toDelete, setToDelete] = useState<BodyLog | null>(null);

  const any = [weight, pullups, dips, pushups].some((v) => v !== "");
  const negative = [weight, pullups, dips, pushups].some((v) => v !== "" && v < 0);
  const dateOk = isDateKey(date) && date <= today;
  const valid = any && !negative && dateOk;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    const existing = data.bodyLogs.find((l) => l.date === date);
    update((d) =>
      saveBodyLog(d, {
        id: existing?.id ?? uid(),
        date,
        weight: toVal(weight),
        pullups: toVal(pullups),
        dips: toVal(dips),
        pushups: toVal(pushups),
      }),
    );
    setWeight("");
    setPullups("");
    setDips("");
    setPushups("");
    setFlash(existing ? `Updated entry for ${fmtShort(date)}. Body goals synced.` : "Saved. Body goals synced.");
  };

  const logs = [...data.bodyLogs].sort((a, b) => a.date.localeCompare(b.date));
  const chart = logs.map((l) => ({ label: fmtShort(l.date), pullups: l.pullups, dips: l.dips, pushups: l.pushups }));
  const hasStrength = logs.some((l) => l.pullups != null || l.dips != null || l.pushups != null);

  return (
    <div className="stack">
      <div className="grid-main body-grid">
        <Card title="Log a measurement">
          <form className="form" onSubmit={submit}>
            <label className="field">
              <span>Date</span>
              <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            </label>
            <div className="form-2">
              <NumberField id="weight" label="Weight (kg)" value={weight} onChange={setWeight} step={0.1} min={0} />
              <NumberField id="pullups" label="Max pull-ups" value={pullups} onChange={setPullups} min={0} />
              <NumberField id="dips" label="Max dips" value={dips} onChange={setDips} min={0} />
              <NumberField id="pushups" label="Max push-ups" value={pushups} onChange={setPushups} min={0} />
            </div>
            {!dateOk && <span className="error small">Pick a valid date that isn't in the future.</span>}
            {negative && <span className="error small">Values can't be negative.</span>}
            <button className="btn btn-primary" type="submit" disabled={!valid}>
              <Save size={16} /> Save entry
            </button>
            <p className="muted small" role="status">
              {flash || "Max reps keep your best value in Goals; weight uses the latest entry."}
            </p>
          </form>
        </Card>

        <Card title="Strength over time">
          {hasStrength ? (
            <div className="chart chart-tall">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
                <LineChart data={chart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#1e2330" />
                  <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: "#6b7280", fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ background: "#151924", border: "1px solid #262b38", borderRadius: 10, color: "#e5e7eb" }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: "#9ca3af" }} />
                  {SERIES.map((s) => (
                    <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2} dot={{ r: 3 }} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <p className="muted chart-empty">Log your max reps to see the trend.</p>
          )}
        </Card>
      </div>

      <Card title="History">
        {logs.length ? (
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th className="left">Date</th>
                  <th>Weight</th>
                  <th>Pull-ups</th>
                  <th>Dips</th>
                  <th>Push-ups</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {[...logs].reverse().map((l) => (
                  <tr key={l.id}>
                    <td className="left">{fmtShort(l.date)}</td>
                    <td className="num">{l.weight ?? "—"}{l.weight != null && " kg"}</td>
                    <td className="num">{l.pullups ?? "—"}</td>
                    <td className="num">{l.dips ?? "—"}</td>
                    <td className="num">{l.pushups ?? "—"}</td>
                    <td>
                      <button className="icon-btn" aria-label={`Delete entry for ${fmtShort(l.date)}`} onClick={() => setToDelete(l)}>
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No entries yet.</p>
        )}
      </Card>

      {toDelete && (
        <ConfirmDialog
          title="Delete entry?"
          message={`Remove the measurement from ${fmtShort(toDelete.date)}? Goal values stay as they are.`}
          confirmLabel="Delete"
          danger
          onCancel={() => setToDelete(null)}
          onConfirm={() => {
            update((d) => ({ ...d, bodyLogs: d.bodyLogs.filter((x) => x.id !== toDelete.id) }));
            setToDelete(null);
          }}
        />
      )}
    </div>
  );
}
