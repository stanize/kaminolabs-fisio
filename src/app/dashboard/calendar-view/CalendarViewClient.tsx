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
  customer_id: number | null;
};

type Customer = {
  id: number;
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

export default function CalendarViewClient({ therapistId }: { therapistId: number }) {
  const [weekStart, setWeekStart] = useState<Date>(() => getMonday(new Date()));
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Modal state
  const [selectedAppointment, setSelectedAppointment] = useState<Appointment | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [loadingCustomer, setLoadingCustomer] = useState(false);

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
        .gte("appointment_date", formatDate(weekStart))
        .lte("appointment_date", formatDate(weekEnd))
        .order("appointment_date", { ascending: true })
        .order("start_time", { ascending: true });

      if (error) throw error;
      setAppointments(data ?? []);
    } catch (err) {
      console.error("Error loading appointments:", err);
      setError("Failed to load appointments.");
    } finally {
      setLoading(false);
    }
  }

  async function openBookedSlot(appt: Appointment) {
    setSelectedAppointment(appt);
    setCustomer(null);

    if (!appt.customer_id) return;

    setLoadingCustomer(true);
    try {
      const { data, error } = await supabase
        .from("therapist_customers")
        .select("id, full_name, email, phone")
        .eq("id", appt.customer_id)
        .single();

      if (error) throw error;
      setCustomer(data);
    } catch (err) {
      console.error("Error loading customer:", err);
    } finally {
      setLoadingCustomer(false);
    }
  }

  function closeModal() {
    setSelectedAppointment(null);
    setCustomer(null);
  }

  const appointmentsByDate = appointments.reduce<Record<string, Appointment[]>>((acc, appt) => {
    if (!acc[appt.appointment_date]) acc[appt.appointment_date] = [];
    acc[appt.appointment_date].push(appt);
    return acc;
  }, {});

  const weekLabel = `${weekDates[0].toLocaleDateString("en-GB", { day: "numeric", month: "short" })} – ${weekDates[6].toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}`;

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-800">Calendar View</h1>
      <p className="mt-2 text-slate-500">Your appointment slots for the week.</p>

      {/* Week navigation */}
      <div className="mt-6 flex items-center gap-4">
        <button type="button" onClick={() => setWeekStart((d) => addDays(d, -7))} className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200">
          ← Previous
        </button>
        <button type="button" onClick={() => setWeekStart(getMonday(new Date()))} className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200">
          Today
        </button>
        <button type="button" onClick={() => setWeekStart((d) => addDays(d, 7))} className="rounded border border-slate-300 px-3 py-2 text-slate-700 hover:bg-slate-200">
          Next →
        </button>
        <span className="ml-2 font-semibold text-slate-800">{weekLabel}</span>
      </div>

      {error && (
        <div className="mt-4 rounded-lg border border-red-300 bg-red-50 px-4 py-3 text-sm font-medium text-red-700">
          ⚠️ {error}
        </div>
      )}

      {/* Calendar grid */}
      <div className="mt-6 overflow-x-auto">
        <div className="grid min-w-[700px]" style={{ gridTemplateColumns: "repeat(7, minmax(0, 1fr))" }}>
          {/* Day headers */}
          {weekDates.map((date, i) => {
            const dateStr = formatDate(date);
            const isToday = dateStr === formatDate(new Date());
            return (
              <div
                key={dateStr}
                className={`border-b border-r border-slate-200 p-3 text-center text-sm font-semibold ${
                  isToday ? "bg-blue-50 text-blue-700" : "bg-white text-slate-600"
                }`}
              >
                <div>{WEEKDAYS[i]}</div>
                <div className={`text-xs font-normal mt-0.5 ${isToday ? "text-blue-500" : "text-slate-400"}`}>
                  {date.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}
                </div>
              </div>
            );
          })}

          {/* Slots per day */}
          {weekDates.map((date) => {
            const dateStr = formatDate(date);
            const isToday = dateStr === formatDate(new Date());
            const dayAppointments = appointmentsByDate[dateStr] ?? [];

            return (
              <div key={dateStr} className={`min-h-32 border-r border-slate-200 p-2 ${isToday ? "bg-blue-50/30" : "bg-white"}`}>
                {loading ? (
                  <div className="mt-2 h-4 w-full animate-pulse rounded bg-slate-200" />
                ) : dayAppointments.length === 0 ? (
                  <p className="mt-2 text-center text-xs text-slate-300">—</p>
                ) : (
                  <div className="space-y-1">
                    {dayAppointments.map((appt) => (
                      <button
                        key={appt.id}
                        onClick={() => appt.status === "booked" ? openBookedSlot(appt) : null}
                        className={`w-full rounded px-2 py-1 text-xs font-medium text-left transition-colors ${
                          appt.status === "available"
                            ? "bg-emerald-100 text-emerald-800 cursor-default"
                            : "bg-blue-100 text-blue-800 hover:bg-blue-200 cursor-pointer"
                        }`}
                      >
                        {formatTime(appt.start_time)} – {formatTime(appt.end_time)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Legend */}
      <div className="mt-4 flex items-center gap-4 text-xs text-slate-500">
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-emerald-100 border border-emerald-300" />
          Available
        </span>
        <span className="flex items-center gap-1">
          <span className="inline-block h-3 w-3 rounded bg-blue-100 border border-blue-300" />
          Booked — click to view customer
        </span>
      </div>

      {/* Customer Modal */}
      {selectedAppointment && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-slate-800">Booking Details</h2>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-600 text-xl leading-none">✕</button>
            </div>

            {/* Slot info */}
            <div className="mb-4 rounded-lg bg-slate-50 px-4 py-3 text-sm text-slate-600">
              📅 <span className="font-medium">{selectedAppointment.appointment_date}</span> &nbsp;
              🕐 <span className="font-medium">{formatTime(selectedAppointment.start_time)} – {formatTime(selectedAppointment.end_time)}</span>
            </div>

            {/* Customer info */}
            {loadingCustomer ? (
              <div className="space-y-2">
                <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-1/2 animate-pulse rounded bg-slate-200" />
                <div className="h-4 w-2/3 animate-pulse rounded bg-slate-200" />
              </div>
            ) : customer ? (
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide">Full Name</p>
                  <p className="text-sm font-medium text-slate-800">{customer.full_name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide">Email</p>
                  <p className="text-sm font-medium text-slate-800">{customer.email}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-400 uppercase tracking-wide">Phone</p>
                  <p className="text-sm font-medium text-slate-800">{customer.phone}</p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400">No customer information found.</p>
            )}

            <button
              onClick={closeModal}
              className="mt-6 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}