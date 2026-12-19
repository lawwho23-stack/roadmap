import { cn } from "@/lib/utils";

/** Small SVG progress ring. Decorative by default (pair it with visible or sr-only text). */
export function ProgressRing({
  percent,
  size = 28,
  stroke = 3,
  color = "var(--mint)",
  className,
  children,
}: {
  percent: number;
  size?: number;
  stroke?: number;
  color?: string;
  className?: string;
  children?: React.ReactNode;
}) {
  const clamped = Math.max(0, Math.min(100, percent));
  const r = (size - stroke) / 2;
  return (
    <span
      aria-hidden="true"
      className={cn("relative inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-[color-mix(in_srgb,var(--muted-foreground)_22%,transparent)]"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          pathLength={100}
          strokeDasharray="100 100"
          strokeDashoffset={100 - clamped}
          style={{
            transition: "stroke-dashoffset 600ms cubic-bezier(.22,1,.36,1)",
            filter: clamped > 0 ? `drop-shadow(0 0 3px ${color})` : undefined,
            opacity: clamped > 0 ? 1 : 0,
          }}
        />
        {/* Festive candy-cane stripes over the progress arc (CSS shows it only under html.festive) */}
        {clamped > 3 && (
          <circle
            className="ring-candy"
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="#ff4d6d"
            strokeOpacity={0.9}
            strokeWidth={stroke * 0.7}
            pathLength={100}
            strokeDasharray={candyDash(clamped)}
          />
        )}
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
    </span>
  );
}

/** Dash pattern of short red stripes covering only the first `percent` of the ring. */
function candyDash(percent: number) {
  const stripes = Math.max(1, Math.floor((percent - 1) / 4));
  // Even-length list (SVG doubles odd lists): stripes, then a long gap for the rest of the ring
  return `${Array.from({ length: stripes }, () => "1.6 2.4").join(" ")} 0 100`;
}
