import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";
import { createSessionToken } from "@/lib/session";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

function errorResponse(message: string, status: number) {
  const response = NextResponse.json({ error: message }, { status });

  response.cookies.set("session", "", {
    httpOnly: true,
    secure: false,
    sameSite: "lax",
    path: "/",
    maxAge: 0,
  });

  return response;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, password } = body;

    if (!email || !password) {
      return errorResponse("Email and password are required.", 400);
    }

    const { data: therapist, error } = await supabase
      .from("therapists")
      .select("*")
      .eq("email", email)
      .single();

    if (error || !therapist) {
      return errorResponse("Invalid email or password.", 401);
    }

    const passwordMatches = await bcrypt.compare(
      password,
      therapist.password_hash
    );

    if (!passwordMatches) {
      return errorResponse("Invalid email or password.", 401);
    }

    if (therapist.status !== "approved" || therapist.active !== true) {
      return errorResponse("Your account is not approved yet.", 403);
    }

    const sessionToken = await createSessionToken({
      therapistId: therapist.id,
      email: therapist.email,
      fullName: therapist.full_name,
    });

    const response = NextResponse.json({ success: true });

    response.cookies.set("session", sessionToken, {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });

    return response;
  } catch {
    return errorResponse("Something went wrong.", 500);
  }
}