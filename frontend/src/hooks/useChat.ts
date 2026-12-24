"use client";

import { useState, useCallback, useRef } from "react";
import { isAxiosError } from "axios";
import api from "@/lib/api";
import { ChatMessage, ChatHall, ChatReview } from "@/types";

export const useChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const busy = useRef(false);

  const send = useCallback(async (content: string, decision?: { review_id: string; confirm: boolean }) => {
    if (busy.current) return;
    busy.current = true;
    setIsLoading(true);
    setMessages((prev) => [...prev, { role: "user", content }]);
    try {
      const { data } = await api.post(decision ? "/chat/decision" : "/chat/", decision ?? { message: content });
      setMessages((prev) => [...prev, {
        role: "assistant", content: data.message, halls: data.halls,
        booking: data.booking, review: data.review, reservations: data.reservations,
      }]);
    } catch (err) {
      const detail = isAxiosError(err) && err.response?.data?.detail;
      const text = typeof detail === "string" ? detail :
        isAxiosError(err) && err.response?.status === 429 ? "Please wait a minute before sending another message." :
        "Could not reach the assistant. Check My Bookings before trying again.";
      setMessages((prev) => [...prev, { role: "assistant", content: text }]);
    } finally {
      busy.current = false;
      setIsLoading(false);
    }
  }, []);

  const sendMessage = (message: string) => send(message);
  const selectHall = (hall: ChatHall) => send(`I want to book "${hall.name}" (Hall ID: ${hall.id})`);
  const decide = (review: ChatReview, confirm: boolean) =>
    send(confirm ? (review.action === "book" ? "Confirm booking" : "Confirm cancellation") : "Dismiss",
      { review_id: review.review_id, confirm });

  return { messages, sendMessage, selectHall, decide, isLoading };
};
