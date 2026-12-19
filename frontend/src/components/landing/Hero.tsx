"use client";

import Link from "next/link";
import { ArrowRight, CheckCircle2, MessageSquare, Play } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";

export function Hero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface/40 py-16 sm:py-24">
      <div className="pointer-events-none absolute inset-0 bg-tech-grid opacity-40" />
      <div className="relative mx-auto grid max-w-content items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <Badge variant="primary" className="mb-5">
            AI Placement &amp; Internship Co-Pilot
          </Badge>

          <h1 className="font-heading text-4xl font-bold tracking-tight text-foreground sm:text-5xl lg:leading-[1.12]">
            Land your dream job with an{" "}
            <span className="text-primary">AI co-pilot.</span>
          </h1>

          <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
            Upload your resume, pick a target role, and get a structured skill-gap
            report, AI mock interviews, and a realistic weekly plan in minutes.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link href="/auth?mode=signup">
              <Button size="lg">
                Get started free
                <ArrowRight className="h-4 w-4" />
              </Button>
            </Link>
            <a href="#product-preview">
              <Button variant="secondary" size="lg">
                <Play className="h-3.5 w-3.5 text-primary" />
                Watch demo
              </Button>
            </a>
          </div>

          <p className="mt-6 text-xs font-medium uppercase tracking-wider text-muted">
            Built for engineering &amp; MCA students across India
          </p>
        </div>

        {/* Clean SaaS Workspace Preview */}
        <div className="lg:col-span-6">
          <div className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-soft">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Sample Workspace Preview
                </p>
                <p className="font-heading text-base font-bold">
                  Web Developer Readiness
                </p>
              </div>
              <Badge variant="success">ATS &amp; Interview</Badge>
            </div>

            <div className="mt-5 grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col items-center justify-center rounded-xl border border-border bg-background p-4">
                <ScoreRing score={82} size={104} strokeWidth={8} label="ATS Score" />
                <p className="mt-2 text-xs font-medium text-muted">
                  Factual bullet optimization
                </p>
              </div>

              <div className="flex flex-col justify-between rounded-xl border border-border bg-background p-4">
                <div className="flex items-start gap-2.5">
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                    <MessageSquare className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-semibold">Mock Interview</p>
                    <p className="mt-1 text-xs text-muted">
                      &ldquo;Explain React reconciliation and key usage.&rdquo;
                    </p>
                  </div>
                </div>
                <div className="mt-3 rounded-lg bg-success/10 px-3 py-1.5 text-xs font-semibold text-success">
                  Score: 8.5 / 10
                </div>
              </div>
            </div>

            <div className="mt-4 rounded-xl border border-border bg-background p-4">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span>Weekly Preparation Plan</span>
                <span className="font-mono text-primary">2 / 3 done</span>
              </div>
              <div className="mt-3 space-y-2">
                {[
                  "Refine project impact bullets",
                  "Practice SQL window functions",
                  "Complete 8-question Technical mock",
                ].map((task, idx) => (
                  <div
                    key={task}
                    className="flex items-center gap-2.5 text-xs text-foreground"
                  >
                    <CheckCircle2
                      className={
                        idx < 2 ? "h-4 w-4 shrink-0 text-success" : "h-4 w-4 shrink-0 text-muted"
                      }
                    />
                    <span className={idx < 2 ? "line-through text-muted" : ""}>
                      {task}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
