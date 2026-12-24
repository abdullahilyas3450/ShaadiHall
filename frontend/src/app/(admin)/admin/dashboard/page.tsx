"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/Badge";
import { useAdmin } from "@/hooks/useAdmin";
import { useAdminSocket } from "@/hooks/useAdminSocket";
import { StatsCard } from "@/components/admin/StatsCard";
import { LiveFeed } from "@/components/admin/LiveFeed";
import { Spinner } from "@/components/ui/Spinner";
import { Calendar, Banknote, Building2, TrendingUp } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

export default function AdminDashboardPage() {
  const { stats, isLoading, error, allBookings } = useAdmin(true);
  const { liveBookings, connected } = useAdminSocket();

  if (error) return <p role="alert">{error}</p>;
  if (isLoading || !stats) return <Spinner size="xl" className="mt-20" />;

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-black text-gray-900">Admin Dashboard</h1>
        <p className="text-gray-500">Welcome back, here’s what’s happening today.</p>
      </header>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatsCard
          title="Total Bookings"
          value={stats.total_bookings}
          icon={Calendar}
          color="blue"
          description="Total lifetime bookings"
        />
        <StatsCard
          title="Booking value"
          value={formatCurrency(Number(stats.total_revenue))}
          icon={Banknote}
          color="green"
          description="Confirmed reservations"
        />
        <StatsCard
          title="Today's Bookings"
          value={stats.bookings_today}
          icon={TrendingUp}
          color="yellow"
          description="Created today (PKT)"
        />
        <StatsCard
          title="Active Halls"
          value={stats.active_halls}
          icon={Building2}
          color="red"
          description="Available for booking"
        />
      </div>

      {/* Content Area */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-8">
          <section className="bg-white p-6 rounded-2xl border border-gray-100">
            <div className="flex justify-between gap-4 items-center">
              <h2 className="font-serif text-2xl">Recent bookings</h2>
              <Link className="underline text-blue-600 text-sm" href="/admin/bookings">View all</Link>
            </div>
            {allBookings.map(b => <div key={b.id} className="flex flex-wrap gap-2 items-center justify-between py-5 border-b border-gray-100">
              <div><p>{b.title}</p><p className="text-sm text-gray-500">{b.hall?.name} · {formatDate(b.start_time)}</p></div>
              <Badge variant={b.status}>{b.status}</Badge>
            </div>)}
            {!allBookings.length && <p className="mt-4">No bookings yet.</p>}
          </section>
        </div>
        <div className="h-[460px]">
          <LiveFeed connected={connected} bookings={liveBookings} />
        </div>
      </div>
    </div>
  );
}
