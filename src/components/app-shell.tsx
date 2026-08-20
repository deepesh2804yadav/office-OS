import Link from "next/link";
import { logoutAction } from "@/actions/ops";
import { NAV } from "@/lib/constants";
import type { SessionUser } from "@/lib/auth";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen">
      <aside className="flex w-60 flex-col bg-[#1b242c] text-[#e8e0d4]">
        <div className="border-b border-white/10 px-5 py-5">
          <p className="font-serif text-2xl tracking-tight">OpsPilot</p>
          <p className="mt-1 text-[11px] uppercase tracking-[0.2em] text-teal-200/80">
            Track · flag · draft
          </p>
        </div>
        <nav className="flex-1 space-y-0.5 p-3">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="block rounded-lg px-3 py-2 text-sm text-[#e8e0d4]/85 hover:bg-white/8 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <div className="border-t border-white/10 p-4 text-xs">
          <p className="font-medium">{user.name}</p>
          <p className="text-[#e8e0d4]/60">{user.role}</p>
          <form action={logoutAction} className="mt-3">
            <button className="text-teal-200 hover:underline">Sign out</button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 p-8">{children}</main>
    </div>
  );
}
