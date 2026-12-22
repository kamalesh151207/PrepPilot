export type AuthStage =
  | "google_button_clicked"
  | "email_button_clicked"
  | "firebase_google_popup_initiated"
  | "firebase_google_redirect_initiated"
  | "firebase_email_auth_initiated"
  | "firebase_google_auth_completed"
  | "firebase_email_auth_completed"
  | "firebase_user_received"
  | "firebase_id_token_obtained"
  | "backend_auth_verify_initiated"
  | "backend_auth_verify_completed"
  | "supabase_profile_sync_initiated"
  | "supabase_profile_sync_completed"
  | "frontend_auth_state_updated"
  | "onboarding_status_determined"
  | "final_redirect_executed";

export interface AuthDiagnosticPayload {
  stage: AuthStage;
  status: "start" | "success" | "error";
  durationMs?: number;
  firebaseCode?: string;
  httpStatus?: number;
  detail?: string;
  meta?: Record<string, string | number | boolean>;
}

const TRACE_STORAGE_KEY = "preppilot_auth_trace";
const MAX_TRACE_ENTRIES = 30;

export function startAuthTimer(): number {
  return typeof performance !== "undefined" ? performance.now() : Date.now();
}

export function elapsedMs(start: number): number {
  const now = typeof performance !== "undefined" ? performance.now() : Date.now();
  return Math.round(now - start);
}

export function getAuthDiagnosticTrace(): Array<AuthDiagnosticPayload & { timestamp: string }> {
  if (typeof window === "undefined") return [];
  try {
    const raw = sessionStorage.getItem(TRACE_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function clearAuthDiagnosticTrace(): void {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(TRACE_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function logAuthDiagnostic(payload: AuthDiagnosticPayload): void {
  const entry = {
    timestamp: new Date().toISOString(),
    ...payload,
  };
  if (typeof window !== "undefined") {
    try {
      const existing = getAuthDiagnosticTrace();
      const next = [...existing, entry].slice(-MAX_TRACE_ENTRIES);
      sessionStorage.setItem(TRACE_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  }
  if (payload.status === "error") {
    console.error("[PrepPilot Auth]", entry);
  } else {
    console.info("[PrepPilot Auth]", entry);
  }
}
