import { useEffect, useState } from "react";
import { Archive, BarChart3, CalendarCheck, Dumbbell, LayoutDashboard, ListTodo, MoreHorizontal, NotebookPen, Rocket, Settings, Target } from "lucide-react";
import { setStartDate } from "../lib/actions";
import { diffDays } from "../lib/dates";
import { MONTHS, PLAN_DAYS, PLAN_END, PLAN_START } from "../lib/defaults";
import { monthFor, planDay } from "../lib/stats";
import { useStore } from "../lib/store";
import { LogoMark } from "./Logo";
import { ThemeToggle } from "./ui";

export type Page = "dashboard" | "habits" | "todo" | "history" | "stats" | "goals" | "review" | "body" | "settings";

export const NAV: { id: Page; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", short: "Today", icon: LayoutDashboard },
  { id: "habits", label: "Habits", short: "Habits", icon: CalendarCheck },
  { id: "todo", label: "To-Do", short: "To-Do", icon: ListTodo },
  { id: "history", label: "History", short: "History", icon: Archive },
  { id: "stats", label: "Stats", short: "Stats", icon: BarChart3 },
  { id: "goals", label: "Goals", short: "Goals", icon: Target },
  { id: "review", label: "Weekly review", short: "Review", icon: NotebookPen },
  { id: "body", label: "Body", short: "Body", icon: Dumbbell },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

/** Pages that get their own tab on phones; the rest live behind "More". */
const PRIMARY: Page[] = ["dashboard", "habits", "todo", "history"];

export function Sidebar({ page }: { page: Page }) {
  const { today } = useStore();
  const day = planDay(today);
  const pct = Math.round((day / PLAN_DAYS) * 100);
  return (
    <aside className="sidebar">
      <a href="#/dashboard" className="brand" aria-label="90-Day Tracker home" title="90-Day Tracker">
        <LogoMark size={36} />
      </a>
      <nav aria-label="Main">
        {NAV.map(({ id, label, icon: Icon }) => (
          <a
            key={id}
            href={`#/${id}`}
            className={`nav-link ${page === id ? "active" : ""}`}
            aria-current={page === id ? "page" : undefined}
            aria-label={label}
            data-tip={label}
          >
            <Icon size={20} />
          </a>
        ))}
      </nav>
      <div className="sidebar-foot">
        <div
          className="side-progress"
          role="progressbar"
          aria-label={`Plan progress: day ${day} of ${PLAN_DAYS}`}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={pct}
          data-tip={`Plan ${pct}% · Day ${day}/${PLAN_DAYS}`}
        >
          <div className="side-progress-track">
            <div style={{ height: `${pct}%` }} />
          </div>
          <span className="num">{pct}%</span>
        </div>
        <ThemeToggle />
      </div>
    </aside>
  );
}

export function TabBar({ page }: { page: Page }) {
  const [more, setMore] = useState(false);
  const extra = NAV.filter((n) => !PRIMARY.includes(n.id));
  const inMore = extra.some((n) => n.id === page);
  useEffect(() => setMore(false), [page]);
  useEffect(() => {
    if (!more) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMore(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [more]);

  return (
    <>
      {more && <div className="more-backdrop" onClick={() => setMore(false)} aria-hidden="true" />}
      {more && (
        <div className="more-sheet" id="more-menu" role="menu" aria-label="More pages">
          {extra.map(({ id, label, icon: Icon }) => (
            <a key={id} role="menuitem" href={`#/${id}`} className={`more-item ${page === id ? "active" : ""}`} aria-current={page === id ? "page" : undefined}>
              <span className="tab-icon"><Icon size={20} /></span>
              <span>{label}</span>
            </a>
          ))}
        </div>
      )}
      <nav className="tabbar" aria-label="Main">
        {NAV.filter((n) => PRIMARY.includes(n.id)).map(({ id, short, icon: Icon }) => (
          <a key={id} href={`#/${id}`} className={`tab ${page === id ? "active" : ""}`} aria-current={page === id ? "page" : undefined}>
            <span className="tab-icon"><Icon size={20} /></span>
            <span>{short}</span>
          </a>
        ))}
        <button
          className={`tab ${inMore || more ? "active" : ""}`}
          aria-expanded={more}
          aria-controls="more-menu"
          onClick={() => setMore((m) => !m)}
        >
          <span className="tab-icon"><MoreHorizontal size={20} /></span>
          <span>{inMore ? NAV.find((n) => n.id === page)!.short : "More"}</span>
        </button>
      </nav>
    </>
  );
}

export function MobileTopBar() {
  return (
    <div className="mobile-top">
      <a href="#/dashboard" className="brand-mobile" aria-label="90-Day Tracker home">
        <LogoMark size={26} />
        <span>90-Day Tracker</span>
      </a>
      <ThemeToggle />
    </div>
  );
}

export function PlanHeader({ title }: { title: string }) {
  const { today, started, update } = useStore();
  const day = planDay(today);
  const month = monthFor(day);
  const beforeStart = today < PLAN_START;
  const afterEnd = today > PLAN_END;
  const daysLeft = beforeStart ? PLAN_DAYS : Math.max(0, diffDays(today, PLAN_END));
  const status = !started
    ? "Not started"
    : beforeStart
      ? `Starts in ${diffDays(today, PLAN_START)} day${diffDays(today, PLAN_START) === 1 ? "" : "s"}`
      : afterEnd
        ? "Plan complete"
        : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;

  return (
    <header className="plan-header">
      <div className="plan-row">
        <div className="plan-titles">
          <p className="eyebrow">
            Month {month.n} · {month.theme}
          </p>
          <h1 className="page-title">{title}</h1>
        </div>
        <div className="plan-badges">
          <span className="day-badge">
            Day <strong className="num">{day}</strong>
            <span className="muted"> / {PLAN_DAYS}</span>
          </span>
          {started ? (
            <span className="pill">{status}</span>
          ) : (
            <button className="btn btn-primary btn-start" onClick={() => update((d) => setStartDate(d, today))}>
              <Rocket size={15} /> Start my 90 days
            </button>
          )}
        </div>
      </div>

      <div className="plan-progress" role="progressbar" aria-label="90-day plan progress" aria-valuemin={0} aria-valuemax={PLAN_DAYS} aria-valuenow={day}>
        {MONTHS.map((m) => {
          const fill = Math.max(0, Math.min(1, (day - m.from + 1) / (m.to - m.from + 1)));
          const state = m.n < month.n || (afterEnd && m.n === 3) ? "past" : m.n === month.n ? "current" : "future";
          return (
            <div key={m.n} className={`plan-seg ${state}`}>
              <div className="plan-seg-track">
                <div className="plan-seg-fill" style={{ width: `${fill * 100}%` }} />
              </div>
              <div className="plan-seg-label">
                <span className="plan-seg-name">M{m.n}</span>
                <span className="plan-seg-theme">{m.theme}</span>
                <span className="plan-seg-days num">
                  {m.from}–{m.to}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </header>
  );
}
