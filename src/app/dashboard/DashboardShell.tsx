"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

export default function DashboardShell({
  fullName,
  email,
  children,
}: {
  fullName: string;
  email: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    router.push("/login");
  }

  function getLinkClass(href: string) {
    const isActive = pathname === href;
    return `block rounded px-3 py-2 transition ${
      isActive
        ? "bg-blue-600 text-white"
        : "text-slate-300 hover:bg-slate-800 hover:text-white"
    }`;
  }

  return (
    <div className="min-h-screen bg-slate-100">
      <div className="flex min-h-screen">
        <aside className="w-64 bg-slate-900 text-white p-6">
          <div className="mb-8">
            <h2 className="text-xl font-bold text-white">Fisio</h2>
            <p className="mt-2 text-sm text-slate-300">{fullName}</p>
            <p className="text-xs text-slate-400">{email}</p>
          </div>

          <nav className="space-y-2">
            <Link href="/dashboard" className={getLinkClass("/dashboard")}>
              Home
            </Link>

            <Link
              href="/dashboard/availability"
              className={getLinkClass("/dashboard/availability")}
            >
              Availability
            </Link>

            {/* Calendar Generation removed — it lives inside the Availability page */}

            <Link
              href="/dashboard/calendar-view"
              className={getLinkClass("/dashboard/calendar-view")}
            >
              Calendar View
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="block w-full rounded px-3 py-2 text-left text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              Logout
            </button>
          </nav>
        </aside>

        <main className="flex-1 p-8 bg-slate-100 text-slate-800">{children}</main>
      </div>
    </div>
  );
}