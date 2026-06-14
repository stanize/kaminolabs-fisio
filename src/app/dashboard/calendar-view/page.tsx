import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import CalendarViewClient from "./CalendarViewClient";

export const metadata = {
  title: "Calendar View",
};

export default async function CalendarViewPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return <CalendarViewClient therapistId={session.therapistId} />;
}