"use client";

import { useState } from "react";
import type { Hall } from "@/types";
import { Catalogue } from "@/components/halls/Catalogue";
import { BookingModal } from "@/components/halls/BookingModal";

export default function HallsPage() {
  const [hall, select] = useState<Hall | null>(null);
  return <div className="pb-20">
    <Catalogue onBook={select}/>
    {hall && <BookingModal hall={hall} onClose={() => select(null)}/>}
  </div>;
}
