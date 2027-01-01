import { FormEvent, useState } from "react";
import { Link } from "wouter";
import { auth, sendPasswordResetEmail, signInWithEmailAndPassword } from "@/lib/firebase";

export default function AdminLogin() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [note, setNote] = useState<{ good: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setNote(null);
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
    } catch (err) {
      const code = (err as { code?: string }).code ?? "";
      setNote({ good: false, text: code.includes("network") ? "No connection. Try again." : code.includes("too-many") ? "Too many tries. Wait a few minutes, or use Forgot password." : "The email or password is not right." });
    } finally {
      setBusy(false);
    }
  };
  const forgot = async () => {
    if (!email.trim()) return setNote({ good: false, text: "Write your email first, then press Forgot password." });
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch { /* same answer either way, so nobody can test which emails exist */ }
    setNote({ good: true, text: "If this email has an account, a link to set a new password is on its way. Look in spam too." });
  };
  const field = "mt-1.5 h-12 w-full rounded-xl border border-stone-300 bg-white px-3.5 text-base font-normal outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/25";
  return (
    <div className="flex min-h-screen items-center justify-center bg-orange-50 px-4 py-10">
      <div className="w-full max-w-sm">
        <img src="/favicon.png" alt="" className="mx-auto h-14 w-14" />
        <h1 className="mt-3 text-center text-2xl font-extrabold tracking-tight sm:text-2xl md:text-2xl">Passmartshop admin</h1>
        <form onSubmit={submit} className="mt-6 space-y-4 rounded-3xl border border-stone-200 bg-white p-6">
          <label className="block text-sm font-semibold">Email<input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" className={field} /></label>
          <label className="block text-sm font-semibold">Password<input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" className={field} /></label>
          {note && <p role="status" className={note.good ? "text-sm text-green-800" : "text-sm text-red-700"}>{note.text}</p>}
          <button disabled={busy} className="h-12 w-full rounded-xl bg-orange-600 font-semibold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? "Signing in" : "Sign in"}</button>
          <button type="button" onClick={forgot} className="h-10 w-full text-sm font-semibold text-orange-700 hover:underline">Forgot password</button>
        </form>
        <Link href="/" className="mt-4 flex h-11 items-center justify-center text-sm text-stone-600 hover:text-orange-700">Back to the shop</Link>
      </div>
    </div>
  );
}
