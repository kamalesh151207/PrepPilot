"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  History,
  Loader2,
  Mic,
  MicOff,
  Play,
  Send,
  SkipForward,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import { useAuth } from "@/context/AuthContext";
import type { InterviewSession } from "@/types";

const FILLER_REGEX = /\b(um|uh|like|basically|actually|you know|sort of)\b/gi;

export default function InterviewPage() {
  const { profile } = useAuth();
  const [role, setRole] = useState<string>("Web Developer");
  const [category, setCategory] = useState<"Technical" | "HR">("Technical");
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [questionCount, setQuestionCount] = useState(8);

  const [session, setSession] = useState<InterviewSession | null>(null);
  const [history, setHistory] = useState<InterviewSession[]>([]);
  const [activeIdx, setActiveIdx] = useState(0);
  const [answerText, setAnswerText] = useState("");
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Voice interview state
  const [speechSupported, setSpeechSupported] = useState(false);
  const [listening, setListening] = useState(false);
  const [voiceStartMs, setVoiceStartMs] = useState<number | null>(null);
  const recognitionRef = useRef<unknown>(null);

  useEffect(() => {
    if (profile?.target_role) setRole(profile.target_role);
  }, [profile]);

  useEffect(() => {
    if (typeof window !== "undefined") {
      const w = window as unknown as {
        SpeechRecognition?: unknown;
        webkitSpeechRecognition?: unknown;
      };
      setSpeechSupported(Boolean(w.SpeechRecognition || w.webkitSpeechRecognition));
    }
  }, []);

  async function loadHistory() {
    try {
      const list = await apiFetch<InterviewSession[]>("/interview/history");
      setHistory(list);
    } catch {
      // ignore
    }
  }

  useEffect(() => {
    loadHistory();
  }, []);

  useEffect(() => {
    if (!session || session.status === "completed") return;
    const timer = setInterval(() => setSecondsElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, [session]);

  async function startSession() {
    setError(null);
    setLoading(true);
    try {
      const created = await apiFetch<InterviewSession>("/interview/start", {
        method: "POST",
        body: JSON.stringify({
          role,
          category,
          difficulty,
          question_count: questionCount,
        }),
      });
      setSession(created);
      setActiveIdx(0);
      setAnswerText("");
      setSecondsElapsed(0);
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  function toggleVoiceRecording() {
    if (listening) {
      const rec = recognitionRef.current as { stop?: () => void } | null;
      rec?.stop?.();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: (event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        continuous: boolean;
        interimResults: boolean;
        lang: string;
        onresult: (event: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onerror: () => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
      };
    };

    const RecClass = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!RecClass) return;

    const rec = new RecClass();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = "en-IN";
    rec.onresult = (event) => {
      let transcript = "";
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += `${event.results[i][0].transcript} `;
      }
      setAnswerText(transcript.trim());
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);

    recognitionRef.current = rec;
    setVoiceStartMs(Date.now());
    setListening(true);
    rec.start();
  }

  function computeVoiceMetrics() {
    const words = answerText.trim().split(/\s+/).filter(Boolean).length;
    const fillerMatches = answerText.match(FILLER_REGEX);
    const fillerWords = fillerMatches ? fillerMatches.length : 0;
    let wpm: number | null = null;
    if (voiceStartMs && words > 0) {
      const minutes = Math.max(0.1, (Date.now() - voiceStartMs) / 60000);
      wpm = Math.round(words / minutes);
    }
    return { wpm, fillerWords };
  }

  async function handleSubmitAnswer() {
    if (!session || !answerText.trim()) return;
    if (listening) toggleVoiceRecording();

    setError(null);
    setLoading(true);
    const { wpm, fillerWords } = computeVoiceMetrics();

    try {
      const updated = await apiFetch<InterviewSession>(
        `/interview/${session.id}/answer`,
        {
          method: "POST",
          body: JSON.stringify({
            question_index: activeIdx,
            answer: answerText.trim(),
            wpm,
            filler_words: fillerWords,
          }),
        }
      );
      setSession(updated);
      setVoiceStartMs(null);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleSkip() {
    if (!session) return;
    if (listening) toggleVoiceRecording();
    setError(null);
    setLoading(true);
    try {
      const updated = await apiFetch<InterviewSession>(
        `/interview/${session.id}/skip`,
        {
          method: "POST",
          body: JSON.stringify({ question_index: activeIdx }),
        }
      );
      setSession(updated);
      if (activeIdx + 1 < updated.answers.length) {
        setActiveIdx((i) => i + 1);
        setAnswerText("");
      }
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  async function handleComplete() {
    if (!session) return;
    setError(null);
    setLoading(true);
    try {
      const completed = await apiFetch<InterviewSession>(
        `/interview/${session.id}/complete`,
        { method: "POST" }
      );
      setSession(completed);
      await loadHistory();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }

  const currentQuestion = session?.answers[activeIdx];
  const hasFeedback = Boolean(currentQuestion?.feedback_json);
  const canAdvance =
    session &&
    (hasFeedback || currentQuestion?.skipped) &&
    activeIdx + 1 < session.answers.length;
  const isLastAnswered =
    session &&
    activeIdx + 1 === session.question_count &&
    (hasFeedback || currentQuestion?.skipped);

  const mins = String(Math.floor(secondsElapsed / 60)).padStart(2, "0");
  const secs = String(secondsElapsed % 60).padStart(2, "0");

  return (
    <DashboardShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-heading text-2xl font-bold sm:text-3xl">
              AI Mock Interview Bot
            </h1>
            <p className="mt-1 text-sm text-muted">
              Practice text or voice interviews with structured 0–10 evaluation and model answers.
            </p>
          </div>
          {session && (
            <Button
              variant="secondary"
              onClick={() => {
                setSession(null);
                setError(null);
              }}
            >
              New Session
            </Button>
          )}
        </div>

        {error && (
          <div className="animate-shake flex items-start gap-2.5 rounded-control border border-error/50 bg-error/10 p-4 text-sm text-error">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Setup Screen */}
        {!session && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Card className="space-y-5 lg:col-span-7">
              <h2 className="font-heading text-lg font-bold">Configure Interview</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">Role</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm"
                  >
                    {ROLES.map((r) => (
                      <option key={r}>{r}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as "Technical" | "HR")}
                    className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm"
                  >
                    <option value="Technical">Technical</option>
                    <option value="HR">HR</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">Difficulty</label>
                  <select
                    value={difficulty}
                    onChange={(e) =>
                      setDifficulty(e.target.value as "easy" | "medium" | "hard")
                    }
                    className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm"
                  >
                    <option value="easy">Easy</option>
                    <option value="medium">Medium</option>
                    <option value="hard">Hard</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">
                    Questions
                  </label>
                  <select
                    value={questionCount}
                    onChange={(e) => setQuestionCount(Number(e.target.value))}
                    className="h-11 w-full rounded-control border border-border bg-surface px-3 text-sm"
                  >
                    <option value={5}>5 Questions</option>
                    <option value={8}>8 Questions (Default)</option>
                    <option value={10}>10 Questions</option>
                  </select>
                </div>
              </div>

              <Button onClick={startSession} disabled={loading} className="w-full">
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Play className="h-4 w-4" />
                )}
                Start Mock Interview
              </Button>
            </Card>

            <Card className="lg:col-span-5">
              <div className="flex items-center gap-2 font-heading text-base font-bold">
                <History className="h-4 w-4 text-primary" />
                Past Interviews
              </div>
              <div className="mt-4 space-y-2.5">
                {history.length === 0 ? (
                  <p className="text-xs text-muted">
                    No mock interviews completed yet. Start your first session!
                  </p>
                ) : (
                  history.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSession(item);
                        setActiveIdx(0);
                      }}
                      className="flex w-full items-center justify-between rounded-xl border border-border p-3 text-left text-xs hover:border-primary/40"
                    >
                      <div>
                        <p className="font-semibold">
                          {item.role} • {item.category}
                        </p>
                        <p className="text-muted capitalize">
                          {item.difficulty} • {item.status}
                        </p>
                      </div>
                      {item.total_score !== null && item.total_score !== undefined && (
                        <Badge variant="success">{item.total_score}/10</Badge>
                      )}
                    </button>
                  ))
                )}
              </div>
            </Card>
          </div>
        )}

        {/* Completed Summary */}
        {session && session.status === "completed" && session.summary_json && (
          <Card className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <Badge variant="success">Interview Completed</Badge>
                <h2 className="mt-2 font-heading text-2xl font-bold">
                  {session.role} ({session.category}) Summary
                </h2>
              </div>
              <div className="text-right">
                <p className="text-xs text-muted">Average Score</p>
                <p className="font-mono text-3xl font-bold text-primary">
                  {session.summary_json.average_score} / 10
                </p>
              </div>
            </div>

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-xl border border-success/30 bg-success/5 p-4 text-xs">
                <p className="font-bold text-success">Strengths</p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {session.summary_json.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-warning/30 bg-warning/5 p-4 text-xs">
                <p className="font-bold text-warning">Weak Topics</p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {session.summary_json.weak_topics.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-xs">
                <p className="font-bold text-primary">Recommendations</p>
                <ul className="mt-2 list-disc space-y-1 pl-4">
                  {session.summary_json.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </div>
            </div>
          </Card>
        )}

        {/* Active Chat Interface */}
        {session && session.status === "in_progress" && currentQuestion && (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-card border border-border bg-surface px-5 py-3 text-sm">
              <span className="font-semibold">
                Question {activeIdx + 1} of {session.question_count}
              </span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs text-muted">
                  <Clock className="h-4 w-4" />
                  {mins}:{secs}
                </span>
                <Button size="sm" variant="secondary" onClick={handleComplete}>
                  Finish Early
                </Button>
              </div>
            </div>

            {/* Question Bubble */}
            <Card className="border-primary/30 bg-primary/5">
              <Badge variant="primary" className="mb-2">
                {session.category} • {session.difficulty}
              </Badge>
              <p className="font-heading text-lg font-semibold">
                {currentQuestion.question}
              </p>
            </Card>

            {/* Answer Input */}
            <Card className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Your Answer
                </label>
                {speechSupported ? (
                  <Button
                    type="button"
                    size="sm"
                    variant={listening ? "danger" : "secondary"}
                    onClick={toggleVoiceRecording}
                  >
                    {listening ? (
                      <>
                        <MicOff className="h-4 w-4" /> Stop Recording
                      </>
                    ) : (
                      <>
                        <Mic className="h-4 w-4" /> Answer by Voice
                      </>
                    )}
                  </Button>
                ) : (
                  <span className="text-xs text-muted">
                    Voice input unsupported in this browser — using text mode
                  </span>
                )}
              </div>

              <textarea
                rows={5}
                value={answerText}
                onChange={(e) => setAnswerText(e.target.value)}
                disabled={loading || hasFeedback}
                placeholder="Type or speak your answer clearly..."
                className="w-full rounded-control border border-border bg-background p-4 text-sm focus:border-primary focus:outline-none"
              />

              {loading && (
                <div className="flex items-center gap-2 text-xs text-muted">
                  <span className="inline-flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-primary [animation-delay:300ms]" />
                  </span>
                  Evaluating your answer with AI...
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <Button
                  type="button"
                  variant="ghost"
                  disabled={loading || hasFeedback}
                  onClick={handleSkip}
                >
                  <SkipForward className="h-4 w-4" />
                  Skip Question
                </Button>

                <div className="flex gap-3">
                  {!hasFeedback && (
                    <Button
                      type="button"
                      disabled={loading || !answerText.trim()}
                      onClick={handleSubmitAnswer}
                    >
                      <Send className="h-4 w-4" />
                      Submit Answer
                    </Button>
                  )}

                  {canAdvance && (
                    <Button
                      type="button"
                      onClick={() => {
                        setActiveIdx((i) => i + 1);
                        setAnswerText("");
                      }}
                    >
                      Next Question
                    </Button>
                  )}

                  {isLastAnswered && (
                    <Button type="button" onClick={handleComplete}>
                      <CheckCircle2 className="h-4 w-4" />
                      Complete &amp; View Summary
                    </Button>
                  )}
                </div>
              </div>
            </Card>

            {/* Feedback Card */}
            {currentQuestion.feedback_json && (
              <Card className="space-y-4 border-success/30">
                <div className="flex items-center justify-between">
                  <h3 className="font-heading text-lg font-bold">AI Feedback</h3>
                  <div className="flex items-center gap-2">
                    {currentQuestion.wpm && (
                      <Badge variant="accent">{currentQuestion.wpm} WPM</Badge>
                    )}
                    {currentQuestion.filler_words !== null &&
                      currentQuestion.filler_words !== undefined && (
                        <Badge variant="default">
                          {currentQuestion.filler_words} filler words
                        </Badge>
                      )}
                    <Badge variant="success">
                      Score: {currentQuestion.feedback_json.score} / 10
                    </Badge>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2 text-xs">
                  <div className="rounded-xl bg-success/10 p-3">
                    <p className="font-bold text-success">Good Points</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {currentQuestion.feedback_json.good_points.map((p, i) => (
                        <li key={i}>{p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="rounded-xl bg-warning/10 p-3">
                    <p className="font-bold text-warning">Missing Concepts</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-4">
                      {currentQuestion.feedback_json.missing_concepts.map((m, i) => (
                        <li key={i}>{m}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-xl border border-border bg-background/70 p-4 text-xs">
                  <p className="font-bold text-primary">Sample Strong Answer</p>
                  <p className="mt-1 leading-relaxed text-muted">
                    {currentQuestion.feedback_json.sample_strong_answer}
                  </p>
                </div>
              </Card>
            )}
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
