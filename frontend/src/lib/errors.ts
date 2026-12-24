import { isAxiosError } from "axios";
import type { ApiError } from "@/types";

export function messageFor(error: unknown, fallback: string) {
  if (!isAxiosError<ApiError>(error)) return fallback;
  if (!error.response) return "Couldn’t reach ShaadiHall. Check your connection and try again.";
  const detail = error.response.data?.detail;
  if (Array.isArray(detail)) return detail.map(item => item.msg).join(" ");
  return typeof detail === "string" ? detail : fallback;
}
