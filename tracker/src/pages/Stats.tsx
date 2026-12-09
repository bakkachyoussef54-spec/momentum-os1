import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { AlertTriangle, BarChart3, CalendarDays, CheckCheck, Flame, ListChecks, Plus, Sparkles, Trophy } from "lucide-react";
import { AreaTag, Card, EmptyState, ProgressBar, StatCard } from "../components/ui";
import { AREAS, PLAN_START } from "../lib/defaults";
import { fmtLong } from "../lib/dates";
import { fmtPct } from "../lib/stats";
import { bestWeekday, habitInsights, mostMissed, overview, weekdayAverages } from "../lib/insights";
import { useStore } from "../lib/store";
import { useTheme } from "../lib/theme";

export default function Stats() {
  const { data, today } = useStore();
  const { chart } = useTheme();

  if (!data.habits.length)
    return (
      <Card>
        <EmptyState
          icon={<ListChecks size={20} />}
          title="No habits to analyse"
          text="Stats are built from your daily check-ins. Add a habit to get started."
          action={<a className="btn btn-primary" href="#/habits/new"><Plus size={16} /> Add a habit</a>}
        />
      </Card>
    );

  const list = habitInsights(data, today);
  const missed = mostMissed(list);
  const weekdays = weekdayAverages(data, today);
  const best = bestWeekday(weekdays);
  const ov = overview(data, today);
  const topStreak = [...list].sort((a, b) => b.best - a.best)[0];
  const notStarted = today < PLAN_START;
  const sorted = [...list].sort((a, b) => (b.rate ?? -1) - (a.rate ?? -1));

  return (
    <div className="stack">
      {notStarted && <p className="notice">The plan starts on {fmtLong(PLAN_START)}. Stats fill in as you check in.</p>}

      <div className="grid-4">
        <StatCard
          icon={<CheckCheck size={16} />}
          label="Overall completion"
          value={fmtPct(ov.completion)}
          progress={ov.completion ?? 0}
          sub={ov.finishedDays ? `Across ${ov.finishedDays} finished day${ov.finishedDays === 1 ? "" : "s"}` : "No finished days yet"}
        />
        <StatCard
          icon={<Trophy size={16} />}
          tone={AREAS.money.color}
          label="Best streak"
          value={<>{topStreak?.best ?? 0}<span className="of"> days</span></>}
          sub={topStreak && topStreak.best ? topStreak.habit.name : "Check in to start a streak"}
        />
        <StatCard
          icon={<AlertTriangle size={16} />}
          tone={AREAS.body.color}
          label="Most missed habit"
          value={missed ? <span className="stat-text">{missed.habit.name}</span> : <span className="stat-text">None yet</span>}
          sub={missed ? `Missed ${missed.missed} of ${missed.scheduled} scheduled days` : "No misses on finished days"}
        />
        <StatCard
          icon={<CalendarDays size={16} />}
          tone={AREAS.english.color}
          label="Best day of week"
          value={best ? <span className="stat-text">{best.name}</span> : <span className="stat-text">Not enough data</span>}
          sub={best ? `${fmtPct(best.pct)} average completion` : "Needs at least one finished day"}
        />
      </div>

      <div className="grid-main">
        <Card title="Per-habit performance" subtitle="Since Day 1 · today counts once it's done">
          <div className="table-scroll">
            <table className="table stats-table">
              <thead>
                <tr>
                  <th className="left">Habit</th>
                  <th className="left">Completion</th>
                  <th title="Last 30 days">30d</th>
                  <th title="Current streak">Streak</th>
                  <th title="Best streak">Best</th>
                  <th title="Missed on finished scheduled days">Missed</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((x) => (
                  <tr key={x.habit.id} className={missed?.habit.id === x.habit.id ? "row-warn" : ""}>
                    <td className="left">
                      <div className="habit-cell">
                        <span className="habit-name">{x.habit.name}</span>
                        <AreaTag area={x.habit.area} />
                      </div>
                    </td>
                    <td className="left completion-cell">
                      <div className="completion-bar">
                        <ProgressBar value={x.rate ?? 0} color={AREAS[x.habit.area].color} thin label={`${x.habit.name} completion`} />
                        <span className="num">{fmtPct(x.rate)}</span>
                      </div>
                    </td>
                    <td className="num muted">{fmtPct(x.rate30)}</td>
                    <td className="num">
                      <span className={`streak ${x.current ? "on" : ""}`}>
                        <Flame size={13} /> {x.current}
                      </span>
                    </td>
                    <td className="num">{x.best}</td>
                    <td className="num muted">{x.missed}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <div className="stack">
          <Card title="Completion by weekday" subtitle="Average over finished days">
            {weekdays.some((w) => w.pct != null) ? (
              <div className="chart">
                <ResponsiveContainer width="100%" height="100%" initialDimension={{ width: 1, height: 1 }}>
                  <BarChart data={weekdays.map((w) => ({ ...w, value: Math.round((w.pct ?? 0) * 100) }))} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke={chart.grid} />
                    <XAxis dataKey="short" tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} />
                    <YAxis domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: chart.axis, fontSize: 11 }} tickLine={false} axisLine={false} unit="%" />
                    <Tooltip
                      cursor={{ fill: chart.cursor }}
                      contentStyle={{ background: chart.tooltipBg, border: `1px solid ${chart.tooltipBorder}`, borderRadius: 12, color: chart.tooltipText }}
                      labelStyle={{ color: chart.tooltipText, fontWeight: 600 }}
                      labelFormatter={(_, p) => p?.[0]?.payload.name ?? ""}
                      formatter={(v, _n, p) => [`${v}% · ${p.payload.days} day${p.payload.days === 1 ? "" : "s"}`, "Average"]}
                    />
                    <Bar dataKey="value" radius={[6, 6, 0, 0]} maxBarSize={32} animationDuration={600}>
                      {weekdays.map((w) => (
                        <Cell key={w.wd} fill={best?.wd === w.wd ? chart.barToday : chart.barBase} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            ) : (
              <EmptyState icon={<BarChart3 size={20} />} title="Not enough data yet" text="Finish your first day to see which weekdays you're strongest on." />
            )}
          </Card>

          <Card title="Totals" subtitle="Whole plan so far">
            <div className="kv kv-flush">
              <span>Check-ins</span><span className="num">{ov.checkins}</span>
              <span>Strong days</span><span className="num">{ov.strongDays}</span>
              <span>Perfect days</span><span className="num">{ov.perfectDays}</span>
              <span>Finished days</span><span className="num">{ov.finishedDays}</span>
            </div>
            {ov.perfectDays > 0 && (
              <p className="muted small kv-note">
                <Sparkles size={13} /> {ov.perfectDays} perfect day{ov.perfectDays === 1 ? "" : "s"}. Keep stacking them.
              </p>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
