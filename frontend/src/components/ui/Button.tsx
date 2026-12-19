import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-lg text-sm font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98] motion-reduce:transform-none motion-reduce:active:scale-100",
  {
    variants: {
      variant: {
        primary:
          "bg-primary text-white shadow-sm hover:-translate-y-0.5 hover:opacity-95 hover:shadow-soft active:translate-y-0",
        secondary:
          "bg-surface text-foreground border border-border hover:-translate-y-0.5 hover:bg-background hover:border-primary/40 active:translate-y-0",
        ghost:
          "text-muted hover:text-foreground hover:bg-border/40",
        danger:
          "bg-error text-white shadow-sm hover:-translate-y-0.5 hover:opacity-95 active:translate-y-0",
      },
      size: {
        sm: "h-9 px-3.5 text-xs",
        md: "h-10 px-4",
        lg: "h-11 px-6 text-sm",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
