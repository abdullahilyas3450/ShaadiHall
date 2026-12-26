"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useHallDetails } from "@/hooks/useHalls";
import { VenuePhoto } from "@/components/halls/VenuePhoto";
import { BookingModal } from "@/components/halls/BookingModal";
import { Spinner } from "@/components/ui/Spinner";
import { formatCurrency } from "@/lib/utils";

export default function HallDetailPage() {
  return <Suspense fallback={<Spinner/>}><Venue /></Suspense>;
}

function Venue() {
  const id = useSearchParams().get("id") ?? "";
  if (!/^[a-f0-9-]{36}$/i.test(id)) return <Link href="/halls">Choose a venue</Link>;
  return <Details key={id} id={id}/>;
}

function Details({ id }: { id: string }) {
  const { hall, isLoading } = useHallDetails(id);
  const [open, setOpen] = useState(false);
  if (isLoading) return <Spinner/>;
  return <div className="space-y-6 pb-20">
    <Link className="text-blue-600" href="/halls">← All venues</Link>
    {!hall?.is_active ? <p role="alert">This venue is unavailable. Check your connection or choose another hall.</p> :
      <div className="grid md:grid-cols-[3fr_2fr] gap-8 items-center mt-6">
        <div className="relative aspect-[1.4] rounded-2xl overflow-hidden"><VenuePhoto hall={hall}/></div>
        <section className="space-y-5">
          <p className="eyebrow">{hall.location}</p>
          <h1 className="text-5xl">{hall.name}</h1>
          <p>Up to {hall.capacity} guests</p>
          <p dir="auto" className="leading-relaxed text-gray-600">{hall.description}</p>
          <p className="text-xl font-medium">{formatCurrency(Number(hall.price_per_hour))} per hour</p>
          <button className="action" onClick={() => setOpen(true)}>Choose a time</button>
          <Link href="/chat" className="block underline text-blue-600">Ask the booking assistant</Link>
          {open && <BookingModal hall={hall} onClose={() => setOpen(false)}/>}
        </section>
      </div>}
  </div>;
}
