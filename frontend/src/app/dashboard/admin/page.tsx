"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { ShieldAlert } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonCard } from "@/components/ui/SkeletonLoader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import type { AdminOverview } from "@/types";

const AdminScoreChart = dynamic(
  () => import("@/components/charts/AdminScoreChart"),
  {
    ssr: false,
    loading: () => <SkeletonCard className="mt-4 h-64" />,
  }
);

export default function AdminDashboardPage() {
  const [data, setData] = useState<AdminOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("");
  const [targetRole, setTargetRole] = useState("");

  async function loadOverview() {
    setLoading(true);
    setError(null);
    const qs = new URLSearchParams();
    if (department.trim()) qs.set("department", department.trim());
    if (year) qs.set("year", year);
    if (targetRole) qs.set("target_role", targetRole);

    try {
      const res = await apiFetch<AdminOverview>(`/admin/overview?${qs.toString()}`);
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadOverview();
  }, [year, targetRole]);

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          badge={<Badge variant="accent">Placement Cell</Badge>}
          title="Batch Readiness Overview"
          description="Aggregated placement readiness metrics. Private student resumes and raw answers remain restricted."
        />

        {/* Filters */}
        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Input
              placeholder="Filter by department (e.g. CSE)"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") loadOverview();
              }}
            />
            <select
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Academic Years</option>
              <option value="2nd Year">2nd Year</option>
              <option value="3rd Year">3rd Year</option>
              <option value="4th Year">4th Year</option>
              <option value="Final Year MCA">Final Year MCA</option>
            </select>
            <select
              value={targetRole}
              onChange={(e) => setTargetRole(e.target.value)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Target Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>
        </Card>

        {loading ? (
          <div className="grid gap-5 sm:grid-cols-4">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        ) : error ? (
          <Card className="flex items-center gap-3 border-error/40 bg-error/5 text-sm text-error">
            <ShieldAlert className="h-5 w-5 shrink-0" />
            <span>{error}</span>
          </Card>
        ) : data ? (
          <>
            <div className="grid gap-5 sm:grid-cols-4">
              <Card>
                <p className="text-xs font-semibold uppercase text-muted">Students</p>
                <p className="mt-2 font-mono text-3xl font-bold">{data.total_students}</p>
                <p className="text-xs text-muted">{data.onboarded_students} onboarded</p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-muted">Avg Resume Score</p>
                <p className="mt-2 font-mono text-3xl font-bold text-primary">
                  {data.avg_resume_score}
                </p>
                <p className="text-xs text-muted">{data.resumes_analyzed} analyzed</p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-muted">Avg Interview</p>
                <p className="mt-2 font-mono text-3xl font-bold text-accent">
                  {data.avg_interview_score}
                </p>
                <p className="text-xs text-muted">{data.interviews_completed} completed</p>
              </Card>
              <Card>
                <p className="text-xs font-semibold uppercase text-muted">Weekly Plan</p>
                <p className="mt-2 font-mono text-3xl font-bold text-success">
                  {data.avg_weekly_completion_pct}%
                </p>
                <p className="text-xs text-muted">average completion</p>
              </Card>
            </div>

            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <h2 className="font-heading text-lg font-bold">
                  Resume Score Distribution
                </h2>
                <div className="mt-4 h-64 w-full">
                  <AdminScoreChart data={data.resume_score_distribution} />
                </div>
              </Card>

              <Card className="lg:col-span-5">
                <h2 className="font-heading text-lg font-bold">
                  Top Weak Skill Areas
                </h2>
                <div className="mt-4 space-y-3">
                  {data.weak_skill_areas.length === 0 ? (
                    <p className="text-xs text-muted">No skill gap data recorded yet.</p>
                  ) : (
                    data.weak_skill_areas.map((item) => (
                      <div
                        key={item.skill}
                        className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 text-xs"
                      >
                        <span className="font-semibold">{item.skill}</span>
                        <span className="font-mono text-warning">
                          Avg gap: {item.avg_gap} pts ({item.student_count} students)
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </Card>
            </div>
          </>
        ) : null}
      </div>
    </DashboardShell>
  );
}
