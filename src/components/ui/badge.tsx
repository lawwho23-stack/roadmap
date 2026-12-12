import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-[11px] font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-mint/30 bg-mint-soft text-mint",
        aurora: "border-transparent bg-[image:var(--aurora-gradient)] text-white dark:text-[#04121F]",
        secondary: "border-indigo/25 bg-indigo-soft text-indigo",
        outline: "border-border bg-surface/60 text-muted-foreground",
        success: "border-success-border bg-success-bg text-success-foreground",
        warning: "border-note-border bg-note-bg text-note-accent",
        destructive: "border-destructive/30 bg-destructive/12 text-destructive",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
