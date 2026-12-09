import { useState } from "react";
import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Activity, BarChart3, Check, ChevronLeft, ChevronRight, Flame, ListChecks, Plus, ShieldCheck, Target, Trophy } from "lucide-react";
import { AreaTag, Card, EmptyState, ProgressBar, Ring, StatCard } from "../components/ui";
import { useToggleHabit } from "../components/Celebrate";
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
  isStrong,
  outreachTarget,
  strongShare,
} from "../lib/stats";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

export default function Dashboard() {
  const { data, today } = useStore();
  const toggle = useToggleHabit();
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
          icon={<ListChecks size={16} />}
          label="Today's habits"
          value={<>{todayStats.done}<span className="of">/{todayStats.total}</span></>}
          sub={todayStats.total ? `${todayStats.total - todayStats.done} remaining today` : "Nothing scheduled today"}
          progress={todayStats.pct}
        />
        <StatCard
          icon={<ShieldCheck size={16} />}
          label="Clean streak"
          tone={AREAS.discipline.color}
          value={<>{cleanStreak}<span className="of"> day{cleanStreak === 1 ? "" : "s"}</span></>}
          sub={clean ? (cleanStreak ? "No porn / scroll / cigarette" : "Check in today to start the streak") : "Clean habit was removed"}
        />
        <StatCard
          icon={<Activity size={16} />}
          label="Last 7 days"
          value={fmtPct(avg7)}
          sub={avg7 == null ? "No tracked days yet" : "Average daily completion"}
          progress={avg7 ?? 0}
        />
        <StatCard
          icon={<Trophy size={16} />}
          tone={AREAS.money.color}
          label="Strong days"
          value={fmtPct(strong)}
          sub={strong == null ? "No finished days yet · goal 80%" : `Days with ≥7/8 habits · goal 80%`}
          progress={strong ?? 0}
        />
      </div>

      <div className="grid-main">
        <Card
          title={date === today ? "Today's checklist" : "Checklist"}
          subtitle={fmtLong(date)}
          action={
            <div className="day-nav">
              <button className="icon-btn bordered" aria-label="Previous day" disabled={date <= PLAN_START} onClick={() => setPicked(addDays(date, -1))}>
                <ChevronLeft size={18} />
              </button>
              <button
                className="btn btn-sm"
                disabled={date === lastEditable}
                onClick={() => setPicked(null)}
                aria-label="Jump to today"
              >
                Today
              </button>
              <button className="icon-btn bordered" aria-label="Next day" disabled={date >= lastEditable} onClick={() => setPicked(addDays(date, 1))}>
                <ChevronRight size={18} />
              </button>
            </div>
          }
        >
          <Checklist date={date} disabled={notStarted} onToggle={(id) => toggle(id, date)} />
        </Card>

        <div className="stack">
          <DayRing date={date} />
          <ThisWeek />
        </div>
      </div>

      <div className="grid-2">
        <Card title="Daily completion" subtitle="Last 14 days">
          <CompletionChart />
        </Card>
        <Card title="90-day heatmap" subtitle="Click a day to edit it">
          <Heatmap onPick={setPicked} />
        </Card>
      </div>

      <Card
        title="Goals at a glance"
        subtitle={`${data.goals.length} goal${data.goals.length === 1 ? "" : "s"} across ${new Set(data.goals.map((g) => g.area)).size} areas`}
        action={data.goals.length > 0 && <a className="link" href="#/goals">Open goals</a>}
      >
        {data.goals.length ? (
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
          </div>
        ) : (
          <EmptyState
            icon={<Target size={20} />}
            title="No goals yet"
            text="Set a measurable target for each area so you can see progress at a glance."
            action={<a className="btn btn-primary" href="#/goals/new"><Plus size={16} /> Create a goal</a>}
          />
        )}
      </Card>
    </div>
  );
}

function Checklist({ date, disabled, onToggle }: { date: DateKey; disabled: boolean; onToggle: (id: string) => void }) {
  const { data, today } = useStore();
  const [popped, setPopped] = useState<string | null>(null);
  const scheduled = data.habits.filter((h) => isScheduled(h, date));
  const resting = data.habits.filter((h) => !isScheduled(h, date));

  if (!data.habits.length)
    return (
      <EmptyState
        icon={<ListChecks size={20} />}
        title="No habits yet"
        text="Add the daily habits you want to build. They'll show up here every day they're scheduled."
        action={<a className="btn btn-primary" href="#/habits/new"><Plus size={16} /> Add your first habit</a>}
      />
    );

  return (
    <div className="checklist">
      {disabled && <p className="notice">The plan starts on {fmtLong(PLAN_START)}. Check-ins open that day.</p>}
      {scheduled.map((h, i) => {
        const done = isDone(data, h.id, date);
        const streak = currentStreak(data, h, today);
        return (
          <button
            key={h.id}
            className={`check-row ${done ? "done" : ""} ${popped === h.id && done ? "pop" : ""}`}
            role="checkbox"
            aria-checked={done}
            disabled={disabled}
            onClick={() => {
              setPopped(h.id);
              onToggle(h.id);
            }}
            style={{ ["--area" as string]: AREAS[h.area].color, ["--i" as string]: i }}
          >
            <span className="checkbox" aria-hidden="true">
              <Check size={15} strokeWidth={3} />
            </span>
            <span className="check-name">{h.name}</span>
            <AreaTag area={h.area} />
            <span className={`streak ${streak ? "on" : ""}`} title={`Current streak: ${streak} day${streak === 1 ? "" : "s"}`}>
              <Flame size={14} />
              <span className="num">{streak}</span>
            </span>
          </button>
        );
      })}
      {!scheduled.length && (
        <EmptyState icon={<Check size={20} />} title="Rest day" text="Nothing is scheduled for this day. Recover well." />
      )}
      {resting.length > 0 && scheduled.length > 0 && <p className="rest-note">Rest day for: {resting.map((h) => h.name).join(", ")}</p>}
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
  const strong = isStrong(data, date);
  const msg = !data.habits.length
    ? "Add habits to start tracking."
    : !s.total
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
    <Card className={`ring-card ${strong ? "is-strong" : ""}`}>
      <Ring value={s.pct}>
        <span className="ring-pct num">{Math.round(s.pct * 100)}%</span>
        <span className="ring-sub num">{s.done}/{s.total} done</span>
      </Ring>
      <div className="ring-text">
        {strong && <span className="pill pill-accent"><Trophy size={12} /> Strong day</span>}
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
  const target = outreachTarget(monday);
  const rows = [
    {
      label: "Outreach messages",
      value: review?.outreach ?? 0,
      target,
      targetLabel: target ? `of ${target}` : "no target in Month 1",
      color: AREAS.money.color,
    },
    { label: "Deep work hours", value: review?.deepWorkHours ?? 0, target: 15, targetLabel: "of 15 h", color: AREAS.skill.color },
    { label: "Workouts", value: countDone(data, HABIT.workout, days), target: 6, targetLabel: "of 6", color: AREAS.body.color },
  ];
  return (
    <Card title="This week" subtitle={`${fmtShort(monday)} – ${fmtShort(addDays(monday, 6))}`} action={<a className="link" href="#/review">Update</a>}>
      <div className="week-rows">
        {rows.map((r) => (
          <div key={r.label}>
            <div className="glance-top">
              <span>{r.label}</span>
              <span className="num">
                <strong>{r.value}</strong> <span className="muted">{r.targetLabel}</span>
              </span>
            </div>
            <ProgressBar value={r.target ? r.value / r.target : 0} color={r.color} label={r.label} thin />
          </div>
        ))}
      </div>
    </Card>
  );
}

function CompletionChart() {
  const { data, today } = useStore();
  const { chart } = useTheme();
  const end = minKey(today, PLAN_END);
  const start = maxKey(PLAN_START, addDays(end, -13));
  const rows =
    end < PLAN_START ? [] : range(start, end).map((k) => ({ key: k, label: fmtShort(k), pct: Math.round(dayStats(data, k).pct * 100) }));
  if (!rows.length)
    return (
      <EmptyState icon={<BarChart3 size={20} />} title="Chart starts with the plan" text={`Your daily completion will appear here from ${fmtLong(PLAN_START)}.`} />
    );
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chart.grid} />
          <XAxis dataKey="label" tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
          <Tooltip
            cursor={{ fill: chart.cursor }}
            contentStyle={{ background: chart.tooltipBg, border: `1px solid ${chart.tooltipBorder}`, borderRadius: 12, color: chart.tooltipText, boxShadow: "0 8px 24px -12px rgba(0,0,0,.35)" }}
            labelStyle={{ color: chart.tooltipText, fontWeight: 600 }}
            formatter={(v) => [`${v}%`, "Completion"]}
          />
          <Bar dataKey="pct" radius={[6, 6, 0, 0]} maxBarSize={28} animationDuration={600}>
            {rows.map((r) => (
              <Cell key={r.key} fill={r.key === today ? chart.barToday : r.pct >= 87.5 ? chart.barStrong : chart.barBase} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

const heatLevel = (pct: number) => (pct >= 1 ? 4 : pct >= 0.75 ? 3 : pct >= 0.5 ? 2 : pct > 0 ? 1 : 0);
const LEGEND = ["0%", "<50%", "50%+", "75%+", "100%"];

function Heatmap({ onPick }: { onPick: (k: DateKey) => void }) {
  const { data, today } = useStore();
  const days = Array.from({ length: PLAN_DAYS }, (_, i) => addDays(PLAN_START, i));
  return (
    <div>
      <div className="heatmap">
        {days.map((k, i) => {
          const future = k > today;
          const s = dayStats(data, k);
          const label = `Day ${i + 1}, ${fmtShort(k)}${future ? ", upcoming" : `: ${Math.round(s.pct * 100)}% done`}`;
          return (
            <button
              key={k}
              className={`heat ${future ? "future" : ""} ${k === today ? "today" : ""}`}
              style={future ? undefined : { background: `var(--heat-${heatLevel(s.pct)})` }}
              title={label}
              aria-label={label}
              disabled={future}
              onClick={() => onPick(k)}
            />
          );
        })}
      </div>
      <div className="legend">
        <span className="small muted">Less</span>
        {LEGEND.map((l, i) => (
          <span key={l} className="legend-item" title={l}>
            <span className="heat-swatch" style={{ background: `var(--heat-${i})` }} />
            <span className="small muted">{l}</span>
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
