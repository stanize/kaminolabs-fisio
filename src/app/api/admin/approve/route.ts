import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function generateTherapistCode(id: number) {
  return `TH-${String(id).padStart(6, "0")}`;
}

export async function POST(request: Request) {
  const body = await request.json();
  const { id } = body;

  const therapistCode = generateTherapistCode(id);

  const { error } = await supabase
    .from("therapists")
    .update({
      status: "approved",
      active: true,
      therapist_code: therapistCode,
      approved_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ success: true });
}