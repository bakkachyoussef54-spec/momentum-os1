import { createContext, useCallback, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Sparkles, Trophy } from "lucide-react";
import type { DateKey } from "../lib/dates";
import { dayStats, isStrong } from "../lib/stats";
import { toggleCheck } from "../lib/actions";
import { useStore } from "../lib/store";

type Burst = { id: number; title: string; body: string; confetti: boolean };

const Ctx = createContext<((b: Omit<Burst, "id">) => void) | null>(null);

const COLORS = ["#3b82f6", "#8b5cf6", "#22c55e", "#34d399", "#facc15", "#60a5fa", "#a78bfa", "#f472b6", "#f97316"];
const PIECES = Array.from({ length: 36 }, (_, i) => ({
  x: Math.round(Math.cos((i / 36) * Math.PI * 2) * (140 + (i % 5) * 40)),
  y: Math.round(Math.sin((i / 36) * Math.PI * 2) * (90 + (i % 4) * 35) - 60),
  r: (i * 47) % 360,
  c: COLORS[i % COLORS.length],
  d: (i % 6) * 18,
}));

export function CelebrationProvider({ children }: { children: ReactNode }) {
  const [burst, setBurst] = useState<Burst | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const celebrate = useCallback((b: Omit<Burst, "id">) => {
    window.clearTimeout(timer.current);
    setBurst({ ...b, id: Date.now() });
    timer.current = window.setTimeout(() => setBurst(null), 2800);
  }, []);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  return (
    <Ctx.Provider value={celebrate}>
      {children}
      <div className="toast-region" role="status" aria-live="polite">
        {burst && (
          <div className="toast" key={burst.id}>
            <span className="toast-icon">{burst.confetti ? <Trophy size={18} /> : <Sparkles size={18} />}</span>
            <div>
              <p className="toast-title">{burst.title}</p>
              <p className="toast-body">{burst.body}</p>
            </div>
          </div>
        )}
      </div>
      {burst?.confetti && (
        <div className="confetti" key={`c${burst.id}`} aria-hidden="true">
          {PIECES.map((p, i) => (
            <span
              key={i}
              style={{ "--x": `${p.x}px`, "--y": `${p.y}px`, "--r": `${p.r}deg`, "--d": `${p.d}ms`, background: p.c } as CSSProperties}
            />
          ))}
        </div>
      )}
    </Ctx.Provider>
  );
}

/** Toggles a habit and celebrates when the day crosses into Strong or Perfect. */
export function useToggleHabit() {
  const { data, update } = useStore();
  const celebrate = useContext(Ctx);
  return useCallback(
    (habitId: string, day: DateKey) => {
      const next = toggleCheck(data, habitId, day);
      update((d) => toggleCheck(d, habitId, day));
      if (!celebrate) return;
      const s = dayStats(next, day);
      if (!isStrong(data, day) && isStrong(next, day)) {
        celebrate({
          title: s.done === s.total ? "Perfect day" : "Strong Day!",
          body: `${s.done}/${s.total} habits done. That's how you win 90 days.`,
          confetti: true,
        });
      } else if (s.total > 0 && s.done === s.total && dayStats(data, day).done < s.total) {
        celebrate({ title: "Perfect day", body: `All ${s.total} habits done.`, confetti: false });
      }
    },
    [data, update, celebrate],
  );
}
