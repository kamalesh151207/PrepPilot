"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import confetti from "canvas-confetti";
import { useReducedMotion } from "framer-motion";
import {
  ArrowUpRight,
  CheckCircle2,
  Circle,
  Loader2,
  RefreshCw,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/api";
import type { PlanTask, WeeklyPlan } from "@/types";

export default function WeeklyPlanPage() {
  const reduced = useReducedMotion();
  const [plan, setPlan] = useState<WeeklyPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const [regenerating, setRegenerating] = useState(false);

  async function loadPlan() {
    setLoading(true);
    try {
      const res = await apiFetch<WeeklyPlan>("/weekly-plan");
      setPlan(res);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadPlan();
  }, []);

  async function handleToggleTask(task: PlanTask) {
    if (!plan) return;
    const nextDone = !task.done;
    const updated = await apiFetch<PlanTask>(`/weekly-plan/tasks/${task.id}`, {
      method: "PATCH",
      body: JSON.stringify({ done: nextDone }),
    });

    const nextTasks = plan.tasks.map((t) => (t.id === task.id ? updated : t));
    const completedCount = nextTasks.filter((t) => t.done).length;
    setPlan({
      ...plan,
      tasks: nextTasks,
      completed_count: completedCount,
    });

    if (nextDone && completedCount === nextTasks.length && !reduced) {
      confetti({ particleCount: 70, spread: 60, origin: { y: 0.7 } });
    }
  }

  async function handleRegenerate() {
    setRegenerating(true);
    try {
      const res = await apiFetch<WeeklyPlan>("/weekly-plan/generate", {
        method: "POST",
        body: JSON.stringify({ force_regenerate: true }),
      });
      setPlan(res);
    } finally {
      setRegenerating(false);
    }
  }

  const pct =
    plan && plan.total_count > 0
      ? Math.round((plan.completed_count / plan.total_count) * 100)
      : 0;

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold sm:text-3xl">
              Weekly Preparation Plan
            </h1>
            <p className="mt-1 text-sm text-muted">
              Realistic tasks tailored to your available hours, skill gaps, and scores.
            </p>
          </div>
          <Button
            variant="secondary"
            disabled={regenerating || loading}
            onClick={handleRegenerate}
          >
            <RefreshCw className={`h-4 w-4 ${regenerating ? "animate-spin" : ""}`} />
            Regenerate Plan
          </Button>
        </div>

        {loading ? (
          <div className="flex h-64 items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : plan ? (
          <>
            <Card>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                    Weekly Progress ({plan.completed_count} / {plan.total_count} tasks)
                  </p>
                  <p className="mt-1 font-mono text-2xl font-bold text-primary">
                    {pct}% Complete
                  </p>
                </div>
                <div className="text-right text-xs text-muted">
                  Scheduled:{" "}
                  <span className="font-mono font-bold text-foreground">
                    {Math.round((plan.scheduled_minutes / 60) * 10) / 10} hrs
                  </span>{" "}
                  / {plan.weekly_hours_target} hrs budget
                </div>
              </div>
              <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-border">
                <div
                  className="h-full gradient-primary transition-all duration-300"
                  style={{ width: `${pct}%` }}
                />
              </div>
            </Card>

            <div className="space-y-3">
              {plan.tasks.map((task) => (
                <Card
                  key={task.id}
                  className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
                >
                  <div className="flex items-start gap-3.5">
                    <button
                      type="button"
                      aria-label={`Mark ${task.title} as ${task.done ? "incomplete" : "complete"}`}
                      onClick={() => handleToggleTask(task)}
                      className="mt-0.5 text-primary transition-transform hover:scale-110"
                    >
                      {task.done ? (
                        <CheckCircle2 className="h-5 w-5 text-success" />
                      ) : (
                        <Circle className="h-5 w-5 text-muted" />
                      )}
                    </button>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`font-heading text-base font-bold ${
                            task.done ? "line-through text-muted" : ""
                          }`}
                        >
                          {task.title}
                        </span>
                        <Badge
                          variant={
                            task.priority === "high"
                              ? "error"
                              : task.priority === "medium"
                              ? "warning"
                              : "default"
                          }
                        >
                          {task.priority}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted">{task.description}</p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-3">
                    <span className="font-mono text-xs text-muted">
                      {task.day} • {task.duration_minutes}m
                    </span>
                    <Link href={task.feature_link}>
                      <Button size="sm" variant="secondary">
                        Start <ArrowUpRight className="h-3.5 w-3.5" />
                      </Button>
                    </Link>
                  </div>
                </Card>
              ))}
            </div>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
