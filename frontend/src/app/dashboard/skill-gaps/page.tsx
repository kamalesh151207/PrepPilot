"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { Check, Plus, RefreshCw } from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { SkeletonCard } from "@/components/ui/SkeletonLoader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import type { SkillGapOverview } from "@/types";

const SkillRadarChart = dynamic(
  () => import("@/components/charts/SkillRadarChart"),
  {
    ssr: false,
    loading: () => <SkeletonCard className="mt-4 h-80" />,
  }
);

export default function SkillGapsPage() {
  const { profile } = useAuth();
  const [role, setRole] = useState<string>("Web Developer");
  const [data, setData] = useState<SkillGapOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [addedSkills, setAddedSkills] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (profile?.target_role) setRole(profile.target_role);
  }, [profile]);

  async function fetchGaps(targetRole: string) {
    setLoading(true);
    try {
      const res = await apiFetch<SkillGapOverview>(
        `/skill-gaps?role=${encodeURIComponent(targetRole)}`
      );
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchGaps(role);
  }, [role]);

  async function handleReassess() {
    setLoading(true);
    try {
      const res = await apiFetch<SkillGapOverview>("/skill-gaps/assess", {
        method: "POST",
        body: JSON.stringify({ role }),
      });
      setData(res);
    } finally {
      setLoading(false);
    }
  }

  async function handleAddToPlan(skill: string) {
    await apiFetch("/skill-gaps/add-to-plan", {
      method: "POST",
      body: JSON.stringify({ skill, role, day: "Wednesday" }),
    });
    setAddedSkills((prev) => ({ ...prev, [skill]: true }));
  }

  const radarData =
    data?.gaps.map((g) => ({
      skill: g.skill,
      Current: g.current_level,
      Required: g.required_level,
    })) || [];

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="Skill Gap Finder"
          description="Compare your estimated or verified skills against role benchmarks."
          actions={
            <>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                aria-label="Target role"
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground"
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>
              <Button variant="secondary" onClick={handleReassess} disabled={loading}>
                <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
                Re-assess
              </Button>
            </>
          }
        />

        {loading ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <SkeletonCard className="h-96 lg:col-span-6" />
            <SkeletonCard className="h-96 lg:col-span-6" />
          </div>
        ) : data ? (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="lg:col-span-6">
              <h2 className="font-heading text-lg font-bold">
                Role Readiness Radar ({data.role})
              </h2>
              <div className="mt-4 h-80 w-full">
                <SkillRadarChart data={radarData} />
              </div>
            </Card>

            <Card className="lg:col-span-6">
              <h2 className="font-heading text-lg font-bold">
                Ranked Missing Skills
              </h2>
              <p className="mt-1 text-xs text-muted">
                Estimated skills are marked separately from verified assessments.
              </p>

              <div className="mt-4 space-y-3">
                {data.missing_skills_ranked.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-border bg-background/60 p-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-heading text-sm font-bold">
                          {item.skill}
                        </span>
                        <Badge
                          variant={
                            item.importance === "critical"
                              ? "error"
                              : item.importance === "high"
                              ? "warning"
                              : "default"
                          }
                        >
                          {item.importance}
                        </Badge>
                        <Badge variant={item.is_verified ? "success" : "default"}>
                          {item.is_verified ? "Verified" : "Estimated"}
                        </Badge>
                      </div>
                      <span className="font-mono text-xs font-bold text-primary">
                        Gap: {item.gap} pts ({item.current_level}/{item.required_level})
                      </span>
                    </div>

                    <p className="mt-2 text-xs text-muted">{item.recommended_action}</p>

                    <div className="mt-3">
                      <Button
                        size="sm"
                        variant={addedSkills[item.skill] ? "secondary" : "primary"}
                        disabled={addedSkills[item.skill]}
                        onClick={() => handleAddToPlan(item.skill)}
                      >
                        {addedSkills[item.skill] ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-success" />
                            Added to Weekly Plan
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" />
                            Add to my plan
                          </>
                        )}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : null}
      </div>
    </DashboardShell>
  );
}
