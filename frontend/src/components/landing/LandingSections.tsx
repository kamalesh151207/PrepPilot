"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Check,
  ChevronDown,
  FileSearch,
  Github,
  GraduationCap,
  Linkedin,
  MessageSquare,
  Target,
  TrendingUp,
} from "lucide-react";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";

const FEATURES = [
  {
    icon: FileSearch,
    title: "Resume Analyzer",
    benefit: "ATS-style scoring, section breakdown, and factual bullet rewriting.",
    href: "/dashboard/resume",
  },
  {
    icon: MessageSquare,
    title: "Mock Interview Bot",
    benefit: "Role-specific Technical & HR interviews with instant structured feedback.",
    href: "/dashboard/interview",
  },
  {
    icon: Target,
    title: "Skill Gap Finder",
    benefit: "Radar chart benchmarks comparing your skills against your target role.",
    href: "/dashboard/skill-gaps",
  },
  {
    icon: CalendarCheck,
    title: "Weekly Plan",
    benefit: "Adaptive weekly checklists tailored to your available study hours.",
    href: "/dashboard/weekly-plan",
  },
  {
    icon: TrendingUp,
    title: "Progress Dashboard",
    benefit: "Track score trends, streaks, and earned milestones in one place.",
    href: "/dashboard",
  },
  {
    icon: BookOpen,
    title: "Question Bank",
    benefit: "Curated Aptitude, Coding, Technical, and HR practice with explanations.",
    href: "/dashboard/questions",
  },
];

const STEPS = [
  { step: "01", title: "Create your profile", desc: "Sign up with Google or email and set your target role and weekly hours." },
  { step: "02", title: "Upload your resume", desc: "Extract text from your PDF and receive section scores and factual bullet rewrites." },
  { step: "03", title: "Identify skill gaps", desc: "Compare your current skills against role benchmarks on an interactive radar." },
  { step: "04", title: "Execute weekly plan", desc: "Complete scheduled tasks, practice mock interviews, and track real progress." },
];

const FAQS = [
  {
    q: "Does PrepPilot invent fake projects or experience on my resume?",
    a: "Never. PrepPilot's AI Resume Analyzer is strictly instructed to preserve factual accuracy—rewriting your existing bullets for clarity and impact without fabricating metrics, projects, or roles.",
  },
  {
    q: "Which target roles are supported?",
    a: "PrepPilot includes dedicated benchmarks, skill-gap models, and mock interviews for Data Analyst, Cloud Engineer, ML Engineer, and Web Developer.",
  },
  {
    q: "How are mock interviews evaluated?",
    a: "Each answer is scored on a 0–10 rubric covering technical accuracy, structure, missing concepts, and actionable improvements, plus a sample strong answer.",
  },
  {
    q: "Is PrepPilot free for students?",
    a: "Yes. Core student features—onboarding, resume analysis, mock interviews, skill gaps, weekly plans, and the question bank—are free to use.",
  },
];

export function LandingSections() {
  const reduced = useReducedMotion();
  const [activeTab, setActiveTab] = useState<"resume" | "interview" | "plan">("resume");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <>
      {/* Placement & Internship Capabilities */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Built for Every Stage
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Structured preparation for placements and internships
            </h2>
            <p className="mt-3 text-base text-muted">
              Stop juggling scattered PDFs and generic checklists. PrepPilot unifies resume
              diagnostics, interview practice, and weekly execution in one system.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                  <Briefcase className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-heading text-lg font-bold">Campus Placement Prep</h3>
                  <p className="text-xs text-muted">Final-year B.Tech &amp; MCA candidates</p>
                </div>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-muted">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>Role-aligned ATS resume scoring and factual bullet optimization</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>8-question Technical &amp; HR mock interviews with 0–10 rubric feedback</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>Aptitude, Coding, Technical, and HR Question Bank with explanations</span>
                </li>
              </ul>
            </div>

            <div className="rounded-2xl border border-border bg-surface p-8">
              <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <GraduationCap className="h-5 w-5" />
                </span>
                <div>
                  <h3 className="font-heading text-lg font-bold">Internship Readiness</h3>
                  <p className="text-xs text-muted">2nd &amp; 3rd year engineering students</p>
                </div>
              </div>
              <ul className="mt-6 space-y-3 text-sm text-muted">
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>Skill-gap radar comparing your current level to target role requirements</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>Realistic weekly plans fitted strictly to your available study hours</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                  <span>Voice &amp; text interview practice with pace and filler-word tracking</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Core Modules */}
      <section id="features" className="border-y border-border bg-surface/50 py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Core Platform
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Six integrated tools from resume to offer letter
            </h2>
          </div>

          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <Link key={f.title} href={f.href} className="group block">
                <Card hoverGlow className="h-full p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                      <f.icon className="h-5 w-5" />
                    </span>
                    <ArrowRight className="h-4 w-4 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-primary" />
                  </div>
                  <h3 className="mt-4 font-heading text-base font-bold">{f.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{f.benefit}</p>
                </Card>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section id="how-it-works" className="py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Workflow
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              How PrepPilot works
            </h2>
          </div>

          <div className="mt-12 grid gap-8 md:grid-cols-4">
            {STEPS.map((s) => (
              <div key={s.step} className="border-t-2 border-border pt-5">
                <span className="font-mono text-xs font-bold text-primary">
                  STEP {s.step}
                </span>
                <h3 className="mt-2 font-heading text-base font-bold">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Interactive Product Preview */}
      <section id="product-preview" className="border-y border-border bg-surface/50 py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Product Preview
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Explore what PrepPilot builds for you
            </h2>
            <div className="mt-8 inline-flex rounded-xl border border-border bg-surface p-1">
              {[
                { id: "resume", label: "Resume Score" },
                { id: "interview", label: "Interview Feedback" },
                { id: "plan", label: "Weekly Plan" },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as "resume" | "interview" | "plan")}
                  className={`rounded-lg px-4 py-2 text-sm font-semibold transition-colors ${
                    activeTab === tab.id
                      ? "bg-primary text-white"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mx-auto mt-10 max-w-3xl">
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? { opacity: 0 } : { opacity: 0, y: -6 }}
                transition={{ duration: reduced ? 0.08 : 0.16, ease: "easeOut" }}
              >
            {activeTab === "resume" && (
              <Card className="grid items-center gap-8 md:grid-cols-12">
                <div className="flex flex-col items-center md:col-span-4">
                  <ScoreRing score={84} size={136} label="ATS Match" />
                </div>
                <div className="space-y-3 md:col-span-8">
                  <h3 className="font-heading text-lg font-bold">
                    Before &amp; After Bullet Rewrite
                  </h3>
                  <div className="rounded-xl border border-error/30 bg-error/5 p-3 text-xs">
                    <span className="font-semibold text-error">Original: </span>
                    Worked on backend APIs for a student portal.
                  </div>
                  <div className="rounded-xl border border-success/30 bg-success/5 p-3 text-xs">
                    <span className="font-semibold text-success">Improved: </span>
                    Designed and implemented RESTful FastAPI endpoints with role-based
                    authentication for a student portal.
                  </div>
                </div>
              </Card>
            )}

            {activeTab === "interview" && (
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-lg font-bold">
                    AI Answer Evaluation
                  </h3>
                  <Badge variant="success">Score: 8.5 / 10</Badge>
                </div>
                <p className="text-sm text-muted">
                  Question: &ldquo;When would you choose an index on a PostgreSQL column, and what is the write trade-off?&rdquo;
                </p>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-xs">
                    <p className="font-semibold text-success">Good Points</p>
                    <p className="mt-1 text-muted">
                      Correctly identified B-tree lookup speedups and INSERT/UPDATE overhead.
                    </p>
                  </div>
                  <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-xs">
                    <p className="font-semibold text-warning">Missing Concepts</p>
                    <p className="mt-1 text-muted">
                      Mention composite index column order and EXPLAIN ANALYZE verification.
                    </p>
                  </div>
                </div>
              </Card>
            )}

            {activeTab === "plan" && (
              <Card className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-lg font-bold">
                    10-Hour Weekly Preparation Schedule
                  </h3>
                  <Badge variant="primary">Tailored to Your Gaps</Badge>
                </div>
                <div className="space-y-2.5">
                  {[
                    { day: "Mon", task: "Close SQL & Window Functions Gap", dur: "60m" },
                    { day: "Wed", task: "Data Analyst Technical Mock Interview", dur: "45m" },
                    { day: "Fri", task: "Solve 10 Question Bank Problems", dur: "60m" },
                  ].map((row) => (
                    <div
                      key={row.task}
                      className="flex items-center justify-between rounded-xl border border-border bg-background px-4 py-3 text-sm"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-primary">
                          {row.day}
                        </span>
                        <span className="font-medium">{row.task}</span>
                      </div>
                      <span className="font-mono text-xs text-muted">{row.dur}</span>
                    </div>
                  ))}
                </div>
              </Card>
            )}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
      </section>

      {/* Access & Plans */}
      <section id="pricing" className="py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              Access
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Free for students, built for campus placement cells
            </h2>
          </div>

          <div className="mx-auto mt-12 grid max-w-4xl gap-6 md:grid-cols-2">
            <Card className="flex flex-col justify-between border-primary/40 p-8">
              <div>
                <Badge variant="primary">Student Access</Badge>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-heading text-4xl font-bold">Free</span>
                  <span className="text-sm text-muted">for individual learners</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    "AI Resume Analyzer & Bullet Rewriter",
                    "Technical & HR Mock Interview Bot",
                    "Role-Specific Skill Gap Radar",
                    "Adaptive Weekly Preparation Plan",
                    "Curated Question Bank & Badges",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <Check className="h-4 w-4 shrink-0 text-success" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=signup" className="mt-8 block">
                <Button className="w-full">Get started free</Button>
              </Link>
            </Card>

            <Card className="flex flex-col justify-between p-8">
              <div>
                <Badge variant="accent">Placement Cell</Badge>
                <div className="mt-4 flex items-baseline gap-2">
                  <span className="font-heading text-4xl font-bold">Campus</span>
                  <span className="text-sm text-muted">for college T&amp;P teams</span>
                </div>
                <ul className="mt-6 space-y-3 text-sm">
                  {[
                    "Batch readiness & score distributions",
                    "Department, year & target role filters",
                    "Aggregated weak skill-area insights",
                    "Privacy-first role-based access control",
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2.5">
                      <BarChart3 className="h-4 w-4 shrink-0 text-accent" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link href="/auth?mode=login" className="mt-8 block">
                <Button variant="secondary" className="w-full">
                  Placement Cell Sign In
                </Button>
              </Link>
            </Card>
          </div>
        </div>
      </section>

      {/* FAQ */}
      <section id="faq" className="border-t border-border bg-surface/50 py-16 sm:py-24">
        <div className="mx-auto max-w-3xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-semibold uppercase tracking-wider text-primary">
              FAQ
            </p>
            <h2 className="mt-2 font-heading text-3xl font-bold tracking-tight sm:text-4xl">
              Frequently asked questions
            </h2>
          </div>

          <div className="mt-10 space-y-3">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx;
              return (
                <div
                  key={item.q}
                  className="rounded-xl border border-border bg-surface px-6 py-4"
                >
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => setOpenFaq(isOpen ? null : idx)}
                    className="flex w-full items-center justify-between gap-4 text-left font-heading text-sm font-semibold sm:text-base"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-muted transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <p className="mt-3 text-sm leading-relaxed text-muted">
                      {item.a}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="py-16 sm:py-24">
        <div className="mx-auto max-w-content px-4 sm:px-6">
          <div className="rounded-2xl border border-primary/20 bg-primary px-6 py-12 text-center text-white sm:px-12">
            <h2 className="font-heading text-3xl font-bold sm:text-4xl">
              Your next interview starts here.
            </h2>
            <p className="mx-auto mt-3 max-w-xl text-sm text-white/85 sm:text-base">
              Upload your resume, uncover your skill gaps, and start practicing with
              structured AI feedback today.
            </p>
            <div className="mt-8">
              <Link href="/auth?mode=signup">
                <Button
                  size="lg"
                  className="bg-white text-primary hover:bg-white/90"
                >
                  Get started free
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-surface py-10">
        <div className="mx-auto flex max-w-content flex-col items-center justify-between gap-6 px-4 sm:flex-row sm:px-6">
          <div className="text-sm text-muted">
            PrepPilot • Made by <span className="font-semibold text-foreground">Kamalesh V.</span>
          </div>
          <div className="flex flex-wrap items-center gap-6 text-sm text-muted">
            <a href="#features" className="hover:text-foreground">About</a>
            <a href="#faq" className="hover:text-foreground">Privacy</a>
            <a href="#pricing" className="hover:text-foreground">Terms</a>
            <a href="mailto:hello@preppilot.dev" className="hover:text-foreground">Contact</a>
            <a
              href="https://github.com"
              target="_blank"
              rel="noreferrer"
              aria-label="GitHub"
              className="hover:text-foreground"
            >
              <Github className="h-4 w-4" />
            </a>
            <a
              href="https://linkedin.com"
              target="_blank"
              rel="noreferrer"
              aria-label="LinkedIn"
              className="hover:text-foreground"
            >
              <Linkedin className="h-4 w-4" />
            </a>
          </div>
        </div>
      </footer>
    </>
  );
}
