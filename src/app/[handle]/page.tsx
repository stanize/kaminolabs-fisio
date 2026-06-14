import { createClient } from "@supabase/supabase-js";
import { notFound } from "next/navigation";
import PublicBookingClient from "./PublicBookingClient";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

export default async function PublicBookingPage({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params;

  const { data: therapist, error } = await supabase
    .from("therapists")
    .select("id, full_name, handle")
    .eq("handle", handle)
    .single();

  console.log("therapist:", therapist, "error:", error);

  if (!therapist) notFound();

  return <PublicBookingClient therapistId={therapist.id} therapistName={therapist.full_name} handle={therapist.handle} />;
}