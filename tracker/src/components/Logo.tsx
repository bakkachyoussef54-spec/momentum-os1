import { useId } from "react";

export function LogoMark({ size = 28 }: { size?: number }) {
  // Per-instance id: a gradient defined inside a hidden copy (e.g. the desktop sidebar on mobile) won't render.
  const gid = useId();
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" className="logo-mark">
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#4ade80" />
          <stop offset="1" stopColor="#16a34a" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="9" fill={`url(#${gid})`} />
      <circle cx="16" cy="16" r="9" fill="none" stroke="#052e16" strokeOpacity=".25" strokeWidth="2.5" />
      <path d="M16 7a9 9 0 1 1-8.5 6" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M12.2 16.2l2.6 2.6 5-5.2" fill="none" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Logo() {
  return (
    <span className="logo">
      <LogoMark />
      <span className="logo-text">
        <span className="logo-name">90-Day Tracker</span>
        <span className="logo-tag">Discipline, measured</span>
      </span>
    </span>
  );
}
