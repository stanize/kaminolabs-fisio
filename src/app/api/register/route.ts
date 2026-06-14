import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { createClient } from "@supabase/supabase-js";
import { Resend } from "resend";

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
);

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { fullName, email, password, confirmPassword } = body;

    if (!fullName || !email || !password || !confirmPassword) {
      return NextResponse.json(
        { error: "All fields are required." },
        { status: 400 }
      );
    }

    if (password !== confirmPassword) {
      return NextResponse.json(
        { error: "Passwords do not match." },
        { status: 400 }
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters long." },
        { status: 400 }
      );
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const { error } = await supabase.from("therapists").insert({
      full_name: fullName,
      email,
      password_hash: passwordHash,
      status: "approved",
      active: true,
    });

    if (error) {
      return NextResponse.json(
        { error: error.message },
        { status: 400 }
      );
    }

    // Send confirmation email after successful registration
    await resend.emails.send({
      from: "Your App <noreply@yourdomain.com>",
      to: email,
      subject: "Welcome to Fisio – You're all set!",
      html: `
        <h2>Hi ${fullName},</h2>
        <p>Your account has been created successfully. You can now log in and set up your booking page.</p>
        <p><a href="https://fisio.kaminolabs.dev/login">Log in here</a></p>
        <br/>
        <p>– The Fisio Team</p>
      `,
    });

    return NextResponse.json({
      message: "Registration submitted successfully. Awaiting approval.",
    });
  } catch {
    return NextResponse.json(
      { error: "Something went wrong." },
      { status: 500 }
    );
  }
}