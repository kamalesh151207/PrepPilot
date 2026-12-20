import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AuthPage from "@/app/auth/page";

const replaceMock = vi.fn();
const refreshProfileMock = vi.fn();
const signInWithPopupMock = vi.fn();
const signInWithRedirectMock = vi.fn();
const getRedirectResultMock = vi.fn();

let mockProfile: { onboarding_completed: boolean } | null = null;
let mockAuthError: string | null = null;

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", resolvedTheme: "light", setTheme: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/lib/firebase", () => ({
  getFirebaseAuth: () => ({ app: "mock-auth" }),
  googleProvider: { providerId: "google.com" },
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  getRedirectResult: (...args: unknown[]) => getRedirectResultMock(...args),
  signInWithPopup: (...args: unknown[]) => signInWithPopupMock(...args),
  signInWithRedirect: (...args: unknown[]) => signInWithRedirectMock(...args),
  updateProfile: vi.fn(),
}));

vi.mock("@/context/AuthContext", () => ({
  useAuth: () => ({
    firebaseReady: true,
    loading: false,
    profile: mockProfile,
    authError: mockAuthError,
    clearAuthError: vi.fn(),
    refreshProfile: refreshProfileMock,
  }),
}));

describe("AuthPage Google & Credentials Flow", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockProfile = null;
    mockAuthError = null;
    getRedirectResultMock.mockResolvedValue(null);
  });

  it("uses popup flow on Login Continue with Google and redirects onboarded users to /dashboard", async () => {
    signInWithPopupMock.mockResolvedValue({ user: { uid: "g-uid" } });
    refreshProfileMock.mockResolvedValue({ id: "u1", onboarding_completed: true });

    render(<AuthPage />);
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    await waitFor(() => {
      expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
      expect(refreshProfileMock).toHaveBeenCalledWith(true, { uid: "g-uid" });
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("uses the same Google flow on Create account and falls back to redirect when popup is blocked", async () => {
    signInWithPopupMock.mockRejectedValue({ code: "auth/popup-blocked" });
    signInWithRedirectMock.mockResolvedValue(undefined);

    render(<AuthPage />);
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    await waitFor(() => {
      expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
      expect(signInWithRedirectMock).toHaveBeenCalledTimes(1);
    });
  });

  it("completes profile sync and navigates to /dashboard when getRedirectResult returns a user", async () => {
    getRedirectResultMock.mockResolvedValue({ user: { uid: "g-redirect-uid" } });
    refreshProfileMock.mockResolvedValue({ id: "u1", onboarding_completed: true });

    render(<AuthPage />);

    await waitFor(() => {
      expect(refreshProfileMock).toHaveBeenCalledWith(true, { uid: "g-redirect-uid" });
      expect(replaceMock).toHaveBeenCalledWith("/dashboard");
    });
  });

  it("displays an error alert when getRedirectResult rejects", async () => {
    getRedirectResultMock.mockRejectedValue({ code: "auth/unauthorized-domain" });

    render(<AuthPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/not authorized/i);
  });

  it("sets standard browser autocomplete attributes on email and password inputs", () => {
    render(<AuthPage />);

    expect(screen.getByLabelText("Email Address")).toHaveAttribute("autocomplete", "email");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "current-password");

    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    expect(screen.getByLabelText("Full Name")).toHaveAttribute("autocomplete", "name");
    expect(screen.getByLabelText("Password")).toHaveAttribute("autocomplete", "new-password");
  });
});
