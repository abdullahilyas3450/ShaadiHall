"use client";

import { useState } from "react";
import { useHalls } from "@/hooks/useHalls";
import type { Hall } from "@/types";
import { Spinner } from "@/components/ui/Spinner";
import { HallCard } from "./HallCard";

export function Catalogue({ onBook }: { onBook?: (hall: Hall) => void }) {
  const { halls, isLoading, error, refreshHalls } = useHalls();
  const [query, setQuery] = useState("");
  const [guests, setGuests] = useState("");
  const [sort, setSort] = useState("");
  const [limit, setLimit] = useState(onBook ? 12 : 3);
  const results = halls.filter(h => h.capacity >= Number(guests) &&
    [h.name, h.location].some(s => s.toLowerCase().includes(query.trim().toLowerCase())));
  if (sort) results.sort((a,b) => Number(sort) * (a.price_per_hour - b.price_per_hour));
  const Heading = onBook ? "h1" : "h2";
  const field = "rounded-xl border border-gray-200 bg-white px-4 py-3 min-w-0";
  return <div className="space-y-6">
    <Heading className="font-serif text-4xl md:text-5xl tracking-tight">Venues in Lahore</Heading>
    <div className="grid sm:grid-cols-[2fr_1.3fr_1fr] gap-3">
      <input className={field} type="search" aria-label="Venue or area" placeholder="Search by venue or area" value={query} onChange={e => setQuery(e.target.value)}/>
      <input className={field} type="number" min="1" aria-label="Guests" placeholder="Guests" value={guests} onChange={e => setGuests(e.target.value)}/>
      <select className={field} aria-label="Sort by hourly price" value={sort} onChange={e => setSort(e.target.value)}>
        <option value="">Sort by price</option><option value="1">Lowest first</option><option value="-1">Highest first</option>
      </select>
    </div>
    {isLoading ? <Spinner/> : error ? <p role="alert">We couldn’t load venues. <button className="underline" onClick={refreshHalls}>Try again</button></p> : <>
      <div className="flex gap-4 text-sm text-gray-600">
        <span role="status">{results.length ? `Showing ${Math.min(results.length,limit)} of ${results.length} venues` : halls.length ? "No venues match your search." : "No active venues yet."}</span>
        {(query || guests || sort) && <button className="underline" onClick={() => { setQuery(""); setGuests(""); setSort(""); }}>Reset filters</button>}
      </div>
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {results.slice(0,limit).map(h => <HallCard key={h.id} hall={h} onBook={onBook}/>)}
      </div>
      {limit < results.length && <button onClick={() => setLimit(limit + 9)} className="mx-auto block border rounded-full px-6 py-3 text-blue-600">Show more venues</button>}
    </>}
  </div>;
}
