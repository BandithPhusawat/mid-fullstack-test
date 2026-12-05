import Link from "next/link";
import { getCurrentUser } from "@/lib/api/auth";
import { buttonStyles } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

const linkClass = "text-gray-700 hover:text-indigo-600";

export async function Navbar() {
  const user = await getCurrentUser();

  return (
    <header className="border-b border-gray-200 bg-white">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
        <Link href="/events" className="text-lg font-bold text-indigo-600">
          🎟️ Ticket Booking
        </Link>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link href="/events" className={linkClass}>
            อีเวนต์
          </Link>

          {user ? (
            <>
              <Link href="/my-bookings" className={linkClass}>
                การจองของฉัน
              </Link>

              {user.role === "admin" && (
                <Link
                  href="/admin/events"
                  className={buttonStyles({ variant: "secondary", size: "sm" })}
                >
                  จัดการอีเวนต์
                </Link>
              )}

              {/* mobile size */}
              <span className="hidden text-gray-500 sm:inline">
                สวัสดี, {user.firstName}
              </span>

              <button
                type="button"
                className="text-gray-500 hover:text-red-600 cursor-pointer"
              >
                ออกจากระบบ
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className={linkClass}>
                เข้าสู่ระบบ
              </Link>
              <Link href="/register" className={buttonStyles({ size: "sm" })}>
                สมัครสมาชิก
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}

// navbar skeleton
export function NavbarSkeleton() {
  return (
    <header className="border-b border-gray-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <span className="text-lg font-bold text-indigo-600">🎟️ TicketHub</span>
        <Skeleton className="h-5 w-40" />
      </div>
    </header>
  );
}
