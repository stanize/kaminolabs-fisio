"use client";

import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import Link from 'next/link'  // 👈 add this import at the top


export default function LoginForm() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    setErrorMessage("");

    const response = await fetch("/api/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
    });

    const result = await response.json();

    if (!response.ok) {
      setErrorMessage(result.error || "Something went wrong.");
      return;
    }

    router.push("/dashboard");
  }

  return (
    <main className="min-h-screen p-8">
      <div className="mx-auto max-w-md">
        <h1 className="text-3xl font-bold">Therapist Login</h1>
        <p className="mt-2 text-sm text-gray-600">
          Log in with your approved account.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <div>
            <label htmlFor="email" className="block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
              required
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium">
              Password
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded border px-3 py-2"
              required
            />
          </div>

          <button
            type="submit"
            className="w-full rounded bg-white px-4 py-2 text-black"
          >
            Login
          </button>
        </form>

        {errorMessage && <p className="mt-4 text-red-500">{errorMessage}</p>}

        <Link href="/" className="mt-4 block text-sm text-gray-500 hover:text-blue-500">
          ← Back to Home
        </Link>
      </div>
    </main>
  );
}