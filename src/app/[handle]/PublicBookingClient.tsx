"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

type Appointment = {
  id: number;
  appointment_date: string;
  start_time: string;
  end_time: string;
  status: string;
};

type BookingForm = {
  full_name: string;
  email: string;
  phone: string;
};

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function addDays(date: Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

function formatTime(time: string): string {
  return time.slice(0, 5);
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export default function PublicBookingClient({
  therapistId,
  therapistName,
  handle,
}: {
  therapistId: number;
  therapistName: string;
  handle: string;
}) {
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal state
  const [selectedSlot, setSelectedSlot] = useState<Appointment | null>(null);
  const [form, setForm] = useState<BookingForm>({ full_name: "", email: "", phone: "" });
  const [emailChecked, setEmailChecked] = useState(false);
  const [checkingEmail, setCheckingEmail] = useState(false);
  const [isReturningCustomer, setIsReturningCustomer] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [success, setSuccess] = useState(false);

  const weekDates = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const weekEnd = weekDates[6];

  useEffect(() => {
    loadAppointments();
  }, [weekStart]);

  async function loadAppointments() {
    setLoading(true);
    setError("");
    try {
      const { data, error } = await supabase
        .from("therapist_appointments")
        .select("*")
        .eq("therapist_id", therapistId)
        .eq("status", "available")
        .gte("appointment_date", formatDate(weekStart))
        .lte("appointment_date", formatDate(weekEnd))
        .order("appointment_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (error) throw error;
      setAppointments(data ?? []);
    } catch (err) {
      console.error(err);
      setError("Failed to load availability.");
    } finally {
      setLoading(false);
    }
  }

  function openModal(slot: Appointment) {
    setSelectedSlot(slot);
    setForm({ full_name: "", email: "", phone: "" });
    setEmailChecked(false);
    setIsReturningCustomer(false);
    setSubmitError("");
    setSuccess(false);
  }

  function closeModal() {
    setSelectedSlot(null);
    setSuccess(false);
  }

  async function handleEmailCheck() {
    if (!form.email.trim()) {
      setSubmitError("Please enter your email.");
      return;
    }

    setCheckingEmail(true);
    setSubmitError("");

    try {
      const { data: existing } = await supabase
        .from("therapist_customers")
        .select("id, full_name, phone")
        .eq("email", form.email.trim())
        .eq("therapist_id", therapistId)
        .maybeSingle();

      if (existing) {
        setForm((f) => ({ ...f, full_name: existing.full_name, phone: existing.phone }));
        setIsReturningCustomer(true);
      } else {
        setIsReturningCustomer(false);
      }

      setEmailChecked(true);
    } catch (err) {
      console.error(err);
      setSubmitError("Failed to check email. Try again.");
    } finally {
      setCheckingEmail(false);
    }
  }

  async function handleBooking() {
    if (!selectedSlot) return;

    if (!form.full_name.trim() || !form.email.trim() || !form.phone.trim()) {
      setSubmitError("Please fill in all fields.");
      return;
    }

    setSubmitting(true);
    setSubmitError("");

    try {
      const { data: existing } = await supabase
        .from("therapist_customers")
        .select("id")
        .eq("email", form.email.trim())
        .eq("therapist_id", therapistId)
        .maybeSingle();

      let customerId: number;

      if (existing) {
        customerId = existing.id;
      } else {
        const { data: newCustomer, error: customerError } = await supabase
          .from("therapist_customers")
          .insert({
            full_name: form.full_name.trim(),
            email: form.email.trim(),
            phone: form.phone.trim(),
            therapist_id: therapistId,
          })
          .select("id")
          .single();

        if (customerError) throw customerError;
        customerId = newCustomer.id;
      }

      const { error: appointmentError } = await supabase
        .from("therapist_appointments")
        .update({ status: "booked", customer_id: customerId })
        .eq("id", selectedSlot.id);

      if (appointmentError) throw appointmentError;

      setAppointments((prev) => prev.filter((a) => a.id !== selectedSlot.id));
      setSuccess(true);
    } catch (err) {
      console.error(err);
      setSubmitError("Something went wrong. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const appointmentsByDate = appointments.reduce<Record<string, Appointment[]>>((acc, appt) => {
    if (!acc[appt.appointment_date]) acc[appt.appointment_date] = [];
    acc[appt.appointment_date].push(appt);
    return acc;
  }, {});

  const weekLabel = `${weekDates[0].toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${weekDates[6].toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-5xl px-4 py-10">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">{therapistName}</h1>
          <p className="mt-1 text-slate-500">Select an available slot to book an appointment.</p>
        </div>

        {/* Week navigation */}
        <div className="flex items-center gap-4 mb-6">
          <button
            onClick={() => setWeekStart((d) => addDays(d, -7))}
            className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200"
          >
            ← Previous
          </button>
          <button
            onClick={() => setWeekStart(getMonday(new Date()))}
            className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200"
          >
            Today
          </button>
          <button
            onClick={() => setWeekStart((d) => addDays(d, 7))}
            className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200"
          >
            Next →
          </button>
          <span className="ml-2 font-semibold text-slate-800">{weekLabel}</span>
        </div>

        {error && (
          <div className="mb-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
            ⚠️ {error}
          </div>
        )}

        {/* Calendar grid */}
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <div className="grid min-w-[700px]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
            {weekDates.map((date, i) => {
              const dateStr = formatDate(date);
              const isToday = dateStr === formatDate(new Date());
              return (
                <div
                  key={dateStr}
                  className={`border-b border-r border-slate-200 p-3 text-center text-sm font-semibold ${
                    isToday ? "bg-blue-50 text-blue-700" : "text-slate-600"
                  }`}
                >
                  <div>{WEEKDAYS[i]}</div>
                  <div className={`text-xs font-normal mt-0.5 ${isToday ? "text-blue-500" : "text-slate-400"}`}>
                    {date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                  </div>
                </div>
              );
            })}

            {weekDates.map((date) => {
              const dateStr = formatDate(date);
              const isToday = dateStr === formatDate(new Date());
              const daySlots = appointmentsByDate[dateStr] ?? [];
              return (
                <div
                  key={dateStr}
                  className={`min-h-32 border-r border-slate-200 p-2 ${isToday ? "bg-blue-50/30" : ""}`}
                >
                  {loading ? (
                    <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-200" />
                  ) : daySlots.length === 0 ? (
                    <p className="mt-2 text-center text-xs text-slate-300">—</p>
                  ) : (
                    <div className="space-y-1">
                      {daySlots.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => openModal(slot)}
                          className="w-full rounded px-2 py-1 text-xs font-medium bg-emerald-100 text-emerald-800 hover:bg-emerald-200 transition-colors text-left"
                        >
                          {formatTime(slot.start_time)} – {formatTime(slot.end_time)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
          <span className="inline-block h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
          Available — click a slot to book
        </div>
      </div>

      {/* Booking Modal */}
      {selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            {success ? (
              <div className="text-center">
                <div className="text-4xl mb-3">✅</div>
                <h2 className="text-xl font-bold text-slate-800">Booking Confirmed!</h2>
                <p className="mt-2 text-sm text-slate-500">
                  Your appointment on{" "}
                  <span className="font-medium text-slate-700">
                    {selectedSlot.appointment_date} at {formatTime(selectedSlot.start_time)}
                  </span>{" "}
                  has been booked.
                </p>
                <button
                  onClick={closeModal}
                  className="mt-6 w-full rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
                >
                  Close
                </button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-bold text-slate-800">Book Appointment</h2>
                  <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 text-xl leading-none">
                    ✕
                  </button>
                </div>

                <div className="mb-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
                  📅 <span className="font-medium">{selectedSlot.appointment_date}</span> &nbsp; 🕐{" "}
                  <span className="font-medium">
                    {formatTime(selectedSlot.start_time)} – {formatTime(selectedSlot.end_time)}
                  </span>
                </div>

                <div className="space-y-3">
                  {/* Email step */}
                  <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Email</label>
                    <div className="flex gap-2">
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => {
                          setForm((f) => ({ ...f, email: e.target.value }));
                          setEmailChecked(false);
                          setIsReturningCustomer(false);
                        }}
                        placeholder="jane@example.com"
                        disabled={emailChecked}
                        className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
                      />
                      {!emailChecked ? (
                        <button
                          onClick={handleEmailCheck}
                          disabled={checkingEmail}
                          className="rounded-lg bg-slate-700 px-3 py-2 text-sm text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {checkingEmail ? "..." : "Continue"}
                        </button>
                      ) : (
                        <button
                          onClick={() => {
                            setEmailChecked(false);
                            setIsReturningCustomer(false);
                            setForm({ full_name: "", email: "", phone: "" });
                          }}
                          className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-500 hover:bg-slate-50"
                        >
                          Edit
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Name and phone — shown after email check */}
                  {emailChecked && (
                    <>
                      {isReturningCustomer && (
                        <div className="rounded-lg bg-blue-50 border border-blue-200 px-3 py-2 text-sm text-blue-700">
                          👋 Welcome back! We found your details.
                        </div>
                      )}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                        <input
                          type="text"
                          value={form.full_name}
                          onChange={(e) => setForm((f) => ({ ...f, full_name: e.target.value }))}
                          placeholder="Jane Doe"
                          disabled={isReturningCustomer}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Phone</label>
                        <input
                          type="tel"
                          value={form.phone}
                          onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                          placeholder="+34 600 000 000"
                          disabled={isReturningCustomer}
                          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-slate-50 disabled:text-slate-400"
                        />
                      </div>
                    </>
                  )}
                </div>

                {submitError && (
                  <div className="mt-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
                    ⚠️ {submitError}
                  </div>
                )}

                <div className="mt-5 flex gap-3">
                  <button
                    onClick={closeModal}
                    className="flex-1 rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleBooking}
                    disabled={submitting || !emailChecked}
                    className="flex-1 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {submitting ? "Booking..." : "Confirm Booking"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}