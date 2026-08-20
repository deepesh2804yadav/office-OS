import { clsx } from "./cn";

export function StatusBadge({ status }: { status: string }) {
  const tone: Record<string, string> = {
    not_started: "bg-stone-200 text-stone-700",
    in_progress: "bg-teal-100 text-teal-800",
    blocked: "bg-amber-100 text-amber-900",
    done: "bg-emerald-100 text-emerald-800",
    draft: "bg-stone-200 text-stone-700",
    pending_approval: "bg-amber-100 text-amber-900",
    pending_review: "bg-amber-100 text-amber-900",
    approved: "bg-teal-100 text-teal-800",
    published: "bg-emerald-100 text-emerald-800",
    sent: "bg-emerald-100 text-emerald-800",
    discarded: "bg-stone-200 text-stone-500",
    open: "bg-sky-100 text-sky-800",
    routed: "bg-violet-100 text-violet-800",
    applied: "bg-stone-200 text-stone-700",
    screening: "bg-sky-100 text-sky-800",
    interview: "bg-teal-100 text-teal-800",
    offer: "bg-amber-100 text-amber-900",
    onboarded: "bg-emerald-100 text-emerald-800",
    stale: "bg-amber-200 text-amber-950",
    missed: "bg-rose-100 text-rose-800",
    partial: "bg-amber-100 text-amber-900",
    active: "bg-emerald-100 text-emerald-800",
    watch: "bg-amber-100 text-amber-900",
  };
  return (
    <span
      className={clsx(
        "inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium uppercase tracking-wide",
        tone[status] || "bg-stone-200 text-stone-700",
      )}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow ? (
          <p className="mb-1 text-xs font-semibold uppercase tracking-[0.18em] text-teal-800">
            {eyebrow}
          </p>
        ) : null}
        <h1 className="font-serif text-3xl tracking-tight text-stone-900">{title}</h1>
        {description ? (
          <p className="mt-1 max-w-2xl text-sm text-stone-600">{description}</p>
        ) : null}
      </div>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  children,
  className,
  alert,
}: {
  children: React.ReactNode;
  className?: string;
  alert?: boolean;
}) {
  return (
    <div
      className={clsx(
        "rounded-xl border bg-white/80 shadow-[0_1px_0_rgba(28,25,21,0.04)]",
        alert ? "border-amber-400 bg-amber-50" : "border-stone-200",
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block text-sm">
      <span className="mb-1 block text-xs font-medium uppercase tracking-wide text-stone-500">
        {label}
      </span>
      {children}
    </label>
  );
}

export const inputClass =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-900 outline-none focus:border-teal-700";

export function PrimaryButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={clsx(
        "rounded-lg bg-teal-800 px-3 py-2 text-sm font-medium text-white hover:bg-teal-900 disabled:opacity-50",
        props.className,
      )}
    >
      {children}
    </button>
  );
}

export function GhostButton({
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      {...props}
      className={clsx(
        "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm text-stone-800 hover:bg-stone-50",
        props.className,
      )}
    >
      {children}
    </button>
  );
}

export function Empty({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="px-4 py-10 text-center text-sm text-stone-500">
      <p className="font-medium text-stone-700">{title}</p>
      {hint ? <p className="mt-1">{hint}</p> : null}
    </div>
  );
}
