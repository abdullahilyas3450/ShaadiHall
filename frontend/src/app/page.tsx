"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ArrowLeft, MapPin, Sparkles } from "lucide-react";
import { useAuthContext } from "@/store/authStore";
import { Brand } from "@/components/layout/Brand";
import { Catalogue } from "@/components/halls/Catalogue";
import { Spinner } from "@/components/ui/Spinner";

const scenes = ["Floral marquee", "Garden ceremony", "Grand ballroom", "Mehndi courtyard"];

export default function RootPage() {
  const router = useRouter();
  const { user, isLoading } = useAuthContext();
  const [slide, setSlide] = useState(0);

  useEffect(() => {
    if (user) router.replace(user.role === "admin" ? "/admin/dashboard" : "/halls");
  }, [user, router]);

  if (user || isLoading) return <Spinner className="mt-24" />;
  return <>
    <nav className="border-b border-gray-200">
      <div className="mx-auto max-w-7xl px-4 sm:px-8 flex items-center justify-between h-20 text-sm font-medium">
        <Brand />
        <div className="hidden md:flex gap-10">
          <a href="#venues">Explore venues</a>
          <a href="#guide">How it works</a>
        </div>
        <div className="flex items-center gap-2 sm:gap-6">
          <Link href="/login">Log in</Link>
          <Link href="/register" className="action px-4 py-2.5 sm:px-6">Sign up</Link>
        </div>
      </div>
    </nav>
    <main>
      <section className="max-w-7xl mx-auto grid md:grid-cols-2 items-center gap-12 px-6 sm:px-8 py-12 lg:py-16">
        <div>
          <p className="eyebrow flex gap-2 items-center"><MapPin size={17}/> Lahore, Pakistan</p>
          <h1 className="text-[clamp(min(13vw,3.1rem),6.2vw,5.6rem)] leading-[1.03] tracking-[-.045em] my-6">Find your perfect<br/><em className="text-blue-600">wedding venue</em></h1>
          <p className="max-w-md text-gray-600 sm:text-lg leading-relaxed">From intimate nikkahs to grand walimas, compare halls across Lahore and book by the hour.</p>
          <a href="#venues" className="action mt-8 py-4 px-7">Explore venues <ArrowRight size={19}/></a>
          <p className="mt-7 flex gap-2 items-center text-sm text-gray-600"><Sparkles size={17} color="#a97634"/> Chat in English, اردو or Roman Urdu</p>
        </div>
        <figure className="relative mx-2 aspect-[1.1] rounded-t-full rounded-b-2xl overflow-hidden outline outline-offset-[7px] outline-[#cca774]">
          <Image fill unoptimized loading="eager" src={`/venues/${slide}.webp`} alt={scenes[slide]} className="object-cover"/>
          <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent flex items-center justify-between p-5 pt-16 text-white">
            <span aria-live="polite" className="font-serif text-xl sm:text-2xl">{scenes[slide]}</span>
            <span className="flex gap-2">
              {[-1,1].map(step => <button key={step} aria-label={step < 0 ? "Previous photo" : "Next photo"} onClick={() => setSlide((slide + step + scenes.length) % scenes.length)} className="rounded-full border border-white/70 p-2.5 hover:bg-white/20">
                {step < 0 ? <ArrowLeft size={18}/> : <ArrowRight size={18}/>}
              </button>)}
            </span>
          </figcaption>
        </figure>
      </section>
      <section id="venues" className="border-y border-gray-200 bg-white">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 py-12"><Catalogue /></div>
      </section>
      <section id="guide" className="max-w-7xl mx-auto px-6 sm:px-8 py-16">
        <h2 className="font-serif text-4xl">How it works</h2>
        <ol className="grid md:grid-cols-3 gap-8 mt-8">
          {["Choose a hall that fits your guest list and budget.", "Sign in to select your event times in Pakistan time or ask the chat assistant.", "Review the total before confirming. Find your reservation in My Bookings."].map((copy,i) =>
            <li key={copy} className="flex gap-4 text-gray-600"><span className="font-serif text-blue-600 text-3xl">0{i+1}</span>{copy}</li>)}
        </ol>
      </section>
    </main>
  </>;
}
