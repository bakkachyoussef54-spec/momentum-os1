import { useEffect, useId, useRef, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Moon, Sun, X } from "lucide-react";
import { AREAS, type AreaId } from "../lib/defaults";
import { useTheme } from "../lib/theme";

export function Card({ title, subtitle, action, children, className = "" }: {
  title?: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <div className="card-head-text">
            {title && <h2 className="card-title">{title}</h2>}
            {subtitle && <p className="card-subtitle">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function EmptyState({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon">{icon}</span>
      <p className="empty-title">{title}</p>
      <p className="empty-text">{text}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  );
}

export function ProgressBar({ value, color = "var(--accent)", label, thin }: { value: number; color?: string; label?: string; thin?: boolean }) {
  const v = Math.max(0, Math.min(1, value));
  return (
    <div
      className={`bar ${thin ? "bar-thin" : ""}`}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(v * 100)}
    >
      <div className="bar-fill" style={{ width: `${v * 100}%`, background: color }} />
    </div>
  );
}

export function AreaTag({ area }: { area: AreaId }) {
  return (
    <span className="tag" style={{ "--tag": AREAS[area].color } as CSSProperties}>
      {AREAS[area].name}
    </span>
  );
}

export function Ring({ value, size = 136, stroke = 12, from = "#3b82f6", to = "#8b5cf6", glow = "rgba(99,102,241,0.55)", children }: {
  value: number;
  size?: number;
  stroke?: number;
  from?: string;
  to?: string;
  glow?: string;
  children?: ReactNode;
}) {
  const gid = useId();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} aria-hidden="true">
        <defs>
          <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle cx={size / 2} cy={size / 2} r={r} className="ring-track" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={`url(#${gid})`}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          className="ring-value"
          style={{ filter: v > 0 ? `drop-shadow(0 0 6px ${glow})` : undefined }}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}

export function Modal({ title, onClose, children, footer }: { title: string; onClose: () => void; children: ReactNode; footer?: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  // Latest onClose without re-running the focus effect on every parent render (e.g. while typing).
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  });
  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    ref.current?.querySelector<HTMLElement>("input, select, textarea, button:not(.icon-btn)")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeRef.current();
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
      prev?.focus?.();
    };
  }, []);
  // Portal to <body>: a blurred (backdrop-filter) ancestor card would otherwise trap position:fixed.
  return createPortal(
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title} ref={ref}>
        <header className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </header>
        <div className="modal-body">{children}</div>
        {footer && <footer className="modal-foot">{footer}</footer>}
      </div>
    </div>,
    document.body,
  );
}

export function ConfirmDialog({ title, message, confirmLabel = "Confirm", danger, onConfirm, onCancel }: {
  title: string;
  message: ReactNode;
  confirmLabel?: string;
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  return (
    <Modal
      title={title}
      onClose={onCancel}
      footer={
        <>
          <button className="btn" onClick={onCancel}>Cancel</button>
          <button className={`btn ${danger ? "btn-danger" : "btn-primary"}`} onClick={onConfirm}>{confirmLabel}</button>
        </>
      }
    >
      <p className="muted">{message}</p>
    </Modal>
  );
}

export function StatCard({ icon, label, value, sub, progress, tone }: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  progress?: number;
  tone?: string;
}) {
  return (
    <div className="card stat" style={tone ? ({ "--tone": tone } as CSSProperties) : undefined}>
      <div className="stat-top">
        <span className="stat-icon">{icon}</span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {progress != null && <ProgressBar value={progress} thin label={label} color={tone} />}
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

export function NumberField({ label, value, onChange, step = 1, min, id, inputRef }: {
  label: string;
  value: number | "";
  onChange: (v: number | "") => void;
  step?: number;
  min?: number;
  id: string;
  inputRef?: React.Ref<HTMLInputElement>;
}) {
  return (
    <label className="field" htmlFor={id}>
      <span>{label}</span>
      <input
        ref={inputRef}
        id={id}
        type="number"
        inputMode="decimal"
        step={step}
        min={min}
        placeholder="0"
        value={value}
        onChange={(e) => onChange(e.target.value === "" ? "" : Number(e.target.value))}
      />
    </label>
  );
}

export function ThemeToggle({ withLabel }: { withLabel?: boolean }) {
  const { theme, toggle } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  const Icon = theme === "dark" ? Sun : Moon;
  return withLabel ? (
    <button className="nav-link theme-toggle" onClick={toggle} aria-label={`Switch to ${next} mode`}>
      <Icon size={17} />
      <span>{theme === "dark" ? "Light mode" : "Dark mode"}</span>
    </button>
  ) : (
    <button className="icon-btn bordered" onClick={toggle} aria-label={`Switch to ${next} mode`}>
      <Icon size={17} />
    </button>
  );
}
