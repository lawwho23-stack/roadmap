import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-medium tracking-[-0.01em] transition-[transform,box-shadow,filter,background-color,border-color,color] duration-200 ease-[cubic-bezier(.22,1,.36,1)] outline-none focus-visible:ring-2 focus-visible:ring-ring/50 active:scale-[.97] disabled:pointer-events-none disabled:opacity-45 [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "btn-primary bg-gradient-to-b from-[#047857] to-[#065F46] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(10,40,70,0.2),0_10px_24px_-12px_rgba(4,120,87,0.55)] hover:brightness-110 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.22),0_1px_2px_rgba(10,40,70,0.2),0_14px_30px_-12px_rgba(4,120,87,0.7)] dark:bg-[linear-gradient(180deg,#7DF7C2_0%,#4BF0A8_45%,#2FD893_100%)] dark:text-[#03241A] dark:shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_2px_rgba(0,0,0,.4),0_14px_30px_-12px_rgba(75,240,168,.55)] dark:hover:brightness-105 dark:hover:shadow-[inset_0_1px_0_rgba(255,255,255,.5),0_1px_2px_rgba(0,0,0,.4),0_16px_36px_-12px_rgba(75,240,168,.75)]",
        secondary:
          "btn-soft border border-border bg-secondary text-secondary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] hover:bg-accent",
        outline:
          "btn-soft border border-border bg-card/60 text-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] backdrop-blur-md hover:border-[color-mix(in_srgb,var(--aurora-2)_45%,transparent)] hover:bg-accent/60 hover:text-foreground",
        ghost: "text-muted-foreground hover:bg-accent/60 hover:text-foreground",
        destructive:
          "bg-destructive text-destructive-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.2)] hover:opacity-90",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-8.5 px-3 text-xs",
        lg: "h-11 px-5 text-sm sm:h-11.5 sm:px-6",
        icon: "size-9",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export type ButtonProps = React.ComponentProps<"button"> & VariantProps<typeof buttonVariants> & { asChild?: boolean };

export function Button({ className, variant, size, asChild = false, ...props }: ButtonProps) {
  const Comp = asChild ? Slot : "button";
  return <Comp data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}
