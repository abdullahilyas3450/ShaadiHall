"use client";

import { useState, useEffect } from "react";
import type { LiveBooking } from "@/components/admin/LiveFeed";
import api, { apiUrl } from "@/lib/api";

export const useAdminSocket = () => {
  const [connected, setConnected] = useState(false);
  const [liveBookings, setLiveBookings] = useState<LiveBooking[]>([]);

  useEffect(() => {
    let socket: WebSocket | undefined;
    let retry: number | undefined;
    let disposed = false;

    function connect() {
      const token = localStorage.getItem("access_token");
      if (!token || disposed) return;

      const url = new URL(apiUrl + "/ws/admin/bookings", window.location.origin);
      url.protocol = url.protocol === "https:" ? "wss:" : "ws:";
      socket = new WebSocket(url);
      socket.onopen = () => socket?.send(token);
      socket.onmessage = (event) => {
        const data = JSON.parse(event.data);
        if (data.type === "CONNECTED") setConnected(true);
        if (data.type === "NEW_BOOKING") {
          setLiveBookings((prev) => [
            { ...data.booking, timestamp: Date.now() },
            ...prev.slice(0, 19),
          ]);
        }
      };
      socket.onclose = (event) => {
        if (!disposed) setConnected(false);
        if (!disposed && event.code !== 1008) {
          retry = window.setTimeout(async () => {
            // Let the HTTP interceptor refresh expired access before reconnecting.
            try {
              await api.get("/auth/me");
              connect();
            } catch {
              if (!disposed) retry = window.setTimeout(connect, 5000);
            }
          }, 3000);
        }
      };
    }

    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      socket?.close();
    };
  }, []);

  return { liveBookings, connected };
};
