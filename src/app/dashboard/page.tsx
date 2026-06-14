import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import DashboardHomeClient from "./DashboardHomeClient";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return <DashboardHomeClient therapistId={session.therapistId} />;
}