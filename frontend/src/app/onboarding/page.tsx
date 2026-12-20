"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, Check, Loader2 } from "lucide-react";
import { AnimatePresence, motion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { apiFetch } from "@/lib/api";
import { ROLES } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { ProfilePhotoUploader } from "@/components/ui/ProfilePhotoUploader";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";

const SKILL_CATEGORIES: Record<string, string[]> = {
  Programming: ["Python", "JavaScript / TypeScript", "Java", "C++", "SQL"],
  "Data Structures": ["Arrays & Hashing", "Trees & Graphs", "Dynamic Programming"],
  Databases: ["PostgreSQL", "MySQL", "MongoDB"],
  "Web Development": ["React & Next.js", "REST APIs", "HTML & CSS", "Node.js / FastAPI"],
  Cloud: ["AWS / GCP / Azure", "Docker & Containers", "Linux & Networking", "CI/CD"],
  "Machine Learning": ["Machine Learning", "Deep Learning", "Data Visualization", "Statistics & Probability"],
  Communication: ["Technical Presentation", "STAR Behavioral Answers"],
  Aptitude: ["Quantitative Aptitude", "Logical Reasoning"],
};

export default function OnboardingPage() {
  const router = useRouter();
  const { profile, loading, firebaseUser, refreshProfile } = useAuth();

  const [step, setStep] = useState(1);
  const [name, setName] = useState("");
  const [location, setLocation] = useState("");
  const [phone, setPhone] = useState("");
  const [bio, setBio] = useState("");
  const [college, setCollege] = useState("");
  const [degree, setDegree] = useState("B.Tech CSE");
  const [department, setDepartment] = useState("");
  const [year, setYear] = useState("3rd Year");
  const [graduationYear, setGraduationYear] = useState("2027");
  const [targetRole, setTargetRole] = useState<string>("Web Developer");
  const [careerObjective, setCareerObjective] = useState("");
  const [selectedSkills, setSelectedSkills] = useState<Record<string, string>>({});
  const [weeklyHours, setWeeklyHours] = useState(10);
  const [preparationGoals, setPreparationGoals] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !firebaseUser) {
      router.replace("/auth?mode=login");
    } else if (!loading && profile?.onboarding_completed) {
      router.replace("/dashboard");
    }
  }, [loading, firebaseUser, profile, router]);

  useEffect(() => {
    if (profile) {
      if (profile.name) setName(profile.name);
      if (profile.location) setLocation(profile.location);
      if (profile.phone) setPhone(profile.phone);
      if (profile.bio) setBio(profile.bio);
      if (profile.college) setCollege(profile.college);
      if (profile.degree) setDegree(profile.degree);
      if (profile.department) setDepartment(profile.department);
      if (profile.year) setYear(profile.year);
      if (profile.graduation_year) setGraduationYear(profile.graduation_year);
      if (profile.target_role) setTargetRole(profile.target_role);
      if (profile.career_objective) setCareerObjective(profile.career_objective);
      if (profile.weekly_hours) setWeeklyHours(profile.weekly_hours);
      if (profile.preparation_goals) setPreparationGoals(profile.preparation_goals);
      if (profile.skills?.length) {
        const map: Record<string, string> = {};
        profile.skills.forEach((s) => {
          map[s.skill] = s.category || "Programming";
        });
        setSelectedSkills(map);
      }
    } else if (firebaseUser?.displayName) {
      setName(firebaseUser.displayName);
    }
  }, [profile, firebaseUser]);

  function toggleSkill(skill: string, category: string) {
    setSelectedSkills((prev) => {
      const next = { ...prev };
      if (next[skill]) delete next[skill];
      else next[skill] = category;
      return next;
    });
  }

  async function saveProgress(completed: boolean) {
    setError(null);
    setSaving(true);
    try {
      await apiFetch("/onboarding", {
        method: completed ? "POST" : "PUT",
        body: JSON.stringify({
          name: name.trim() || undefined,
          photo_url: firebaseUser?.photoURL || undefined,
          phone: phone.trim() || undefined,
          location: location.trim() || undefined,
          bio: bio.trim() || undefined,
          college: college.trim() || "Engineering College",
          degree: degree.trim() || "B.Tech",
          department: department.trim() || undefined,
          year,
          graduation_year: graduationYear.trim() || undefined,
          target_role: targetRole,
          career_objective: careerObjective.trim() || undefined,
          preparation_goals: preparationGoals.trim() || undefined,
          skills: Object.entries(selectedSkills).map(([skill, category]) => ({
            skill,
            category,
            self_assessed_level: 55,
          })),
          weekly_hours: weeklyHours,
          onboarding_completed: completed,
        }),
      });
      if (completed) {
        await refreshProfile();
        router.replace("/dashboard");
      }
    } catch (err) {
      setError((err as Error).message || "Could not save onboarding data.");
    } finally {
      setSaving(false);
    }
  }

  function handleNext() {
    setError(null);
    if (step === 1 && college.trim().length < 2) {
      setError("Please enter your college or university name.");
      return;
    }
    if (step < 4) {
      setStep((s) => s + 1);
      saveProgress(false);
    } else {
      saveProgress(true);
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between">
          <Logo />
          <span className="font-mono text-xs font-semibold text-muted">
            Step {step} of 4
          </span>
        </div>

        <div className="mb-8 h-2 w-full overflow-hidden rounded-full bg-border">
          <div
            className="h-full gradient-primary transition-all duration-300"
            style={{ width: `${(step / 4) * 100}%` }}
          />
        </div>

        <Card className="p-6 sm:p-8">
          {error && (
            <div className="animate-shake mb-5 rounded-control border border-error/40 bg-error/10 p-3 text-xs text-error">
              {error}
            </div>
          )}

          <AnimatePresence mode="wait">
            {step === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <h1 className="font-heading text-2xl font-bold">
                  Personal &amp; Academic Profile
                </h1>
                <p className="text-sm text-muted">
                  Tell us who you are so PrepPilot personalizes your dashboard and recommendations.
                </p>

                <div className="rounded-xl border border-border bg-background/60 p-4">
                  <p className="mb-2 text-xs font-semibold text-muted">
                    Profile Photo (Optional)
                  </p>
                  <ProfilePhotoUploader compact />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Full Name</label>
                    <Input
                      placeholder="Your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Location (Optional)</label>
                    <Input
                      placeholder="e.g. Bengaluru, Chennai"
                      value={location}
                      onChange={(e) => setLocation(e.target.value)}
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">
                    College / University
                  </label>
                  <Input
                    placeholder="e.g. NIT Trichy, VIT Vellore, Anna University"
                    value={college}
                    onChange={(e) => setCollege(e.target.value)}
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Degree</label>
                    <Input
                      placeholder="B.Tech / MCA"
                      value={degree}
                      onChange={(e) => setDegree(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Department</label>
                    <Input
                      placeholder="CSE / IT / ECE"
                      value={department}
                      onChange={(e) => setDepartment(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Academic Year</label>
                    <select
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
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Graduation Year (Optional)</label>
                    <Input
                      placeholder="2027"
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-muted">Phone (Optional)</label>
                    <Input
                      placeholder="+91 ..."
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                    />
                  </div>
                </div>
              </motion.div>
            )}

            {step === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-4"
              >
                <h1 className="font-heading text-2xl font-bold">
                  Target Role &amp; Career Objective
                </h1>
                <p className="text-sm text-muted">
                  Choose your primary placement or internship track.
                </p>
                <div className="grid gap-3 sm:grid-cols-2">
                  {ROLES.map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => setTargetRole(r)}
                      className={`flex items-center justify-between rounded-control border p-4 text-left font-semibold transition-all ${
                        targetRole === r
                          ? "border-primary bg-primary/10 text-primary shadow-sm"
                          : "border-border bg-surface hover:border-primary/40"
                      }`}
                    >
                      <span>{r}</span>
                      {targetRole === r && <Check className="h-4 w-4" />}
                    </button>
                  ))}
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">
                    Career Objective (Optional)
                  </label>
                  <textarea
                    rows={3}
                    placeholder="e.g. Seeking a full-stack software engineering internship or placement role..."
                    value={careerObjective}
                    onChange={(e) => setCareerObjective(e.target.value)}
                    className="w-full rounded-control border border-border bg-surface p-3 text-sm text-foreground focus:border-primary focus:outline-none"
                  />
                </div>
              </motion.div>
            )}

            {step === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h1 className="font-heading text-2xl font-bold">
                      Select your current skills
                    </h1>
                    <p className="text-sm text-muted">
                      Optional — skip if you prefer to start from your resume.
                    </p>
                  </div>
                  <Button type="button" variant="ghost" size="sm" onClick={() => setStep(4)}>
                    Skip
                  </Button>
                </div>

                <div className="max-h-[340px] space-y-4 overflow-y-auto pr-1">
                  {Object.entries(SKILL_CATEGORIES).map(([cat, items]) => (
                    <div key={cat}>
                      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-muted">
                        {cat}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {items.map((skill) => {
                          const active = Boolean(selectedSkills[skill]);
                          return (
                            <button
                              key={skill}
                              type="button"
                              onClick={() => toggleSkill(skill, cat)}
                              className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-all ${
                                active
                                  ? "border-primary bg-primary text-white"
                                  : "border-border bg-background text-foreground hover:border-primary/50"
                              }`}
                            >
                              {skill}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </motion.div>
            )}

            {step === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 12 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -12 }}
                className="space-y-5"
              >
                <h1 className="font-heading text-2xl font-bold">
                  Weekly Preparation &amp; Goals
                </h1>
                <p className="text-sm text-muted">
                  PrepPilot builds realistic weekly tasks that fit inside your schedule.
                </p>

                <div className="rounded-2xl border border-border bg-background p-6 text-center">
                  <span className="font-mono text-4xl font-bold text-primary">
                    {weeklyHours} hrs
                  </span>
                  <span className="ml-2 text-sm text-muted">/ week</span>

                  <input
                    type="range"
                    min={2}
                    max={40}
                    value={weeklyHours}
                    onChange={(e) => setWeeklyHours(Number(e.target.value))}
                    className="mt-6 w-full accent-primary"
                  />
                  <div className="mt-2 flex justify-between text-xs text-muted">
                    <span>2 hrs (Light)</span>
                    <span>15 hrs (Balanced)</span>
                    <span>40 hrs (Intensive)</span>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-muted">
                    Preparation Goals (Optional)
                  </label>
                  <Input
                    placeholder="e.g. Crack product-based campus placements by Nov 2026"
                    value={preparationGoals}
                    onChange={(e) => setPreparationGoals(e.target.value)}
                  />
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between border-t border-border pt-5">
            <Button
              type="button"
              variant="secondary"
              disabled={step === 1 || saving}
              onClick={() => setStep((s) => Math.max(1, s - 1))}
            >
              <ArrowLeft className="h-4 w-4" />
              Back
            </Button>

            <Button type="button" disabled={saving} onClick={handleNext}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {step === 4 ? "Finish & Go to Dashboard" : "Next"}
              {step < 4 && <ArrowRight className="h-4 w-4" />}
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
