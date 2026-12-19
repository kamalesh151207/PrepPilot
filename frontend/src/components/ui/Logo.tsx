import Link from "next/link";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
}: {
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5 font-heading font-bold text-xl tracking-tight", className)}
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-xl gradient-primary text-white shadow-soft">
        <Send className="h-4 w-4 -rotate-12" />
      </span>
      <span>
        Prep<span className="gradient-text">Pilot</span>
      </span>
    </Link>
  );
}
