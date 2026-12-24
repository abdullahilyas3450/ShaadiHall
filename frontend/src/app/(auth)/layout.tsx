import { Suspense, ReactNode } from "react";
import Image from "next/image";
import { Brand } from "@/components/layout/Brand";
import { Spinner } from "@/components/ui/Spinner";

export default function AuthLayout({children}: {children: ReactNode}) {
  return <main className="min-h-dvh grid lg:grid-cols-2">
    <div className="relative hidden lg:block">
      <Image fill unoptimized className="object-cover" src="/venues/3.webp" alt=""/>
    </div>
    <section className="grid justify-items-center content-center gap-8 px-4 py-10">
      <Brand/>
      <Suspense fallback={<Spinner/>}>{children}</Suspense>
    </section>
  </main>;
}
