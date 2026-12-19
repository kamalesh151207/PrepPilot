"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sendPasswordResetEmail } from "firebase/auth";
import { useTheme } from "next-themes";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Loader2,
  LogOut,
  Mail,
  Monitor,
  Moon,
  Shield,
  Sun,
  Trash2,
  X,
} from "lucide-react";
import { DashboardShell } from "@/components/dashboard/DashboardShell";
import { PageHeader } from "@/components/ui/PageHeader";
import { ProfilePhotoUploader } from "@/components/ui/ProfilePhotoUploader";
import { Card } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { getFirebaseAuth } from "@/lib/firebase";
import { ROLES } from "@/lib/utils";

const THEME_OPTIONS = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "system", label: "System", icon: Monitor },
] as const;

function formatProvider(providerId?: string): string {
  if (!providerId) return "Unavailable";
  if (providerId === "google.com") return "Google";
  if (providerId === "password") return "Email & Password";
  return providerId;
}

function formatCreatedDate(raw?: string | null): string {
  if (!raw) return "Not available";
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return "Not available";
  return d.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export default function SettingsPage() {
  const router = useRouter();
  const reduced = useReducedMotion();
  const { theme, setTheme } = useTheme();
  const { firebaseUser, profile, refreshProfile, logout, deleteAccount } = useAuth();

  const [mounted, setMounted] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [location, setLocation] = useState("");
  const [bio, setBio] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("3rd Year");
  const [graduationYear, setGraduationYear] = useState("");
  const [targetRole, setTargetRole] = useState("Web Developer");
  const [careerObjective, setCareerObjective] = useState("");
  const [preparationGoals, setPreparationGoals] = useState("");
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [deletePassword, setDeletePassword] = useState("");
  const [needsReauthPassword, setNeedsReauthPassword] = useState(false);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (profile) {
      setName(profile.name || "");
      setPhone(profile.phone || "");
      setLocation(profile.location || "");
      setBio(profile.bio || "");
      setCollege(profile.college || "");
      setDegree(profile.degree || "");
      setDepartment(profile.department || "");
      setYear(profile.year || "3rd Year");
      setGraduationYear(profile.graduation_year || "");
      setTargetRole(profile.target_role || "Web Developer");
      setCareerObjective(profile.career_objective || "");
      setPreparationGoals(profile.preparation_goals || "");
      setWeeklyHours(profile.weekly_hours || 10);
      setNotificationsEnabled(profile.notifications_enabled);
    }
  }, [profile]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !deleting) {
        setDeleteModalOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [deleting]);

  function handleThemeSelect(nextTheme: "light" | "dark" | "system") {
    setTheme(nextTheme);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setMsg(null);
    setErr(null);
    try {
      await apiFetch("/settings", {
        method: "PUT",
        body: JSON.stringify({
          name,
          phone: phone.trim() || undefined,
          location: location.trim() || undefined,
          bio: bio.trim() || undefined,
          college,
          degree,
          department: department.trim() || undefined,
          year,
          graduation_year: graduationYear.trim() || undefined,
          target_role: targetRole,
          career_objective: careerObjective.trim() || undefined,
          preparation_goals: preparationGoals.trim() || undefined,
          weekly_hours: weeklyHours,
          notifications_enabled: notificationsEnabled,
          theme_preference: (theme as "light" | "dark" | "system") || "system",
        }),
      });
      await refreshProfile();
      setMsg("Settings saved successfully.");
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  async function handlePasswordReset() {
    setMsg(null);
    setErr(null);
    const auth = getFirebaseAuth();
    if (!auth?.currentUser?.email) {
      setErr("No email associated with current session.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, auth.currentUser.email);
      setMsg(`Password reset email sent to ${auth.currentUser.email}.`);
    } catch (e) {
      setErr((e as Error).message);
    }
  }

  async function handleConfirmDelete() {
    if (deleteConfirmText.trim().toUpperCase() !== "DELETE") return;
    setDeleting(true);
    setDeleteModalError(null);
    setErr(null);
    try {
      await deleteAccount(deletePassword || undefined);
      router.replace("/?deleted=1");
    } catch (e) {
      const message = (e as Error).message || "Could not delete account. Please try again.";
      if (message.startsWith("REQUIRES_RECENT_LOGIN:")) {
        setNeedsReauthPassword(true);
        setDeleteModalError(message.replace("REQUIRES_RECENT_LOGIN:", "").trim());
      } else {
        setDeleteModalError(message);
      }
      setDeleting(false);
    }
  }

  const activeTheme = mounted ? theme || "system" : "system";

  const accountEmail = firebaseUser?.email || profile?.email || "";
  const accountName = profile?.name || firebaseUser?.displayName || "";
  const providerLabel = formatProvider(firebaseUser?.providerData?.[0]?.providerId);
  const createdLabel = formatCreatedDate(
    profile?.created_at || firebaseUser?.metadata?.creationTime
  );
  const avatarInitial = (accountName || accountEmail || "U")[0].toUpperCase();

  return (
    <DashboardShell>
      <div className="mx-auto max-w-3xl space-y-6">
        <PageHeader
          title="Settings"
          description="Manage your account details, preparation preferences, appearance, and security."
        />

        <AnimatePresence>
          {msg && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              role="status"
              className="flex items-center gap-2 rounded-xl border border-success/40 bg-success/10 p-3 text-sm text-success"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{msg}</span>
            </motion.div>
          )}
          {err && (
            <motion.div
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              role="alert"
              className="animate-shake rounded-xl border border-error/40 bg-error/10 p-3 text-sm text-error"
            >
              {err}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Account Information & Profile Photo */}
        <Card>
          <div className="flex flex-col justify-between gap-4 border-b border-border pb-5 sm:flex-row sm:items-center">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-heading text-base font-bold">
                  {accountName || "Authenticated User"}
                </h2>
                <Badge variant="primary">{providerLabel}</Badge>
              </div>
              <ProfilePhotoUploader />
            </div>

            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={async () => {
                await logout();
                router.replace("/");
              }}
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out
            </Button>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Mail className="h-3.5 w-3.5 text-primary" />
                Email Address
              </div>
              <p className="mt-1.5 truncate text-sm font-medium text-foreground">
                {accountEmail || "Not available"}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Shield className="h-3.5 w-3.5 text-primary" />
                Auth Provider
              </div>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {providerLabel}
              </p>
            </div>

            <div className="rounded-xl border border-border bg-background p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-muted">
                <Calendar className="h-3.5 w-3.5 text-primary" />
                Account Created
              </div>
              <p className="mt-1.5 text-sm font-medium text-foreground">
                {createdLabel}
              </p>
            </div>
          </div>
        </Card>

        {/* Appearance / Theme Card */}
        <Card>
          <h2 className="font-heading text-base font-bold">Appearance</h2>
          <p className="mt-1 text-xs text-muted">
            Choose how PrepPilot looks. Changes apply immediately across all pages.
          </p>
          <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl border border-border bg-background p-1.5">
            {THEME_OPTIONS.map((opt) => {
              const selected = activeTheme === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => handleThemeSelect(opt.id)}
                  className={`relative flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold transition-colors ${
                    selected ? "text-primary" : "text-muted hover:text-foreground"
                  }`}
                >
                  {selected && (
                    <motion.span
                      layoutId="settings-theme-pill"
                      transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
                      className="absolute inset-0 rounded-lg border border-primary/30 bg-surface shadow-sm"
                    />
                  )}
                  <opt.icon className="relative z-10 h-4 w-4" />
                  <span className="relative z-10">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </Card>

        {/* Profile & Preparation Settings */}
        <Card>
          <h2 className="mb-4 font-heading text-base font-bold">Profile &amp; Preparation</h2>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-name" className="mb-1.5 block text-xs font-semibold text-muted">
                  Full Name
                </label>
                <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
              </div>
              <div>
                <label htmlFor="set-location" className="mb-1.5 block text-xs font-semibold text-muted">
                  Location
                </label>
                <Input id="set-location" placeholder="e.g. Bengaluru" value={location} onChange={(e) => setLocation(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-phone" className="mb-1.5 block text-xs font-semibold text-muted">
                  Phone (Optional)
                </label>
                <Input id="set-phone" placeholder="+91 ..." value={phone} onChange={(e) => setPhone(e.target.value)} />
              </div>
              <div>
                <label htmlFor="set-college" className="mb-1.5 block text-xs font-semibold text-muted">
                  College / University
                </label>
                <Input id="set-college" value={college} onChange={(e) => setCollege(e.target.value)} />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label htmlFor="set-degree" className="mb-1.5 block text-xs font-semibold text-muted">
                  Degree
                </label>
                <Input id="set-degree" value={degree} onChange={(e) => setDegree(e.target.value)} />
              </div>
              <div>
                <label htmlFor="set-dept" className="mb-1.5 block text-xs font-semibold text-muted">
                  Department
                </label>
                <Input id="set-dept" placeholder="CSE / IT" value={department} onChange={(e) => setDepartment(e.target.value)} />
              </div>
              <div>
                <label htmlFor="set-year" className="mb-1.5 block text-xs font-semibold text-muted">
                  Academic Year
                </label>
                <select
                  id="set-year"
                  value={year}
                  onChange={(e) => setYear(e.target.value)}
                  className="flex h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground"
                >
                  <option>2nd Year</option>
                  <option>3rd Year</option>
                  <option>4th Year</option>
                  <option>Final Year MCA</option>
                </select>
              </div>
              <div>
                <label htmlFor="set-grad" className="mb-1.5 block text-xs font-semibold text-muted">
                  Grad Year
                </label>
                <Input id="set-grad" placeholder="2027" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
              </div>
            </div>

            <div>
              <label htmlFor="set-obj" className="mb-1.5 block text-xs font-semibold text-muted">
                Career Objective
              </label>
              <textarea
                id="set-obj"
                rows={2}
                placeholder="Describe your target placement or internship goal..."
                value={careerObjective}
                onChange={(e) => setCareerObjective(e.target.value)}
                className="w-full rounded-control border border-border bg-surface p-3 text-sm text-foreground focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="set-goals" className="mb-1.5 block text-xs font-semibold text-muted">
                Preparation Goals
              </label>
              <Input
                id="set-goals"
                placeholder="e.g. Target product-based internships and improve SQL & DSA"
                value={preparationGoals}
                onChange={(e) => setPreparationGoals(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="set-role" className="mb-1.5 block text-xs font-semibold text-muted">
                  Target Role
                </label>
                <select
                  id="set-role"
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value)}
                  className="flex h-11 w-full rounded-control border border-border bg-surface px-3 text-sm text-foreground"
                >
                  {ROLES.map((r) => (
                    <option key={r}>{r}</option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="set-hours" className="mb-1.5 block text-xs font-semibold text-muted">
                  Weekly Preparation Hours
                </label>
                <Input
                  id="set-hours"
                  type="number"
                  min={1}
                  max={60}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                />
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <input
                id="notif-toggle"
                type="checkbox"
                checked={notificationsEnabled}
                onChange={(e) => setNotificationsEnabled(e.target.checked)}
                className="h-4 w-4 accent-primary"
              />
              <label htmlFor="notif-toggle" className="text-sm font-medium">
                Enable preparation reminders
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
              <Button type="button" variant="secondary" onClick={handlePasswordReset}>
                Send Password Reset Email
              </Button>
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Save Changes
              </Button>
            </div>
          </form>
        </Card>

        {/* Danger Zone */}
        <Card className="border-error/40">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-error" />
              <div>
                <h2 className="font-heading text-base font-bold text-error">
                  Delete Account
                </h2>
                <p className="text-xs text-muted">
                  Permanently deletes your profile, resumes, interview history, weekly plans,
                  and revokes dashboard access.
                </p>
              </div>
            </div>
            <Button
              type="button"
              variant="danger"
              onClick={() => {
                setDeleteConfirmText("");
                setDeletePassword("");
                setNeedsReauthPassword(false);
                setDeleteModalError(null);
                setDeleteModalOpen(true);
              }}
            >
              <Trash2 className="h-4 w-4" />
              Delete Account
            </Button>
          </div>
        </Card>
      </div>

      {/* Accessible Animated Account Deletion Confirmation Modal */}
      <AnimatePresence>
        {deleteModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduced ? 0.08 : 0.15 }}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-modal-title"
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
          >
            <motion.div
              initial={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={reduced ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 8 }}
              transition={{ duration: reduced ? 0.08 : 0.16, ease: "easeOut" }}
              className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5 text-error">
                  <AlertTriangle className="h-5 w-5 shrink-0" />
                  <h3 id="delete-modal-title" className="font-heading text-lg font-bold">
                    Permanently delete account?
                  </h3>
                </div>
                <button
                  type="button"
                  aria-label="Close modal"
                  disabled={deleting}
                  onClick={() => setDeleteModalOpen(false)}
                  className="rounded-lg p-1 text-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-sm text-muted">
                This action cannot be undone. All your resumes, analyses, mock interviews,
                and weekly plans will be permanently erased.
              </p>

              {deleteModalError && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-error/40 bg-error/10 p-2.5 text-xs text-error"
                >
                  {deleteModalError}
                </div>
              )}

              <div className="mt-4 space-y-3">
                <div>
                  <label htmlFor="confirm-delete-input" className="mb-1.5 block text-xs font-semibold text-muted">
                    Type <span className="font-mono text-foreground">DELETE</span> to confirm
                  </label>
                  <Input
                    id="confirm-delete-input"
                    value={deleteConfirmText}
                    onChange={(e) => setDeleteConfirmText(e.target.value)}
                    placeholder="DELETE"
                    disabled={deleting}
                  />
                </div>

                {needsReauthPassword && (
                  <div>
                    <label htmlFor="confirm-delete-pw" className="mb-1.5 block text-xs font-semibold text-muted">
                      Current Password
                    </label>
                    <Input
                      id="confirm-delete-pw"
                      type="password"
                      value={deletePassword}
                      onChange={(e) => setDeletePassword(e.target.value)}
                      placeholder="Enter your password"
                      disabled={deleting}
                    />
                  </div>
                )}
              </div>

              <div className="mt-6 flex justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={deleting}
                  onClick={() => setDeleteModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  variant="danger"
                  disabled={deleting || deleteConfirmText.trim().toUpperCase() !== "DELETE"}
                  onClick={handleConfirmDelete}
                >
                  {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                  {deleting ? "Deleting..." : "Permanently Delete"}
                </Button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardShell>
  );
}
