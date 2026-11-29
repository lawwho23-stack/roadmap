import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";
const badgeVariants = cva("inline-flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-medium leading-none", { variants: { variant: { default: "border-primary/20 bg-primary/10 text-blue-300", secondary: "border-border bg-secondary text-muted-foreground", outline: "border-border text-muted-foreground", destructive: "border-red-400/20 bg-red-400/10 text-red-300", success: "border-emerald-400/20 bg-emerald-400/10 text-emerald-300" } }, defaultVariants: { variant: "default" } });
export function Badge({ className, variant, ...props }: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) { return <span className={cn(badgeVariants({ variant }), className)} {...props} />; }
export { badgeVariants };
