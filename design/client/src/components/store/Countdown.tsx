import { useEffect, useState } from "react";
import { kenyaTime } from "@/lib/storeSettings";

const parts = (ms: number) => {
  const s = Math.max(0, Math.floor(ms / 1000));
  return [
    [Math.floor(s / 86400), "days"],
    [Math.floor((s % 86400) / 3600), "hrs"],
    [Math.floor((s % 3600) / 60), "min"],
    [s % 60, "sec"],
  ] as const;
};

export default function Countdown({ end, light = false }: { end: string; light?: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const at = kenyaTime(end);
  if (Number.isNaN(at) || at <= now) return null;
  return (
    <span className="inline-flex items-center gap-1" role="timer" aria-label="Time left">
      {parts(at - now).map(([n, label]) => (
        <span key={label} className={`inline-flex min-w-10 flex-col items-center rounded-lg px-1.5 py-1 leading-none ${light ? "bg-white/15 text-white" : "bg-stone-900 text-white"}`}>
          <b className="text-sm tabular-nums">{String(n).padStart(2, "0")}</b>
          <small className="mt-0.5 text-[9px] opacity-75">{label}</small>
        </span>
      ))}
    </span>
  );
}
