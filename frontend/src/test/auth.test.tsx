import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import AuthPage from "@/app/auth/page";

const replaceMock = vi.fn();
const refreshProfileMock = vi.fn();
const signInWithPopupMock = vi.fn();

let mockProfile: { onboarding_completed: boolean } | null = null;
let mockAuthError: string | null = null;

vi.mock("next-themes", () => ({
  useTheme: () => ({ theme: "light", resolvedTheme: "light", setTheme: vi.fn() }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: replaceMock, push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(),
}));

const mockAuthObj: {
  app: string;
  currentUser: { uid: string } | null;
} = {
  app: "mock-auth",
  currentUser: null,
};

vi.mock("@/lib/firebase", () => ({
  getFirebaseAuth: () => mockAuthObj,
  googleProvider: { providerId: "google.com" },
}));

vi.mock("firebase/auth", () => ({
  createUserWithEmailAndPassword: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  signInWithEmailAndPassword: vi.fn(),
  signInWithPopup: (...args: unknown[]) => signInWithPopupMock(...args),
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
    mockAuthObj.currentUser = null;
    sessionStorage.clear();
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

  it("shows explicit popup-blocked guidance on Create account without triggering a redirect", async () => {
    signInWithPopupMock.mockRejectedValue({ code: "auth/popup-blocked" });

    render(<AuthPage />);
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/blocked the google sign-in popup/i);
  });

  it("redirects new Google Signup users with incomplete onboarding to /onboarding", async () => {
    signInWithPopupMock.mockResolvedValue({ user: { uid: "new-g-uid" } });
    refreshProfileMock.mockResolvedValue({ id: "u2", onboarding_completed: false });

    render(<AuthPage />);
    fireEvent.click(screen.getByRole("button", { name: /create account/i }));
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    await waitFor(() => {
      expect(signInWithPopupMock).toHaveBeenCalledTimes(1);
      expect(refreshProfileMock).toHaveBeenCalledWith(true, { uid: "new-g-uid" });
      expect(replaceMock).toHaveBeenCalledWith("/onboarding");
    });
  });

  it("shows actionable error when popup is unsupported in the current environment", async () => {
    signInWithPopupMock.mockRejectedValue({
      code: "auth/operation-not-supported-in-this-environment",
    });

    render(<AuthPage />);
    fireEvent.click(screen.getByRole("button", { name: /continue with google/i }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(/not supported in this browser environment/i);
  });

  it("clears stale preppilot_google_redirect_pending marker on mount", () => {
    sessionStorage.setItem("preppilot_google_redirect_pending", "1");
    render(<AuthPage />);
    expect(sessionStorage.getItem("preppilot_google_redirect_pending")).toBeNull();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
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
