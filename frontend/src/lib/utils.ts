import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export const ROLES = [
  "Data Analyst",
  "Cloud Engineer",
  "ML Engineer",
  "Web Developer",
] as const;

export type TargetRole = (typeof ROLES)[number];
