"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import CountUp from "react-countup";
import { useReducedMotion } from "framer-motion";
import {
  Activity,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Circle,
  Edit3,
  FileText,
  FileUp,
  Flame,
  GraduationCap,
  MapPin,
  MessageSquare,
  Sparkles,
  Target,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProfileAvatar } from "@/components/ui/ProfileAvatar";
import { DashboardSkeleton, SkeletonCard } from "@/components/ui/SkeletonLoader";
import { EmptyState, ErrorState } from "@/components/ui/EmptyState";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import type { DashboardData } from "@/types";

const ScoreHistoryChart = dynamic(
  () => import("@/components/charts/ScoreHistoryChart"),
  {
    ssr: false,
    loading: () => <SkeletonCard className="mt-4 h-56" />,
  }
);

export default function DashboardPage() {
  const reduced = useReducedMotion();
  const { profile, firebaseUser } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function loadDashboard() {
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<DashboardData>("/dashboard");
      setData(res);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${profile?.name || data?.user_name || "Student"}`}
          description={`Track your placement & internship readiness${
            profile?.target_role ? ` for ${profile.target_role}` : ""
          }.`}
          actions={
            <div className="flex items-center gap-2.5">
              {data && (
                <Badge variant="warning" className="px-3.5 py-1.5 text-xs">
                  <Flame className="h-3.5 w-3.5" />
                  <span className="font-mono">{data.streak_days}</span> day streak
                </Badge>
              )}
              <Link href="/dashboard/settings">
                <Button variant="secondary" size="sm">
                  <Edit3 className="h-3.5 w-3.5" />
                  Edit Profile
                </Button>
              </Link>
            </div>
          }
        />

        {loading ? (
          <DashboardSkeleton />
        ) : error ? (
          <ErrorState message={`Could not load dashboard: ${error}`} onRetry={loadDashboard} />
        ) : data ? (
          <>
            {/* Personalized Profile Overview */}
            <Card className="grid gap-6 lg:grid-cols-12">
              <div className="flex items-start gap-4 lg:col-span-7">
                <ProfileAvatar
                  name={profile?.name || data.user_name}
                  email={firebaseUser?.email || profile?.email}
                  photoUrl={profile?.photo_url || firebaseUser?.photoURL}
                  size="lg"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-heading text-lg font-bold">
                      {profile?.name || data.user_name}
                    </h2>
                    {profile?.target_role && (
                      <Badge variant="primary">{profile.target_role}</Badge>
                    )}
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
                    {profile?.college ? (
                      <span className="inline-flex items-center gap-1">
                        <GraduationCap className="h-3.5 w-3.5 text-primary" />
                        {profile.college}
                        {profile.degree ? ` • ${profile.degree}` : ""}
                        {profile.department ? ` (${profile.department})` : ""}
                      </span>
                    ) : (
                      <Link href="/dashboard/settings" className="text-primary hover:underline">
                        Add college &amp; degree in Settings →
                      </Link>
                    )}
                    {profile?.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-primary" />
                        {profile.location}
                      </span>
                    )}
                  </div>

                  <p className="mt-2.5 text-xs leading-relaxed text-muted">
                    {profile?.career_objective ||
                      "Add your career objective in Settings to personalize preparation recommendations."}
                  </p>

                  {profile?.skills && profile.skills.length > 0 && (
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {profile.skills.slice(0, 6).map((s) => (
                        <Badge key={s.id} variant="default">
                          {s.skill}
                        </Badge>
                      ))}
                      {profile.skills.length > 6 && (
                        <Badge variant="default">+{profile.skills.length - 6} more</Badge>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="flex flex-col justify-center rounded-xl border border-border bg-background p-4 lg:col-span-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Profile Completion</span>
                  <span className="font-mono text-primary">{data.profile_completion_pct}%</span>
                </div>
                <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-border">
                  <div
                    className="h-full gradient-primary transition-all duration-300"
                    style={{ width: `${data.profile_completion_pct}%` }}
                  />
                </div>
                <p className="mt-2 text-xs text-muted">
                  {data.profile_completion_pct < 100
                    ? "Complete your academic and career details in Settings for sharper guidance."
                    : "Your profile is complete and synced."}
                </p>
              </div>
            </Card>

            {/* Empty state for new user without resume */}
            {!data.has_resume && (
              <Card className="flex flex-col items-start justify-between gap-4 border-primary/40 bg-primary/5 sm:flex-row sm:items-center">
                <div className="flex items-start gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl gradient-primary text-white">
                    <FileUp className="h-6 w-6" />
                  </span>
                  <div>
                    <h2 className="font-heading text-lg font-bold">
                      Upload your resume to begin.
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                      Get your ATS score, section breakdown, and factual bullet rewrites in minutes.
                    </p>
                  </div>
                </div>
                <Link href="/dashboard/resume">
                  <Button>
                    Analyze Resume
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            )}

            {/* Metric Cards */}
            <div className="grid gap-5 sm:grid-cols-3">
              <Card hoverGlow>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Resume Score
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold text-primary">
                    {data.latest_resume_score !== null && data.latest_resume_score !== undefined ? (
                      reduced ? (
                        data.latest_resume_score
                      ) : (
                        <CountUp end={data.latest_resume_score} duration={0.8} />
                      )
                    ) : (
                      "—"
                    )}
                  </span>
                  {data.latest_resume_score !== null && (
                    <span className="text-sm text-muted">/ 100</span>
                  )}
                </div>
                <Link
                  href="/dashboard/resume"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Open Resume Analyzer <ArrowRight className="h-3 w-3" />
                </Link>
              </Card>

              <Card hoverGlow>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Average Interview Score
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold text-accent">
                    {data.average_interview_score !== null &&
                    data.average_interview_score !== undefined
                      ? data.average_interview_score
                      : "—"}
                  </span>
                  {data.average_interview_score !== null && (
                    <span className="text-sm text-muted">/ 10</span>
                  )}
                </div>
                <p className="mt-1 text-xs text-muted">
                  {data.total_interviews} completed sessions
                </p>
              </Card>

              <Card hoverGlow>
                <p className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Weekly Task Completion
                </p>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-mono text-4xl font-bold text-success">
                    {reduced ? (
                      data.weekly_tasks_completed
                    ) : (
                      <CountUp end={data.weekly_tasks_completed} duration={0.7} />
                    )}
                  </span>
                  <span className="text-sm text-muted">
                    / {data.weekly_tasks_total} tasks
                  </span>
                </div>
                <Link
                  href="/dashboard/weekly-plan"
                  className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  View Weekly Plan <ArrowRight className="h-3 w-3" />
                </Link>
              </Card>
            </div>

            {/* Quick Actions */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                { title: "Resume Analyzer", desc: "ATS score & bullet rewrites", href: "/dashboard/resume", icon: FileText },
                { title: "Mock Interview", desc: "Technical & HR AI practice", href: "/dashboard/interview", icon: MessageSquare },
                { title: "Skill Gaps", desc: "Role benchmark radar", href: "/dashboard/skill-gaps", icon: Target },
                { title: "Question Bank", desc: "Curated topic practice", href: "/dashboard/questions", icon: BookOpen },
              ].map((qa) => (
                <Link key={qa.href} href={qa.href} className="group block">
                  <Card hoverGlow className="flex items-center gap-3.5 p-4">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <qa.icon className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate font-heading text-sm font-bold group-hover:text-primary">
                        {qa.title}
                      </p>
                      <p className="truncate text-xs text-muted">{qa.desc}</p>
                    </div>
                  </Card>
                </Link>
              ))}
            </div>

            {/* Chart & Next Best Action */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-7">
                <h2 className="font-heading text-lg font-bold">Score History</h2>
                <p className="text-xs text-muted">
                  Track your resume and mock interview improvements over time
                </p>

                {data.score_history.length === 0 ? (
                  <div className="mt-4">
                    <EmptyState
                      icon={Sparkles}
                      title="No score history yet"
                      description="Complete a resume analysis or mock interview to track your score trend."
                      ctaLabel="Analyze Resume"
                      ctaHref="/dashboard/resume"
                    />
                  </div>
                ) : (
                  <div className="mt-4 h-56 w-full">
                    <ScoreHistoryChart data={data.score_history} />
                  </div>
                )}
              </Card>

              <Card className="flex flex-col justify-between lg:col-span-5">
                <div>
                  <Badge variant="primary">
                    <Sparkles className="h-3.5 w-3.5" />
                    Next Best Action
                  </Badge>
                  <h2 className="mt-4 font-heading text-xl font-bold">
                    {data.next_best_action.title}
                  </h2>
                  <p className="mt-2 text-sm text-muted">
                    {data.next_best_action.description}
                  </p>
                </div>
                <Link href={data.next_best_action.href} className="mt-6 block">
                  <Button className="w-full">
                    {data.next_best_action.cta_label}
                    <ArrowRight className="h-4 w-4" />
                  </Button>
                </Link>
              </Card>
            </div>

            {/* Weekly Plan, Recent Activity & Badges */}
            <div className="grid gap-6 lg:grid-cols-12">
              <Card className="lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-lg font-bold">Weekly Plan Preview</h2>
                  <Link
                    href="/dashboard/weekly-plan"
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Open full plan
                  </Link>
                </div>
                <div className="mt-4 space-y-2.5">
                  {data.weekly_plan_preview.length === 0 ? (
                    <p className="text-sm text-muted">
                      No tasks scheduled yet. Visit Weekly Plan to generate your schedule.
                    </p>
                  ) : (
                    data.weekly_plan_preview.map((task) => (
                      <div
                        key={task.id}
                        className="flex items-center justify-between rounded-xl border border-border bg-background/60 px-4 py-3 text-sm"
                      >
                        <div className="flex items-center gap-3">
                          {task.done ? (
                            <CheckCircle2 className="h-4 w-4 shrink-0 text-success" />
                          ) : (
                            <Circle className="h-4 w-4 shrink-0 text-muted" />
                          )}
                          <span className={task.done ? "line-through text-muted" : "font-medium"}>
                            {task.title}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-muted">{task.day}</span>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card className="lg:col-span-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-lg font-bold">Recent Activity</h2>
                  <Activity className="h-4 w-4 text-primary" />
                </div>
                <div className="mt-4 space-y-3">
                  {data.recent_activities.length === 0 ? (
                    <p className="text-xs text-muted">
                      Your recent resume analyses, interviews, and task completions will appear here.
                    </p>
                  ) : (
                    data.recent_activities.map((act, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-border bg-background/60 p-3 text-xs"
                      >
                        <div className="flex items-center justify-between">
                          <Badge variant="default">{act.category}</Badge>
                          <span className="font-mono text-[11px] text-muted">{act.timestamp}</span>
                        </div>
                        <p className="mt-1.5 font-medium text-foreground">{act.title}</p>
                      </div>
                    ))
                  )}
                </div>
              </Card>

              <Card className="lg:col-span-3">
                <div className="flex items-center justify-between">
                  <h2 className="font-heading text-lg font-bold">Badges</h2>
                  <Award className="h-5 w-5 text-warning" />
                </div>
                <div className="mt-4 space-y-3">
                  {data.recent_badges.length === 0 ? (
                    <p className="text-xs text-muted">
                      Earn badges by analyzing your resume and completing interviews.
                    </p>
                  ) : (
                    data.recent_badges.map((b) => (
                      <div
                        key={b.id}
                        className="rounded-xl border border-border bg-background/60 p-3"
                      >
                        <p className="text-xs font-semibold">{b.title}</p>
                        <p className="mt-0.5 text-[11px] text-muted">{b.description}</p>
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
