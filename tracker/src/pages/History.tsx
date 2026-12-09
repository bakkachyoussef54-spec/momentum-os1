import { useEffect, useState } from "react";
import { Archive, Check, ChevronRight, Lock, Minus, Trophy, X } from "lucide-react";
import { AreaTag, Card, EmptyState, Modal, ProgressBar, Ring, StatCard } from "../components/ui";
import { addDays, diffDays, fmt, fmtLong, minKey, range, weekStart, type DateKey } from "../lib/dates";
import { AREAS, PLAN_END, PLAN_START } from "../lib/defaults";
import { avgCompletion, dayStats, fmtPct, isDone, isScheduled, isStrong } from "../lib/stats";
import { HabitIcon } from "../lib/icons";
import { useStore } from "../lib/store";

type Filter = "all" | "strong" | "missed";

function useNarrow(query = "(max-width: 1100px)") {
  const [narrow, setNarrow] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const m = window.matchMedia(query);
    const on = () => setNarrow(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, [query]);
  return narrow;
}

/** Read-only archive of every finished day (today isn't listed until it ends). */
export default function History() {
  const { data, today, started } = useStore();
  const [filter, setFilter] = useState<Filter>("all");
  const [selected, setSelected] = useState<DateKey | null>(null);
  const narrow = useNarrow();

  const last = minKey(addDays(today, -1), PLAN_END);
  const days = started && last >= PLAN_START ? range(PLAN_START, last).reverse() : [];
  const tracked = days.filter((k) => dayStats(data, k).total > 0);
  const strongDays = tracked.filter((k) => isStrong(data, k));
  const perfect = tracked.filter((k) => dayStats(data, k).pct >= 1);
  const list = days.filter((k) => (filter === "strong" ? isStrong(data, k) : filter === "missed" ? !isStrong(data, k) : true));
  const current = selected && days.includes(selected) ? selected : !narrow ? (list[0] ?? null) : null;

  if (!days.length)
    return (
      <Card>
        <EmptyState
          icon={<Archive size={20} />}
          title="No finished days yet"
          text={
            started
              ? "Your history fills in at midnight, when each day ends and locks. Come back tomorrow."
              : "Start your 90 days, then every finished day is archived here: completion, Strong Day, and which habits you did."
          }
          action={!started ? <a className="btn btn-primary" href="#/dashboard">Go to today</a> : undefined}
        />
      </Card>
    );

  return (
    <div className="stack">
      <div className="grid-4">
        <StatCard icon={<Archive size={16} />} label="Days archived" value={days.length} sub={`Since ${fmt(PLAN_START, { month: "short", day: "numeric" })}`} />
        <StatCard
          icon={<Trophy size={16} />}
          tone="#facc15"
          label="Strong days"
          value={<>{strongDays.length}<span className="of">/{tracked.length}</span></>}
          progress={tracked.length ? strongDays.length / tracked.length : 0}
          sub="≥7/8 habits · goal 80%"
        />
        <StatCard icon={<Check size={16} />} tone="#22c55e" label="Perfect days" value={perfect.length} sub="Every scheduled habit done" />
        <StatCard
          icon={<Minus size={16} />}
          tone="#8b5cf6"
          label="Average"
          value={fmtPct(avgCompletion(data, days))}
          progress={avgCompletion(data, days) ?? 0}
          sub="Daily completion, finished days"
        />
      </div>

      <div className="history-layout">
        <Card
          title="Past days"
          subtitle={
            <>
              <Lock size={11} className="inline-icon" /> Read-only. Days lock when they end.
            </>
          }
          action={
            <div className="segmented" role="group" aria-label="Filter days">
              {(["all", "strong", "missed"] as const).map((f) => (
                <button key={f} className={filter === f ? "on" : ""} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                  {f === "all" ? "All" : f === "strong" ? "Strong" : "Not strong"}
                </button>
              ))}
            </div>
          }
        >
          {list.length ? (
            <ul className="history-list">
              {list.map((k) => {
                const s = dayStats(data, k);
                const strong = isStrong(data, k);
                const n = diffDays(PLAN_START, k) + 1;
                return (
                  <li key={k}>
                    <button className={`history-row ${current === k ? "on" : ""}`} onClick={() => setSelected(k)} aria-label={`Day ${n}, ${fmtLong(k)}: ${Math.round(s.pct * 100)}%, ${s.done} of ${s.total} habits${strong ? ", Strong Day" : ""}`}>
                      <span className="history-day">
                        <small>Day</small>
                        <strong className="num">{n}</strong>
                      </span>
                      <span className="history-date">
                        <span className="history-date-main">{fmt(k, { weekday: "long" })}</span>
                        <span className="muted small">{fmt(k, { month: "short", day: "numeric", year: "numeric" })}</span>
                      </span>
                      <span className="history-bar">
                        <ProgressBar value={s.pct} thin label={`Day ${n} completion`} />
                        <span className="num">{Math.round(s.pct * 100)}%</span>
                      </span>
                      <span className="history-count num">
                        {s.done}/{s.total}
                      </span>
                      {strong ? (
                        <span className="badge-strong"><Trophy size={11} /> Strong</span>
                      ) : (
                        <span className="badge-weak">{s.total ? "Not strong" : "Rest"}</span>
                      )}
                      <ChevronRight size={16} className="history-chevron" />
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="muted small">No days match this filter.</p>
          )}
        </Card>

        {!narrow && current && (
          <Card className="history-detail" title={fmtLong(current)} subtitle={`Day ${diffDays(PLAN_START, current) + 1} of 90`} action={<span className="pill"><Lock size={12} /> Read-only</span>}>
            <DayDetail date={current} />
          </Card>
        )}
      </div>

      {narrow && current && (
        <Modal title={`Day ${diffDays(PLAN_START, current) + 1} · ${fmt(current, { weekday: "short", month: "short", day: "numeric" })}`} onClose={() => setSelected(null)}>
          <DayDetail date={current} />
        </Modal>
      )}
    </div>
  );
}

function DayDetail({ date }: { date: DateKey }) {
  const { data } = useStore();
  const s = dayStats(data, date);
  const strong = isStrong(data, date);
  const scheduled = data.habits.filter((h) => isScheduled(h, date));
  const rest = data.habits.filter((h) => !isScheduled(h, date));
  const todos = (data.todos ?? []).filter((t) => t.date === date);
  const review = data.reviews[weekStart(date)];

  return (
    <div className="day-detail">
      <div className="day-detail-top">
        <Ring value={s.pct} size={112} stroke={10}>
          <span className="ring-pct ring-pct-sm num">{Math.round(s.pct * 100)}%</span>
          <span className="ring-sub">{s.done}/{s.total} done</span>
        </Ring>
        <div className="day-detail-summary">
          {strong ? <span className="badge-strong lg"><Trophy size={13} /> Strong Day</span> : <span className="badge-weak lg">{s.total ? "Not a Strong Day" : "Rest day"}</span>}
          <p className="muted small">{s.total ? `${s.done} of ${s.total} scheduled habits completed.` : "No habits were scheduled."}</p>
        </div>
      </div>

      {scheduled.length > 0 && (
        <ul className="detail-habits">
          {scheduled.map((h) => {
            const done = isDone(data, h.id, date);
            return (
              <li key={h.id} className={done ? "done" : "missed"}>
                <span className="habit-icon" style={{ ["--area" as string]: AREAS[h.area].color }}>
                  <HabitIcon habit={h} size={15} />
                </span>
                <span className="detail-name">{h.name}</span>
                <AreaTag area={h.area} />
                <span className={`detail-state ${done ? "s-completed" : "s-missed"}`}>
                  {done ? <Check size={13} strokeWidth={3} /> : <X size={13} strokeWidth={3} />} {done ? "Done" : "Missed"}
                </span>
              </li>
            );
          })}
        </ul>
      )}
      {rest.length > 0 && <p className="rest-note">Rest day for: {rest.map((h) => h.name).join(", ")}</p>}

      {todos.length > 0 && (
        <div className="detail-section">
          <h3>To-dos due this day</h3>
          <ul className="detail-todos">
            {todos.map((t) => (
              <li key={t.id} className={t.done ? "done" : ""}>
                {t.done ? <Check size={13} /> : <Minus size={13} />} {t.title}
              </li>
            ))}
          </ul>
        </div>
      )}
      {review && (review.wentWell || review.nextFocus) && (
        <div className="detail-section">
          <h3>That week's review</h3>
          {review.wentWell && <p className="small"><span className="muted">Went well:</span> {review.wentWell}</p>}
          {review.nextFocus && <p className="small"><span className="muted">Focus:</span> {review.nextFocus}</p>}
        </div>
      )}
    </div>
  );
}
