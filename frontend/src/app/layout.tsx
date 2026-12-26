import type { Metadata } from "next";
import "@/app/globals.css";
import { AuthProvider } from "@/store/authStore";

export const metadata: Metadata = {
  title: "ShaadiHall | Wedding venues in Lahore",
  description: "Compare Lahore venues by location, hourly rate and guest capacity. Reserve a hall online or with our multilingual assistant.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full bg-gray-50">
      <body className="h-full antialiased text-gray-900">
        {process.env.SHAADI_EXPORT === "1" && (
          <aside className="bg-blue-50 px-4 py-2 text-center text-sm text-blue-700">
            Demo only · Reservations are simulated. Use fictional contact details and a unique password.
          </aside>
        )}
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
