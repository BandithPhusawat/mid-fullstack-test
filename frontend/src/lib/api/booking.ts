import "server-only";
import type { ApiError, Booking, CreateBookingRequest } from "@/types/api";
import { ApiRequestError } from "@/lib/api/client";
import { mockEvents } from "@/lib/mock/event";
import { mockBookings } from "@/lib/mock/booking";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const apiError = (code: string, message: string): ApiError => ({ error: { code, message } });

// TODO(backend): POST /api/events/{eventId}/bookings
export async function createBooking(eventId: number, input: CreateBookingRequest): Promise<Booking> {
    await sleep(600);
    const event = mockEvents.find((e) => e.id === eventId);
    if (!event) throw new ApiRequestError(404, apiError("NOT_FOUND", "ไม่พบอีเวนต์"));

    // for test UI with mockup
    const myActiveSeats = mockBookings
        .filter((b) => b.event.id === eventId && b.status === "active")
        .reduce((sum, b) => sum + b.quantity, 0);
    if (myActiveSeats + input.quantity > 4) {
        throw new ApiRequestError(409, apiError("BOOKING_LIMIT_EXCEEDED", `จองได้สูงสุด 4 ที่ต่ออีเวนต์ (คุณจองไปแล้ว ${myActiveSeats} ที่)`));
    }
    if (event.availableSeats < input.quantity) {
        throw new ApiRequestError(409, apiError("SOLD_OUT", "ที่นั่งไม่เพียงพอ"));
    }

    event.availableSeats -= input.quantity;
    const booking: Booking = {
        id: mockBookings.length + 1,
        quantity: input.quantity,
        status: "active",
        createdAt: new Date().toISOString(),
        cancelledAt: null,
        event: { id: event.id, name: event.name, startsAt: event.startsAt, location: event.location },
    };
    mockBookings.unshift(booking); // ใหม่สุดอยู่บน
    return booking;
}

// TODO(backend): GET /api/me/bookings (ใช้ใน F7)
export async function getMyBookings(): Promise<Booking[]> {
    await sleep(600);
    return mockBookings;
}

// TODO(backend): POST /api/bookings/{id}/cancel (ใช้ใน F7)
export async function cancelBooking(bookingId: number): Promise<Booking> {
    await sleep(600);
    const booking = mockBookings.find((b) => b.id === bookingId);
    if (!booking) throw new ApiRequestError(404, apiError("NOT_FOUND", "ไม่พบการจอง"));
    if (booking.status === "cancelled") throw new ApiRequestError(409, apiError("ALREADY_CANCELLED", "การจองนี้ถูกยกเลิกไปแล้ว"));

    booking.status = "cancelled";
    booking.cancelledAt = new Date().toISOString();
    const event = mockEvents.find((e) => e.id === booking.event.id);
    if (event) event.availableSeats += booking.quantity; // ยกเลิกแล้วคืนที่นั่ง (โจทย์ข้อ 5)
    return booking;
}