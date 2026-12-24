"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { AdminStats, Booking } from "@/types";
import { messageFor } from "@/lib/errors";

export const useAdmin = (dashboard = false) => {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [allBookings, setAllBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const signal = controller.signal;
    async function load() {
      try {
        if (dashboard) {
          const { data } = await api.get<AdminStats>("/admin/stats", {signal});
          setStats(data);
        }
        const rows: Booking[] = [];
        const limit = dashboard ? 5 : 100;
        for (let page = 1; ; page++) {
          const { data } = await api.get<Booking[]>("/admin/bookings", { signal, params: {page, limit} });
          rows.push(...data);
          if (dashboard || data.length < limit) break;
        }
        setAllBookings(rows);
      } catch (err) {
        if (!signal.aborted) setError(messageFor(err, "Couldn’t load admin data. Refresh to retry."));
      } finally {
        if (!signal.aborted) setIsLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [dashboard]);

  const cancelBooking = async (id: string) => {
    setError("");
    try {
      await api.patch(`/admin/bookings/${id}/cancel`);
      setAllBookings(rows => rows.map(b => b.id === id ? { ...b, status: 'cancelled' } : b));
    } catch (err) {
      setError(messageFor(err, "Couldn’t cancel this reservation."));
    }
  };
  return { stats, allBookings, isLoading, cancelBooking, error };
};
