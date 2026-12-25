import type { Metadata } from "next";
import { Suspense } from "react";
import { Navbar, NavbarSkeleton } from "@/components/navbar";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "TicketHub", template: "%s | TicketHub" },
  description: "ระบบจองตั๋วอีเวนต์",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="flex min-h-full flex-col bg-gray-50 text-gray-900">
        <Suspense fallback={<NavbarSkeleton />}>
          <Navbar />
        </Suspense>
        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6">
          {children}
        </main>
      </body>
    </html>
  );
}
