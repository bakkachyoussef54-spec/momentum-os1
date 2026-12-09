import { useState } from "react";
import { Activity, CalendarCheck, ChevronLeft, ChevronRight, Dumbbell, FileDown, ShieldCheck, Sunrise } from "lucide-react";
import { Card, ProgressBar, StatCard } from "../components/ui";
import { addDays, fmtShort, maxKey, minKey, range, weekStart, type DateKey } from "../lib/dates";
import { AREAS, HABIT, PLAN_END, PLAN_START, emptyReview, type WeeklyReview } from "../lib/defaults";
import { avgCompletion, countDone, fmtPct, outreachTarget } from "../lib/stats";
import { patchReview } from "../lib/actions";
import { exportWeekPdf } from "../lib/pdf";
import { useStore } from "../lib/store";

export default function Review() {
  const { data, update, today } = useStore();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const firstWeek = weekStart(PLAN_START);
  const lastWeek = weekStart(minKey(maxKey(today, PLAN_START), PLAN_END));
  const [monday, setMonday] = useState<DateKey>(lastWeek);
  const days = range(monday, addDays(monday, 6));
  const counted = days.filter((k) => k >= PLAN_START && k <= today && k <= PLAN_END);
  const review = { ...emptyReview(), ...data.reviews[monday] };
  const target = outreachTarget(monday);
  const set = (patch: Partial<WeeklyReview>) => update((d) => patchReview(d, monday, patch));
  const exportPdf = async () => {
    setExporting(true);
    setExportError("");
    try {
      await exportWeekPdf(data, monday, today);
    } catch {
      setExportError("Couldn't create the PDF. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const tracked = counted.length;
  const trackedLabel = tracked ? `${tracked} of 7 days tracked` : "No days tracked yet";
  const stats = [
    { icon: <Activity size={16} />, label: "Completion", value: fmtPct(avgCompletion(data, counted)), sub: trackedLabel },
    { icon: <Sunrise size={16} />, label: "Fajr in jama'a", value: `${countDone(data, HABIT.fajr, counted)}/7`, sub: "Days prayed in jama'a" },
    { icon: <CalendarCheck size={16} />, label: "5 prayers days", value: `${countDone(data, HABIT.prayers, counted)}/7`, sub: "All prayers on time" },
    { icon: <Dumbbell size={16} />, label: "Workouts", value: `${countDone(data, HABIT.workout, counted)}/6`, sub: "Sunday is rest" },
    { icon: <ShieldCheck size={16} />, label: "Clean days", value: `${countDone(data, HABIT.clean, counted)}/7`, sub: "No porn / scroll / cigarette" },
  ];

  return (
    <div className="stack">
      <div className="row between">
        <div className="day-nav">
          <button className="icon-btn bordered" aria-label="Previous week" disabled={monday <= firstWeek} onClick={() => setMonday(addDays(monday, -7))}>
            <ChevronLeft size={18} />
          </button>
          <span className="week-label">
            {fmtShort(monday)} – {fmtShort(addDays(monday, 6))}
          </span>
          <button className="icon-btn bordered" aria-label="Next week" disabled={monday >= lastWeek} onClick={() => setMonday(addDays(monday, 7))}>
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="row gap">
          {monday === weekStart(today) && <span className="pill pill-accent">This week</span>}
          <button className="btn" onClick={exportPdf} disabled={exporting}>
            <FileDown size={16} /> {exporting ? "Preparing…" : "Export PDF"}
          </button>
        </div>
      </div>
      {exportError && <p className="error small" role="alert">{exportError}</p>}

      <div className="grid-5">
        {stats.map((s) => <StatCard key={s.label} icon={s.icon} label={s.label} value={s.value} sub={s.sub} />)}
      </div>

      <div className="grid-2">
        <Card title="Outreach messages sent" subtitle="Cold DMs, emails and proposals">
          <MetricInput
            id="outreach"
            value={review.outreach}
            target={target}
            color={AREAS.money.color}
            onChange={(v) => set({ outreach: v })}
            hint={target ? `Target ${target} this week` : "No outreach target in Month 1. Focus on the foundation."}
          />
        </Card>
        <Card title="Deep work hours" subtitle="Focused, distraction-free skill work">
          <MetricInput id="deep" value={review.deepWorkHours} target={15} step={0.5} color={AREAS.skill.color} onChange={(v) => set({ deepWorkHours: v })} hint="Target 15 hours" />
        </Card>
      </div>

      <Card title="Reflection" subtitle="Saved automatically as you type">
        <div className="form">
          <label className="field">
            <span>What went well?</span>
            <textarea rows={4} value={review.wentWell} onChange={(e) => set({ wentWell: e.target.value })} placeholder="Wins, streaks, breakthroughs…" />
          </label>
          <label className="field">
            <span>What didn't work, and why?</span>
            <textarea rows={4} value={review.didntWork} onChange={(e) => set({ didntWork: e.target.value })} placeholder="Be honest. Find the root cause." />
          </label>
          <label className="field">
            <span>Main focus for next week</span>
            <textarea rows={3} value={review.nextFocus} onChange={(e) => set({ nextFocus: e.target.value })} placeholder="One clear priority." />
          </label>
        </div>
      </Card>

      <div className="grid-2">
        <Card title="Notes" subtitle="Anything worth remembering about this week">
          <label className="field">
            <span className="sr-only">Notes</span>
            <textarea
              rows={7}
              value={review.notes ?? ""}
              onChange={(e) => set({ notes: e.target.value })}
              placeholder="Lessons, ideas, client conversations, how you felt…"
            />
          </label>
        </Card>
        <Card title="Plan for next week" subtitle={`${fmtShort(addDays(monday, 7))} – ${fmtShort(addDays(monday, 13))}`}>
          <label className="field">
            <span className="sr-only">Plan for next week</span>
            <textarea
              rows={7}
              value={review.plan ?? ""}
              onChange={(e) => set({ plan: e.target.value })}
              placeholder={"Mon: …\nTue: …\nKey tasks, outreach target, workouts…"}
            />
          </label>
        </Card>
      </div>
    </div>
  );
}

function MetricInput({ id, value, target, step = 1, color, onChange, hint }: { id: string; value: number; target: number; step?: number; color: string; onChange: (v: number) => void; hint: string }) {
  return (
    <div className="metric">
      <div className="row between">
        <input
          id={id}
          className="metric-input num"
          type="number"
          min={0}
          step={step}
          aria-label={id === "outreach" ? "Outreach messages sent" : "Deep work hours"}
          value={value}
          onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
        />
        <span className="muted num">{target ? `of ${target}` : "no target"}</span>
      </div>
      <ProgressBar value={target ? value / target : 0} color={color} label={hint} />
      <p className="muted small">{hint}</p>
    </div>
  );
}
