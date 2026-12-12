import { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * "Aurora Orbit" mark: the living planet with an aurora ring that passes
 * behind it (back arc, dimmer) and in front of it (front arc).
 */
export function LogoMark({ className }: { className?: string }) {
  const uid = useId().replace(/:/g, "");
  const planetId = `ac-planet-${uid}`;
  const ringId = `ac-ring-${uid}`;
  const clipId = `ac-clip-${uid}`;

  return (
    <svg className={className} viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id={planetId} cx="0.36" cy="0.3" r="0.82">
          <stop offset="0%" stopColor="#8beeff" />
          <stop offset="48%" stopColor="#1d7f9c" />
          <stop offset="100%" stopColor="#0a2338" />
        </radialGradient>
        <linearGradient id={ringId} x1="4" y1="40" x2="60" y2="26" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#4bf0a8" />
          <stop offset="55%" stopColor="#3fe0d0" />
          <stop offset="100%" stopColor="#8b8cff" />
        </linearGradient>
        <clipPath id={clipId}>
          <circle cx="32" cy="34" r="16" />
        </clipPath>
      </defs>

      <g transform="rotate(-18 32 34)">
        {/* back half of the ring, behind the planet */}
        <path
          d="M3.5 34A28.5 8.5 0 0 1 60.5 34"
          stroke={`url(#${ringId})`}
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeOpacity="0.45"
        />
      </g>

      <circle cx="32" cy="34" r="16" fill={`url(#${planetId})`} />
      <g clipPath={`url(#${clipId})`}>
        <path
          d="M14 31c4.5 3 9 2.5 13.5-.5s9.5-3 14 1.5"
          stroke="#4bf0a8"
          strokeOpacity="0.75"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <path
          d="M18 41c3.5 1.8 7 1.6 10.5-.2"
          stroke="#eaf6f4"
          strokeOpacity="0.35"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </g>
      <circle cx="32" cy="34" r="16" stroke="#6fe3ff" strokeOpacity="0.45" strokeWidth="1" />

      <g transform="rotate(-18 32 34)">
        {/* front half of the ring, over the planet */}
        <path
          d="M60.5 34A28.5 8.5 0 0 1 3.5 34"
          stroke={`url(#${ringId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
      </g>

      <circle cx="52" cy="12" r="2.6" fill="#ff9ec4" />
    </svg>
  );
}

export function Logo({ className, compact = false, href = "/" }: { className?: string; compact?: boolean; href?: string }) {
  return (
    <Link
      href={href}
      aria-label="AC home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5 rounded-lg outline-none", className)}
    >
      <span className="relative flex size-9 shrink-0 items-center justify-center drop-shadow-[0_0_10px_rgba(75,240,168,0.28)] transition-transform duration-500 ease-[cubic-bezier(.22,1,.36,1)] group-hover:rotate-[-8deg] group-hover:scale-[1.08] motion-reduce:transition-none motion-reduce:group-hover:transform-none sm:size-10">
        <LogoMark className="size-full" />
      </span>

      {!compact && (
        <span className="flex items-center gap-2">
          <span className="text-[15px] font-semibold tracking-[-0.03em] text-foreground">AC</span>
          <span aria-hidden="true" className="hidden h-3.5 w-px bg-border sm:inline-block" />
          <span className="hidden text-[13px] font-normal tracking-[-0.01em] text-muted-foreground sm:inline">
            Roadmap
          </span>
        </span>
      )}
    </Link>
  );
}
