"use client";

import { useEffect, useState, useRef } from "react";
import { createClient } from "@/lib/supabase/client";

const supabase = createClient();

type WeeklyRow = {
  weekday: string;
  enabled: boolean;
  morningStart: string;
  morningEnd: string;
  afternoonStart: string;
  afternoonEnd: string;
};

const initialWeeklySchedule: WeeklyRow[] = [
  { weekday: "monday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "tuesday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "wednesday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "thursday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "friday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "saturday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
  { weekday: "sunday", enabled: false, morningStart: "", morningEnd: "", afternoonStart: "", afternoonEnd: "" },
];

// Maps weekday name to JavaScript's getDay() index (0 = Sunday)
const WEEKDAY_JS_INDEX: Record<string, number> = {
  sunday: 0, monday: 1, tuesday: 2, wednesday: 3,
  thursday: 4, friday: 5, saturday: 6,
};

function TimeSelect({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
  const minutes = ["00", "15", "30", "45"];
  const [hour, minute] = value ? value.split(":") : ["", ""];

  function handleChange(newHour: string, newMinute: string) {
    if (!newHour && !newMinute) {
      onChange("");
    } else {
      onChange(`${newHour || "00"}:${newMinute || "00"}`);
    }
  }

  return (
    <div className="flex gap-1">
      <select
        value={hour ?? ""}
        onChange={(e) => handleChange(e.target.value, minute ?? "00")}
        className="rounded border border-slate-300 px-2 py-1 text-slate-800"
      >
        <option value="">--</option>
        {hours.map((h) => <option key={h} value={h}>{h}</option>)}
      </select>
      <span className="self-center text-slate-500">:</span>
      <select
        value={minute ?? ""}
        onChange={(e) => handleChange(hour ?? "00", e.target.value)}
        className="rounded border border-slate-300 px-2 py-1 text-slate-800"
      >
        <option value="">--</option>
        {minutes.map((m) => <option key={m} value={m}>{m}</option>)}
      </select>
    </div>
  );
}

function formatWeekdayLabel(weekday: string) {
  return weekday.charAt(0).toUpperCase() + weekday.slice(1);
}

// Splits a time window (e.g. "09:00" → "13:00") into slots of slotDuration minutes
function generateSlots(start: string, end: string, slotDuration: number): { start: string; end: string }[] {
  const slots: { start: string; end: string }[] = [];
  if (!start || !end) return slots;

  const [startH, startM] = start.split(":").map(Number);
  const [endH, endM] = end.split(":").map(Number);

  let current = startH * 60 + startM;
  const endMinutes = endH * 60 + endM;

  while (current + slotDuration <= endMinutes) {
    const slotStart = `${String(Math.floor(current / 60)).padStart(2, "0")}:${String(current % 60).padStart(2, "0")}`;
    const slotEnd = `${String(Math.floor((current + slotDuration) / 60)).padStart(2, "0")}:${String((current + slotDuration) % 60).padStart(2, "0")}`;
    slots.push({ start: slotStart, end: slotEnd });
    current += slotDuration;
  }

  return slots;
}

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

export default function AvailabilityClient({ therapistId }: { therapistId: number }) {
  const [weeklySchedule, setWeeklySchedule] = useState(initialWeeklySchedule);
  const [slotDuration, setSlotDuration] = useState("60");
  const [dayOffDate, setDayOffDate] = useState("");
  const [daysOff, setDaysOff] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [isError, setIsError] = useState(false);
  const messageRef = useRef<HTMLDivElement>(null);

  // Generation state
  const [generateMonths, setGenerateMonths] = useState("1");
  const [generating, setGenerating] = useState(false);
  const [genMessage, setGenMessage] = useState("");
  const [genIsError, setGenIsError] = useState(false);
  const [skippedDays, setSkippedDays] = useState<string[]>([]);
  const genMessageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (message && messageRef.current) {
      messageRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [message]);

  useEffect(() => {
    if (genMessage && genMessageRef.current) {
      genMessageRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [genMessage]);

  function updateWeeklyRow(weekday: string, field: keyof WeeklyRow, value: string | boolean) {
    setWeeklySchedule((current) =>
      current.map((row) => row.weekday === weekday ? { ...row, [field]: value } : row)
    );
  }

  function validateSchedule(): string | null {
    for (const row of weeklySchedule) {
      if (!row.enabled) continue;

      const hasMorning = row.morningStart && row.morningEnd;
      const hasAfternoon = row.afternoonStart && row.afternoonEnd;

      if (!hasMorning && !hasAfternoon) {
        return `${formatWeekdayLabel(row.weekday)}: at least one session (morning or afternoon) is required.`;
      }
      if (!!row.morningStart !== !!row.morningEnd) {
        return `${formatWeekdayLabel(row.weekday)}: morning session needs both start and end.`;
      }
      if (!!row.afternoonStart !== !!row.afternoonEnd) {
        return `${formatWeekdayLabel(row.weekday)}: afternoon session needs both start and end.`;
      }
      if (hasMorning && row.morningStart >= row.morningEnd) {
        return `${formatWeekdayLabel(row.weekday)}: morning start must be before morning end.`;
      }
      if (hasAfternoon && row.afternoonStart >= row.afternoonEnd) {
        return `${formatWeekdayLabel(row.weekday)}: afternoon start must be before afternoon end.`;
      }
      if (hasMorning && hasAfternoon && row.morningEnd >= row.afternoonStart) {
        return `${formatWeekdayLabel(row.weekday)}: morning must end before afternoon starts.`;
      }
    }
    return null;
  }

  function addDayOff() {
    if (!dayOffDate) return;
    if (daysOff.includes(dayOffDate)) return;
    setDaysOff((current) => [...current, dayOffDate].sort());
    setDayOffDate("");
  }

  function removeDayOff(dateToRemove: string) {
    setDaysOff((current) => current.filter((date) => date !== dateToRemove));
  }

  async function loadAvailability() {
    setLoading(true);
    setMessage("");
    setIsError(false);

    try {
      const [scheduleRes, settingsRes, daysOffRes] = await Promise.all([
        supabase.from("therapist_weekly_schedule").select("*").eq("therapist_id", therapistId),
        supabase.from("therapist_settings").select("*").eq("therapist_id", therapistId).maybeSingle(),
        supabase.from("therapist_days_off").select("*").eq("therapist_id", therapistId).order("off_date", { ascending: true }),
      ]);

      if (scheduleRes.error) throw scheduleRes.error;
      if (settingsRes.error) throw settingsRes.error;
      if (daysOffRes.error) throw daysOffRes.error;

      const scheduleMap = new Map((scheduleRes.data ?? []).map((row) => [row.weekday, row]));

      const mergedSchedule = initialWeeklySchedule.map((defaultRow) => {
        const dbRow = scheduleMap.get(defaultRow.weekday);
        return {
          weekday: defaultRow.weekday,
          enabled: dbRow?.enabled ?? false,
          morningStart: dbRow?.morning_start ?? "",
          morningEnd: dbRow?.morning_end ?? "",
          afternoonStart: dbRow?.afternoon_start ?? "",
          afternoonEnd: dbRow?.afternoon_end ?? "",
        };
      });

      setWeeklySchedule(mergedSchedule);
      setSlotDuration(settingsRes.data?.slot_duration_minutes ? String(settingsRes.data.slot_duration_minutes) : "60");
      setDaysOff((daysOffRes.data ?? []).map((row) => row.off_date));
    } catch (error) {
      console.error("Error loading availability:", error);
      setIsError(true);
      setMessage("Failed to load availability.");
    } finally {
      setLoading(false);
    }
  }

  async function saveAvailability() {
    const validationError = validateSchedule();
    if (validationError) {
      setIsError(true);
      setMessage(validationError);
      return;
    }

    setSaving(true);
    setMessage("");
    setIsError(false);

    try {
      const { error: settingsError } = await supabase
        .from("therapist_settings")
        .upsert({ therapist_id: therapistId, slot_duration_minutes: Number(slotDuration) }, { onConflict: "therapist_id" });
      if (settingsError) throw settingsError;

      const { error: deleteScheduleError } = await supabase
        .from("therapist_weekly_schedule").delete().eq("therapist_id", therapistId);
      if (deleteScheduleError) throw deleteScheduleError;

      const weeklyRows = weeklySchedule.map((row) => ({
        therapist_id: therapistId,
        weekday: row.weekday,
        enabled: row.enabled,
        morning_start: row.morningStart || null,
        morning_end: row.morningEnd || null,
        afternoon_start: row.afternoonStart || null,
        afternoon_end: row.afternoonEnd || null,
      }));

      const { error: insertScheduleError } = await supabase.from("therapist_weekly_schedule").insert(weeklyRows);
      if (insertScheduleError) throw insertScheduleError;

      const { error: deleteDaysOffError } = await supabase
        .from("therapist_days_off").delete().eq("therapist_id", therapistId);
      if (deleteDaysOffError) throw deleteDaysOffError;

      if (daysOff.length > 0) {
        const dayOffRows = daysOff.map((date) => ({ therapist_id: therapistId, off_date: date }));
        const { error: insertDaysOffError } = await supabase.from("therapist_days_off").insert(dayOffRows);
        if (insertDaysOffError) throw insertDaysOffError;
      }

      setIsError(false);
      setMessage("Availability saved successfully.");
    } catch (error) {
      console.error("Error saving availability:", error);
      setIsError(true);
      setMessage("Failed to save availability.");
    } finally {
      setSaving(false);
    }
  }

    async function generateAppointments(): Promise<{ count: number; days: number; skipped: string[] } | null> {
    try {
      const duration = Number(slotDuration);

      const enabledDays = new Map(
        weeklySchedule
          .filter((row) => row.enabled)
          .map((row) => [WEEKDAY_JS_INDEX[row.weekday], row])
      );

      if (enabledDays.size === 0) return null;

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const endDate = new Date(today);
      endDate.setMonth(endDate.getMonth() + Number(generateMonths));

      const { data: existingData, error: existingError } = await supabase
        .from("therapist_appointments")
        .select("appointment_date")
        .eq("therapist_id", therapistId)
        .gte("appointment_date", formatDate(today))
        .lte("appointment_date", formatDate(endDate));

      if (existingError) throw existingError;

      const existingDates = new Set((existingData ?? []).map((r) => r.appointment_date));
      const daysOffSet = new Set(daysOff);

      const toInsert: { therapist_id: number; appointment_date: string; start_time: string; end_time: string; status: string }[] = [];
      const skipped: string[] = [];

      const cursor = new Date(today);
      while (cursor <= endDate) {
        const jsDay = cursor.getDay();
        const dateStr = formatDate(cursor);

        if (enabledDays.has(jsDay) && !daysOffSet.has(dateStr)) {
          if (existingDates.has(dateStr)) {
            skipped.push(dateStr);
          } else {
            const row = enabledDays.get(jsDay)!;
            const slots = [
              ...generateSlots(row.morningStart, row.morningEnd, duration),
              ...generateSlots(row.afternoonStart, row.afternoonEnd, duration),
            ];
            for (const slot of slots) {
              toInsert.push({ therapist_id: therapistId, appointment_date: dateStr, start_time: slot.start, end_time: slot.end, status: "available" });
            }
          }
        }

        cursor.setDate(cursor.getDate() + 1);
      }

      if (toInsert.length > 0) {
        const { error: insertError } = await supabase.from("therapist_appointments").insert(toInsert);
        if (insertError) throw insertError;
      }

      const days = new Set(toInsert.map((r) => r.appointment_date)).size;
      return { count: toInsert.length, days, skipped };
    } catch (error) {
      console.error("Error generating appointments:", error);
      return null;
    }
  }


  async function saveAndGenerate() {
    const validationError = validateSchedule();
    if (validationError) {
      setIsError(true);
      setMessage(validationError);
      return;
    }

    setSaving(true);
    setMessage("");
    setIsError(false);
    setSkippedDays([]);

    try {
      // 1. Save
      await saveAvailability();

      // 2. Generate
      setGenerating(true);
      const result = await generateAppointments();

      if (!result) {
        setIsError(true);
        setMessage("Schedule saved, but failed to generate appointments.");
        return;
      }

      setSkippedDays(result.skipped);
      setIsError(false);
      setMessage(
        result.count > 0
          ? `Schedule saved. Generated ${result.count} slots across ${result.days} days.`
          : "Schedule saved. No new appointments were generated — all days already have appointments."
      );
    } finally {
      setSaving(false);
      setGenerating(false);
    }
  }

  useEffect(() => {
    loadAvailability();
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-bold text-slate-800">Availability</h1>
      <p className="mt-2 text-slate-500">
        Define your weekly schedule, slot duration, and personal days off.
      </p>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">Weekly Schedule</h2>

        {loading ? (
          <p className="mt-4 text-sm text-slate-500">Loading schedule...</p>
        ) : (
          <div className="mt-6 overflow-x-auto">
            <table className="min-w-full border-collapse text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-left text-slate-600">
                  <th className="p-3">Day</th>
                  <th className="p-3">Enabled</th>
                  <th className="p-3">Morning Start</th>
                  <th className="p-3">Morning End</th>
                  <th className="p-3">Afternoon Start</th>
                  <th className="p-3">Afternoon End</th>
                </tr>
              </thead>
              <tbody>
                {weeklySchedule.map((row) => (
                  <tr key={row.weekday} className="border-b border-slate-100">
                    <td className="p-3 font-medium text-slate-800">{formatWeekdayLabel(row.weekday)}</td>
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={row.enabled}
                        onChange={(e) => updateWeeklyRow(row.weekday, "enabled", e.target.checked)}
                      />
                    </td>
                    <td className="p-3">
                      <TimeSelect value={row.morningStart} onChange={(val) => updateWeeklyRow(row.weekday, "morningStart", val)} />
                    </td>
                    <td className="p-3">
                      <TimeSelect value={row.morningEnd} onChange={(val) => updateWeeklyRow(row.weekday, "morningEnd", val)} />
                    </td>
                    <td className="p-3">
                      <TimeSelect value={row.afternoonStart} onChange={(val) => updateWeeklyRow(row.weekday, "afternoonStart", val)} />
                    </td>
                    <td className="p-3">
                      <TimeSelect value={row.afternoonEnd} onChange={(val) => updateWeeklyRow(row.weekday, "afternoonEnd", val)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">Slot Duration</h2>
        <div className="mt-4 max-w-xs">
          <select
            value={slotDuration}
            onChange={(e) => setSlotDuration(e.target.value)}
            className="w-full rounded border border-slate-300 px-3 py-2 text-slate-800"
          >
            <option value="30">30 minutes</option>
            <option value="45">45 minutes</option>
            <option value="60">60 minutes</option>
          </select>
        </div>
      </section>

      <section className="mt-8 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">Personal Days Off</h2>
        <div className="mt-4 flex gap-3">
          <input
            type="date"
            value={dayOffDate}
            onChange={(e) => setDayOffDate(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-slate-800"
          />
          <button type="button" onClick={addDayOff} className="rounded bg-blue-600 px-4 py-2 text-white hover:bg-blue-700">
            Add
          </button>
        </div>
        <div className="mt-6">
          {daysOff.length === 0 ? (
            <p className="text-sm text-slate-500">No personal days off added yet.</p>
          ) : (
            <ul className="space-y-2">
              {daysOff.map((date) => (
                <li key={date} className="flex items-center justify-between rounded border border-slate-200 p-3">
                  <span className="text-slate-800">{date}</span>
                  <button
                    type="button"
                    onClick={() => removeDayOff(date)}
                    className="rounded border border-slate-300 px-3 py-1 text-slate-700 hover:bg-slate-100"
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

{/* Actions */}
      <div className="mt-10 rounded-xl bg-white p-6 shadow-sm">
        <h2 className="text-xl font-semibold text-slate-800">Save & Generate</h2>

        <div className="mt-4 space-y-2 text-sm text-slate-500">
          <p>
            <span className="font-medium text-slate-700">Save Availability</span> — saves your weekly schedule, slot duration, and days off. No appointments are created.
          </p>
          <p>
            <span className="font-medium text-slate-700">Save & Generate Calendar</span> — saves your schedule and then generates appointment slots for the selected number of months. Days that already have appointments will be skipped.
          </p>
        </div>

      <div className="mt-6 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={saveAvailability}
          disabled={saving || loading}
          className="rounded bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {saving ? "Saving..." : "Save Availability"}
        </button>

        <div className="ml-auto flex items-center gap-3">
          <select
            value={generateMonths}
            onChange={(e) => setGenerateMonths(e.target.value)}
            className="rounded border border-slate-300 px-3 py-2 text-slate-800"
          >
            <option value="1">1 month</option>
            <option value="2">2 months</option>
            <option value="3">3 months</option>
          </select>

          <button
            type="button"
            onClick={saveAndGenerate}
            disabled={saving || generating || loading}
            className="rounded bg-emerald-600 px-5 py-2 text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {generating ? "Generating..." : saving ? "Saving..." : "Save & Generate Calendar"}
          </button>
        </div>
      </div>

        {message ? (
          <div
            ref={messageRef}
            className={`mt-4 rounded-lg border px-4 py-3 text-sm font-medium flex items-center gap-2 ${
              isError ? "border-red-300 bg-red-50 text-red-700" : "border-green-200 bg-green-50 text-green-700"
            }`}
          >
            <span className="text-lg">{isError ? "⚠️" : "✅"}</span>
            <span className="font-semibold">{message}</span>
          </div>
        ) : null}

        {skippedDays.length > 0 ? (
          <div className="mt-4 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
            <p className="text-sm font-semibold text-amber-700">
              ⚠️ {skippedDays.length} day{skippedDays.length > 1 ? "s" : ""} skipped (already have appointments):
            </p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {skippedDays.map((d) => (
                <li key={d} className="rounded bg-amber-100 px-2 py-1 text-xs text-amber-800">{d}</li>
              ))}
            </ul>
          </div>
        ) : null}
      </div>
 
    </div>
  );
}