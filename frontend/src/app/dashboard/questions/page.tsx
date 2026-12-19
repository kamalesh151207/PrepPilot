"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Circle,
  Loader2,
  Search,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Input } from "@/components/ui/Input";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import type { QuestionItem } from "@/types";

function QuestionsInner() {
  const params = useSearchParams();
  const [questions, setQuestions] = useState<QuestionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState("");
  const [role, setRole] = useState("");
  const [difficulty, setDifficulty] = useState("");
  const [search, setSearch] = useState(params.get("search") || "");
  const [bookmarkedOnly, setBookmarkedOnly] = useState(false);
  const [openExplanation, setOpenExplanation] = useState<Record<string, boolean>>({});

  async function loadQuestions() {
    setLoading(true);
    const qs = new URLSearchParams();
    if (category) qs.set("category", category);
    if (role) qs.set("role", role);
    if (difficulty) qs.set("difficulty", difficulty);
    if (search.trim()) qs.set("search", search.trim());
    if (bookmarkedOnly) qs.set("bookmarked_only", "true");

    try {
      const list = await apiFetch<QuestionItem[]>(`/questions?${qs.toString()}`);
      setQuestions(list);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadQuestions();
  }, [category, role, difficulty, bookmarkedOnly]);

  async function toggleAttempt(q: QuestionItem, field: "bookmarked" | "completed") {
    const updated = await apiFetch<QuestionItem>(`/questions/${q.id}/attempt`, {
      method: "POST",
      body: JSON.stringify({ [field]: !q[field] }),
    });
    setQuestions((prev) => prev.map((item) => (item.id === q.id ? updated : item)));
  }

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div>
          <h1 className="font-heading text-2xl font-bold sm:text-3xl">
            Question Bank
          </h1>
          <p className="mt-1 text-sm text-muted">
            Practice Aptitude, Coding, Technical, and HR questions with detailed explanations.
          </p>
        </div>

        {/* Filters */}
        <Card className="p-4">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div className="relative lg:col-span-2">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <Input
                placeholder="Search topics or questions..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") loadQuestions();
                }}
                className="pl-9"
              />
            </div>

            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Categories</option>
              <option value="Aptitude">Aptitude</option>
              <option value="Coding">Coding</option>
              <option value="Technical">Technical</option>
              <option value="HR">HR</option>
            </select>

            <select
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>

            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value)}
              className="h-11 rounded-control border border-border bg-surface px-3 text-sm"
            >
              <option value="">All Difficulties</option>
              <option value="easy">Easy</option>
              <option value="medium">Medium</option>
              <option value="hard">Hard</option>
            </select>
          </div>

          <div className="mt-3 flex items-center justify-between text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 font-medium">
              <input
                type="checkbox"
                checked={bookmarkedOnly}
                onChange={(e) => setBookmarkedOnly(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              Bookmarked only
            </label>
            <span className="font-mono text-muted">{questions.length} questions</span>
          </div>
        </Card>

        {loading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-7 w-7 animate-spin text-primary" />
          </div>
        ) : (
          <div className="space-y-4">
            {questions.map((q) => {
              const isOpen = Boolean(openExplanation[q.id]);
              return (
                <Card key={q.id} className="space-y-3 p-5">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="primary">{q.category}</Badge>
                      <Badge variant="default">{q.role}</Badge>
                      <Badge
                        variant={
                          q.difficulty === "hard"
                            ? "error"
                            : q.difficulty === "medium"
                            ? "warning"
                            : "success"
                        }
                      >
                        {q.difficulty}
                      </Badge>
                      <span className="text-xs text-muted">{q.topic}</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        aria-label="Bookmark question"
                        onClick={() => toggleAttempt(q, "bookmarked")}
                        className="rounded-lg border border-border p-1.5 hover:border-primary/40"
                      >
                        <Bookmark
                          className={`h-4 w-4 ${
                            q.bookmarked ? "fill-primary text-primary" : "text-muted"
                          }`}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label="Mark completed"
                        onClick={() => toggleAttempt(q, "completed")}
                        className="rounded-lg border border-border p-1.5 hover:border-success/40"
                      >
                        {q.completed ? (
                          <CheckCircle2 className="h-4 w-4 text-success" />
                        ) : (
                          <Circle className="h-4 w-4 text-muted" />
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="font-heading text-base font-semibold">{q.question}</p>

                  <button
                    type="button"
                    onClick={() =>
                      setOpenExplanation((prev) => ({ ...prev, [q.id]: !isOpen }))
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:underline"
                  >
                    {isOpen ? "Hide Explanation" : "View Explanation"}
                    <ChevronDown
                      className={`h-3.5 w-3.5 transition-transform ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isOpen && (
                    <div className="rounded-xl border border-border bg-background/70 p-4 text-xs leading-relaxed text-muted">
                      <p className="text-foreground">{q.explanation}</p>
                      {q.source_reference && (
                        <p className="mt-2 text-[11px] text-muted">
                          Source: {q.source_reference}
                        </p>
                      )}
                    </div>
                  )}
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function QuestionsPage() {
  return (
    <Suspense fallback={<div className="p-8 text-sm">Loading Question Bank...</div>}>
      <QuestionsInner />
    </Suspense>
  );
}
