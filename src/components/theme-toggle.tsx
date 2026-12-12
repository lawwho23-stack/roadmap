"use client";

import { useRef } from "react";
import { Moon, Sun } from "lucide-react";
import { useMagnetic } from "@/components/motion/interactions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "ac-theme";

export function ThemeToggle({ className }: { className?: string }) {
  const ref = useRef<HTMLButtonElement>(null);
  useMagnetic(ref);

  function toggle() {
    const root = document.documentElement;
    const nextDark = !root.classList.contains("dark");
    root.classList.toggle("dark", nextDark);
    root.style.colorScheme = nextDark ? "dark" : "light";
    try {
      window.localStorage.setItem(STORAGE_KEY, nextDark ? "dark" : "light");
    } catch {
      // Ignore storage access errors in restricted browsing modes.
    }
  }

  return (
    <Button
      ref={ref}
      type="button"
      variant="ghost"
      size="icon"
      onClick={toggle}
      aria-label="Toggle color theme"
      title="Toggle light and dark theme"
      className={cn("size-9 text-muted-foreground hover:text-foreground", className)}
    >
      <Moon data-magnetic-inner className="size-4 dark:hidden" aria-hidden="true" />
      <Sun data-magnetic-inner className="hidden size-4 dark:block" aria-hidden="true" />
    </Button>
  );
}
