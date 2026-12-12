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
      </svg>
      {children && <span className="absolute inset-0 flex items-center justify-center">{children}</span>}
    </span>
  );
}
