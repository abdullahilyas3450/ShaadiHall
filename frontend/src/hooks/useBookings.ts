"use client";

import { useState, useEffect, useCallback } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { Booking } from "@/types";

export const useBookings = () => {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Wrapped in useCallback so it can be safely listed as a useEffect dependency
  const fetchMyBookings = useCallback(() =>
    api.get<Booking[]>("/bookings/me")
      .then(({ data }) => {
        setBookings(data);
        setError(null);
      })
      .catch(() => setError("Failed to load bookings."))
      .finally(() => setIsLoading(false)), []);

  const cancelBooking = async (id: string) => {
    try {
      await api.patch(`/bookings/${id}/cancel`);
      // Functional updater — avoids stale closure over `bookings`
      setBookings((prev) =>
        prev.map((b) => (b.id === id ? { ...b, status: "cancelled" as const } : b))
      );
    } catch (err) {
      const message = (isAxiosError(err) && err.response?.data?.detail) || "Cancellation failed";
      throw new Error(message);
    }
  };

  useEffect(() => {
    fetchMyBookings();
  }, [fetchMyBookings]); // fetchMyBookings is stable (useCallback with [])

  return { bookings, isLoading, error, cancelBooking, refreshBookings: fetchMyBookings };
};
