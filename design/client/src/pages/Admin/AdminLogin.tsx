import { FormEvent, useState } from "react";
import { Redirect, useLocation, useSearch } from "wouter";
import {
  auth,
  signInWithEmailAndPassword,
  sendPasswordResetEmail,
} from "@/lib/firebase";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import { Link } from "wouter";
import { Store } from "lucide-react";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const { status } = useAdminAuth();
  const search = useSearch();
  const fromParam = new URLSearchParams(search).get("from");
  const from = fromParam ? decodeURIComponent(fromParam) : "/admin";

  if (status === "admin") {
    return <Redirect to={from.startsWith("/admin") ? from : "/admin"} />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await signInWithEmailAndPassword(auth, email, password);
    } catch {
      setError("Incorrect password or email.");
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setError("Enter your email above, then click Forgot password.");
      return;
    }
    setError("");
    setResetSent(false);
    setResetLoading(true);
    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? String((err as { message: string }).message)
          : "Failed to send reset email";
      setError(message);
    } finally {
      setResetLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-950 px-4">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold text-lg shadow-lg">
            PS
          </div>
          <h1 className="text-xl font-semibold text-white">Admin login</h1>
          <p className="mt-1 text-sm text-slate-400">
            Sign in with your Firebase admin account
          </p>
        </div>
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 shadow-xl space-y-4"
        >
          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-medium text-slate-300 mb-1"
            >
              Email
            </label>
            <input
              id="admin-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              autoComplete="email"
              className="w-full min-h-11 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              placeholder="admin@example.com"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="admin-password"
                className="block text-sm font-medium text-slate-300"
              >
                Password
              </label>
              <button
                type="button"
                onClick={handleForgotPassword}
                disabled={resetLoading}
                className="text-xs text-orange-400 hover:underline disabled:opacity-50"
              >
                {resetLoading ? "Sending…" : "Forgot password?"}
              </button>
            </div>
            <input
              id="admin-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full min-h-11 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2.5 text-base text-white placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
            />
          </div>
          {resetSent && (
            <p className="text-sm text-green-400" role="status">
              Check your email for a link to reset your password.
            </p>
          )}
          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-11 rounded-lg bg-orange-600 px-4 py-2.5 font-medium text-white hover:bg-orange-500 disabled:opacity-50"
          >
            {loading ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="mt-6 text-center">
          <Link href="/">
            <a className="inline-flex items-center gap-2 min-h-11 px-3 text-sm text-slate-400 hover:text-orange-400">
              <Store size={16} />
              Back to store
            </a>
          </Link>
        </div>
      </div>
    </div>
  );
}
