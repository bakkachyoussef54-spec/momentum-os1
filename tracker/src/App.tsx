import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  Flame,
  LayoutDashboard,
  ListChecks,
  Minus,
  NotebookPen,
  Pencil,
  Plus,
  Settings,
  Target,
  Trash2,
  Trophy,
  Upload,
} from "lucide-react";
import {
  AREAS,
  AREA_COLORS,
  MONTH_THEMES,
  defaultState,
  outreachTarget,
  type Area,
  type BodyEntry,
  type Goal,
  type Habit,
  type State,
  type WeekLog,
} from "./data";
import {
  addDays,
  bestStreak,
  dayNumber,
  dayScore,
  fmt,
  habitRate,
  planMonth,
  scheduled,
  streak,
  todayKey,
  totalDays,
  uid,
  useStore,
  weekStart,
} from "./store";

type Page = "today" | "habits" | "goals" | "week" | "body" | "settings";
type Update = (fn: (s: State) => void) => void;

const NAV: { id: Page; label: string; icon: typeof LayoutDashboard }[] = [
  { id: "today", label: "Dashboard", icon: LayoutDashboard },
  { id: "habits", label: "Habits", icon: ListChecks },
  { id: "goals", label: "Goals", icon: Target },
  { id: "week", label: "Review", icon: NotebookPen },
  { id: "body", label: "Body", icon: Dumbbell },
  { id: "settings", label: "Settings", icon: Settings },
];

export default function App() {
  const { state, update, replace } = useStore();
  const [page, setPage] = useState<Page>("today");
  const today = todayKey();

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">90</div>
          <div>
            <div className="brand-title">90-Day Tracker</div>
            <div className="muted small">Discipline · Din · Body · Money</div>
          </div>
        </div>
        <nav>
          {NAV.map(({ id, label, icon: Icon }) => (
            <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => setPage(id)}>
              <Icon size={18} />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>
      <main className="content">
        <PlanHeader state={state} today={today} />
        {page === "today" && <Dashboard state={state} update={update} today={today} />}
        {page === "habits" && <HabitsPage state={state} update={update} today={today} />}
        {page === "goals" && <GoalsPage state={state} update={update} today={today} />}
        {page === "week" && <WeekPage state={state} update={update} today={today} />}
        {page === "body" && <BodyPage state={state} update={update} today={today} />}
        {page === "settings" && <SettingsPage state={state} replace={replace} />}
      </main>
    </div>
  );
}

// ---------------------------------------------------------------- shared UI

function Card({ title, action, children, className = "" }: { title?: ReactNode; action?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <h3>{title}</h3>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

function Progress({ value, color = "var(--accent)" }: { value: number; color?: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  return (
    <div className="progress">
      <div style={{ width: `${pct}%`, background: color }} />
    </div>
  );
}

function Stat({ label, value, hint, icon }: { label: string; value: ReactNode; hint?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="card stat">
      <div className="stat-label">
        {icon}
        {label}
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="muted small">{hint}</div>}
    </div>
  );
}

const pct = (n: number) => `${Math.round(n * 100)}%`;

function heatColor(p: number, has: boolean) {
  if (!has) return "var(--cell)";
  if (p === 0) return "#3b1d24";
  if (p < 0.5) return "#14532d";
  if (p < 0.875) return "#16a34a";
  return "#4ade80";
}

// ---------------------------------------------------------------- header

function PlanHeader({ state, today }: { state: State; today: string }) {
  const total = totalDays(state);
  const n = dayNumber(state, today);
  const before = n < 1;
  const after = n > total;
  const month = planMonth(state, today);
  return (
    <div className="plan-header card">
      <div>
        <div className="eyebrow">
          {before ? "Plan starts soon" : after ? "Plan complete" : `Month ${month} — ${MONTH_THEMES[month]}`}
        </div>
        <h1>
          {before ? `Starts ${fmt(state.startDate)}` : after ? "90 days done 🏆" : (
            <>
              Day {n} <span className="muted">/ {total}</span>
            </>
          )}
        </h1>
        <div className="muted small">
          {fmt(state.startDate, { day: "numeric", month: "short", year: "numeric" })} →{" "}
          {fmt(state.endDate, { day: "numeric", month: "short", year: "numeric" })}
          {!before && !after && ` · ${total - n} days left`}
        </div>
      </div>
      <div className="plan-progress">
        <Progress value={Math.max(0, Math.min(n, total)) / total} />
        <div className="months">
          {[1, 2, 3].map((m) => (
            <span key={m} className={m === month && !before && !after ? "on" : ""}>
              M{m}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- dashboard

function Dashboard({ state, update, today }: { state: State; update: Update; today: string }) {
  const [day, setDay] = useState(today);
  const score = dayScore(state, day);
  const checked = new Set(state.checks[day] ?? []);

  const toggle = (id: string) =>
    update((s) => {
      const set = new Set(s.checks[day] ?? []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      s.checks[day] = [...set];
    });

  const last7 = useMemo(() => {
    let sum = 0;
    let n = 0;
    for (let i = 0; i < 7; i++) {
      const k = addDays(today, -i);
      if (k < state.startDate) break;
      sum += dayScore(state, k).pct;
      n++;
    }
    return n ? sum / n : 0;
  }, [state, today]);

  const strongDays = useMemo(() => {
    let strong = 0;
    let count = 0;
    for (let k = state.startDate; k <= today; k = addDays(k, 1)) {
      const sc = dayScore(state, k);
      const isStrong = sc.total > 0 && sc.done >= sc.total - 1;
      // Today only counts once it is already strong; it isn't over yet.
      if (k === today && !isStrong) continue;
      count++;
      if (isStrong) strong++;
    }
    return { strong, count };
  }, [state, today]);

  const chart = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const first = addDays(today, -13) < state.startDate ? state.startDate : addDays(today, -13);
        const k = addDays(first, i);
        return { day: fmt(k, { day: "numeric", month: "short" }), score: Math.round(dayScore(state, k).pct * 100) };
      }),
    [state, today],
  );

  const cleanStreak = streak(state, "clean", today);
  const ws = weekStart(today);
  const week = state.weeks[ws];
  const target = outreachTarget(planMonth(state, today));

  return (
    <div className="grid">
      <div className="stats">
        <Stat icon={<Check size={16} />} label="Today" value={`${dayScore(state, today).done}/${dayScore(state, today).total}`} hint="habits done" />
        <Stat icon={<Flame size={16} />} label="Clean streak" value={`${cleanStreak} days`} hint="no porn / scroll / cigarette" />
        <Stat icon={<CalendarDays size={16} />} label="Last 7 days" value={pct(last7)} hint="average completion" />
        <Stat
          icon={<Trophy size={16} />}
          label="Strong days"
          value={strongDays.count > 0 ? pct(strongDays.strong / strongDays.count) : "—"}
          hint={`${strongDays.strong} of ${Math.max(0, strongDays.count)} days ≥ 7/8 · goal 80%`}
        />
      </div>

      <Card
        className="span-2"
        title={day === today ? "Today's checklist" : fmt(day)}
        action={
          <div className="day-nav">
            <button className="icon-btn" onClick={() => setDay(addDays(day, -1))} aria-label="Previous day">
              <ChevronLeft size={18} />
            </button>
            <button className="ghost small" onClick={() => setDay(today)} disabled={day === today}>
              Today
            </button>
            <button className="icon-btn" onClick={() => setDay(addDays(day, 1))} disabled={day >= today} aria-label="Next day">
              <ChevronRight size={18} />
            </button>
          </div>
        }
      >
        <div className="score-row">
          <div className="ring" style={{ ["--p" as string]: score.pct }}>
            <span>{pct(score.pct)}</span>
          </div>
          <div className="muted">
            {score.done === score.total && score.total > 0
              ? "Perfect day. Keep going!"
              : score.done >= score.total - 1 && score.total > 0
                ? "Strong day — one left."
                : `${score.total - score.done} habits left. Don't let two bad days in a row happen.`}
          </div>
        </div>
        <ul className="checklist">
          {state.habits.map((h) => {
            const due = scheduled(h, day);
            const on = checked.has(h.id);
            return (
              <li key={h.id}>
                <button className={`check ${on ? "on" : ""} ${due ? "" : "rest"}`} onClick={() => toggle(h.id)}>
                  <span className="box" style={{ borderColor: AREA_COLORS[h.area] }}>
                    {on && <Check size={14} strokeWidth={3} />}
                  </span>
                  <span className="check-name">{h.name}</span>
                  <span className="tag" style={{ color: AREA_COLORS[h.area] }}>
                    {due ? h.area : "Rest day"}
                  </span>
                  <span className="muted small streak">
                    <Flame size={13} /> {streak(state, h.id, today)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Card>

      <Card title="This week">
        <div className="mini-metrics">
          <div>
            <div className="muted small">Outreach messages</div>
            <div className="big">
              {week?.outreach ?? 0}
              <span className="muted"> / {target || "—"}</span>
            </div>
            {target > 0 && <Progress value={(week?.outreach ?? 0) / target} color={AREA_COLORS.Money} />}
          </div>
          <div>
            <div className="muted small">Deep work hours</div>
            <div className="big">
              {week?.deepHours ?? 0}
              <span className="muted"> / 15</span>
            </div>
            <Progress value={(week?.deepHours ?? 0) / 15} color={AREA_COLORS.Skill} />
          </div>
          <div>
            <div className="muted small">Workouts</div>
            <div className="big">
              {Array.from({ length: 7 }, (_, i) => addDays(ws, i)).filter((k) => (state.checks[k] ?? []).includes("sport")).length}
              <span className="muted"> / 6</span>
            </div>
          </div>
        </div>
      </Card>

      <Card title="Daily completion" className="span-2">
        <div className="chart">
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={chart}>
              <CartesianGrid stroke="#1f2430" vertical={false} />
              <XAxis dataKey="day" tick={{ fill: "#8b93a7", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis domain={[0, 100]} tick={{ fill: "#8b93a7", fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
              <Tooltip cursor={{ fill: "#ffffff08" }} contentStyle={{ background: "#141821", border: "1px solid #252b38", borderRadius: 8 }} formatter={(v) => [`${v}%`, "Completion"]} />
              <Bar dataKey="score" fill="#22c55e" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card title="90-day heatmap">
        <Heatmap state={state} today={today} />
      </Card>

      <Card title="Goals at a glance" className="span-3">
        <div className="goal-glance">
          {state.goals.map((g) => (
            <div key={g.id}>
              <div className="row-between small">
                <span>{g.title}</span>
                <span className="muted">
                  {g.current}/{g.target} {g.unit}
                </span>
              </div>
              <Progress value={goalProgress(g)} color={AREA_COLORS[g.area]} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Heatmap({ state, today }: { state: State; today: string }) {
  const days = Array.from({ length: totalDays(state) }, (_, i) => addDays(state.startDate, i));
  return (
    <div>
      <div className="heatmap">
        {days.map((k) => {
          const sc = dayScore(state, k);
          const past = k <= today;
          return (
            <div
              key={k}
              className={`cell ${k === today ? "today" : ""}`}
              style={{ background: heatColor(sc.pct, past) }}
              title={`${fmt(k)} — ${past ? `${sc.done}/${sc.total}` : "upcoming"}`}
            />
          );
        })}
      </div>
      <div className="legend muted small">
        <span>Missed</span>
        {[0, 0.3, 0.7, 1].map((p) => (
          <i key={p} style={{ background: heatColor(p, true) }} />
        ))}
        <span>Perfect</span>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- habits

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function HabitsPage({ state, update, today }: { state: State; update: Update; today: string }) {
  const [editing, setEditing] = useState<Habit | null>(null);
  const days = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6));
  const from30 = addDays(today, -29) < state.startDate ? state.startDate : addDays(today, -29);

  const toggle = (k: string, id: string) =>
    update((s) => {
      const set = new Set(s.checks[k] ?? []);
      if (set.has(id)) set.delete(id);
      else set.add(id);
      s.checks[k] = [...set];
    });

  return (
    <div className="grid">
      <Card
        className="span-3"
        title="Habits — last 7 days"
        action={
          <button className="primary" onClick={() => setEditing({ id: "", name: "", area: "Discipline", days: [0, 1, 2, 3, 4, 5, 6] })}>
            <Plus size={16} /> New habit
          </button>
        }
      >
        <div className="table-wrap">
          <table className="habit-table">
            <thead>
              <tr>
                <th>Habit</th>
                {days.map((k) => (
                  <th key={k} className={k === today ? "today" : ""}>
                    {fmt(k, { weekday: "short" })}
                    <div className="muted small">{fmt(k, { day: "numeric" })}</div>
                  </th>
                ))}
                <th>Streak</th>
                <th>Best</th>
                <th>30d</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {state.habits.map((h) => (
                <tr key={h.id}>
                  <td>
                    <div className="habit-name">
                      <i style={{ background: AREA_COLORS[h.area] }} />
                      {h.name}
                    </div>
                  </td>
                  {days.map((k) => {
                    const on = (state.checks[k] ?? []).includes(h.id);
                    const due = scheduled(h, k);
                    return (
                      <td key={k}>
                        <button
                          className={`dot ${on ? "on" : ""} ${due ? "" : "rest"}`}
                          style={on ? { background: AREA_COLORS[h.area], borderColor: AREA_COLORS[h.area] } : undefined}
                          onClick={() => toggle(k, h.id)}
                          aria-label={`${h.name} ${k}`}
                        >
                          {on && <Check size={12} strokeWidth={3} />}
                        </button>
                      </td>
                    );
                  })}
                  <td>
                    <Flame size={13} className="flame" /> {streak(state, h.id, today)}
                  </td>
                  <td className="muted">{bestStreak(state, h.id, today)}</td>
                  <td>{pct(habitRate(state, h.id, from30, today))}</td>
                  <td>
                    <button className="icon-btn" onClick={() => setEditing(h)} aria-label="Edit">
                      <Pencil size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Faded circles are rest days (not scheduled) — they never break a streak.</p>
      </Card>

      {editing && (
        <HabitEditor
          habit={editing}
          onClose={() => setEditing(null)}
          onSave={(h) => {
            update((s) => {
              if (h.id) s.habits = s.habits.map((x) => (x.id === h.id ? h : x));
              else s.habits.push({ ...h, id: uid() });
            });
            setEditing(null);
          }}
          onDelete={
            editing.id
              ? () => {
                  if (!confirm(`Delete "${editing.name}" and its history?`)) return;
                  update((s) => {
                    s.habits = s.habits.filter((x) => x.id !== editing.id);
                    for (const k of Object.keys(s.checks)) s.checks[k] = s.checks[k].filter((id) => id !== editing.id);
                  });
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function HabitEditor({ habit, onSave, onClose, onDelete }: { habit: Habit; onSave: (h: Habit) => void; onClose: () => void; onDelete?: () => void }) {
  const [h, setH] = useState(habit);
  return (
    <Modal title={habit.id ? "Edit habit" : "New habit"} onClose={onClose}>
      <label>
        Name
        <input value={h.name} onChange={(e) => setH({ ...h, name: e.target.value })} autoFocus />
      </label>
      <label>
        Area
        <select value={h.area} onChange={(e) => setH({ ...h, area: e.target.value as Area })}>
          {AREAS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
      </label>
      <div>
        <div className="label">Days</div>
        <div className="dow">
          {DOW.map((d, i) => (
            <button
              key={d}
              className={h.days.includes(i) ? "on" : ""}
              onClick={() => setH({ ...h, days: h.days.includes(i) ? h.days.filter((x) => x !== i) : [...h.days, i].sort() })}
            >
              {d}
            </button>
          ))}
        </div>
      </div>
      <div className="modal-actions">
        {onDelete && (
          <button className="danger" onClick={onDelete}>
            <Trash2 size={15} /> Delete
          </button>
        )}
        <span style={{ flex: 1 }} />
        <button className="ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="primary" disabled={!h.name.trim() || h.days.length === 0} onClick={() => onSave({ ...h, name: h.name.trim() })}>
          Save
        </button>
      </div>
    </Modal>
  );
}

function Modal({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="modal-bg" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal card">
        <h3>{title}</h3>
        <div className="form">{children}</div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- goals

function goalProgress(g: Goal) {
  const span = g.target - g.start;
  return span === 0 ? 1 : (g.current - g.start) / span;
}

function GoalsPage({ state, update, today }: { state: State; update: Update; today: string }) {
  const [editing, setEditing] = useState<Goal | null>(null);
  const month = planMonth(state, today);
  const setCurrent = (id: string, v: number) =>
    update((s) => {
      const g = s.goals.find((x) => x.id === id);
      if (g) g.current = Math.round(v * 100) / 100;
    });

  return (
    <div className="grid">
      <Card
        className="span-2"
        title="3-month goals (by 7 March 2027)"
        action={
          <button className="primary" onClick={() => setEditing({ id: "", area: "Discipline", title: "", start: 0, current: 0, target: 10, unit: "" })}>
            <Plus size={16} /> New goal
          </button>
        }
      >
        {AREAS.map((area) => {
          const goals = state.goals.filter((g) => g.area === area);
          if (!goals.length) return null;
          return (
            <div key={area} className="goal-group">
              <div className="goal-area" style={{ color: AREA_COLORS[area] }}>
                {area}
              </div>
              {goals.map((g) => {
                const step = g.target >= 100 ? 50 : g.unit === "kg" ? 0.5 : 1;
                return (
                  <div key={g.id} className="goal">
                    <div className="row-between">
                      <span>{g.title}</span>
                      <span className="goal-ctrl">
                        <button className="icon-btn" onClick={() => setCurrent(g.id, g.current - step)} aria-label="Decrease">
                          <Minus size={14} />
                        </button>
                        <input
                          type="number"
                          value={g.current}
                          step={step}
                          onChange={(e) => setCurrent(g.id, Number(e.target.value) || 0)}
                        />
                        <span className="muted small">
                          / {g.target} {g.unit}
                        </span>
                        <button className="icon-btn" onClick={() => setCurrent(g.id, g.current + step)} aria-label="Increase">
                          <Plus size={14} />
                        </button>
                        <button className="icon-btn" onClick={() => setEditing(g)} aria-label="Edit goal">
                          <Pencil size={14} />
                        </button>
                      </span>
                    </div>
                    <Progress value={goalProgress(g)} color={AREA_COLORS[g.area]} />
                  </div>
                );
              })}
            </div>
          );
        })}
      </Card>

      <Card title="Monthly milestones">
        {([1, 2, 3] as const).map((m) => {
          const items = state.milestones.filter((x) => x.month === m);
          const done = items.filter((x) => x.done).length;
          return (
            <div key={m} className={`milestones ${m === month ? "current" : ""}`}>
              <div className="row-between">
                <strong>
                  Month {m} · {MONTH_THEMES[m]}
                </strong>
                <span className="muted small">
                  {done}/{items.length}
                </span>
              </div>
              <ul>
                {items.map((x) => (
                  <li key={x.id}>
                    <label className="ms">
                      <input
                        type="checkbox"
                        checked={x.done}
                        onChange={() =>
                          update((s) => {
                            const t = s.milestones.find((y) => y.id === x.id);
                            if (t) t.done = !t.done;
                          })
                        }
                      />
                      <span className={x.done ? "struck" : ""}>{x.text}</span>
                    </label>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </Card>

      {editing && (
        <GoalEditor
          goal={editing}
          onClose={() => setEditing(null)}
          onSave={(g) => {
            update((s) => {
              if (g.id) s.goals = s.goals.map((x) => (x.id === g.id ? g : x));
              else s.goals.push({ ...g, id: uid() });
            });
            setEditing(null);
          }}
          onDelete={
            editing.id
              ? () => {
                  update((s) => {
                    s.goals = s.goals.filter((x) => x.id !== editing.id);
                  });
                  setEditing(null);
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function GoalEditor({ goal, onSave, onClose, onDelete }: { goal: Goal; onSave: (g: Goal) => void; onClose: () => void; onDelete?: () => void }) {
  const [g, setG] = useState(goal);
  const num = (k: "start" | "current" | "target") => (
    <label>
      {k[0].toUpperCase() + k.slice(1)}
      <input type="number" value={g[k]} onChange={(e) => setG({ ...g, [k]: Number(e.target.value) || 0 })} />
    </label>
  );
  return (
    <Modal title={goal.id ? "Edit goal" : "New goal"} onClose={onClose}>
      <label>
        Goal
        <input value={g.title} onChange={(e) => setG({ ...g, title: e.target.value })} autoFocus />
      </label>
      <div className="form-row">
        <label>
          Area
          <select value={g.area} onChange={(e) => setG({ ...g, area: e.target.value as Area })}>
            {AREAS.map((a) => (
              <option key={a}>{a}</option>
            ))}
          </select>
        </label>
        <label>
          Unit
          <input value={g.unit} onChange={(e) => setG({ ...g, unit: e.target.value })} placeholder="reps, $, kg…" />
        </label>
      </div>
      <div className="form-row">
        {num("start")}
        {num("current")}
        {num("target")}
      </div>
      <div className="modal-actions">
        {onDelete && (
          <button className="danger" onClick={onDelete}>
            <Trash2 size={15} /> Delete
          </button>
        )}
        <span style={{ flex: 1 }} />
        <button className="ghost" onClick={onClose}>
          Cancel
        </button>
        <button className="primary" disabled={!g.title.trim()} onClick={() => onSave({ ...g, title: g.title.trim() })}>
          Save
        </button>
      </div>
    </Modal>
  );
}

// ---------------------------------------------------------------- weekly review

const EMPTY_WEEK: WeekLog = { outreach: 0, deepHours: 0, wins: "", lessons: "", focus: "" };

function WeekPage({ state, update, today }: { state: State; update: Update; today: string }) {
  const [ws, setWs] = useState(weekStart(today));
  const log = state.weeks[ws] ?? EMPTY_WEEK;
  const days = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const end = days[6];
  const month = planMonth(state, ws < state.startDate ? state.startDate : ws);
  const target = outreachTarget(month);

  const set = <K extends keyof WeekLog>(k: K, v: WeekLog[K]) =>
    update((s) => {
      s.weeks[ws] = { ...(s.weeks[ws] ?? EMPTY_WEEK), [k]: v };
    });

  const counted = days.filter((k) => k >= state.startDate && k <= today);
  const avg = counted.reduce((a, k) => a + dayScore(state, k).pct, 0) / Math.max(1, counted.length);
  const salat = days.filter((k) => (state.checks[k] ?? []).includes("salat")).length;
  const fajr = days.filter((k) => (state.checks[k] ?? []).includes("fajr")).length;
  const sport = days.filter((k) => (state.checks[k] ?? []).includes("sport")).length;
  const clean = days.filter((k) => (state.checks[k] ?? []).includes("clean")).length;

  return (
    <div className="grid">
      <Card
        className="span-3"
        title={`Week of ${fmt(ws, { day: "numeric", month: "short" })} – ${fmt(end, { day: "numeric", month: "short" })}`}
        action={
          <div className="day-nav">
            <button className="icon-btn" onClick={() => setWs(addDays(ws, -7))} aria-label="Previous week">
              <ChevronLeft size={18} />
            </button>
            <button className="ghost small" onClick={() => setWs(weekStart(today))}>
              This week
            </button>
            <button className="icon-btn" onClick={() => setWs(addDays(ws, 7))} disabled={addDays(ws, 7) > today} aria-label="Next week">
              <ChevronRight size={18} />
            </button>
          </div>
        }
      >
        <div className="stats inner">
          <Stat label="Habit completion" value={pct(avg)} />
          <Stat label="Fajr in jama'a" value={`${fajr}/7`} />
          <Stat label="Days with 5 prayers" value={`${salat}/7`} />
          <Stat label="Workouts" value={`${sport}/6`} />
          <Stat label="Clean days" value={`${clean}/7`} />
        </div>
      </Card>

      <Card title="Numbers you log">
        <div className="form">
          <label>
            Outreach messages sent {target > 0 && <span className="muted small">(target {target})</span>}
            <input type="number" min={0} value={log.outreach} onChange={(e) => set("outreach", Number(e.target.value) || 0)} />
          </label>
          {target > 0 && <Progress value={log.outreach / target} color={AREA_COLORS.Money} />}
          <label>
            Deep work hours <span className="muted small">(target 15)</span>
            <input type="number" min={0} step={0.5} value={log.deepHours} onChange={(e) => set("deepHours", Number(e.target.value) || 0)} />
          </label>
          <Progress value={log.deepHours / 15} color={AREA_COLORS.Skill} />
        </div>
      </Card>

      <Card title="Sunday review" className="span-2">
        <div className="form">
          <label>
            What went well this week?
            <textarea rows={3} value={log.wins} onChange={(e) => set("wins", e.target.value)} />
          </label>
          <label>
            What didn't work, and why?
            <textarea rows={3} value={log.lessons} onChange={(e) => set("lessons", e.target.value)} />
          </label>
          <label>
            Main focus for next week
            <textarea rows={2} value={log.focus} onChange={(e) => set("focus", e.target.value)} />
          </label>
        </div>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- body

function BodyPage({ state, update, today }: { state: State; update: Update; today: string }) {
  const [entry, setEntry] = useState<BodyEntry>({ date: today });
  const sorted = [...state.body].sort((a, b) => a.date.localeCompare(b.date));
  const data = sorted.map((e) => ({ ...e, label: fmt(e.date, { day: "numeric", month: "short" }) }));
  const numField = (k: "weight" | "pullups" | "dips" | "pushups", label: string, step = 1) => (
    <label>
      {label}
      <input
        type="number"
        step={step}
        value={entry[k] ?? ""}
        onChange={(e) => setEntry({ ...entry, [k]: e.target.value === "" ? undefined : Number(e.target.value) })}
      />
    </label>
  );

  const save = () => {
    update((s) => {
      s.body = s.body.filter((x) => x.date !== entry.date).concat(entry);
      const last = (k: keyof BodyEntry) => entry[k] as number | undefined;
      const map: [string, keyof BodyEntry][] = [
        ["g-pull", "pullups"],
        ["g-dips", "dips"],
        ["g-push", "pushups"],
        ["g-weight", "weight"],
      ];
      // A new test result also moves the matching goal.
      for (const [gid, k] of map) {
        const v = last(k);
        const g = s.goals.find((x) => x.id === gid);
        if (g && v !== undefined) g.current = k === "weight" ? v : Math.max(g.current, v);
      }
    });
    setEntry({ date: today });
  };

  return (
    <div className="grid">
      <Card title="Log a test">
        <div className="form">
          <label>
            Date
            <input type="date" value={entry.date} max={today} onChange={(e) => setEntry({ ...entry, date: e.target.value })} />
          </label>
          <div className="form-row">
            {numField("weight", "Weight (kg)", 0.1)}
            {numField("pullups", "Pull-ups")}
          </div>
          <div className="form-row">
            {numField("dips", "Dips")}
            {numField("pushups", "Push-ups")}
          </div>
          <button className="primary" onClick={save} disabled={!entry.date}>
            Save entry
          </button>
          <p className="muted small">Test your max reps once a week. Saving updates your Body goals.</p>
        </div>
      </Card>

      <Card title="Strength progress" className="span-2">
        {data.length === 0 ? (
          <p className="muted">No entries yet — log your first max test.</p>
        ) : (
          <div className="chart">
            <ResponsiveContainer width="100%" height={260}>
              <LineChart data={data}>
                <CartesianGrid stroke="#1f2430" vertical={false} />
                <XAxis dataKey="label" tick={{ fill: "#8b93a7", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: "#8b93a7", fontSize: 11 }} axisLine={false} tickLine={false} width={30} />
                <Tooltip contentStyle={{ background: "#141821", border: "1px solid #252b38", borderRadius: 8 }} />
                <Line dataKey="pullups" name="Pull-ups" stroke="#f97316" strokeWidth={2} connectNulls />
                <Line dataKey="dips" name="Dips" stroke="#60a5fa" strokeWidth={2} connectNulls />
                <Line dataKey="pushups" name="Push-ups" stroke="#a78bfa" strokeWidth={2} connectNulls />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>

      {sorted.length > 0 && (
        <Card title="History" className="span-3">
          <div className="table-wrap">
            <table className="simple">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Weight</th>
                  <th>Pull-ups</th>
                  <th>Dips</th>
                  <th>Push-ups</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {[...sorted].reverse().map((e) => (
                  <tr key={e.date}>
                    <td>{fmt(e.date)}</td>
                    <td>{e.weight ?? "—"}</td>
                    <td>{e.pullups ?? "—"}</td>
                    <td>{e.dips ?? "—"}</td>
                    <td>{e.pushups ?? "—"}</td>
                    <td>
                      <button
                        className="icon-btn"
                        aria-label="Delete entry"
                        onClick={() =>
                          update((s) => {
                            s.body = s.body.filter((x) => x.date !== e.date);
                          })
                        }
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- settings

function SettingsPage({ state, replace }: { state: State; replace: (s: State) => void }) {
  const file = useRef<HTMLInputElement>(null);

  const exportData = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `tracker-backup-${todayKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const importData = async (f: File) => {
    try {
      const parsed = JSON.parse(await f.text()) as State;
      if (parsed.version !== 1 || !Array.isArray(parsed.habits)) throw new Error("bad file");
      replace(parsed);
      alert("Backup restored.");
    } catch {
      alert("That file is not a valid tracker backup.");
    }
  };

  return (
    <div className="grid">
      <Card title="Your data" className="span-2">
        <p className="muted">
          Everything is saved in this browser only. Download a backup every Sunday, and use it to move your data to another phone or computer.
        </p>
        <div className="btn-row">
          <button className="primary" onClick={exportData}>
            <Download size={16} /> Download backup
          </button>
          <button className="ghost" onClick={() => file.current?.click()}>
            <Upload size={16} /> Restore backup
          </button>
          <input ref={file} type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && importData(e.target.files[0])} />
        </div>
      </Card>
      <Card title="Reset">
        <p className="muted">Erase everything and start again from the default 90-day plan.</p>
        <button
          className="danger"
          onClick={() => {
            if (confirm("Erase all your data? Download a backup first if you want to keep it.")) replace(defaultState());
          }}
        >
          <Trash2 size={16} /> Reset all data
        </button>
      </Card>
    </div>
  );
}
