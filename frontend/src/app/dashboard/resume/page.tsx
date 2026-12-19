"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FileText,
  History,
  Loader2,
  RefreshCw,
  UploadCloud,
} from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import type { ResumeAnalysis, ResumeRecord } from "@/types";

export default function ResumeAnalyzerPage() {
  const { profile } = useAuth();
  const reduced = useReducedMotion();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [targetRole, setTargetRole] = useState<string>("Web Developer");
  const [dragOver, setDragOver] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<ResumeRecord[]>([]);
  const [activeResume, setActiveResume] = useState<ResumeRecord | null>(null);
  const [activeAnalysis, setActiveAnalysis] = useState<ResumeAnalysis | null>(null);
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (profile?.target_role) setTargetRole(profile.target_role);
  }, [profile]);

  async function loadHistory() {
    try {
      const list = await apiFetch<ResumeRecord[]>("/resume/history");
      setHistory(list);
      if (list.length > 0 && !activeResume) {
        setActiveResume(list[0]);
        setActiveAnalysis(list[0].latest_analysis || null);
      }
    } catch {
      // handled gracefully
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  async function handleFileUpload(file: File) {
    setError(null);
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setError("Only PDF files are supported.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("File exceeds the 5 MB limit.");
      return;
    }

    const formData = new FormData();
    formData.append("file", file);
    formData.append("target_role", targetRole);

    setUploading(true);
    try {
      const res = await apiFetch<ResumeRecord>("/resume/upload", {
        method: "POST",
        body: formData,
      });
      setActiveResume(res);
      setActiveAnalysis(res.latest_analysis || null);
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
      await loadHistory();
    } finally {
      setUploading(false);
    }
  }

  async function handleReanalyze() {
    if (!activeResume) return;
    setError(null);
    setReanalyzing(true);
    try {
      const analysis = await apiFetch<ResumeAnalysis>(
        `/resume/${activeResume.id}/reanalyze`,
        {
          method: "POST",
          body: JSON.stringify({ target_role: targetRole }),
        }
      );
      setActiveAnalysis(analysis);
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setReanalyzing(false);
    }
  }

  function copyBullet(text: string, idx: number) {
    navigator.clipboard.writeText(text);
    setCopiedIdx(idx);
    setTimeout(() => setCopiedIdx(null), 1800);
  }

  function handleExportReport() {
    if (!activeResume || !activeAnalysis) return;
    const lines = [
      `# PrepPilot Resume Analysis Report`,
      `File: ${activeResume.filename}`,
      `Target Role: ${activeResume.target_role}`,
      `Overall ATS Score: ${activeAnalysis.overall_score}/100`,
      ``,
      `## Section Scores`,
      ...Object.entries(activeAnalysis.section_scores).map(([k, v]) => `- ${k}: ${v}/100`),
      ``,
      `## Role Alignment`,
      activeAnalysis.feedback_json.role_alignment,
      ``,
      `## Strengths`,
      ...activeAnalysis.feedback_json.strengths.map((s) => `- ${s}`),
      ``,
      `## Weaknesses`,
      ...activeAnalysis.feedback_json.weaknesses.map((w) => `- ${w}`),
      ``,
      `## Missing Skills`,
      ...activeAnalysis.feedback_json.missing_skills.map((m) => `- ${m}`),
      ``,
      `## Rewritten Bullets`,
      ...activeAnalysis.rewritten_bullets_json.flatMap((b) => [
        `- Before: ${b.original}`,
        `  After: ${b.improved}`,
        `  Why: ${b.explanation}`,
      ]),
    ];
    const blob = new Blob([lines.join("\n")], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `preppilot-resume-report.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <PageHeader
          title="AI Resume Analyzer"
          description="Upload your PDF resume for ATS scoring, section feedback, and factual bullet rewrites."
          actions={
            <>
              <select
                value={targetRole}
                onChange={(e) => setTargetRole(e.target.value)}
                aria-label="Target role"
                className="h-10 rounded-lg border border-border bg-surface px-3 text-sm font-medium text-foreground"
              >
                {ROLES.map((r) => (
                  <option key={r}>{r}</option>
                ))}
              </select>

              {activeResume && (
                <>
                  <Button
                    variant="secondary"
                    disabled={reanalyzing || uploading}
                    onClick={handleReanalyze}
                  >
                    <RefreshCw className={`h-4 w-4 ${reanalyzing ? "animate-spin" : ""}`} />
                    Re-analyze
                  </Button>
                  {activeAnalysis && (
                    <Button variant="secondary" onClick={handleExportReport}>
                      <Download className="h-4 w-4" />
                      Export
                    </Button>
                  )}
                </>
              )}
            </>
          }
        />

        {error && (
          <div className="animate-shake flex items-start gap-2.5 rounded-control border border-error/50 bg-error/10 p-4 text-sm text-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Drag and Drop Upload */}
        <Card
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFileUpload(f);
          }}
          className={`relative overflow-hidden border-2 border-dashed text-center transition-colors ${
            dragOver ? "border-primary bg-primary/5" : "border-border"
          }`}
        >
          {uploading && !reduced && (
            <motion.div
              initial={{ top: 0 }}
              animate={{ top: ["0%", "100%", "0%"] }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="pointer-events-none absolute left-0 right-0 h-1 bg-gradient-to-r from-transparent via-primary to-transparent"
            />
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleFileUpload(f);
            }}
          />

          <div className="mx-auto flex max-w-md flex-col items-center py-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              {uploading ? (
                <Loader2 className="h-7 w-7 animate-spin" aria-hidden="true" />
              ) : (
                <UploadCloud className="h-7 w-7" aria-hidden="true" />
              )}
            </div>
            <h2 className="mt-4 font-heading text-lg font-bold">
              {uploading ? "Extracting text & analyzing with AI..." : "Drop your PDF resume here"}
            </h2>
            <p className="mt-1 text-xs text-muted">
              PDF only, up to 5 MB. Text-based resumes work best.
            </p>
            <Button
              type="button"
              className="mt-4"
              disabled={uploading}
              onClick={() => fileInputRef.current?.click()}
            >
              Browse PDF
            </Button>
          </div>
        </Card>

        {/* Results */}
        {activeAnalysis && (
          <div className="grid gap-6 lg:grid-cols-12">
            {/* Left Column: Score & Sections */}
            <div className="space-y-6 lg:col-span-5">
              <Card className="flex flex-col items-center text-center">
                <ScoreRing score={activeAnalysis.overall_score} size={148} label="Overall ATS" />
                <p className="mt-4 text-sm font-medium text-muted">
                  Analyzed for <span className="font-semibold text-foreground">{activeResume?.target_role}</span>
                </p>
                <p className="mt-2 text-xs text-muted">
                  {activeAnalysis.feedback_json.role_alignment}
                </p>
              </Card>

              <Card>
                <h3 className="font-heading text-base font-bold">Section Scores</h3>
                <div className="mt-4 space-y-3">
                  {Object.entries(activeAnalysis.section_scores).map(([sec, val]) => (
                    <div key={sec}>
                      <div className="flex justify-between text-xs font-semibold capitalize">
                        <span>{sec}</span>
                        <span className="font-mono">{val}/100</span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-border">
                        <div
                          className="h-full gradient-primary"
                          style={{ width: `${val}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </Card>

              {/* History */}
              <Card>
                <div className="flex items-center gap-2 font-heading text-base font-bold">
                  <History className="h-4 w-4 text-primary" />
                  Upload History
                </div>
                <div className="mt-3 space-y-2">
                  {history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveResume(item);
                        setActiveAnalysis(item.latest_analysis || null);
                      }}
                      className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition-colors ${
                        activeResume?.id === item.id
                          ? "border-primary bg-primary/5"
                          : "border-border hover:border-primary/40"
                      }`}
                    >
                      <div className="flex items-center gap-2 truncate">
                        <FileText className="h-4 w-4 shrink-0 text-primary" />
                        <span className="truncate font-medium">{item.filename}</span>
                      </div>
                      {item.latest_analysis && (
                        <Badge variant="primary">
                          {item.latest_analysis.overall_score}
                        </Badge>
                      )}
                    </button>
                  ))}
                </div>
              </Card>
            </div>

            {/* Right Column: Feedback & Bullet Rewrites */}
            <div className="space-y-6 lg:col-span-7">
              <div className="grid gap-4 sm:grid-cols-2">
                <Card className="border-success/30 bg-success/5">
                  <h3 className="font-heading text-sm font-bold text-success">Strengths</h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-foreground">
                    {activeAnalysis.feedback_json.strengths.map((s, i) => (
                      <li key={i}>{s}</li>
                    ))}
                  </ul>
                </Card>

                <Card className="border-error/30 bg-error/5">
                  <h3 className="font-heading text-sm font-bold text-error">Weaknesses</h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-foreground">
                    {activeAnalysis.feedback_json.weaknesses.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </Card>
              </div>

              <Card>
                <h3 className="font-heading text-base font-bold">Missing Role Skills</h3>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeAnalysis.feedback_json.missing_skills.length === 0 ? (
                    <span className="text-xs text-muted">No major missing skills flagged.</span>
                  ) : (
                    activeAnalysis.feedback_json.missing_skills.map((skill) => (
                      <Badge key={skill} variant="warning">
                        {skill}
                      </Badge>
                    ))
                  )}
                </div>

                <h3 className="mt-6 font-heading text-base font-bold">
                  Improvement Suggestions
                </h3>
                <ul className="mt-2.5 list-disc space-y-1.5 pl-4 text-xs text-muted">
                  {activeAnalysis.feedback_json.improvement_suggestions.map((sug, i) => (
                    <li key={i}>{sug}</li>
                  ))}
                </ul>
              </Card>

              <Card>
                <h3 className="font-heading text-base font-bold">
                  Factual Bullet Rewrites
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Strengthened phrasing without inventing projects or metrics.
                </p>
                <div className="mt-4 space-y-4">
                  {activeAnalysis.rewritten_bullets_json.map((b, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-border bg-background/60 p-4 text-xs"
                    >
                      <p className="text-muted">
                        <span className="font-semibold text-error">Before: </span>
                        {b.original}
                      </p>
                      <div className="mt-2 flex items-start justify-between gap-3">
                        <p className="text-foreground">
                          <span className="font-semibold text-success">After: </span>
                          {b.improved}
                        </p>
                        <button
                          type="button"
                          onClick={() => copyBullet(b.improved, idx)}
                          className="shrink-0 rounded-lg border border-border bg-surface p-1.5 text-muted hover:text-foreground"
                          title="Copy improved bullet"
                        >
                          {copiedIdx === idx ? (
                            <Check className="h-3.5 w-3.5 text-success" />
                          ) : (
                            <Copy className="h-3.5 w-3.5" />
                          )}
                        </button>
                      </div>
                      <p className="mt-2 text-[11px] text-muted">{b.explanation}</p>
                    </div>
                  ))}
                </div>
              </Card>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
