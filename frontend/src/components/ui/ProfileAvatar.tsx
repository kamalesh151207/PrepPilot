"use client";

import { cn } from "@/lib/utils";

export function ProfileAvatar({
  name,
  email,
  photoUrl,
  size = "md",
  className,
}: {
  name?: string | null;
  email?: string | null;
  photoUrl?: string | null;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const initial = (name || email || "U").trim()[0].toUpperCase();
  const dims =
    size === "sm"
      ? "h-8 w-8 text-xs"
      : size === "lg"
      ? "h-14 w-14 text-lg"
      : "h-10 w-10 text-sm";

  return (
    <div
      className={cn(
        "relative shrink-0 overflow-hidden rounded-full p-[2px] bg-gradient-to-tr from-cyan-500 via-blue-600 to-purple-600",
        dims,
        className
      )}
    >
      {photoUrl ? (
        <img
          src={photoUrl}
          alt={name || "Profile avatar"}
          className="h-full w-full rounded-full bg-surface object-cover"
        />
      ) : (
        <div className="flex h-full w-full items-center justify-center rounded-full bg-surface font-heading font-bold text-foreground">
          {initial}
        </div>
      )}
    </div>
  );
}
