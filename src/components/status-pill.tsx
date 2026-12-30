import { cn } from "@/lib/utils";

export function StatusPill({
  tone,
  children,
}: {
  tone: "wait" | "ready" | "done";
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center rounded-full px-2 py-0.5 text-[11px] font-bold tracking-tight",
        tone === "wait" && "bg-amber-100 text-amber-900 ring-1 ring-amber-300",
        tone === "ready" && "bg-emerald-100 text-emerald-900 ring-1 ring-emerald-300",
        tone === "done" && "bg-slate-200 text-slate-700 ring-1 ring-slate-300"
      )}
    >
      {children}
    </span>
  );
}
