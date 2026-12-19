import * as React from "react";
import { cn } from "@/lib/utils";

export function Card({
  className,
  hoverGlow = false,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { hoverGlow?: boolean }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6 shadow-sm transition-all duration-150",
        hoverGlow &&
          "hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-soft motion-reduce:hover:translate-y-0",
        className
      )}
      {...props}
    />
  );
}
