import {
  signInWithPopup,
  type Auth,
  type User as FirebaseUser,
} from "firebase/auth";
import { googleProvider } from "@/lib/firebase";
import { elapsedMs, logAuthDiagnostic, startAuthTimer } from "@/lib/authDiagnostics";

export interface GoogleAuthOutcome {
  user: FirebaseUser | null;
  flow: "popup";
}

/**
 * Shared Google authentication flow used by both Login and Signup.
 * Uses signInWithPopup directly on the user click event without automatic
 * cross-origin redirect fallbacks.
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
    return { user: cred?.user ?? auth.currentUser, flow: "popup" };
  } catch (err) {
    const code = (err as { code?: string })?.code || "";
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
