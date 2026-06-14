import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { verifySessionToken } from "@/lib/session";
import DashboardShell from "./DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const sessionCookie = cookieStore.get("session");

  if (!sessionCookie) {
    redirect("/login");
  }

  try {
    const session = await verifySessionToken(sessionCookie.value);

    return (
      <DashboardShell
        fullName={session.fullName}
        email={session.email}
      >
        {children}
      </DashboardShell>
    );
  } catch {
    redirect("/login");
  }
}