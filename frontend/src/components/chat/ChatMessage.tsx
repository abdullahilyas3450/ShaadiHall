"use client";

import { VenuePhoto } from "@/components/halls/VenuePhoto";
import React from "react";
import { ChatMessage as ChatMessageType, ChatHall, ChatReview, ChatReservation } from "@/types";
import { cn, formatCurrency } from "@/lib/utils";
import { User, Bot, MapPin, Users, Banknote, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { motion } from "framer-motion";

interface ChatMessageProps {
  message: ChatMessageType;
  onDecision?: (review: ChatReview, confirm: boolean) => void;
  onCancel: (id: string) => void;
  onSelectHall?: (hall: ChatHall) => void;
}

const ChatHallCard = ({
  hall,
  onSelect,
}: {
  hall: ChatHall;
  onSelect?: (hall: ChatHall) => void;
}) => {
  return (
    <motion.div
      whileHover={{ y: -4 }}
      className="bg-white rounded-2xl shadow-lg overflow-hidden border border-gray-100 flex flex-col min-w-[260px] max-w-[280px] snap-start"
    >
      <div className="h-36 w-full relative">
        <VenuePhoto hall={hall}/>
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent" />
        <div className="absolute bottom-3 left-3 right-3">
          <h4 className="text-white font-bold text-sm truncate">{hall.name}</h4>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col gap-2">
        <div className="flex items-center text-gray-500 text-xs gap-1.5">
          <MapPin className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
          <span className="truncate">{hall.location}</span>
        </div>
        <div className="flex items-center text-gray-500 text-xs gap-1.5">
          <Users className="h-3.5 w-3.5 text-blue-500 flex-shrink-0" />
          <span>{hall.capacity} guests</span>
        </div>
        <div className="flex items-center text-gray-900 font-bold text-sm gap-1.5">
          <Banknote className="h-3.5 w-3.5 text-green-600 flex-shrink-0" />
          <span>PKR {Number(hall.total_price).toLocaleString()} total</span>
        </div>

        {onSelect && (
          <Button
            onClick={() => onSelect(hall)}
            className="w-full mt-2 text-xs py-2"
            size="sm"
          >
            Select Hall
          </Button>
        )}
      </div>
    </motion.div>
  );
};

const ReservationInfo = ({ item }: { item: ChatReservation | ChatReview }) => {
  const time = (value: string) => new Date(value).toLocaleString("en-GB", {
    timeZone: "Asia/Karachi", dateStyle: "medium", timeStyle: "short",
  });
  return (
    <div className="space-y-1 text-sm text-gray-700 break-words">
      <p className="font-semibold text-gray-950">{item.hall_name}</p>
      <p>{item.title}</p>
      <p>{time(item.start_time)} – {time(item.end_time)} PKT</p>
      <p className="font-semibold">{formatCurrency(Number(item.total_price))}</p>
      {item.booking_id && <p className="font-mono text-xs break-all">{item.booking_id}</p>}
    </div>
  );
};

export const ChatMessage = ({ message, onSelectHall, onDecision, onCancel }: ChatMessageProps) => {
  const review = message.review;
  const isCancellation = review?.action === "cancel";
  const labels = {
    en: ["Confirm booking", "Confirm cancellation", "Dismiss"],
    roman: ["Booking confirm karein", "Booking cancel karein", "Rehne dein"],
    ur: ["بکنگ کی تصدیق کریں", "بکنگ منسوخ کریں", "رہنے دیں"],
  }[review?.language ?? "en"];
  const isUser = message.role === "user";

  return (
    <div
      className={cn(
        "flex flex-col w-full mb-5 animate-in fade-in slide-in-from-bottom-2 duration-300",
        isUser ? "items-end" : "items-start"
      )}
    >
      {/* Text bubble */}
      <div
        className={cn(
          "flex max-w-[85%]",
          isUser ? "flex-row-reverse" : "flex-row"
        )}
      >
        <div
          className={cn(
            "flex-shrink-0 h-9 w-9 rounded-full flex items-center justify-center shadow-sm",
            isUser ? "ml-3 bg-blue-600" : "mr-3 bg-gray-200"
          )}
        >
          {isUser ? (
            <User className="h-5 w-5 text-white" />
          ) : (
            <Bot className="h-5 w-5 text-gray-600" />
          )}
        </div>
        <div
          className={cn(
            "relative px-5 py-3 rounded-2xl shadow-sm",
            isUser
              ? "bg-blue-600 text-white rounded-tr-none"
              : "bg-white text-gray-800 border border-gray-100 rounded-tl-none"
          )}
        >
          <p dir="auto" className="text-sm leading-relaxed whitespace-pre-wrap break-words">
            {message.content}
          </p>
        </div>
      </div>

      {/* Hall cards carousel — only when halls are present */}
      {!isUser && message.halls && message.halls.length > 0 && (
        <div className="mt-3 w-full">
          <div className="flex gap-3 overflow-x-auto pb-3 pl-12 pr-4 snap-x snap-mandatory scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent">
            {message.halls.map((hall) => (
              <ChatHallCard
                key={hall.id}
                hall={hall}
                onSelect={onSelectHall}
              />
            ))}
          </div>
        </div>
      )}

      {message.reservations?.map((item) => (
        <div key={item.booking_id} className="mt-3 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-gray-500">{item.status}</div>
          <ReservationInfo item={item} />
          {item.status !== "cancelled" && (
            <Button variant="outline" size="sm" className="mt-3 text-red-700" onClick={() => onCancel(item.booking_id)}>
              Review cancellation
            </Button>
          )}
        </div>
      ))}

      {review && (
        <div className="mt-3 w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
          <h3 className={cn("mb-2 font-semibold", isCancellation ? "text-red-700" : "text-blue-700")}>
            {isCancellation ? "Cancel reservation?" : "Review reservation"}
          </h3>
          <ReservationInfo item={review} />
          {review.guests && <p className="mt-1 text-sm text-gray-700">{review.guests} guests · {review.phone}</p>}
          {onDecision && (
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="sm" variant={isCancellation ? "danger" : "primary"} onClick={() => onDecision(review, true)}>
                {labels[isCancellation ? 1 : 0]}
              </Button>
              <Button size="sm" variant="secondary" onClick={() => onDecision(review, false)}>{labels[2]}</Button>
            </div>
          )}
        </div>
      )}

      {/* Booking confirmation card */}
      {!isUser && message.booking && message.booking.status === "confirmed" && (
        <div className="mt-3 ml-12 bg-green-50 border border-green-200 rounded-2xl p-4 max-w-sm">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle2 className="h-5 w-5 text-green-600" />
            <span className="font-bold text-green-800 text-sm">
              Booking Confirmed!
            </span>
          </div>
          <p className="text-xs text-green-700">
            Booking ID:{" "}
            <code className="bg-green-100 px-1.5 py-0.5 rounded font-mono">
              {message.booking.booking_id}
            </code>
          </p>
        </div>
      )}
    </div>
  );
};
