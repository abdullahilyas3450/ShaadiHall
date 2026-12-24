"use client";

import Image from "next/image";
import { useState } from "react";
import type { Hall } from "@/types";

export function VenuePhoto({ hall, thumbnail = false }: {
  hall: Pick<Hall, "name" | "image_url">;
  thumbnail?: boolean;
}) {
  const [failed, setFailed] = useState<string | null>(null);
  const index = /garden|lawn/i.test(hall.name) ? 1 :
    [...hall.name].reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % 4;
  const url = hall.image_url;
  const photo = url && /^https?:\/\//i.test(url) && url !== failed ? url : null;
  return <>
    <Image unoptimized fill src={photo || `/venues/${index}.webp`} alt={photo ? hall.name : ""}
      className="object-cover" onError={() => setFailed(url)} />
    {!photo && !thumbnail && <span className="absolute top-3 left-3 bg-black/65 text-white text-xs px-2 py-1 rounded-md">Sample photo</span>}
  </>;
}
