import Link from "next/link";

export function Brand() {
  return <Link href="/" className="inline-flex items-center gap-2 font-serif text-xl min-[360px]:text-2xl sm:text-3xl tracking-tight text-blue-900">
    <svg aria-hidden viewBox="0 0 48 48" width="36" height="36" fill="none" stroke="#a97634" strokeWidth="1.7">
      {[0,45,90,135,180,225,270,315].map(angle =>
        <path key={angle} transform={`rotate(${angle} 24 24)`} d="M24 2Q38 14 24 20Q10 14 24 2Z"/>)}
      <circle cx="24" cy="24" r="3" fill="#a97634"/>
    </svg>
    ShaadiHall
  </Link>;
}
