import { useId } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, compact = false, href = "/" }: { className?: string; compact?: boolean; href?: string }) {
  const uid = useId().replace(/:/g, "");
  const tileId = `ac-tile-${uid}`;
  const rimId = `ac-rim-${uid}`;
  const arcId = `ac-arc-${uid}`;

  return (
    <Link
      href={href}
      aria-label="AC home"
      className={cn("group inline-flex shrink-0 items-center gap-2.5 rounded-lg outline-none", className)}
    >
      <span className="relative flex size-8 shrink-0 items-center justify-center rounded-[10px] shadow-[0_2px_12px_-2px_rgba(0,0,0,0.5),0_0_18px_-6px_rgba(75,240,168,0.45)] transition-transform duration-300 ease-[cubic-bezier(.22,1,.36,1)] group-hover:-rotate-3 group-hover:scale-[1.06] sm:size-9">
        <svg className="size-full" viewBox="0 0 64 64" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id={tileId} x1="8" y1="4" x2="56" y2="60" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#101d31" />
              <stop offset="100%" stopColor="#050a14" />
            </linearGradient>
            <linearGradient id={rimId} x1="10" y1="2" x2="54" y2="62" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#eaf6f4" stopOpacity="0.34" />
              <stop offset="50%" stopColor="#4bf0a8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#8b8cff" stopOpacity="0.42" />
            </linearGradient>
            <linearGradient id={arcId} x1="34" y1="22" x2="52" y2="42" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#4bf0a8" />
              <stop offset="50%" stopColor="#3fe0d0" />
              <stop offset="100%" stopColor="#8b8cff" />
            </linearGradient>
          </defs>
          <rect
            x="2"
            y="2"
            width="60"
            height="60"
            rx="16"
            fill={`url(#${tileId})`}
            stroke={`url(#${rimId})`}
            strokeWidth="1.6"
          />
          <path
            d="M12.5 43L22 20L31.5 43"
            stroke="#eaf6f4"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M16.8 35.5H27.2"
            stroke="#eaf6f4"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeOpacity="0.58"
          />
          <path
            d="M51.5 24.5A10.5 10.5 0 1 0 51.5 40.5"
            stroke={`url(#${arcId})`}
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <circle cx="22" cy="20" r="3.2" fill="#ff9ec4" />
        </svg>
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
