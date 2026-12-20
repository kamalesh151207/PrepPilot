"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  BookOpen,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu,
  MessageSquare,
  Search,
  Settings,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { PageTransition } from "@/components/ui/Motion";
import { ProfileAvatar } from "@/components/ui/ProfileAvatar";
import { cn } from "@/lib/utils";

interface NavGroup {
  label: string;
  items: { label: string; href: string; icon: React.ComponentType<{ className?: string }> }[];
}

const BASE_NAV_GROUPS: NavGroup[] = [
  {
    label: "Overview",
    items: [{ label: "Dashboard", href: "/dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Preparation",
    items: [
      { label: "Resume Analyzer", href: "/dashboard/resume", icon: FileText },
      { label: "Mock Interview", href: "/dashboard/interview", icon: MessageSquare },
      { label: "Skill Gaps", href: "/dashboard/skill-gaps", icon: Target },
      { label: "Weekly Plan", href: "/dashboard/weekly-plan", icon: CalendarCheck },
      { label: "Question Bank", href: "/dashboard/questions", icon: BookOpen },
    ],
  },
  {
    label: "Account",
    items: [{ label: "Settings", href: "/dashboard/settings", icon: Settings }],
  },
];

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const reduced = useReducedMotion();
  const { profile, firebaseUser, loading, authError, logout } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (!loading && (!firebaseUser || (!profile && authError))) {
      router.replace("/auth?mode=login");
    }
  }, [loading, firebaseUser, profile, authError, router]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileNavOpen(false);
        setNotifOpen(false);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (loading || !firebaseUser || !profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background text-foreground">
        <Loader2 className="h-7 w-7 animate-spin text-primary" />
      </div>
    );
  }

  const navGroups: NavGroup[] =
    profile?.user_role === "admin"
      ? [
          BASE_NAV_GROUPS[0],
          BASE_NAV_GROUPS[1],
          {
            label: "Management",
            items: [
              { label: "Placement Cell", href: "/dashboard/admin", icon: ShieldCheck },
            ],
          },
          BASE_NAV_GROUPS[2],
        ]
      : BASE_NAV_GROUPS;

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    router.push(`/dashboard/questions?search=${encodeURIComponent(searchQuery.trim())}`);
  }

  function renderNavGroups(onNavigate?: () => void, collapsed = false) {
    return (
      <div className="flex flex-1 flex-col gap-6">
        {navGroups.map((group) => (
          <div key={group.label}>
            {!collapsed && (
              <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted">
                {group.label}
              </p>
            )}
            <div className="flex flex-col gap-1">
              {group.items.map((item) => {
                const active =
                  item.href === "/dashboard"
                    ? pathname === "/dashboard"
                    : pathname.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={onNavigate}
                    title={collapsed ? item.label : undefined}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                      collapsed && "justify-center px-2",
                      active
                        ? "text-primary font-semibold"
                        : "text-muted hover:bg-background hover:text-foreground"
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId={onNavigate ? undefined : "sidebar-active-pill"}
                        transition={{ duration: reduced ? 0 : 0.18, ease: "easeOut" }}
                        className="absolute inset-0 rounded-lg border border-primary/20 bg-primary/10"
                      />
                    )}
                    <item.icon className="relative z-10 h-4 w-4 shrink-0" />
                    {!collapsed && <span className="relative z-10 truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="flex min-h-screen bg-background text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 flex-col border-r border-border bg-surface p-4 transition-all duration-200 lg:flex",
          sidebarCollapsed ? "w-[76px]" : "w-64"
        )}
      >
        <div className="mb-8 flex items-center justify-between gap-2">
          {!sidebarCollapsed && <Logo href="/dashboard" />}
          <button
            type="button"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-background text-muted transition-colors hover:border-primary/40 hover:text-foreground"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex flex-1 flex-col" aria-label="Dashboard navigation">
          {renderNavGroups(undefined, sidebarCollapsed)}
        </nav>

        {/* Sidebar User Profile Card */}
        <Link
          href="/dashboard/settings"
          className={cn(
            "mt-4 flex items-center gap-3 rounded-xl border border-border bg-background/70 p-2.5 transition-colors hover:border-primary/40",
            sidebarCollapsed && "justify-center p-1.5"
          )}
        >
          <ProfileAvatar
            name={profile?.name || firebaseUser?.displayName}
            email={firebaseUser?.email || profile?.email}
            photoUrl={profile?.photo_url || firebaseUser?.photoURL}
            size="sm"
          />
          {!sidebarCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-foreground">
                {profile?.name || firebaseUser?.displayName || "Student"}
              </p>
              <p className="truncate text-[11px] text-muted">
                {profile?.target_role || profile?.degree || firebaseUser?.email || ""}
              </p>
            </div>
          )}
        </Link>

        <button
          type="button"
          title={sidebarCollapsed ? "Sign out" : undefined}
          onClick={async () => {
            await logout();
            router.replace("/");
          }}
          className={cn(
            "mt-4 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-error/10 hover:text-error",
            sidebarCollapsed && "justify-center px-2"
          )}
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {!sidebarCollapsed && <span>Sign out</span>}
        </button>
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduced ? 0 : 0.15 }}
              className="fixed inset-0 bg-black/50"
              onClick={() => setMobileNavOpen(false)}
            />
            <motion.aside
              initial={reduced ? { opacity: 0 } : { x: "-100%" }}
              animate={reduced ? { opacity: 1 } : { x: 0 }}
              exit={reduced ? { opacity: 0 } : { x: "-100%" }}
              transition={{ duration: reduced ? 0.1 : 0.2, ease: "easeOut" }}
              className="relative z-10 flex w-64 flex-col border-r border-border bg-surface p-5 shadow-xl"
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo href="/dashboard" />
                <button
                  type="button"
                  aria-label="Close navigation"
                  onClick={() => setMobileNavOpen(false)}
                  className="rounded-lg p-1 text-muted hover:text-foreground"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <nav className="flex flex-1 flex-col overflow-y-auto">
                {renderNavGroups(() => setMobileNavOpen(false), false)}
              </nav>
              <button
                type="button"
                onClick={async () => {
                  setMobileNavOpen(false);
                  await logout();
                  router.replace("/");
                }}
                className="mt-4 flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-muted hover:bg-error/10 hover:text-error"
              >
                <LogOut className="h-4 w-4 shrink-0" />
                Sign out
              </button>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-border bg-surface/90 px-4 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Open menu"
              onClick={() => setMobileNavOpen(true)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>

            <form onSubmit={handleSearchSubmit} className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input
                type="search"
                aria-label="Search Question Bank"
                placeholder="Search Question Bank..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-9 w-64 rounded-lg border border-border bg-background pl-9 pr-3 text-sm text-foreground placeholder:text-muted transition-colors focus:border-primary focus:outline-none"
              />
            </form>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            <div className="relative">
              <button
                type="button"
                aria-label="Notifications"
                aria-expanded={notifOpen}
                onClick={() => setNotifOpen((o) => !o)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-primary/40 hover:text-foreground"
              >
                <Bell className="h-4 w-4" />
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={reduced ? { opacity: 0 } : { opacity: 0, y: 6, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={reduced ? { opacity: 0 } : { opacity: 0, y: 4, scale: 0.98 }}
                    transition={{ duration: reduced ? 0.08 : 0.14 }}
                    className="absolute right-0 mt-2 w-72 rounded-xl border border-border bg-surface p-4 shadow-lg"
                  >
                    <p className="font-heading text-xs font-bold uppercase tracking-wider text-muted">
                      Preparation Status
                    </p>
                    <p className="mt-2 text-xs text-foreground">
                      {profile?.onboarding_completed
                        ? "Check your Weekly Plan for scheduled study tasks."
                        : "Complete onboarding to personalize your weekly plan."}
                    </p>
                    <Link
                      href={
                        profile?.onboarding_completed
                          ? "/dashboard/weekly-plan"
                          : "/onboarding"
                      }
                      onClick={() => setNotifOpen(false)}
                      className="mt-3 inline-block text-xs font-semibold text-primary hover:underline"
                    >
                      {profile?.onboarding_completed
                        ? "Open Weekly Plan →"
                        : "Finish Onboarding →"}
                    </Link>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-3 text-sm font-medium transition-colors hover:border-primary/40"
            >
              <ProfileAvatar
                name={profile?.name || firebaseUser?.displayName}
                email={firebaseUser?.email || profile?.email}
                photoUrl={profile?.photo_url || firebaseUser?.photoURL}
                size="sm"
              />
              <span className="hidden max-w-[120px] truncate sm:inline">
                {profile?.name || firebaseUser?.displayName || "Student"}
              </span>
            </Link>
          </div>
        </header>

        <main className="mx-auto w-full max-w-content flex-1 p-4 sm:p-6 lg:p-8">
          <PageTransition routeKey={pathname}>{children}</PageTransition>
        </main>
      </div>
    </div>
  );
}
