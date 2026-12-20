import { describe, expect, it, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { ScoreRing } from "@/components/ui/ScoreRing";
import { Hero } from "@/components/landing/Hero";
import { LandingSections } from "@/components/landing/LandingSections";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import SettingsPage from "@/app/dashboard/settings/page";
import AuthPage from "@/app/auth/page";

const setThemeMock = vi.fn();
const replaceMock = vi.fn();
vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", resolvedTheme: "light", setTheme: setThemeMock }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
  usePathname: () => "/dashboard/settings",
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    firebaseUser: {
      uid: "test-uid",
      email: "student.test@college.edu",
      displayName: "Aarav Sharma",
      providerData: [{ providerId: "google.com" }],
      metadata: { creationTime: "2026-12-01T10:00:00Z" },
    },
    profile: {
      id: "user-1",
      firebase_uid: "test-uid",
      name: "Aarav Sharma",
      email: "student.test@college.edu",
      college: "NIT Trichy",
      degree: "B.Tech CSE",
      year: "3rd Year",
      target_role: "Web Developer",
      weekly_hours: 12,
      onboarding_completed: true,
      user_role: "student",
      notifications_enabled: true,
      theme_preference: "light",
      created_at: "2026-12-01T10:00:00Z",
      skills: [],
    },
    loading: false,
    firebaseReady: true,
    authError: null,
    refreshProfile: vi.fn(),
    logout: vi.fn(),
    deleteAccount: vi.fn(),
  }),
}));

describe("PrepPilot UI Components", () => {
  it("renders ScoreRing with numeric score and label", () => {
    render(<ScoreRing score={84} label="ATS Score" />);
    expect(screen.getByText("84")).toBeInTheDocument();
    expect(screen.getByText("ATS Score")).toBeInTheDocument();
  });

  it("renders Hero headline and primary CTAs", () => {
    render(<Hero />);
    expect(
      screen.getByText(/Land your dream job with an/i)
    ).toBeInTheDocument();
    expect(screen.getByText("Get started free")).toBeInTheDocument();
    expect(screen.getByText("Watch demo")).toBeInTheDocument();
    expect(
      screen.getByText(/Built for engineering & MCA students across India/i)
    ).toBeInTheDocument();
  });

  it("swaps interactive Product Preview tabs", async () => {
    render(<LandingSections />);
    expect(
      screen.getByText("Before & After Bullet Rewrite")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByText("Interview Feedback"));
    expect(await screen.findByText("AI Answer Evaluation")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Weekly Plan" }));
    expect(
      await screen.findByText("10-Hour Weekly Preparation Schedule")
    ).toBeInTheDocument();
  });

  it("toggles color theme via ThemeToggle", () => {
    render(<ThemeToggle />);
    const btn = screen.getByRole("button", { name: "Toggle color theme" });
    fireEvent.click(btn);
    expect(setThemeMock).toHaveBeenCalledWith("dark");
  });

  it("displays authenticated user email, provider, and categorized navigation in Settings", () => {
    render(<SettingsPage />);
    expect(screen.getAllByText("student.test@college.edu").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Google").length).toBeGreaterThan(0);
    expect(screen.getByText("Overview")).toBeInTheDocument();
    expect(screen.getByText("Preparation")).toBeInTheDocument();
    expect(screen.getByText("Account")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Dark" }));
    expect(setThemeMock).toHaveBeenCalledWith("dark");
  });

  it("redirects authenticated onboarded users from /auth to /dashboard", () => {
    replaceMock.mockClear();
    render(<AuthPage />);
    expect(replaceMock).toHaveBeenCalledWith("/dashboard");
  });
});
