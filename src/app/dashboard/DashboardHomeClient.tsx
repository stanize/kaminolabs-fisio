"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

export default function DashboardHomeClient({ therapistId }: { therapistId: number }) {
  const [currentHandle, setCurrentHandle] = useState<string | null>(null);
  const [handleInput, setHandleInput] = useState("");
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);

  useEffect(() => {
    loadHandle();
  }, []);

  async function loadHandle() {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("therapists")
        .select("handle")
        .eq("id", therapistId)
        .single();

      if (error) throw error;
      setCurrentHandle(data.handle ?? null);
      setHandleInput(data.handle ?? "");
    } catch (err) {
      console.error("Error loading handle:", err);
    } finally {
      setLoading(false);
    }
  }

  function sanitizeHandle(value: string): string {
    // Lowercase, replace spaces with hyphens, remove anything not alphanumeric or hyphen
    return value.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  }

  async function checkHandleAvailability(handle: string): Promise<boolean> {
    const { data, error } = await supabase
      .from("therapists")
      .select("id")
      .eq("handle", handle)
      .neq("id", therapistId)
      .maybeSingle();

    if (error) throw error;
    return data === null; // true = available
  }

  async function saveHandle() {
    const trimmed = handleInput.trim();

    if (!trimmed) {
      setIsError(true);
      setMessage("Handle cannot be empty.");
      return;
    }

    if (trimmed.length < 3) {
      setIsError(true);
      setMessage("Handle must be at least 3 characters.");
      return;
    }

    if (trimmed === currentHandle) {
      setIsError(false);
      setMessage("That's already your current handle.");
      return;
    }

    setSaving(true);
    setChecking(true);
    setMessage("");
    setIsError(false);

    try {
      const available = await checkHandleAvailability(trimmed);
      setChecking(false);

      if (!available) {
        setIsError(true);
        setMessage(`"${trimmed}" is already taken. Please choose a different handle.`);
        return;
      }

      const { error } = await supabase
        .from("therapists")
        .update({ handle: trimmed })
        .eq("id", therapistId);

      if (error) throw error;

      setCurrentHandle(trimmed);
      setIsError(false);
      setMessage("Handle saved successfully.");
    } catch (err) {
      console.error("Error saving handle:", err);
      setIsError(true);
      setMessage("Failed to save handle.");
    } finally {
      setSaving(false);
      setChecking(false);
    }
  }

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-800">Home</h1>
      <p className="mt-2 text-slate-500">Welcome to your therapist dashboard.</p>

      {/* Public Page Handle */}
      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">Your Public Booking Page</h2>
        <p className="mt-1 text-sm text-slate-500">
          Choose a unique handle for your public booking page. Once set, clients can book appointments at:
        </p>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading...</p>
        ) : (
          <>
         
            {currentHandle ? (
            <div className="mt-3">
                <a 
                href={`https://fisio.kaminolabs.dev/${currentHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-4 py-2 text-sm hover:bg-slate-200 transition-colors"                >
                <span className="text-slate-500">fisio.kaminolabs.dev/</span>
                <span className="font-semibold text-blue-600">{currentHandle}</span>
                </a>
            </div>
            ) : (
                      <p className="mt-3 text-sm text-amber-600 font-medium">⚠️ You haven't set a handle yet. Set one below to activate your public page.</p>
            )}

            <div className="mt-6">
              <label className="block text-sm font-medium text-slate-700">Handle</label>
              <p className="mt-1 text-xs text-slate-400">
                Only lowercase letters, numbers, and hyphens. Min. 3 characters.
              </p>
              <div className="mt-2 flex items-center gap-3">
                <span className="text-sm text-slate-400">fisio.kaminolabs.dev/</span>
                <input
                  type="text"
                  value={handleInput}
                  onChange={(e) => setHandleInput(sanitizeHandle(e.target.value))}
                  placeholder="your-handle"
                  className="rounded border border-slate-300 px-3 py-2 text-slate-800 text-sm w-48"
                />
                <button
                  type="button"
                  onClick={saveHandle}
                  disabled={saving || loading}
                  className="rounded bg-blue-600 px-4 py-2 text-sm text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {checking ? "Checking..." : saving ? "Saving..." : "Save Handle"}
                </button>
              </div>
            </div>

            {message ? (
              <div className={`mt-4 rounded-lg border px-4 py-3 text-sm font-medium flex items-center gap-2 ${
                isError ? "border-red-300 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"
              }`}>
                <span className="text-lg">{isError ? "⚠️" : "✅"}</span>
                <span className="font-semibold">{message}</span>
              </div>
            ) : null}
          </>
        )}
      </section>
    </div>
  );
}