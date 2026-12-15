const ADMIN_SESSION_KEY = "passmartshop_admin_authed";

/** Password is set via VITE_ADMIN_PASSWORD (build-time). Change it in .env before deploy. */
export function getAdminPassword(): string {
  return (import.meta.env.VITE_ADMIN_PASSWORD as string | undefined)?.trim() || "";
}

export function isAdminAuthed(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem(ADMIN_SESSION_KEY) === "1";
}

export function setAdminAuthed(ok: boolean): void {
  if (typeof window === "undefined") return;
  if (ok) sessionStorage.setItem(ADMIN_SESSION_KEY, "1");
  else sessionStorage.removeItem(ADMIN_SESSION_KEY);
}

export function verifyAdminPassword(input: string): boolean {
  const expected = getAdminPassword();
  if (!expected) return false;
  return input === expected;
}
