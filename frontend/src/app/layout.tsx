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
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
