import Link from "next/link";
import { Users, MapPin } from "lucide-react";
import type { Hall } from "@/types";
import { formatCurrency } from "@/lib/utils";
import { VenuePhoto } from "./VenuePhoto";

export function HallCard({ hall, onBook }: { hall: Hall; onBook?: (hall: Hall) => void }) {
  const href = onBook ? `/venue?id=${hall.id}` : `/login?hall=${hall.id}`;
  return <article className="bg-white rounded-2xl overflow-hidden border border-gray-200 flex flex-col hover:shadow-lg transition-shadow">
    <div className="relative aspect-[1.8]"><VenuePhoto hall={hall}/></div>
    <div className="p-5 flex-1 flex flex-col gap-3">
      <h3 className="text-2xl font-serif"><Link href={href} className="hover:underline">{hall.name}</Link></h3>
      <div className="flex flex-wrap gap-4 text-gray-600 text-sm">
        <span className="flex items-center gap-1"><MapPin size={16}/>{hall.location}</span>
        <span className="flex items-center gap-1"><Users size={16}/>{hall.capacity} guests</span>
      </div>
      <p className="text-sm text-gray-500 line-clamp-2" dir="auto">{hall.description}</p>
      <div className="mt-auto pt-4 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-sm">
        <span><strong>{formatCurrency(Number(hall.price_per_hour))}</strong> / hr</span>
        {onBook ? <button className="action px-4 py-2" onClick={() => onBook(hall)}>Book now</button> :
          <Link href={href} className="text-blue-600 font-semibold underline underline-offset-4">Log in to book</Link>}
      </div>
    </div>
  </article>;
}
