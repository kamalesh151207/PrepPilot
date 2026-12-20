"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  updateProfile,
  type User as FirebaseUser,
} from "firebase/auth";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
} from "lucide-react";
import { getFirebaseAuth, googleProvider } from "@/lib/firebase";
import { elapsedMs, logAuthDiagnostic, startAuthTimer } from "@/lib/authDiagnostics";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

function getPasswordStrength(pw: string): { label: string; score: number; color: string } {
  let score = 0;
  if (pw.length >= 8) score += 1;
  if (/[A-Z]/.test(pw)) score += 1;
  if (/[0-9]/.test(pw)) score += 1;
  if (/[^A-Za-z0-9]/.test(pw)) score += 1;

  if (score <= 1) return { label: "Weak", score: 25, color: "bg-error" };
  if (score === 2) return { label: "Fair", score: 50, color: "bg-warning" };
  if (score === 3) return { label: "Good", score: 75, color: "bg-accent" };
  return { label: "Strong", score: 100, color: "bg-success" };
}

function mapFirebaseError(err: unknown, provider: "email" | "google" = "email"): string {
  const code = (err as { code?: string })?.code || "";
  if (provider === "google") {
    if (code.includes("popup-closed-by-user")) {
      return "Google sign-in popup was closed before completing.";
    }
    if (code.includes("popup-blocked")) {
      return "Google sign-in was blocked. Please open PrepPilot in a regular browser tab and try again.";
    }
    if (code.includes("account-exists-with-different-credential")) {
      return "An account already exists with this email using a different sign-in method.";
    }
    if (code.includes("unauthorized-domain")) {
      return "This domain is not authorized in Firebase Console -> Authentication -> Settings -> Authorized domains.";
    }
    if (code.includes("operation-not-allowed")) {
      return "Google sign-in is not enabled in Firebase Console -> Authentication -> Sign-in method.";
    }
    return (err as Error)?.message || "Google sign-in failed. Please try again.";
  }

  if (code.includes("user-not-found") || code.includes("wrong-password") || code.includes("invalid-credential")) {
    return "Invalid email or password. Please check your credentials and try again.";
  }
  if (code.includes("email-already-in-use")) {
    return "An account with this email already exists. Try logging in instead.";
  }
  if (code.includes("weak-password")) {
    return "Password should be at least 6 characters long.";
  }
  return (err as Error)?.message || "Authentication failed. Please try again.";
}

function AuthPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const { firebaseReady, profile, loading, authError, clearAuthError, refreshProfile } = useAuth();

  const [mode, setMode] = useState<"login" | "signup">(
    params.get("mode") === "signup" ? "signup" : "login"
  );
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(
    params.get("deleted") === "1"
      ? "Your account and associated data have been permanently deleted."
      : null
  );
  const hasRedirectedRef = useRef(false);
  const redirectCheckedRef = useRef(false);

  const redirectToDestination = useCallback(
    (user: { onboarding_completed: boolean }) => {
      if (hasRedirectedRef.current) return;
      hasRedirectedRef.current = true;
      const destination = user.onboarding_completed ? "/dashboard" : "/onboarding";
      logAuthDiagnostic({
        stage: "onboarding_status_determined",
        status: "success",
        meta: { onboardingCompleted: Boolean(user.onboarding_completed) },
      });
      logAuthDiagnostic({
        stage: "final_redirect_executed",
        status: "success",
        meta: { destination },
      });
      setSuccessMsg("Authenticated. Redirecting...");
      router.replace(destination);
    },
    [router]
  );

  const handlePostAuth = useCallback(
    async (targetUser?: FirebaseUser | null) => {
      const user = await refreshProfile(true, targetUser);
      if (user) {
        redirectToDestination(user);
      }
    },
    [refreshProfile, redirectToDestination]
  );

  useEffect(() => {
    if (profile) {
      redirectToDestination(profile);
    } else if (!loading) {
      hasRedirectedRef.current = false;
    }
  }, [profile, loading, redirectToDestination]);

  useEffect(() => {
    const auth = getFirebaseAuth();
    if (!auth || redirectCheckedRef.current) return;
    redirectCheckedRef.current = true;
    let active = true;
    const redirectStart = startAuthTimer();
    const redirectPending =
      typeof window !== "undefined" &&
      sessionStorage.getItem("preppilot_google_redirect_pending") === "1";

    getRedirectResult(auth)
      .then(async (result) => {
        if (typeof auth.authStateReady === "function") {
          await auth.authStateReady();
        }
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("preppilot_google_redirect_pending");
        }
        const resolvedUser = result?.user ?? auth.currentUser ?? null;
        if (active && resolvedUser) {
          setSubmitting(true);
          logAuthDiagnostic({
            stage: "firebase_google_auth_completed",
            status: "success",
            durationMs: elapsedMs(redirectStart),
            meta: { flow: result?.user ? "redirect" : "restored_session" },
          });
          await handlePostAuth(resolvedUser);
        } else if (active && redirectPending) {
          logAuthDiagnostic({
            stage: "firebase_google_auth_completed",
            status: "error",
            durationMs: elapsedMs(redirectStart),
            detail: "redirect_result_null",
            meta: { flow: "redirect" },
          });
          setError(
            "Google sign-in did not complete after returning from Google. Please try Continue with Google again."
          );
        }
      })
      .catch((err) => {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem("preppilot_google_redirect_pending");
        }
        const firebaseCode = (err as { code?: string })?.code;
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "error",
          firebaseCode,
          durationMs: elapsedMs(redirectStart),
          detail: (err as Error)?.message,
          meta: { flow: "redirect" },
        });
        if (active) setError(mapFirebaseError(err, "google"));
      })
      .finally(() => {
        if (active) setSubmitting(false);
      });
    return () => { active = false; };
  }, [handlePostAuth]);

  useEffect(() => {
    if (authError) {
      setError(authError);
    }
  }, [authError]);

  const strength = getPasswordStrength(password);

  async function handleGoogleAuth() {
    setError(null);
    clearAuthError?.();
    setSuccessMsg(null);
    logAuthDiagnostic({
      stage: "google_button_clicked",
      status: "start",
      meta: { mode },
    });

    const auth = getFirebaseAuth();
    if (!auth) {
      setError("Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* keys in frontend/.env.local.");
      return;
    }
    setSubmitting(true);
    const popupStart = startAuthTimer();
    logAuthDiagnostic({
      stage: "firebase_google_popup_initiated",
      status: "start",
      meta: { mode },
    });
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      logAuthDiagnostic({
        stage: "firebase_google_auth_completed",
        status: "success",
        durationMs: elapsedMs(popupStart),
        meta: { flow: "popup" },
      });
      await handlePostAuth(cred?.user);
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (
        code.includes("popup-blocked") ||
        code.includes("operation-not-supported-in-this-environment")
      ) {
        logAuthDiagnostic({
          stage: "firebase_google_redirect_initiated",
          status: "start",
          firebaseCode: code,
          meta: { reason: "popup_fallback" },
        });
        try {
          if (typeof window !== "undefined") {
            sessionStorage.setItem("preppilot_google_redirect_pending", "1");
          }
          await signInWithRedirect(auth, googleProvider);
          return;
        } catch (redirectErr) {
          if (typeof window !== "undefined") {
            sessionStorage.removeItem("preppilot_google_redirect_pending");
          }
          const redirectCode = (redirectErr as { code?: string })?.code;
          logAuthDiagnostic({
            stage: "firebase_google_auth_completed",
            status: "error",
            firebaseCode: redirectCode,
            durationMs: elapsedMs(popupStart),
            detail: (redirectErr as Error)?.message,
            meta: { flow: "redirect" },
          });
          setError(mapFirebaseError(redirectErr, "google"));
        }
      } else {
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "error",
          firebaseCode: code || undefined,
          durationMs: elapsedMs(popupStart),
          detail: (err as Error)?.message,
          meta: { flow: "popup" },
        });
        setError(mapFirebaseError(err, "google"));
      }
    } finally {
      setSubmitting(false);
    }
  }

  async function handleEmailSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    clearAuthError?.();
    setSuccessMsg(null);
    logAuthDiagnostic({
      stage: "email_button_clicked",
      status: "start",
      meta: { mode },
    });

    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    if (mode === "signup" && name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setError("Firebase is not configured. Add NEXT_PUBLIC_FIREBASE_* keys in frontend/.env.local.");
      return;
    }

    setSubmitting(true);
    const emailStart = startAuthTimer();
    logAuthDiagnostic({
      stage: "firebase_email_auth_initiated",
      status: "start",
      meta: { mode },
    });
    try {
      if (mode === "signup") {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await updateProfile(cred.user, { displayName: name.trim() });
        logAuthDiagnostic({
          stage: "firebase_email_auth_completed",
          status: "success",
          durationMs: elapsedMs(emailStart),
          meta: { mode },
        });
        await handlePostAuth(cred.user);
      } else {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        logAuthDiagnostic({
          stage: "firebase_email_auth_completed",
          status: "success",
          durationMs: elapsedMs(emailStart),
          meta: { mode },
        });
        await handlePostAuth(cred.user);
      }
    } catch (err) {
      const code = (err as { code?: string })?.code;
      logAuthDiagnostic({
        stage: "firebase_email_auth_completed",
        status: "error",
        firebaseCode: code,
        durationMs: elapsedMs(emailStart),
        detail: (err as Error)?.message,
        meta: { mode },
      });
      setError(mapFirebaseError(err, "email"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleForgotPassword() {
    setError(null);
    setSuccessMsg(null);
    if (!email.trim()) {
      setError("Enter your email address above first so we can send a reset link.");
      return;
    }
    const auth = getFirebaseAuth();
    if (!auth) {
      setError("Firebase is not configured.");
      return;
    }
    setSubmitting(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setSuccessMsg("Password reset email sent. Check your inbox.");
    } catch (err) {
      setError(mapFirebaseError(err, "email"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Left Brand Panel (Desktop) */}
      <div className="hidden w-[48%] flex-col justify-between border-r border-border bg-slate-950 p-12 text-slate-100 lg:flex">
        <div>
          <Logo className="text-white [&_span]:text-white [&_span.gradient-text]:text-indigo-400 [&_span.gradient-text]:[-webkit-text-fill-color:unset]" />
          <p className="mt-4 max-w-md text-2xl font-heading font-bold leading-snug">
            Your structured AI co-pilot for campus placements and internships.
          </p>
        </div>

        <div className="space-y-4">
          {[
            "Factual ATS resume scoring and bullet rewriting",
            "Technical & HR mock interviews with 0–10 rubric feedback",
            "Role-specific skill-gap radar and adaptive weekly plans",
          ].map((item) => (
            <div key={item} className="flex items-center gap-3 text-sm text-slate-300">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-500/20 text-indigo-300">
                <Check className="h-3.5 w-3.5" />
              </span>
              <span>{item}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400">
          Built for engineering &amp; MCA students across India.
        </p>
      </div>

      {/* Right Auth Form */}
      <div className="flex w-full flex-col justify-center p-6 sm:p-10 lg:w-[52%]">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-6 flex items-center justify-between">
            <div className="lg:hidden">
              <Logo />
            </div>
            <div className="ml-auto">
              <ThemeToggle />
            </div>
          </div>

          <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
            <div className="mb-6 grid grid-cols-2 rounded-lg border border-border bg-background p-1">
              {(["login", "signup"] as const).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => {
                    setMode(tab);
                    setError(null);
                  }}
                  className={`rounded-md py-2 text-sm font-semibold transition-colors ${
                    mode === tab
                      ? "bg-surface text-foreground shadow-sm"
                      : "text-muted hover:text-foreground"
                  }`}
                >
                  {tab === "login" ? "Log in" : "Create account"}
                </button>
              ))}
            </div>

            {!firebaseReady && (
              <div className="mb-4 rounded-lg border border-warning/40 bg-warning/10 p-3 text-xs text-warning">
                Firebase client keys are not configured yet in <code>frontend/.env.local</code>.
              </div>
            )}

            <button
              type="button"
              disabled={submitting}
              onClick={handleGoogleAuth}
              className="flex h-11 w-full items-center justify-center gap-3 rounded-lg border border-border bg-white px-4 text-sm font-semibold text-slate-800 shadow-sm transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="my-5 flex items-center gap-3 text-xs text-muted">
              <span className="h-px flex-1 bg-border" />
              <span>or continue with email</span>
              <span className="h-px flex-1 bg-border" />
            </div>

            {error && (
              <div
                role="alert"
                className="animate-shake mb-4 flex items-start gap-2 rounded-lg border border-error/40 bg-error/10 p-3 text-xs text-error"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {successMsg && (
              <div
                role="status"
                className="mb-4 flex items-center gap-2 rounded-lg border border-success/40 bg-success/10 p-3 text-xs text-success"
              >
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{successMsg}</span>
              </div>
            )}

            <form onSubmit={handleEmailSubmit} className="space-y-4">
              {mode === "signup" && (
                <div>
                  <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold text-muted">
                    Full Name
                  </label>
                  <Input
                    id="auth-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Kamalesh V"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    disabled={submitting}
                    required
                  />
                </div>
              )}

              <div>
                <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold text-muted">
                  Email Address
                </label>
                <Input
                  id="auth-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@college.edu"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={submitting}
                  required
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label htmlFor="auth-password" className="text-xs font-semibold text-muted">
                    Password
                  </label>
                  {mode === "login" && (
                    <button
                      type="button"
                      onClick={handleForgotPassword}
                      className="text-xs font-medium text-primary hover:underline"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative">
                  <Input
                    id="auth-password"
                    name="password"
                    type={showPw ? "text" : "password"}
                    autoComplete={mode === "login" ? "current-password" : "new-password"}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={submitting}
                    className="pr-10"
                    required
                  />
                  <button
                    type="button"
                    aria-label={showPw ? "Hide password" : "Show password"}
                    onClick={() => setShowPw((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-foreground"
                  >
                    {showPw ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>

                {mode === "signup" && password.length > 0 && (
                  <div className="mt-2">
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-border">
                      <div
                        className={`h-full transition-all ${strength.color}`}
                        style={{ width: `${strength.score}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] text-muted">
                      Password strength: <span className="font-semibold">{strength.label}</span>
                    </p>
                  </div>
                )}
              </div>

              <Button type="submit" className="w-full" disabled={submitting}>
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {mode === "login" ? "Log in" : "Create free account"}
              </Button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center">Loading...</div>}>
      <AuthPageInner />
    </Suspense>
  );
}
