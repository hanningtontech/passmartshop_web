import { ReactNode } from "react";
import { useAdminAuth } from "@/hooks/useAdminAuth";
import AdminLogin from "@/pages/Admin/AdminLogin";

/** Only the Firebase account with the admin role gets in; the database checks the same role. */
export default function RequireAdmin({ children }: { children: ReactNode }) {
  const admin = useAdminAuth();
  if (admin.status === "loading") return <div className="flex min-h-screen items-center justify-center text-stone-600">Opening the admin</div>;
  if (admin.status === "unauthenticated") return <AdminLogin />;
  if (admin.status === "not-admin") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="text-2xl font-bold sm:text-2xl md:text-2xl">This account is not an admin</h1>
        <p className="text-stone-600">You are signed in as {admin.user?.email}.</p>
        <button type="button" onClick={() => void admin.logout()} className="h-12 rounded-xl bg-orange-600 px-6 font-semibold text-white hover:bg-orange-700">Use another account</button>
      </div>
    );
  }
  return <>{children}</>;
}
