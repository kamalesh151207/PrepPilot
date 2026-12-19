import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { AlertCircle } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";

export function EmptyState({
  icon: Icon,
  title,
  description,
  ctaLabel,
  ctaHref,
  onAction,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  ctaLabel?: string;
  ctaHref?: string;
  onAction?: () => void;
}) {
  return (
    <Card className="flex flex-col items-center justify-center py-10 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
        <Icon className="h-6 w-6" />
      </span>
      <h3 className="mt-4 font-heading text-base font-bold">{title}</h3>
      <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted">{description}</p>
      {ctaLabel && ctaHref && (
        <Link href={ctaHref} className="mt-5">
          <Button size="sm">{ctaLabel}</Button>
        </Link>
      )}
      {ctaLabel && onAction && !ctaHref && (
        <Button size="sm" onClick={onAction} className="mt-5">
          {ctaLabel}
        </Button>
      )}
    </Card>
  );
}

export function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  return (
    <Card className="flex flex-col items-start justify-between gap-4 border-error/40 bg-error/5 sm:flex-row sm:items-center">
      <div className="flex items-start gap-3 text-sm text-error">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
        <span>{message}</span>
      </div>
      {onRetry && (
        <Button size="sm" variant="secondary" onClick={onRetry}>
          Retry
        </Button>
      )}
    </Card>
  );
}
