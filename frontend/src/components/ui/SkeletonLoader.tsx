import { cn } from "@/lib/utils";

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-border bg-surface p-6 shadow-sm",
        className
      )}
    >
      <div className="h-3.5 w-28 rounded-md skeleton-shimmer" />
      <div className="mt-4 h-8 w-20 rounded-md skeleton-shimmer" />
      <div className="mt-4 h-3 w-36 rounded-md skeleton-shimmer" />
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6" aria-label="Loading dashboard">
      <div className="grid gap-5 sm:grid-cols-3">
        <SkeletonCard />
        <SkeletonCard />
        <SkeletonCard />
      </div>
      <div className="grid gap-6 lg:grid-cols-12">
        <SkeletonCard className="h-72 lg:col-span-7" />
        <SkeletonCard className="h-72 lg:col-span-5" />
      </div>
    </div>
  );
}
