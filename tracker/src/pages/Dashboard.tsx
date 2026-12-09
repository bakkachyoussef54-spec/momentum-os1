import { Fragment, useId, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  BarChart3,
  CalendarCheck,
  Check,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  ListChecks,
  Lock,
  NotebookPen,
  Pause,
  Play,
  Plus,
  Rocket,
  RotateCcw,
  Settings,
  Target,
  Trophy,
} from "lucide-react";
import { AreaTag, Card, EmptyState, ProgressBar, Ring } from "../components/ui";
import { useToggleHabit } from "../components/Celebrate";
import { sortTodos, TodoAddForm, TodoItem } from "../components/Todos";
import { HabitIcon } from "../lib/icons";
import { setStartDate } from "../lib/actions";
import { addDays, diffDays, fmt, fmtLong, fmtShort, maxKey, minKey, range, weekStart, type DateKey } from "../lib/dates";
import { AREAS, HABIT, MONTHS, PLAN_DAYS, PLAN_END, PLAN_START, type AppData } from "../lib/defaults";
import { avgProgress, dayProgress, weeklyProgress } from "../lib/progress";
import { allCategories, categoryColor, goalCategory } from "../lib/categories";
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
  monthFor,
  outreachTarget,
  planDay,
  strongShare,
} from "../lib/stats";
import { FOCUS_SECONDS, fmtClock, focusTimer, useFocusTimer } from "../lib/focusTimer";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

const USER_NAME = "Youssef";

function greeting(now = new Date()) {
  const h = now.getHours();
  return h < 5 ? "Good Evening" : h < 12 ? "Good Morning" : h < 18 ? "Good Afternoon" : "Good Evening";
}

export default function Dashboard() {
  const { today } = useStore();
  const toggle = useToggleHabit();
  const lastViewable = minKey(maxKey(today, PLAN_START), PLAN_END);
  const [picked, setPicked] = useState<DateKey | null>(null);
  const date = picked && picked >= PLAN_START && picked <= lastViewable ? picked : lastViewable;
  // Only today is editable; past days lock when they end, and the plan may not have begun.
  const readOnly = date !== today || today < PLAN_START;

  return (
    <div className="dash">
      <Hero />
      <Productivity date={date} />

      <Card
        className="dash-tasks"
        title={date === today ? "Today's habits" : "Habits"}
        subtitle={fmtLong(date)}
        action={
          <div className="day-nav">
            <button className="icon-btn bordered" aria-label="Previous day" disabled={date <= PLAN_START} onClick={() => setPicked(addDays(date, -1))}>
              <ChevronLeft size={18} />
            </button>
            <button className="btn btn-sm" disabled={date === lastViewable} onClick={() => setPicked(null)} aria-label="Jump to today">
              Today
            </button>
            <button className="icon-btn bordered" aria-label="Next day" disabled={date >= lastViewable} onClick={() => setPicked(addDays(date, 1))}>
              <ChevronRight size={18} />
            </button>
          </div>
        }
      >
        <Tasks date={date} disabled={readOnly} onToggle={(id) => toggle(id, date)} />
      </Card>

      <div className="dash-side">
        <FocusTimer />
        <Shortcuts />
      </div>

      <DashTodos />

      <WeeklyActivity />
      <Upcoming />
      <Status />

      <CompletionCard />
      <Card className="dash-heat" title="90-day heatmap" subtitle="Green = Strong Day (≥7/8). Click a past day to view it.">
        <Heatmap onPick={setPicked} />
      </Card>

      <GoalsGlance />
    </div>
  );
}

/* ---------------- To-do (dashboard) ---------------- */

function DashTodos() {
  const { data, today } = useStore();
  const todos = data.todos ?? [];
  // Due today or overdue (open), plus what was finished today; otherwise the next few upcoming.
  const now = todos.filter((t) => (t.date != null && t.date <= today && !t.done) || (t.date === today && t.done));
  const upcoming = sortTodos(todos.filter((t) => !t.done && (t.date == null || t.date > today))).slice(0, 3);
  const list = sortTodos(now).slice(0, 6);
  const open = todos.filter((t) => !t.done).length;
  return (
    <Card
      className="dash-todo"
      title="To-Do"
      subtitle={`${now.filter((t) => !t.done).length} due today · ${open} open · counts toward today's productivity`}
      action={<a className="link" href="#/todo">View all</a>}
    >
      <TodoAddForm compact />
      {list.length > 0 ? (
        <ul className="todo-list">
          {list.map((t) => (
            <TodoItem key={t.id} todo={t} compact />
          ))}
        </ul>
      ) : upcoming.length > 0 ? (
        <>
          <p className="muted small todo-sub">Nothing due today. Coming up:</p>
          <ul className="todo-list">
            {upcoming.map((t) => (
              <TodoItem key={t.id} todo={t} />
            ))}
          </ul>
        </>
      ) : (
        <p className="muted small todo-sub">No tasks for today. Add one above; it won't affect your habit score.</p>
      )}
    </Card>
  );
}

/* ---------------- Hero ---------------- */

function Hero() {
  const { data, today, started, update } = useStore();
  const day = planDay(today);
  const month = monthFor(day);
  const daysLeft = today < PLAN_START ? PLAN_DAYS : Math.max(0, diffDays(today, PLAN_END));
  const last14 = range(addDays(today, -13), today).filter((k) => k < today || dayProgress(data, k).done > 0);
  const avg = avgProgress(data, last14);

  return (
    <section className="card hero" aria-label="Overview">
      <div className="hero-head">
        <div className="hero-text">
          <p className="hero-date">{fmt(today, { weekday: "long", month: "long", day: "numeric" })}</p>
          <h2 className="hero-title">
            {greeting()}, <span className="grad-text">{USER_NAME}</span>
          </h2>
          <p className="hero-day">
            Day <strong className="num">{day}</strong>
            <span className="muted"> / {PLAN_DAYS}</span>
            <span className="hero-sub"> · Month {month.n}: {month.theme}</span>
          </p>
        </div>
        <div className="hero-chips">
          {started ? (
            <>
              <span className="chip">
                <span className="dot dot-blue" /> {today > PLAN_END ? "Plan complete" : today < PLAN_START ? `Starts ${fmt(PLAN_START, { month: "short", day: "numeric" })}` : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`}
              </span>
              <span className="chip">
                <span className="dot dot-purple" /> {fmtPct(avg)} avg · 14 days
              </span>
            </>
          ) : (
            <button className="btn btn-primary btn-start" onClick={() => update((d) => setStartDate(d, today))}>
              <Rocket size={15} /> Start my 90 days
            </button>
          )}
        </div>
      </div>
      <TrendChart />
    </section>
  );
}

/* ---------------- Completion trend (hero chart) ---------------- */

const WINDOW = 14;

interface TrendRow {
  key: DateKey;
  current: number | null;
  previous: number | null;
}

function TrendTooltip({ active, payload }: { active?: boolean; payload?: { payload: TrendRow }[] }) {
  if (!active || !payload?.length) return null;
  const r = payload[0].payload;
  return (
    <div className="trend-tip">
      <p className="trend-tip-date">{fmt(r.key, { weekday: "short", month: "short", day: "numeric" })}</p>
      <p className="trend-tip-row">
        <span className="trend-swatch cur" /> <span>This period</span>
        <strong className="num">{r.current == null ? "—" : `${r.current}%`}</strong>
      </p>
      <p className="trend-tip-row">
        <span className="trend-swatch prev" /> <span>Previous {WINDOW} days</span>
        <strong className="num">{r.previous == null ? "—" : `${r.previous}%`}</strong>
      </p>
    </div>
  );
}

/**
 * Daily completion for a 14-day window as a smooth curve, with the 14 days before it dashed
 * for comparison. Same data as before; early in the plan the window is the first 14 days so
 * the curve grows left to right instead of being a lone segment.
 */
function TrendChart() {
  const { data, today, started } = useStore();
  const { chart, theme } = useTheme();
  const gid = useId().replace(/:/g, "");

  const end = minKey(maxKey(today, addDays(PLAN_START, WINDOW - 1)), PLAN_END);
  const start = maxKey(PLAN_START, addDays(end, -(WINDOW - 1)));
  const pctOf = (k: DateKey) => Math.round(dayProgress(data, k).pct * 100);
  // An unfinished today with no check-ins would end the curve on a misleading 0%.
  const counted = (k: DateKey) => k >= PLAN_START && k <= today && (k < today || dayProgress(data, k).done > 0);
  const rows: TrendRow[] = range(start, end).map((k) => {
    const p = addDays(k, -WINDOW);
    return { key: k, current: counted(k) ? pctOf(k) : null, previous: p >= PLAN_START && p < today ? pctOf(p) : null };
  });
  const hasCurrent = rows.some((r) => r.current != null);
  const hasPrevious = rows.some((r) => r.previous != null);
  const line = theme === "dark" ? ["#818cf8", "#a855f7", "#d946ef"] : ["#6366f1", "#8b5cf6", "#c026d3"];

  if (!started || !hasCurrent)
    return (
      <div className="trend-empty">
        <svg viewBox="0 0 400 80" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 62 C 60 58, 90 30, 150 36 S 250 60, 300 34 S 370 18, 400 22" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="4 6" />
        </svg>
        <p>{started ? "Check in today to draw your first point." : "Your completion curve starts on Day 1."}</p>
      </div>
    );

  return (
    <div className="trend">
      <div className="trend-legend" aria-hidden="true">
        <span><i className="trend-swatch cur" /> Daily completion · habits + to-dos</span>
        {hasPrevious && <span><i className="trend-swatch prev" /> Previous {WINDOW} days</span>}
      </div>
      <div className="trend-chart">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
          <AreaChart data={rows} margin={{ top: 10, right: 8, left: -8, bottom: 0 }}>
            <defs>
              {/* userSpaceOnUse so a flat line still paints (objectBoundingBox has zero height). */}
              <linearGradient id={`${gid}line`} gradientUnits="userSpaceOnUse" x1="0%" y1="0" x2="100%" y2="0">
                <stop offset="0" stopColor={line[0]} />
                <stop offset="0.55" stopColor={line[1]} />
                <stop offset="1" stopColor={line[2]} />
              </linearGradient>
              <linearGradient id={`${gid}fill`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="#8b5cf6" stopOpacity={theme === "dark" ? 0.38 : 0.26} />
                <stop offset="0.6" stopColor="#6366f1" stopOpacity={0.08} />
                <stop offset="1" stopColor="#6366f1" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke={chart.grid} strokeDasharray="3 6" />
            <XAxis
              dataKey="key"
              tickLine={false}
              axisLine={false}
              tick={{ fill: chart.axis, fontSize: 11 }}
              tickFormatter={(k: string) => (k === today ? "Today" : fmt(k, { month: "short", day: "numeric" }))}
              interval="preserveStartEnd"
              minTickGap={28}
              tickMargin={8}
            />
            <YAxis
              domain={[0, 100]}
              ticks={[0, 25, 50, 75, 100]}
              tickFormatter={(v: number) => `${v}%`}
              tick={{ fill: chart.axis, fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              width={44}
            />
            <Tooltip content={<TrendTooltip />} cursor={{ stroke: chart.purple, strokeWidth: 1, strokeDasharray: "4 4", strokeOpacity: 0.7 }} />
            <Area
              type="monotone"
              dataKey="previous"
              stroke={chart.axis}
              strokeOpacity={0.7}
              strokeWidth={1.5}
              strokeDasharray="5 5"
              fill="none"
              dot={false}
              activeDot={{ r: 3, fill: chart.axis, stroke: "none" }}
              connectNulls
              isAnimationActive={false}
            />
            <Area
              className="trend-line"
              type="monotone"
              dataKey="current"
              stroke={`url(#${gid}line)`}
              strokeWidth={3}
              strokeLinecap="round"
              fill={`url(#${gid}fill)`}
              dot={false}
              activeDot={{ r: 6, fill: line[1], stroke: theme === "dark" ? "#fff" : "#fff", strokeWidth: 2.5, className: "trend-dot" }}
              animationDuration={900}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}

/* ---------------- Productivity ---------------- */

function Productivity({ date }: { date: DateKey }) {
  const { data, today } = useStore();
  const s = dayProgress(data, date);
  const left = s.total - s.done;
  const prev = addDays(date, -1);
  const prevStats = dayProgress(data, prev);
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
    <Card
      className={`dash-prod ${strong ? "is-strong" : ""}`}
      title="Productivity"
      subtitle={`${date === today ? "Today" : fmtLong(date)} · habits + to-dos`}
      action={strong ? <span className="pill pill-accent"><Trophy size={12} /> Strong day</span> : undefined}
    >
      <div className="prod-body">
        <Ring value={s.pct} size={164} stroke={14}>
          <span className="ring-pct num">{Math.round(s.pct * 100)}%</span>
          <span className="ring-sub">completed</span>
        </Ring>
        <div className="prod-stats">
          <div className="prod-stat">
            <span className="dot dot-blue" />
            <span className="muted">Tasks Completed</span>
            <strong className="num">{s.done}</strong>
          </div>
          <div className="prod-stat">
            <span className="dot dot-track" />
            <span className="muted">Total Tasks</span>
            <strong className="num">{s.total}</strong>
          </div>
          <p className="prod-split muted small num">
            {s.habits.done}/{s.habits.total} habits · {s.todos.done}/{s.todos.total} to-do{s.todos.total === 1 ? "" : "s"}
          </p>
        </div>
      </div>
      <p className={`ring-msg ${left === 0 && s.total ? "good" : ""}`}>{msg}</p>
    </Card>
  );
}

/* ---------------- Focus timer ---------------- */

function FocusTimer() {
  const { seconds, running, finished } = useFocusTimer();
  const fresh = !running && !finished && seconds === FOCUS_SECONDS;
  const state = finished ? "Done" : running ? "Running" : fresh ? "Ready" : "Paused";
  return (
    <Card className="focus-card" title="Focus Timer" subtitle="25-minute deep work session" action={<span className={`pill ${running ? "pill-orange" : ""}`}>{state}</span>}>
      <div className="focus-body">
        <Ring value={seconds / FOCUS_SECONDS} size={168} stroke={12} from="#f97316" to="#fbbf24" glow="rgba(249,115,22,0.6)">
          <span className="focus-time num" role="timer" aria-label={`${Math.floor(seconds / 60)} minutes ${seconds % 60} seconds left`}>
            {fmtClock(seconds)}
          </span>
          <span className="ring-sub">{finished ? "Session complete" : running ? "Stay focused" : "Deep work"}</span>
        </Ring>
        <div className="focus-actions">
          <button className="btn btn-orange" onClick={running ? focusTimer.pause : focusTimer.start}>
            {running ? <Pause size={16} /> : <Play size={16} />}
            {running ? "Pause" : fresh || finished ? "Start" : "Resume"}
          </button>
          <button className="icon-btn bordered" aria-label="Reset timer" disabled={fresh} onClick={focusTimer.reset}>
            <RotateCcw size={16} />
          </button>
        </div>
      </div>
    </Card>
  );
}

/* ---------------- Tasks (habit checklist) ---------------- */

type Status = "completed" | "progress" | "pending" | "missed";
const STATUS_LABEL: Record<Status, string> = { completed: "Completed", progress: "In progress", pending: "Pending", missed: "Missed" };

function Tasks({ date, disabled, onToggle }: { date: DateKey; disabled: boolean; onToggle: (id: string) => void }) {
  const { data, today, started } = useStore();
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

  // Display-only status: done → Completed; an unfinished habit with a live streak → In progress
  // (check in to keep it); otherwise Pending. Past unfinished days read as Missed.
  const rows = scheduled.map((h) => {
    const done = isDone(data, h.id, date);
    const streak = currentStreak(data, h, today);
    const status: Status = done ? "completed" : date < today ? "missed" : streak > 0 ? "progress" : "pending";
    return { h, done, streak, status };
  });
  const counts = rows.reduce<Record<Status, number>>((c, r) => ({ ...c, [r.status]: c[r.status] + 1 }), { completed: 0, progress: 0, pending: 0, missed: 0 });

  return (
    <div className="checklist">
      {today < PLAN_START ? (
        <p className="notice">Your plan starts on {fmtLong(PLAN_START)}. Check-ins open that day.</p>
      ) : date < today ? (
        <p className="notice notice-lock">
          <Lock size={14} /> This day has ended and is read-only. See every past day in <a className="link" href="#/history">History</a>.
        </p>
      ) : !started ? (
        <p className="notice">Your 90 days haven't started yet. Press <strong>Start my 90 days</strong> or check in your first habit to make today Day 1.</p>
      ) : null}
      {rows.length > 0 && (
        <div className="status-summary">
          {(Object.keys(STATUS_LABEL) as Status[])
            .filter((s) => s !== "missed" || counts.missed > 0)
            .map((s) => (
              <span key={s} className={`status-chip s-${s}`}>
                <span className="num">{counts[s]}</span> {STATUS_LABEL[s]}
              </span>
            ))}
        </div>
      )}
      {rows.map(({ h, done, streak, status }, i) => (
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
          <span className="checkbox round" aria-hidden="true">
            <Check size={14} strokeWidth={3} />
          </span>
          <span className="habit-icon" style={{ ["--area" as string]: AREAS[h.area].color }} aria-hidden="true">
            <HabitIcon habit={h} size={15} />
          </span>
          <span className="check-main">
            <span className="check-name">{h.name}</span>
            <AreaTag area={h.area} />
            {h.target && <span className="target-chip">{h.target}</span>}
          </span>
          <span className={`streak ${streak ? "on" : ""}`} title={`Current streak: ${streak} day${streak === 1 ? "" : "s"}`}>
            <Flame size={14} />
            <span className="num">{streak}</span>
          </span>
          <span className={`status-label s-${status}`}>{STATUS_LABEL[status]}</span>
        </button>
      ))}
      {!scheduled.length && <EmptyState icon={<Check size={20} />} title="Rest day" text="Nothing is scheduled for this day. Recover well." />}
      {resting.length > 0 && scheduled.length > 0 && <p className="rest-note">Rest day for: {resting.map((h) => h.name).join(", ")}</p>}
    </div>
  );
}

/* ---------------- Shortcuts ---------------- */

const SHORTCUTS = [
  { href: "#/habits", label: "Habits", icon: CalendarCheck, color: "#3b82f6" },
  { href: "#/stats", label: "Stats", icon: BarChart3, color: "#8b5cf6" },
  { href: "#/goals", label: "Goals", icon: Target, color: "#22c55e" },
  { href: "#/review", label: "Review", icon: NotebookPen, color: "#f97316" },
  { href: "#/body", label: "Body", icon: Dumbbell, color: "#f472b6" },
  { href: "#/settings", label: "Settings", icon: Settings, color: "#94a3b8" },
];

function Shortcuts() {
  return (
    <Card title="Shortcuts" className="shortcuts-card">
      <div className="shortcuts">
        {SHORTCUTS.map(({ href, label, icon: Icon, color }) => (
          <a key={href} href={href} className="shortcut" style={{ ["--sc" as string]: color }}>
            <span className="shortcut-icon"><Icon size={18} /></span>
            <span>{label}</span>
          </a>
        ))}
      </div>
    </Card>
  );
}

/* ---------------- Weekly activity ---------------- */

function WeeklyActivity() {
  const { data, today } = useStore();
  const { chart } = useTheme();
  const monday = weekStart(today);
  const days = range(monday, addDays(monday, 6));
  const rows = days.map((k) => {
    const counted = k >= PLAN_START && k <= today && k <= PLAN_END;
    return { key: k, full: 100, pct: counted ? Math.round(dayProgress(data, k).pct * 100) : 0, counted };
  });
  const avg = avgProgress(data, rows.filter((r) => r.counted).map((r) => r.key));

  const review = data.reviews[monday];
  const target = outreachTarget(monday);
  const metrics = [
    { label: "Outreach", value: review?.outreach ?? 0, target, suffix: "", note: target ? `of ${target}` : "no target in Month 1", color: AREAS.money.color },
    { label: "Deep work", value: review?.deepWorkHours ?? 0, target: 15, suffix: " h", note: "of 15 h", color: AREAS.skill.color },
    { label: "Workouts", value: countDone(data, HABIT.workout, days), target: 6, suffix: "", note: "of 6", color: AREAS.body.color },
  ];

  return (
    <Card
      className="dash-activity"
      title="Weekly Activity"
      subtitle={`${fmtShort(monday)} – ${fmtShort(addDays(monday, 6))} · ${fmtPct(avg)} avg · habits + to-dos`}
      action={<a className="link" href="#/review">Update</a>}
    >
      <div className="chart chart-short">
        <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
          <BarChart data={rows} margin={{ top: 8, right: 0, left: -24, bottom: 0 }} barGap={-20}>
            <XAxis
              dataKey="key"
              interval={0}
              tickLine={false}
              axisLine={false}
              tick={({ x, y, payload }: { x: number | string; y: number | string; payload: { value: string } }) => {
                const isToday = payload.value === today;
                return (
                  <text x={x} y={Number(y) + 12} textAnchor="middle" fontSize={11} fontWeight={isToday ? 700 : 500} fill={isToday ? chart.purple : chart.axis}>
                    {isToday ? "Today" : fmt(payload.value, { weekday: "short" })}
                  </text>
                );
              }}
            />
            <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: chart.axis, fontSize: 10 }} tickLine={false} axisLine={false} />
            <Tooltip
              cursor={{ fill: chart.cursor }}
              contentStyle={{ background: chart.tooltipBg, border: `1px solid ${chart.tooltipBorder}`, borderRadius: 12, color: chart.tooltipText }}
              labelStyle={{ color: chart.tooltipText, fontWeight: 600 }}
              labelFormatter={(k) => fmt(String(k), { weekday: "long", month: "short", day: "numeric" })}
              formatter={(v, _n, p) => [p.payload.counted ? `${v}%` : "Not tracked yet", "Completion"]}
            />
            {/* Full-height track drawn under each bar (Recharts skips `background` on 0% days). */}
            <Bar dataKey="full" barSize={20} radius={[8, 8, 8, 8]} fill={chart.track} isAnimationActive={false} tooltipType="none" />
            <Bar dataKey="pct" barSize={20} radius={[8, 8, 8, 8]} animationDuration={700}>
              {rows.map((r) => (
                <Cell
                  key={r.key}
                  fill={r.key === today ? chart.barToday : chart.barStrong}
                  style={r.key === today ? { filter: "drop-shadow(0 0 10px rgba(129,140,248,0.9))" } : { filter: "drop-shadow(0 0 6px rgba(59,130,246,0.45))" }}
                />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mini-metrics">
        {metrics.map((m) => (
          <div key={m.label} className="mini-metric">
            <span className="muted small">{m.label}</span>
            <span className="mini-value num">
              {m.value}
              {m.suffix} <span className="muted small">{m.note}</span>
            </span>
            <ProgressBar value={m.target ? m.value / m.target : 0} color={m.color} label={`${m.label} this week`} thin />
          </div>
        ))}
      </div>
    </Card>
  );
}

/* ---------------- Upcoming ---------------- */

interface Event {
  key: string;
  date: DateKey | null;
  title: string;
  sub: string;
  color: string;
  href?: string;
}

function Upcoming() {
  const { data, today } = useStore();
  const day = planDay(today);
  const events: Event[] = [];
  if (today < PLAN_START) events.push({ key: "start", date: PLAN_START, title: "Day 1", sub: "The plan starts", color: "#22c55e" });

  const sunday = addDays(weekStart(maxKey(today, PLAN_START)), 6);
  if (sunday <= PLAN_END) {
    const week = Math.floor(diffDays(weekStart(PLAN_START), weekStart(sunday)) / 7) + 1;
    const until = diffDays(today, sunday);
    events.push({
      key: "review",
      date: sunday,
      title: "Weekly review",
      sub: `Week ${week} · ${until <= 0 ? "today" : until === 1 ? "tomorrow" : `in ${until} days`}`,
      color: "#3b82f6",
      href: "#/review",
    });
  }
  for (const m of MONTHS) {
    if (m.from > Math.max(day, 1))
      events.push({ key: `m${m.n}`, date: addDays(PLAN_START, m.from - 1), title: `Month ${m.n} starts`, sub: m.theme, color: "#8b5cf6", href: "#/goals" });
  }
  if (today <= PLAN_END) events.push({ key: "end", date: PLAN_END, title: "Day 90", sub: "Plan complete", color: "#f97316" });

  const month = monthFor(Math.max(day, 1)).n;
  const open = data.milestones.filter((m) => m.month === month && !m.done);
  const items = [...events.sort((a, b) => (a.date ?? "").localeCompare(b.date ?? "")).slice(0, 4)];
  for (const m of open.slice(0, Math.max(1, 5 - items.length)))
    items.push({ key: m.id, date: null, title: m.text, sub: `Month ${month} milestone`, color: "#22c55e", href: "#/goals" });

  return (
    <Card className="dash-upcoming" title="Upcoming" subtitle="Reviews, milestones and plan dates" action={<a className="link" href="#/review">Weekly review</a>}>
      {items.length ? (
        <ul className="events">
          {items.map((e) => {
            const Tag = e.href ? "a" : "div";
            return (
              <li key={e.key}>
                <Tag className="event" {...(e.href ? { href: e.href } : {})}>
                  <span className="event-date">
                    {e.date ? (
                      <>
                        <small>{fmt(e.date, { month: "short" })}</small>
                        <strong className="num">{fmt(e.date, { day: "numeric" })}</strong>
                      </>
                    ) : (
                      <small className="event-todo">To do</small>
                    )}
                  </span>
                  <span className="dot" style={{ background: e.color, boxShadow: `0 0 10px ${e.color}` }} />
                  <span className="event-text">
                    <span className="event-title">{e.title}</span>
                    <span className="muted small">{e.sub}</span>
                  </span>
                </Tag>
              </li>
            );
          })}
        </ul>
      ) : (
        <EmptyState icon={<Trophy size={20} />} title="All done" text="The 90-day plan is complete." />
      )}
    </Card>
  );
}

/* ---------------- Status ---------------- */

function Status() {
  const { data, today } = useStore();
  const strong = strongShare(data, today);
  const clean = data.habits.find((h) => h.id === HABIT.clean);
  const cleanStreak = clean ? currentStreak(data, clean, today) : 0;
  const avg7 = avgCompletion(data, range(addDays(today, -6), today));
  const t = dayStats(data, today);
  const day = planDay(today);
  const rows = [
    { label: "Today's habits", value: `${t.done}/${t.total}`, color: "#3b82f6" },
    { label: "Clean streak", value: `${cleanStreak} day${cleanStreak === 1 ? "" : "s"}`, color: AREAS.discipline.color, title: clean ? "No porn / scroll / cigarette" : "Clean habit was removed" },
    { label: "Last 7 days", value: fmtPct(avg7), color: "#8b5cf6", title: "Average daily completion" },
    { label: "Plan", value: `${Math.round((day / PLAN_DAYS) * 100)}%`, color: "#f97316", title: `Day ${day} of ${PLAN_DAYS}` },
  ];
  return (
    <Card className="dash-status" title="Status" subtitle={strong == null ? "No finished days yet" : "Strong days · goal 80%"}>
      <div className="status-body">
        <Ring value={strong ?? 0} size={124} stroke={11}>
          <span className="ring-pct ring-pct-sm num">{fmtPct(strong)}</span>
          <span className="ring-sub">strong days</span>
        </Ring>
        <ul className="status-rows">
          {rows.map((r) => (
            <li key={r.label} title={r.title}>
              <span className="dot" style={{ background: r.color }} />
              <span className="muted">{r.label}</span>
              <strong className="num">{r.value}</strong>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/* ---------------- Goals ---------------- */

function GoalsGlance() {
  const { data } = useStore();
  const order = allCategories(data);
  const rank = (cat: string) => (order.indexOf(cat) < 0 ? order.length : order.indexOf(cat));
  const goals = [...data.goals].sort((a, b) => rank(goalCategory(a)) - rank(goalCategory(b)));
  const cats = new Set(data.goals.map(goalCategory)).size;
  return (
    <Card
      className="dash-goals"
      title="Goals at a glance"
      subtitle={`${data.goals.length} goal${data.goals.length === 1 ? "" : "s"} across ${cats} categor${cats === 1 ? "y" : "ies"}`}
      action={data.goals.length > 0 && <a className="link" href="#/goals">Open goals</a>}
    >
      {data.goals.length ? (
        <div className="goal-glance">
          {goals.map((g) => (
            <div key={g.id} className="glance-row">
              <div className="glance-top">
                <span className="glance-name">
                  <span className="swatch" style={{ background: categoryColor(goalCategory(g)) }} title={goalCategory(g)} />
                  {g.name}
                </span>
                <span className="muted num">
                  {g.current} / {g.target} {g.unit}
                </span>
              </div>
              <ProgressBar value={goalProgress(g.start, g.current, g.target)} color={categoryColor(goalCategory(g))} label={g.name} thin />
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
  );
}

/* ---------------- Completion chart & heatmap ---------------- */

function CompletionCard() {
  const [view, setView] = useState<"weekly" | "daily">("weekly");
  return (
    <Card
      className="dash-completion"
      title="Habit completion"
      subtitle={view === "weekly" ? "Habits + to-dos, average per week" : "Habits + to-dos, last 14 days"}
      action={
        <div className="segmented" role="group" aria-label="Chart range">
          {(["weekly", "daily"] as const).map((v) => (
            <button key={v} className={view === v ? "on" : ""} aria-pressed={view === v} onClick={() => setView(v)}>
              {v === "weekly" ? "Weekly" : "Daily"}
            </button>
          ))}
        </div>
      }
    >
      {view === "weekly" ? <WeeklyChart /> : <DailyChart />}
    </Card>
  );
}

const tooltipStyle = (chart: ReturnType<typeof useTheme>["chart"]) => ({
  contentStyle: {
    background: chart.tooltipBg,
    border: `1px solid ${chart.tooltipBorder}`,
    borderRadius: 12,
    color: chart.tooltipText,
    boxShadow: "0 8px 24px -12px rgba(0,0,0,.35)",
  },
  labelStyle: { color: chart.tooltipText, fontWeight: 600 },
});

const notStartedState = (
  <EmptyState icon={<BarChart3 size={20} />} title="Chart starts with the plan" text={`Your completion will appear here from ${fmtLong(PLAN_START)}.`} />
);

function WeeklyChart() {
  const { data, today } = useStore();
  const { chart } = useTheme();
  const current = weekStart(today);
  const rows = weeklyProgress(data, today).map((w) => ({ ...w, value: Math.round((w.pct ?? 0) * 100) }));
  if (!rows.length) return notStartedState;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chart.grid} />
          <XAxis dataKey="label" tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
          <ReferenceLine y={87.5} stroke={chart.ref} strokeDasharray="4 4" strokeOpacity={0.6} />
          <Tooltip
            cursor={{ fill: chart.cursor }}
            {...tooltipStyle(chart)}
            labelFormatter={(_, p) => (p?.[0] ? `${p[0].payload.label} · ${p[0].payload.range}` : "")}
            formatter={(v, _n, p) => [`${v}% · ${p.payload.strongDays}/${p.payload.trackedDays} strong days`, "Completion"]}
          />
          <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={36} animationDuration={600}>
            {rows.map((r) => (
              <Cell key={r.monday} fill={r.monday === current ? chart.barToday : r.value >= 87.5 ? chart.barStrong : chart.barBase} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
      <p className="chart-note">Dashed line = Strong Day level (87.5%)</p>
    </div>
  );
}

function DailyChart() {
  const { data, today } = useStore();
  const { chart } = useTheme();
  const end = minKey(today, PLAN_END);
  const start = maxKey(PLAN_START, addDays(end, -13));
  const rows =
    end < PLAN_START ? [] : range(start, end).map((k) => ({ key: k, label: fmtShort(k), pct: Math.round(dayProgress(data, k).pct * 100) }));
  if (!rows.length) return notStartedState;
  return (
    <div className="chart">
      <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
        <BarChart data={rows} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
          <CartesianGrid vertical={false} stroke={chart.grid} />
          <XAxis dataKey="label" tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
          <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
          <Tooltip cursor={{ fill: chart.cursor }} {...tooltipStyle(chart)} formatter={(v) => [`${v}%`, "Completion"]} />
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

type HeatKind = "future" | "empty" | "partial-1" | "partial-2" | "partial-3" | "strong" | "perfect" | "rest";

function heatKind(data: AppData, k: DateKey, today: DateKey): HeatKind {
  if (k > today) return "future";
  const s = dayStats(data, k);
  if (!s.total) return "rest";
  if (s.done === s.total) return "perfect";
  if (isStrong(data, k)) return "strong";
  if (s.pct >= 0.5) return "partial-3";
  if (s.pct >= 0.25) return "partial-2";
  if (s.pct > 0) return "partial-1";
  return "empty";
}

const HEAT_LEGEND: { kind: HeatKind; label: string }[] = [
  { kind: "empty", label: "Missed" },
  { kind: "partial-2", label: "Partial" },
  { kind: "strong", label: "Strong" },
  { kind: "perfect", label: "Perfect" },
];

/** GitHub-style grid: one column per Monday-start week, one row per weekday. */
function Heatmap({ onPick }: { onPick: (k: DateKey) => void }) {
  const { data, today } = useStore();
  const first = weekStart(PLAN_START);
  const weeks: DateKey[] = [];
  for (let m = first; m <= PLAN_END; m = addDays(m, 7)) weeks.push(m);
  const monthLabels = weeks.map((m, i) => {
    const firstInPlan = range(m, addDays(m, 6)).find((k) => k >= PLAN_START && k <= PLAN_END)!;
    const prev = i ? range(weeks[i - 1], addDays(weeks[i - 1], 6)).find((k) => k >= PLAN_START) : null;
    return !prev || prev.slice(0, 7) !== firstInPlan.slice(0, 7) ? fmt(firstInPlan, { month: "short" }) : "";
  });
  const strongCount = range(PLAN_START, minKey(today, PLAN_END)).filter((k) => isStrong(data, k)).length;

  return (
    <div className="gh-heat-wrap">
      <div className="gh-heat" style={{ ["--weeks" as string]: weeks.length }}>
        <span />
        {monthLabels.map((l, i) => (
          <span key={i} className="gh-month">{l}</span>
        ))}
        {[0, 1, 2, 3, 4, 5, 6].map((row) => (
          <Fragment key={row}>
            <span className="gh-wd">{row % 2 === 0 ? ["Mon", "", "Wed", "", "Fri", "", "Sun"][row] : ""}</span>
            {weeks.map((m) => {
              const k = addDays(m, row);
              if (k < PLAN_START || k > PLAN_END) return <span key={k} className="gh-cell out" aria-hidden="true" />;
              const kind = heatKind(data, k, today);
              const dayNo = diffDays(PLAN_START, k) + 1;
              const s = dayStats(data, k);
              const label = `Day ${dayNo}, ${fmt(k, { weekday: "short", month: "short", day: "numeric" })}: ${
                kind === "future" ? "upcoming" : `${s.done}/${s.total} done${kind === "strong" || kind === "perfect" ? ", Strong Day" : ""}`
              }`;
              return (
                <button
                  key={k}
                  className={`gh-cell ${kind} ${k === today ? "today" : ""}`}
                  title={label}
                  aria-label={label}
                  disabled={kind === "future"}
                  onClick={() => onPick(k)}
                />
              );
            })}
          </Fragment>
        ))}
      </div>
      <div className="legend">
        {HEAT_LEGEND.map((l) => (
          <span key={l.kind} className="legend-item">
            <span className={`gh-cell swatch-cell ${l.kind}`} />
            <span className="small muted">{l.label}</span>
          </span>
        ))}
        <span className="legend-item">
          <span className="gh-cell swatch-cell today" />
          <span className="small muted">Today</span>
        </span>
        <span className="small muted push-right num">
          {strongCount} strong day{strongCount === 1 ? "" : "s"}
        </span>
      </div>
    </div>
  );
}
