import {
  getRedirectResult,
  signInWithPopup,
  signInWithRedirect,
  type Auth,
  type User as FirebaseUser,
} from "firebase/auth";
import { googleProvider } from "@/lib/firebase";
import { elapsedMs, logAuthDiagnostic, startAuthTimer } from "@/lib/authDiagnostics";

export const GOOGLE_REDIRECT_PENDING_KEY = "preppilot_google_redirect_pending";

let inFlightRedirectPromise: Promise<GoogleAuthOutcome | null> | null = null;
let inFlightRedirectAuth: Auth | null = null;

export interface GoogleAuthOutcome {
  user: FirebaseUser | null;
  redirected: boolean;
  flow: "popup" | "redirect" | "restored_session";
}

/**
 * Shared Google authentication flow used by both Login and Signup.
 * Calls signInWithPopup immediately on user click and falls back to
 * signInWithRedirect when the popup is blocked or unsupported.
 */
export async function authenticateWithGoogle(
  auth: Auth,
  mode: "login" | "signup"
): Promise<GoogleAuthOutcome> {
  const popupStart = startAuthTimer();

  try {
    const cred = await signInWithPopup(auth, googleProvider);
    logAuthDiagnostic({
      stage: "firebase_google_auth_completed",
      status: "success",
      durationMs: elapsedMs(popupStart),
      meta: { flow: "popup", mode },
    });
    return { user: cred?.user ?? auth.currentUser, redirected: false, flow: "popup" };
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
        meta: { reason: code.includes("popup-blocked") ? "popup_blocked" : "popup_unsupported", mode },
      });
      if (typeof window !== "undefined") {
        sessionStorage.setItem(GOOGLE_REDIRECT_PENDING_KEY, "1");
      }
      try {
        await signInWithRedirect(auth, googleProvider);
        return { user: null, redirected: true, flow: "redirect" };
      } catch (redirectErr) {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
        }
        const redirectCode = (redirectErr as { code?: string })?.code;
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "error",
          firebaseCode: redirectCode,
          durationMs: elapsedMs(popupStart),
          detail: (redirectErr as Error)?.message,
          meta: { flow: "redirect", mode },
        });
        throw redirectErr;
      }
    }

    logAuthDiagnostic({
      stage: "firebase_google_auth_completed",
      status: "error",
      firebaseCode: code || undefined,
      durationMs: elapsedMs(popupStart),
      detail: (err as Error)?.message,
      meta: { flow: "popup", mode },
    });
    throw err;
  }
}

/**
 * Processes Firebase redirect results once per page load (StrictMode-safe),
 * awaiting authStateReady() so an already-restored Firebase session is never
 * discarded by a null result.
 */
export function resolveGoogleRedirect(auth: Auth): Promise<GoogleAuthOutcome | null> {
  if (inFlightRedirectPromise && inFlightRedirectAuth === auth) {
    return inFlightRedirectPromise;
  }

  inFlightRedirectAuth = auth;
  const task = (async (): Promise<GoogleAuthOutcome | null> => {
    const redirectStart = startAuthTimer();
    const redirectPending =
      typeof window !== "undefined" &&
      sessionStorage.getItem(GOOGLE_REDIRECT_PENDING_KEY) === "1";

    try {
      const result = await getRedirectResult(auth);
      if (typeof auth.authStateReady === "function") {
        await auth.authStateReady();
      }
      if (redirectPending && typeof window !== "undefined") {
        sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      }

      const resolvedUser = result?.user ?? auth.currentUser ?? null;
      if (resolvedUser) {
        const flow = result?.user ? "redirect" : "restored_session";
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "success",
          durationMs: elapsedMs(redirectStart),
          meta: { flow },
        });
        return { user: resolvedUser, redirected: false, flow };
      }

      if (redirectPending) {
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "error",
          durationMs: elapsedMs(redirectStart),
          detail: "redirect_result_null",
          meta: { flow: "redirect" },
        });
        throw new Error(
          "Google sign-in did not complete after returning from Google. Please try Continue with Google again."
        );
      }

      return null;
    } catch (err) {
      if (redirectPending && typeof window !== "undefined") {
        sessionStorage.removeItem(GOOGLE_REDIRECT_PENDING_KEY);
      }
      const firebaseCode = (err as { code?: string })?.code;
      if (firebaseCode) {
        logAuthDiagnostic({
          stage: "firebase_google_auth_completed",
          status: "error",
          firebaseCode,
          durationMs: elapsedMs(redirectStart),
          detail: (err as Error)?.message,
          meta: { flow: "redirect" },
        });
      }
      throw err;
    } finally {
      inFlightRedirectPromise = null;
      inFlightRedirectAuth = null;
    }
  })();

  inFlightRedirectPromise = task;
  return task;
}
