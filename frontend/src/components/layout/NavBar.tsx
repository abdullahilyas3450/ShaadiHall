"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LogOut } from "lucide-react";
import { useAuthContext } from "@/store/authStore";
import { ChatWidget } from "@/components/chat/ChatWidget";
import { Brand } from "./Brand";

export function NavBar() {
  const path = usePathname();
  const { user, logout } = useAuthContext();
  const admin = path.startsWith("/admin/");
  const items = admin
    ? [["Dashboard","/admin/dashboard"],["Bookings","/admin/bookings"],["Halls","/admin/halls"]]
    : [["Venues","/halls"],["My bookings","/my-bookings"],["AI chat","/chat"]];
  return <nav className="sticky top-0 z-40 bg-white border-b border-gray-200">
    <div className="mx-auto max-w-7xl px-4 sm:px-8 flex flex-wrap items-center justify-between gap-3 py-3 text-sm">
      <Brand/>
      <div className="order-last md:order-none flex justify-between md:gap-4 w-full md:w-auto">
        {items.map(([label,href]) => <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
          className="rounded-full px-3 py-2 hover:bg-gray-50 aria-[current=page]:bg-blue-50 aria-[current=page]:text-blue-600">{label}</Link>)}
      </div>
      <div className="flex items-center gap-1 sm:gap-3">
        {user?.has_schedule && <Link className="underline" href="/schedule">Schedule</Link>}
        {user?.role === "admin" && <Link className="underline" href={admin ? "/halls" : "/admin/dashboard"}>{admin ? "User view" : "Admin"}</Link>}
        <span className="hidden lg:block max-w-36 truncate">{user?.full_name}</span>
        {!admin && path !== "/chat" && <ChatWidget/>}
        <button className="p-2" onClick={logout} aria-label="Log out"><LogOut size={19}/></button>
      </div>
    </div>
  </nav>;
}
