"use client";

import { useEffect, useState } from "react";
import api from "@/lib/api";
import { formatDate, formatTime } from "@/lib/utils";
import type { Booking } from "@/types";

type Schedule = {
  venue: string;
  slots: Pick<Booking, "start_time" | "end_time" | "status">[];
};

export default function SchedulePage() {
  const [schedule, setSchedule] = useState<Schedule>();
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    api.get<Schedule>("/contractor/schedule", { signal: controller.signal })
      .then(({ data }) => setSchedule(data))
      .catch(err => {
        if (!controller.signal.aborted) setError(err.response?.status === 403
          ? "No venue is assigned to your account." : "Couldn’t load the schedule. Refresh to retry.");
      });
    return () => controller.abort();
  }, []);

  if (error) return <p role="alert">{error}</p>;
  if (!schedule) return <p role="status">Loading schedule…</p>;
  return <section className="mx-auto max-w-3xl">
    <p className="text-sm font-semibold text-blue-600">Venue schedule · Pakistan time</p>
    <h1 className="my-3 text-3xl font-serif">{schedule.venue}</h1>
    <p className="mb-6 text-gray-600">Current and upcoming reservations. Refresh for changes.</p>
    {!schedule.slots.length && <p>No upcoming reservations.</p>}
    <ul className="divide-y divide-gray-100 rounded-2xl bg-white shadow-sm">
      {schedule.slots.map(({ start_time, end_time, status }) =>
        <li key={start_time} className="flex flex-wrap items-center justify-between gap-3 p-5">
          <div><strong>{formatDate(start_time)}</strong>
            <p>{formatTime(start_time)} – {formatDate(start_time) !== formatDate(end_time) && formatDate(end_time)} {formatTime(end_time)}</p>
          </div>
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm capitalize text-blue-600">{status}</span>
        </li>)}
    </ul>
  </section>;
}
