import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, Check, ChevronLeft, ChevronRight, Flame, ShieldCheck, Trophy } from "lucide-react";
import { AreaTag, Card, ProgressBar, Ring, StatCard } from "../components/ui";
import { addDays, fmtLong, fmtShort, maxKey, minKey, range, weekStart, type DateKey } from "../lib/dates";
import { AREAS, AREA_IDS, HABIT, PLAN_DAYS, PLAN_END, PLAN_START } from "../lib/defaults";
import {
  avgCompletion,
  countDone,
  currentStreak,
  dayStats,
  fmtPct,
  goalProgress,
  isDone,
  isScheduled,
  outreachTarget,
  strongShare,
} from "../lib/stats";
import { toggleCheck } from "../lib/actions";
import { useStore } from "../lib/store";

export default function Dashboard() {
  const { data, update, today } = useStore();
  const lastEditable = minKey(maxKey(today, PLAN_START), PLAN_END);
  const [picked, setPicked] = useState<DateKey | null>(null);
  const date = picked && picked >= PLAN_START && picked <= lastEditable ? picked : lastEditable;
  const notStarted = today < PLAN_START;

  const todayStats = dayStats(data, today);
  const clean = data.habits.find((h) => h.id === HABIT.clean);
  const cleanStreak = clean ? currentStreak(data, clean, today) : 0;
  const avg7 = avgCompletion(data, range(addDays(today, -6), today));
  const strong = strongShare(data, today);

  return (
    <div className="stack">
      <div className="grid-4">
        <StatCard
          icon={<Check size={16} />}
          label="Today's habits"
          value={<>{todayStats.done}<span className="of">/{todayStats.total}</span></>}
          progress={todayStats.pct}
        />
        <StatCard
          icon={<ShieldCheck size={16} />}
          label="Clean streak"
          value={<>{cleanStreak}<span className="of"> day{cleanStreak === 1 ? "" : "s"}</span></>}
          sub={clean ? "No porn / scroll / cigarette" : "Clean habit was removed"}
        />
        <StatCard icon={<Activity size={16} />} label="Last 7 days" value={fmtPct(avg7)} sub="Average daily completion" progress={avg7 ?? 0} />
        <StatCard
          icon={<Trophy size={16} />}
          label="Strong days"
          value={fmtPct(strong)}
          sub={<>Days with ≥7/8 habits · goal 80%</>}
          progress={strong ?? 0}
        />
      </div>

      <div className="grid-main">
        <Card
          title={date === today ? "Today" : fmtLong(date)}
          action={
            <div className="day-nav">
              <button className="icon-btn" aria-label="Previous day" disabled={date <= PLAN_START} onClick={() => setPicked(addDays(date, -1))}>
                <ChevronLeft size={18} />
              </button>
              <span className="day-nav-label">{fmtShort(date)}</span>
              <button className="icon-btn" aria-label="Next day" disabled={date >= lastEditable} onClick={() => setPicked(addDays(date, 1))}>
                <ChevronRight size={18} />
              </button>
            </div>
          }
        >
          <Checklist date={date} disabled={notStarted} onToggle={(id) => update((d) => toggleCheck(d, id, date))} />
        </Card>

        <div className="stack">
          <DayRing date={date} />
          <ThisWeek />
        </div>
      </div>

      <div className="grid-2">
        <Card title="Daily completion · last 14 days">
          <CompletionChart />
        </Card>
        <Card title="90-day heatmap">
          <Heatmap onPick={setPicked} />
        </Card>
      </div>

      <Card title="Goals at a glance" action={<a className="link" href="#/goals">Open goals</a>}>
        <div className="goal-glance">
          {AREA_IDS.flatMap((a) => data.goals.filter((g) => g.area === a)).map((g) => (
            <div key={g.id} className="glance-row">
              <div className="glance-top">
                <span className="glance-name">
                  <span className="swatch" style={{ background: AREAS[g.area].color }} />
                  {g.name}
                </span>
                <span className="muted num">
                  {g.current} / {g.target} {g.unit}
                </span>
              </div>
              <ProgressBar value={goalProgress(g.start, g.current, g.target)} color={AREAS[g.area].color} label={g.name} thin />
            </div>
          ))}
          {!data.goals.length && <p className="muted">No goals yet.</p>}
        </div>
      </Card>
    </div>
  );
}

function Checklist({ date, disabled, onToggle }: { date: DateKey; disabled: boolean; onToggle: (id: string) => void }) {
  const { data, today } = useStore();
  const scheduled = data.habits.filter((h) => isScheduled(h, date));
  const resting = data.habits.filter((h) => !isScheduled(h, date));
  return (
    <div className="checklist">
      {disabled && <p className="notice">The plan starts on {fmtLong(PLAN_START)}. Check-ins open that day.</p>}
      {scheduled.map((h) => {
        const done = isDone(data, h.id, date);
        const streak = currentStreak(data, h, today);
        return (
          <button
            key={h.id}
            className={`check-row ${done ? "done" : ""}`}
            role="checkbox"
            aria-checked={done}
            disabled={disabled}
            onClick={() => onToggle(h.id)}
            style={{ ["--area" as string]: AREAS[h.area].color }}
          >
            <span className="checkbox" aria-hidden="true">{done && <Check size={15} strokeWidth={3} />}</span>
            <span className="check-name">{h.name}</span>
            <AreaTag area={h.area} />
            <span className={`streak ${streak ? "on" : ""}`} title="Current streak">
              <Flame size={14} />
              <span className="num">{streak}</span>
            </span>
          </button>
        );
      })}
      {!scheduled.length && <p className="muted">Nothing scheduled on this day.</p>}
      {resting.length > 0 && <p className="rest-note">Rest day for: {resting.map((h) => h.name).join(", ")}</p>}
    </div>
  );
}

function DayRing({ date }: { date: DateKey }) {
  const { data } = useStore();
  const s = dayStats(data, date);
  const left = s.total - s.done;
  const prev = addDays(date, -1);
  const prevStats = dayStats(data, prev);
  const prevBad = prev >= PLAN_START && prevStats.total > 0 && prevStats.pct < 0.5;
  const msg = !s.total
    ? "Rest day. Recover well."
    : left === 0
      ? "Perfect day"
      : left === 1
        ? "One left. Finish strong."
        : prevBad
          ? "Don't let two bad days in a row happen"
          : s.done === 0
            ? "Start with one. Momentum follows."
            : `${left} left. Keep going.`;
  return (
    <Card className="ring-card">
      <Ring value={s.pct}>
        <span className="ring-pct num">{Math.round(s.pct * 100)}%</span>
        <span className="ring-sub num">{s.done}/{s.total}</span>
      </Ring>
      <div>
        <p className={`ring-msg ${left === 0 && s.total ? "good" : ""}`}>{msg}</p>
        <p className="muted small">{fmtLong(date)}</p>
      </div>
    </Card>
  );
}

function ThisWeek() {
  const { data, today } = useStore();
  const monday = weekStart(today);
  const days = range(monday, addDays(monday, 6));
  const review = data.reviews[monday];
  const outreach = review?.outreach ?? 0;
  const target = outreachTarget(monday);
  const deep = review?.deepWorkHours ?? 0;
  const workouts = countDone(data, HABIT.workout, days);
  const rows = [
    { label: "Outreach messages", value: outreach, target, color: AREAS.money.color },
    { label: "Deep work hours", value: deep, target: 15, color: AREAS.skill.color },
    { label: "Workouts", value: workouts, target: 6, color: AREAS.body.color },
  ];
  return (
    <Card title="This week" action={<a className="link" href="#/review">Update</a>}>
      <div className="week-rows">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="glance-top">
              <span>{r.label}</span>
              <span className="muted num">
                {r.value} / {r.target || "—"}
              </span>
            </div>
            <ProgressBar value={r.target ? r.value / r.target : 0} color={r.color} label={r.label} thin />
          </div>
        ))}
        {target === 0 && <p className="muted small">No outreach target in month 1. Build the foundation first.</p>}
      </div>
    </Card>
  );
}

function CompletionChart() {
  const { data, today } = useStore();
  const end = minKey(today, PLAN_END);
  const start = maxKey(PLAN_START, addDays(end, -13));
  const rows = end < PLAN_START ? [] : range(start, end).map((k) => ({ key: k, label: fmtShort(k), pct: Math.round(dayStats(data, k).pct * 100) }));
  if (!rows.length) return <p className="muted chart-empty">The chart fills in once the plan starts.</p>;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke="#1e2330" />
          <XAxis dataKey="label" tick={{ fill: "#6b7280", fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: "#6b7280", fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
          <Tooltip
            cursor={{ fill: "rgba(255,255,255,0.04)" }}
            contentStyle={{ background: "#151924", border: "1px solid #262b38", borderRadius: 10, color: "#e5e7eb" }}
            formatter={(v) => [`${v}%`, "Completion"]}
          />
          <Bar dataKey="pct" radius={[6, 6, 0, 0]} maxBarSize={28}>
            {rows.map((r) => (
              <Cell key={r.key} fill={r.key === today ? "#22c55e" : r.pct >= 87.5 ? "#16a34a" : "#2b5a3d"} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const heatColor = (pct: number) =>
  pct >= 1 ? "#22c55e" : pct >= 0.75 ? "#1a9a4b" : pct >= 0.5 ? "#166c39" : pct > 0 ? "#12402a" : "#1a1f2a";

const LEGEND = [
  { label: "0%", color: heatColor(0) },
  { label: "<50%", color: heatColor(0.25) },
  { label: "50%+", color: heatColor(0.5) },
  { label: "75%+", color: heatColor(0.75) },
  { label: "100%", color: heatColor(1) },
];

function Heatmap({ onPick }: { onPick: (k: DateKey) => void }) {
  const { data, today } = useStore();
  const days = Array.from({ length: PLAN_DAYS }, (_, i) => addDays(PLAN_START, i));
  return (
    <div>
      <div className="heatmap">
        {days.map((k, i) => {
          const future = k > today;
          const s = dayStats(data, k);
          const label = `Day ${i + 1}, ${fmtShort(k)}${future ? "" : `: ${Math.round(s.pct * 100)}%`}`;
          return (
            <button
              key={k}
              className={`heat ${future ? "future" : ""} ${k === today ? "today" : ""}`}
              style={future ? undefined : { background: heatColor(s.pct) }}
              title={label}
              aria-label={label}
              disabled={future}
              onClick={() => onPick(k)}
            />
          );
        })}
      </div>
      <div className="legend">
        <span className="muted small">Less</span>
        {LEGEND.map((l) => (
          <span key={l.label} className="legend-item" title={l.label}>
            <span className="heat-swatch" style={{ background: l.color }} />
            <span className="small muted">{l.label}</span>
          </span>
        ))}
        <span className="legend-item">
          <span className="heat-swatch today-swatch" />
          <span className="small muted">Today</span>
        </span>
      </div>
    </div>
  );
}
