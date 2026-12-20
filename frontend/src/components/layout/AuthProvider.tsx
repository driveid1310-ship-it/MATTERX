"use client";

import * as React from "react";
import { clearLegacyStoredToken, matterxApi } from "@/lib/api";
import type { UserProfile } from "@/lib/types";

interface AuthContextValue {
  user: UserProfile | null;
  loading: boolean;
  demoEnabled: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (payload: { email: string; full_name: string; password: string; organization?: string }) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  refreshUser: () => Promise<void>;
  openAuthModal: () => void;
}

const AuthContext = React.createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, setUser] = React.useState<UserProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [demoEnabled, setDemoEnabled] = React.useState(false);
  const [authModalOpen, setAuthModalOpen] = React.useState(false);
  const [mode, setMode] = React.useState<"login" | "register" | "forgot">("login");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [fullName, setFullName] = React.useState("");
  const [organization, setOrganization] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(null);
  const [submitting, setSubmitting] = React.useState(false);

  const refreshUser = React.useCallback(async () => {
    try {
      const profile = await matterxApi.me();
      setUser(profile);
    } catch {
      setUser(null);
    }
  }, []);

  React.useEffect(() => {
    clearLegacyStoredToken();
    const envDemoFlag = process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN;
    if (envDemoFlag !== "false") {
      matterxApi
        .health()
        .then((h) => {
          setDemoEnabled(Boolean(h.demo_login_enabled));
        })
        .catch(() => {
          setDemoEnabled(false);
        });
    }

    matterxApi
      .me()
      .then((profile) => setUser(profile))
      .catch(() => setUser(null))
      .finally(() => setLoading(false));
  }, []);

  const login = async (emailVal: string, passwordVal: string) => {
    const res = await matterxApi.login(emailVal, passwordVal);
    setUser(res.user);
  };

  const register = async (payload: {
    email: string;
    full_name: string;
    password: string;
    organization?: string;
  }) => {
    const res = await matterxApi.register(payload);
    setUser(res.user);
  };

  const logout = async () => {
    try {
      await matterxApi.logout();
    } catch {
      // Clear local client state even if server session already expired
    } finally {
      clearLegacyStoredToken();
      setUser(null);
    }
  };

  const logoutAll = async () => {
    try {
      await matterxApi.logoutAll();
    } finally {
      clearLegacyStoredToken();
      setUser(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
        setAuthModalOpen(false);
      } else if (mode === "register") {
        await register({ email, full_name: fullName, password, organization: organization || undefined });
        setAuthModalOpen(false);
      } else {
        const res = await matterxApi.forgotPassword(email);
        setNotice(res.message);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    if (!demoEnabled) return;
    setError(null);
    setNotice(null);
    setSubmitting(true);
    try {
      const res = await matterxApi.demoLogin();
      setUser(res.user);
      setAuthModalOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Demo login failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        demoEnabled,
        login,
        register,
        logout,
        logoutAll,
        refreshUser,
        openAuthModal: () => {
          setMode("login");
          setError(null);
          setNotice(null);
          setAuthModalOpen(true);
        },
      }}
    >
      {children}

      {authModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Researcher Account Authentication"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-graphite-900 p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="font-display text-base font-semibold text-slate-100">
                  {mode === "login"
                    ? "Sign in to MATTERX"
                    : mode === "register"
                      ? "Create Researcher Account"
                      : "Reset Password"}
                </h2>
                <p className="mt-0.5 text-xs text-slate-400">
                  {mode === "forgot"
                    ? "Request a single-use password reset link when SMTP delivery is configured."
                    : "Save materials, transformation pathways, and search logs to your workspace."}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setAuthModalOpen(false);
                  setMode("login");
                  setError(null);
                  setNotice(null);
                }}
                className="rounded px-2 py-1 text-xs text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                Close
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-3">
              {mode === "register" && (
                <>
                  <div>
                    <label htmlFor="auth-full-name" className="mb-1 block text-xs font-medium text-slate-300">Full Name</label>
                    <input
                      id="auth-full-name"
                      required
                      minLength={2}
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Dr. Ada Lovelace"
                      className="h-9 w-full rounded-lg border border-slate-700 bg-graphite-950 px-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="auth-org" className="mb-1 block text-xs font-medium text-slate-300">Organization (optional)</label>
                    <input
                      id="auth-org"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder="Materials Research Institute"
                      className="h-9 w-full rounded-lg border border-slate-700 bg-graphite-950 px-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
                    />
                  </div>
                </>
              )}
              <div>
                <label htmlFor="auth-email" className="mb-1 block text-xs font-medium text-slate-300">Email</label>
                <input
                  id="auth-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="researcher@institution.org"
                  className="h-9 w-full rounded-lg border border-slate-700 bg-graphite-950 px-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
                />
              </div>
              {mode !== "forgot" && (
                <div>
                  <label htmlFor="auth-password" className="mb-1 block text-xs font-medium text-slate-300">Password</label>
                  <input
                    id="auth-password"
                    type="password"
                    required
                    minLength={8}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Minimum 8 characters"
                    className="h-9 w-full rounded-lg border border-slate-700 bg-graphite-950 px-3 text-sm text-slate-100 focus:border-teal-400 focus:outline-none"
                  />
                </div>
              )}

              {error && (
                <p className="rounded-lg border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs text-rose-300">
                  {error}
                </p>
              )}
              {notice && (
                <p className="rounded-lg border border-teal-500/40 bg-teal-950/30 px-3 py-2 text-xs text-teal-200">
                  {notice}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="h-9 w-full rounded-lg bg-teal-500 text-sm font-medium text-slate-950 hover:bg-teal-400 disabled:opacity-50"
              >
                {submitting
                  ? "Submitting..."
                  : mode === "login"
                    ? "Sign In"
                    : mode === "register"
                      ? "Create Account"
                      : "Send Reset Instructions"}
              </button>
            </form>

            <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
              {demoEnabled && mode !== "forgot" && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleDemoLogin}
                  className="h-9 w-full rounded-lg border border-teal-500/40 bg-teal-500/10 text-xs font-medium text-teal-300 hover:bg-teal-500/20 disabled:opacity-50"
                >
                  Use Demo Researcher Account (Development Only)
                </button>
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                <button
                  type="button"
                  onClick={() => {
                    setMode(mode === "login" ? "register" : "login");
                    setError(null);
                    setNotice(null);
                  }}
                  className="hover:text-teal-300"
                >
                  {mode === "login" ? "Need an account? Register here" : "Already registered? Sign in"}
                </button>
                {mode !== "forgot" && (
                  <button
                    type="button"
                    onClick={() => {
                      setMode("forgot");
                      setError(null);
                      setNotice(null);
                    }}
                    className="hover:text-teal-300"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
