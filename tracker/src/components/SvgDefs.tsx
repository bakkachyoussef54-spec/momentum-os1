/**
 * Gradients shared by every chart. Mounted once; charts reference them with fill="url(#ndt-…)".
 * Not display:none, because some browsers won't paint gradients from a hidden <svg>.
 */
export default function SvgDefs() {
  return (
    <svg className="svg-defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="ndt-bar-hi" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#a78bfa" />
          <stop offset="1" stopColor="#3b82f6" />
        </linearGradient>
        <linearGradient id="ndt-bar" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b5cf6" stopOpacity="0.85" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0.75" />
        </linearGradient>
        <linearGradient id="ndt-bar-lo" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6366f1" stopOpacity="0.42" />
          <stop offset="1" stopColor="#3b82f6" stopOpacity="0.16" />
        </linearGradient>
        <linearGradient id="ndt-bar-lo-light" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#818cf8" stopOpacity="0.5" />
          <stop offset="1" stopColor="#93c5fd" stopOpacity="0.35" />
        </linearGradient>
      </defs>
    </svg>
  );
}
