import { FormEvent, ReactNode, useState } from "react";
import { Link } from "wouter";
import { Lock, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  getAdminPassword,
  isAdminAuthed,
  setAdminAuthed,
  verifyAdminPassword,
} from "@/lib/adminAuth";

interface AdminGateProps {
  children: ReactNode;
}

export default function AdminGate({ children }: AdminGateProps) {
  const [authed, setAuthed] = useState(() => isAdminAuthed());
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const passwordConfigured = Boolean(getAdminPassword());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError("");
    if (!passwordConfigured) {
      setError("Admin password is not configured. Set VITE_ADMIN_PASSWORD and rebuild.");
      return;
    }
    if (!verifyAdminPassword(password)) {
      setError("Incorrect password.");
      return;
    }
    setAdminAuthed(true);
    setAuthed(true);
  };

  if (authed) return <>{children}</>;

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center px-4">
      <div className="w-full max-w-md">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center text-white font-bold text-xl shadow-lg">
            PS
          </div>
          <h1 className="text-xl sm:text-2xl font-bold text-white">Admin access</h1>
          <p className="mt-2 text-sm text-slate-400">
            Enter the admin password to manage Passmartshop.
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-800 bg-slate-900/80 p-5 sm:p-6 shadow-2xl space-y-4"
        >
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-300">Password</span>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
              <input
                type="password"
                autoFocus
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-11 rounded-lg border border-slate-700 bg-slate-950 pl-10 pr-3 py-2.5 text-base text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-orange-500/50"
                placeholder="Admin password"
              />
            </div>
          </label>

          {error ? (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          ) : null}

          <Button
            type="submit"
            className="w-full min-h-11 bg-orange-600 hover:bg-orange-700 text-white"
          >
            Continue
          </Button>
        </form>

        <div className="mt-6 text-center">
          <Link href="/">
            <a className="inline-flex items-center gap-2 min-h-11 px-3 text-sm text-slate-400 hover:text-orange-400 transition-colors">
              <Store size={16} />
              Back to store
            </a>
          </Link>
        </div>
      </div>
    </div>
  );
}
