"use client";

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import {
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut as fbSignOut,
  type User as FirebaseUser,
} from "firebase/auth";
import { getFirebaseAuth, googleProvider, isFirebaseConfigured } from "@/lib/firebase";
import { ApiError, apiFetch } from "@/lib/api";
import { elapsedMs, logAuthDiagnostic, startAuthTimer } from "@/lib/authDiagnostics";
import type { UserProfile } from "@/types";

const PENDING_CLEANUP_KEY = "preppilot_pending_cleanup_token";

interface AuthContextValue {
  firebaseUser: FirebaseUser | null;
  profile: UserProfile | null;
  loading: boolean;
  firebaseReady: boolean;
  authError: string | null;
  clearAuthError: () => void;
  refreshProfile: (throwOnError?: boolean, targetUser?: FirebaseUser | null) => Promise<UserProfile | null>;
  logout: () => Promise<void>;
  deleteAccount: (currentPassword?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  firebaseUser: null,
  profile: null,
  loading: true,
  firebaseReady: false,
  authError: null,
  clearAuthError: () => {},
  refreshProfile: async () => null,
  logout: async () => {},
  deleteAccount: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [firebaseUser, setFirebaseUser] = useState<FirebaseUser | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const firebaseReady = isFirebaseConfigured();
  const inFlightRefreshRef = useRef<Promise<UserProfile | null> | null>(null);

  const refreshProfile = useCallback(
    async (
      throwOnError = false,
      targetUser?: FirebaseUser | null
    ): Promise<UserProfile | null> => {
      const auth = getFirebaseAuth();
      const activeUser = targetUser ?? auth?.currentUser ?? null;
      if (!activeUser) {
        setProfile(null);
        return null;
      }
      if (inFlightRefreshRef.current) {
        const result = await inFlightRefreshRef.current;
        if (throwOnError && !result) {
          throw new Error("Could not verify session with backend.");
        }
        return result;
      }

      const task = (async () => {
        const verifyStart = startAuthTimer();
        try {
          setAuthError(null);
          logAuthDiagnostic({
            stage: "firebase_user_received",
            status: "success",
            meta: {
              hasUid: Boolean(activeUser.uid),
              provider: activeUser.providerData?.[0]?.providerId || "password",
              hasDisplayName: Boolean(activeUser.displayName),
              hasPhotoUrl: Boolean(activeUser.photoURL),
            },
          });

          const tokenStart = startAuthTimer();
          const token = await activeUser.getIdToken();
          logAuthDiagnostic({
            stage: "firebase_id_token_obtained",
            status: token ? "success" : "error",
            durationMs: elapsedMs(tokenStart),
            meta: { tokenPresent: Boolean(token) },
          });

          logAuthDiagnostic({ stage: "backend_auth_verify_initiated", status: "start" });
          logAuthDiagnostic({ stage: "supabase_profile_sync_initiated", status: "start" });

          const user = await apiFetch<UserProfile>("/auth/verify", {
            method: "POST",
            headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          });

          logAuthDiagnostic({
            stage: "backend_auth_verify_completed",
            status: "success",
            httpStatus: 200,
            durationMs: elapsedMs(verifyStart),
          });
          logAuthDiagnostic({
            stage: "supabase_profile_sync_completed",
            status: "success",
            meta: {
              onboardingCompleted: Boolean(user.onboarding_completed),
              hasPhotoUrl: Boolean(user.photo_url),
            },
          });

          setFirebaseUser(activeUser);
          setProfile(user);
          logAuthDiagnostic({ stage: "frontend_auth_state_updated", status: "success" });
          return user;
        } catch (err) {
          const msg = (err as Error)?.message || "Could not verify session with backend.";
          const httpStatus = err instanceof ApiError ? err.status : undefined;
          logAuthDiagnostic({
            stage: "backend_auth_verify_completed",
            status: "error",
            httpStatus,
            durationMs: elapsedMs(verifyStart),
            detail: msg,
          });
          setAuthError(msg);
          setProfile(null);
          if (throwOnError) {
            throw err;
          }
          return null;
        } finally {
          inFlightRefreshRef.current = null;
        }
      })();
      inFlightRefreshRef.current = task;
      return task;
    },
    []
  );

  useEffect(() => {
    if (typeof window !== "undefined") {
      const pendingToken = sessionStorage.getItem(PENDING_CLEANUP_KEY);
      if (pendingToken) {
        apiFetch("/settings/account", {
          method: "DELETE",
          headers: { Authorization: `Bearer ${pendingToken}` },
        })
          .then(() => {
            sessionStorage.removeItem(PENDING_CLEANUP_KEY);
          })
          .catch((err) => {
            if (err instanceof ApiError && err.status === 401) {
              sessionStorage.removeItem(PENDING_CLEANUP_KEY);
            }
          });
      }
    }

    const auth = getFirebaseAuth();
    if (!auth) {
      setLoading(false);
      return;
    }

    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setFirebaseUser(fbUser);
      if (fbUser) {
        setLoading(true);
        await refreshProfile(false, fbUser);
      } else {
        setProfile(null);
        setAuthError(null);
      }
      setLoading(false);
    });

    return () => unsub();
  }, [refreshProfile]);

  const logout = useCallback(async () => {
    const auth = getFirebaseAuth();
    if (auth) {
      await fbSignOut(auth);
    }
    if (typeof window !== "undefined") {
      sessionStorage.clear();
    }
    setFirebaseUser(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const deleteAccount = useCallback(async (currentPassword?: string) => {
    const auth = getFirebaseAuth();
    const currentFbUser = auth?.currentUser;
    if (!currentFbUser) {
      throw new Error("No active authenticated session found.");
    }

    // 1. Capture a fresh Firebase ID token BEFORE deleting the Firebase Auth user
    let tokenForBackend = await currentFbUser.getIdToken(true);

    // 2. Delete the Firebase Authentication user FIRST so we never leave a zombie Firebase account
    //    that causes "This account has been deleted" on same-email re-registration.
    try {
      await currentFbUser.delete();
    } catch (err) {
      const code = (err as { code?: string })?.code || "";
      if (code.includes("requires-recent-login")) {
        const isGoogle = currentFbUser.providerData?.some(
          (p) => p.providerId === "google.com"
        );
        if (isGoogle) {
          try {
            await reauthenticateWithPopup(currentFbUser, googleProvider);
          } catch (reauthErr) {
            const rc = (reauthErr as { code?: string })?.code || "";
            if (rc.includes("popup-closed-by-user")) {
              throw new Error("Google re-authentication popup was closed before completing.");
            }
            throw new Error("Google re-authentication failed. Please try again.");
          }
          tokenForBackend = await currentFbUser.getIdToken(true);
          await currentFbUser.delete();
        } else if (currentPassword && currentFbUser.email) {
          try {
            const cred = EmailAuthProvider.credential(currentFbUser.email, currentPassword);
            await reauthenticateWithCredential(currentFbUser, cred);
          } catch (reauthErr) {
            const rc = (reauthErr as { code?: string })?.code || "";
            if (rc.includes("wrong-password") || rc.includes("invalid-credential")) {
              throw new Error("REQUIRES_RECENT_LOGIN: Incorrect password. Please try again.");
            }
            throw new Error("Re-authentication failed. Please check your password and try again.");
          }
          tokenForBackend = await currentFbUser.getIdToken(true);
          await currentFbUser.delete();
        } else {
          throw new Error(
            "REQUIRES_RECENT_LOGIN: Please enter your current password to confirm account deletion."
          );
        }
      } else {
        throw err;
      }
    }

    // 3. Delete backend database records & files; record pending cleanup if transient failure occurs
    if (typeof window !== "undefined") {
      sessionStorage.setItem(PENDING_CLEANUP_KEY, tokenForBackend);
    }
    try {
      await apiFetch("/settings/account", {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${tokenForBackend}`,
        },
      });
      if (typeof window !== "undefined") {
        sessionStorage.removeItem(PENDING_CLEANUP_KEY);
      }
    } catch (cleanupErr) {
      if (cleanupErr instanceof ApiError && cleanupErr.status === 401) {
        if (typeof window !== "undefined") {
          sessionStorage.removeItem(PENDING_CLEANUP_KEY);
        }
      } else {
        throw new Error(
          "Your Firebase account was deleted, but server cleanup is still pending. It will retry automatically."
        );
      }
    }

    // 4. Sign out and clear client session state (preserving theme preference and any pending cleanup key)
    if (auth) {
      try {
        await fbSignOut(auth);
      } catch {
        // ignore if already signed out on deletion
      }
    }
    setFirebaseUser(null);
    setProfile(null);
    setAuthError(null);
  }, []);

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        firebaseUser,
        profile,
        loading,
        firebaseReady,
        authError,
        clearAuthError,
        refreshProfile,
        logout,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
