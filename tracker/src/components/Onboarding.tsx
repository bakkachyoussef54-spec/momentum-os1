import { useCallback, useEffect, useState, type ReactNode } from "react";
import { CalendarDays, NotebookPen, Trophy } from "lucide-react";
import { fmt } from "../lib/dates";
import { PLAN_DAYS, PLAN_END, PLAN_START } from "../lib/defaults";
import { planDay } from "../lib/stats";
import { useStore } from "../lib/store";
import { LogoMark } from "./Logo";

/** Kept apart from the data key so the tour never touches tracked data or backups. */
export const ONBOARDED_KEY = "ninety-day-tracker-onboarded";
const REPLAY_EVENT = "ninety-day-tracker:replay-tour";

export const replayTour = () => window.dispatchEvent(new Event(REPLAY_EVENT));

function seen(): boolean {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "1";
  } catch {
    return true;
  }
}

interface Step {
  icon: ReactNode;
  eyebrow: string;
  title: string;
  body: ReactNode;
  visual: ReactNode;
}

export default function Onboarding() {
  const { today, started } = useStore();
  const [open, setOpen] = useState(() => !seen());
  const [step, setStep] = useState(0);

  useEffect(() => {
    const onReplay = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener(REPLAY_EVENT, onReplay);
    return () => window.removeEventListener(REPLAY_EVENT, onReplay);
  }, []);

  const finish = useCallback(() => {
    try {
      localStorage.setItem(ONBOARDED_KEY, "1");
    } catch {
      /* tour will just show again next time */
    }
    setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") finish();
      if (e.key === "ArrowRight") setStep((s) => Math.min(2, s + 1));
      if (e.key === "ArrowLeft") setStep((s) => Math.max(0, s - 1));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, finish]);

  if (!open) return null;

  const day = planDay(today);
  const steps: Step[] = [
    {
      icon: <CalendarDays size={18} />,
      eyebrow: "Step 1 of 3",
      title: !started
        ? "Day 1 starts when you do"
        : today < PLAN_START
          ? `Day 1 is ${fmt(PLAN_START, { month: "long", day: "numeric" })}`
          : today === PLAN_START
            ? "Today is Day 1"
            : `Day 1 was ${fmt(PLAN_START, { month: "long", day: "numeric" })}`,
      body: (
        <>
          Your plan runs {PLAN_DAYS} days in three months: <strong>Build the foundation</strong>, <strong>Portfolio & first client</strong> and{" "}
          <strong>Make money</strong>.{" "}
          {started
            ? `It ends ${fmt(PLAN_END, { month: "long", day: "numeric", year: "numeric" })}.`
            : "Press Start my 90 days, or check in your first habit, and that day becomes Day 1. You can change the start date in Settings."}{" "}
          Check in every day on the Dashboard. Each day locks when it ends, and past days stay in History.
        </>
      ),
      visual: (
        <div className="tour-visual">
          <div className="tour-day">
            <span className="muted small">Today</span>
            <span className="tour-day-n num">Day {Math.max(1, day)}</span>
            <span className="muted small">of {PLAN_DAYS}</span>
          </div>
          <div className="tour-months">
            {["M1", "M2", "M3"].map((m, i) => (
              <div key={m} className={`tour-month ${Math.ceil(Math.max(1, day) / 30) - 1 === i ? "on" : ""}`}>
                <span />
                <small>{m}</small>
              </div>
            ))}
          </div>
        </div>
      ),
    },
    {
      icon: <Trophy size={18} />,
      eyebrow: "Step 2 of 3",
      title: "Win the day: a Strong Day",
      body: (
        <>
          A <strong>Strong Day</strong> means at least <strong>7 of your 8</strong> habits are done. Aim for 80% strong days. Streaks only count the
          days a habit is scheduled, so a rest day never breaks one, and today only counts against you once it's over.
        </>
      ),
      visual: (
        <div className="tour-visual">
          <div className="tour-checks">
            {Array.from({ length: 8 }, (_, i) => (
              <span key={i} className={`tour-check ${i < 7 ? "on" : ""}`} style={{ ["--i" as string]: i }} />
            ))}
          </div>
          <span className="pill pill-accent tour-badge"><Trophy size={12} /> 7/8 · Strong Day</span>
        </div>
      ),
    },
    {
      icon: <NotebookPen size={18} />,
      eyebrow: "Step 3 of 3",
      title: "Review every week",
      body: (
        <>
          Weeks start on Monday. In <strong>Weekly review</strong> you see your completion, prayers, workouts and clean days, log outreach and deep
          work, write notes and plan the next week. Export any week as a PDF.
        </>
      ),
      visual: (
        <div className="tour-visual">
          <div className="tour-review">
            {["Went well", "Didn't work", "Notes", "Plan next week"].map((t, i) => (
              <div key={t} className="tour-line" style={{ ["--i" as string]: i }}>
                <span>{t}</span>
                <i style={{ width: `${70 - i * 12}%` }} />
              </div>
            ))}
          </div>
        </div>
      ),
    },
  ];
  const s = steps[step];
  const last = step === steps.length - 1;

  return (
    <div className="overlay tour-overlay">
      <div className="modal tour" role="dialog" aria-modal="true" aria-labelledby="tour-title">
        <div className="tour-hero">
          {step === 0 && <LogoMark size={36} />}
          {s.visual}
        </div>
        <div className="tour-body" key={step}>
          <p className="eyebrow tour-eyebrow">
            <span className="tour-icon">{s.icon}</span>
            {s.eyebrow}
          </p>
          <h2 id="tour-title">{s.title}</h2>
          <p className="tour-text">{s.body}</p>
        </div>
        <footer className="tour-foot">
          <div className="tour-dots" role="tablist" aria-label="Tour steps">
            {steps.map((_, i) => (
              <button
                key={i}
                role="tab"
                aria-selected={i === step}
                aria-label={`Step ${i + 1}`}
                className={i === step ? "on" : ""}
                onClick={() => setStep(i)}
              />
            ))}
          </div>
          <div className="row gap">
            {step === 0 ? (
              <button className="btn btn-ghost" onClick={finish}>Skip</button>
            ) : (
              <button className="btn" onClick={() => setStep(step - 1)}>Back</button>
            )}
            <button className="btn btn-primary" autoFocus onClick={() => (last ? finish() : setStep(step + 1))}>
              {last ? "Get started" : "Next"}
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
