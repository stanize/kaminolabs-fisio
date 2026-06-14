import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import AvailabilityClient from "./AvailabilityClient";

export const metadata = {
  title: "Availability",
};

export default async function AvailabilityPage() {
  const session = await getSession();

  if (!session) {
    redirect("/login");
  }

  return <AvailabilityClient therapistId={session.therapistId} />;
}