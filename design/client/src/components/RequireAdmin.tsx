import { ReactNode } from "react";
import { Redirect, useLocation } from "wouter";
import { useAdminAuth } from "@/hooks/useAdminAuth";

interface RequireAdminProps {
  children: ReactNode;
}

export default function RequireAdmin({ children }: RequireAdminProps) {
  const { status } = useAdminAuth();
  const [location] = useLocation();

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-950">
        <p className="text-slate-400">Checking access…</p>
      </div>
    );
  }

  if (status === "unauthenticated") {
    const next = encodeURIComponent(location || "/admin");
    return <Redirect to={`/admin/login?from=${next}`} />;
  }

  if (status === "not-admin") {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-950 text-slate-200 gap-4 p-4">
        <h1 className="text-xl font-semibold">Access denied</h1>
        <p className="text-slate-400 text-center max-w-md">
          You are signed in but do not have admin access. Only users with the
          admin role can use this panel.
        </p>
        <a
          href="/admin/login"
          className="min-h-11 inline-flex items-center text-sm text-orange-400 hover:underline"
        >
          Go to login
        </a>
      </div>
    );
  }

  return <>{children}</>;
}
