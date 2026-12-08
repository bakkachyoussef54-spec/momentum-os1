import { BarChart3, CalendarCheck, Dumbbell, LayoutDashboard, NotebookPen, Settings, Target } from "lucide-react";
import { diffDays } from "../lib/dates";
import { MONTHS, PLAN_DAYS, PLAN_END, PLAN_START } from "../lib/defaults";
import { monthFor, planDay } from "../lib/stats";
import { useStore } from "../lib/store";

export type Page = "dashboard" | "habits" | "goals" | "review" | "body" | "settings";

export const NAV: { id: Page; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: "dashboard", label: "Dashboard", short: "Today", icon: LayoutDashboard },
  { id: "habits", label: "Habits", short: "Habits", icon: CalendarCheck },
  { id: "goals", label: "Goals", short: "Goals", icon: Target },
  { id: "review", label: "Weekly review", short: "Review", icon: NotebookPen },
  { id: "body", label: "Body", short: "Body", icon: Dumbbell },
  { id: "settings", label: "Settings", short: "Settings", icon: Settings },
];

export function Sidebar({ page }: { page: Page }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark"><BarChart3 size={16} /></span>
        <span>90-Day Tracker</span>
      </div>
      <nav aria-label="Main">
        {NAV.map(({ id, label, icon: Icon }) => (
          <a key={id} href={`#/${id}`} className={`nav-link ${page === id ? "active" : ""}`} aria-current={page === id ? "page" : undefined}>
            <Icon size={17} />
            <span>{label}</span>
          </a>
        ))}
      </nav>
      <p className="sidebar-foot">Data is stored only in this browser.</p>
    </aside>
  );
}

export function TabBar({ page }: { page: Page }) {
  return (
    <nav className="tabbar" aria-label="Main">
      {NAV.map(({ id, short, icon: Icon }) => (
        <a key={id} href={`#/${id}`} className={`tab ${page === id ? "active" : ""}`} aria-current={page === id ? "page" : undefined}>
          <Icon size={20} />
          <span>{short}</span>
        </a>
      ))}
    </nav>
  );
}

export function PlanHeader({ title }: { title: string }) {
  const { today } = useStore();
  const day = planDay(today);
  const month = monthFor(day);
  const beforeStart = today < PLAN_START;
  const afterEnd = today > PLAN_END;
  const daysLeft = beforeStart ? PLAN_DAYS : Math.max(0, diffDays(today, PLAN_END));
  const status = beforeStart
    ? `Starts in ${diffDays(today, PLAN_START)} days`
    : afterEnd
      ? "Plan complete"
      : `${daysLeft} day${daysLeft === 1 ? "" : "s"} left`;

  return (
    <header className="plan-header">
      <div className="plan-row">
        <div>
          <h1 className="page-title">{title}</h1>
          <p className="plan-meta">
            <span className="plan-day">Day {day} / {PLAN_DAYS}</span>
            <span className="dot" aria-hidden="true">·</span>
            <span>Month {month.n}: {month.theme}</span>
          </p>
        </div>
        <span className="pill">{status}</span>
      </div>
      <div className="plan-progress" aria-label={`Plan progress: day ${day} of ${PLAN_DAYS}`}>
        <div className="plan-track">
          <div className="plan-fill" style={{ width: `${(day / PLAN_DAYS) * 100}%` }} />
          {MONTHS.slice(1).map((m) => (
            <span key={m.n} className="plan-tick" style={{ left: `${((m.from - 1) / PLAN_DAYS) * 100}%` }} />
          ))}
        </div>
        <div className="plan-labels">
          {MONTHS.map((m) => (
            <span key={m.n} className={m.n === month.n ? "current" : ""} style={{ width: `${(30 / PLAN_DAYS) * 100}%` }}>
              M{m.n}
            </span>
          ))}
        </div>
      </div>
    </header>
  );
}
