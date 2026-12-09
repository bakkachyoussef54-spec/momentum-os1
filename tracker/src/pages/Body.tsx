import { useRef, useState, type FormEvent } from "react";
import { CartesianGrid, Legend, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { History, LineChart as LineChartIcon, Plus, Save, Trash2 } from "lucide-react";
import { Card, ConfirmDialog, EmptyState, NumberField } from "../components/ui";
import { useTheme } from "../lib/theme";
import { fmtShort, isDateKey } from "../lib/dates";
import { BODY_GOAL, uid, type BodyLog } from "../lib/defaults";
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
  const weightRef = useRef<HTMLInputElement>(null);
  const { chart: c } = useTheme();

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
  const trend = logs
    .filter((l) => l.weight != null || l.pullups != null)
    .map((l) => ({ label: fmtShort(l.date), weight: l.weight, pullups: l.pullups }));
  const weightGoal = data.goals.find((g) => g.id === BODY_GOAL.weight);
  const startLogging = () => {
    weightRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    weightRef.current?.focus({ preventScroll: true });
  };
  const cell = (v: number | null, unit = "") =>
    v == null ? <span className="not-logged">Not logged</span> : <>{v}{unit}</>;

  return (
    <div className="stack">
      <div className="grid-main body-grid">
        <Card title="Log a measurement" subtitle="One entry per date; saving again updates it">
          <form className="form" onSubmit={submit}>
            <label className="field">
              <span>Date</span>
              <input type="date" value={date} max={today} onChange={(e) => setDate(e.target.value)} />
            </label>
            <div className="form-2">
              <NumberField id="weight" label="Weight (kg)" value={weight} onChange={setWeight} step={0.1} min={0} inputRef={weightRef} />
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

        <Card title="Strength over time" subtitle="Max reps in a row">
          {hasStrength ? (
            <div className="chart chart-tall">
              <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
                <LineChart data={chart} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={c.grid} />
                  <XAxis dataKey="label" tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis allowDecimals={false} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, color: c.tooltipText }}
                    labelStyle={{ color: c.tooltipText, fontWeight: 600 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 12, color: c.axis }} />
                  {SERIES.map((s) => (
                    <Line key={s.key} type="monotone" dataKey={s.key} name={s.name} stroke={s.color} strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls />
                  ))}
                </LineChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={<LineChartIcon size={20} />}
              title="No strength data yet"
              text="Test your max pull-ups, dips and push-ups, then log them to see your trend over 90 days."
              action={<button className="btn btn-primary" onClick={startLogging}><Plus size={16} /> Log your first test</button>}
            />
          )}
        </Card>
      </div>

      <Card title="Weight & pull-ups" subtitle="Weight on the left axis (kg), max pull-ups on the right">
        {trend.length ? (
          <div className="chart chart-tall">
            <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
              <LineChart data={trend} margin={{ top: 8, right: 0, left: -12, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke={c.grid} />
                <XAxis dataKey="label" tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis
                  yAxisId="kg"
                  domain={([min, max]: readonly number[]) => [
                    Math.floor(Math.min(min, weightGoal?.target ?? min) - 1),
                    Math.ceil(Math.max(max, weightGoal?.target ?? max) + 0.5),
                  ]}
                  allowDecimals={false}
                  tick={{ fill: c.axis, fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  unit=" kg"
                  width={64}
                />
                <YAxis yAxisId="reps" orientation="right" allowDecimals={false} domain={[0, "dataMax + 2"]} tick={{ fill: c.axis, fontSize: 11 }} tickLine={false} axisLine={false} width={36} />
                <Tooltip
                  contentStyle={{ background: c.tooltipBg, border: `1px solid ${c.tooltipBorder}`, borderRadius: 12, color: c.tooltipText }}
                  labelStyle={{ color: c.tooltipText, fontWeight: 600 }}
                  formatter={(v, name) => [name === "Weight" ? `${v} kg` : `${v} reps`, name]}
                />
                <Legend wrapperStyle={{ fontSize: 12, color: c.axis }} />
                {weightGoal && (
                  <ReferenceLine yAxisId="kg" y={weightGoal.target} stroke="#22c55e" strokeDasharray="4 4" strokeOpacity={0.7} />
                )}
                <Line yAxisId="kg" type="monotone" dataKey="weight" name="Weight" stroke="#34d399" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls />
                <Line yAxisId="reps" type="monotone" dataKey="pullups" name="Pull-ups" stroke="#f97316" strokeWidth={2.5} dot={{ r: 3 }} activeDot={{ r: 5 }} connectNulls />
              </LineChart>
            </ResponsiveContainer>
            {weightGoal && <p className="chart-note">Dashed line = weight target ({weightGoal.target} kg)</p>}
          </div>
        ) : (
          <EmptyState
            icon={<LineChartIcon size={20} />}
            title="No weight or pull-up data yet"
            text="Log your weight and max pull-ups to see both trends side by side."
            action={<button className="btn btn-primary" onClick={startLogging}><Plus size={16} /> Log a measurement</button>}
          />
        )}
      </Card>

      <Card title="History" subtitle={`${logs.length} entr${logs.length === 1 ? "y" : "ies"}`}>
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
                    <td className="num">{cell(l.weight, " kg")}</td>
                    <td className="num">{cell(l.pullups)}</td>
                    <td className="num">{cell(l.dips)}</td>
                    <td className="num">{cell(l.pushups)}</td>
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
          <EmptyState
            icon={<History size={20} />}
            title="No measurements yet"
            text="Your weight and max-rep tests will be listed here, newest first."
            action={<button className="btn" onClick={startLogging}>Log a measurement</button>}
          />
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
