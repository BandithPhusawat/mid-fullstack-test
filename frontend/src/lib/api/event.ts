import "server-only";
import { ApiRequestError } from "./client";
import type { Event, EventListParams, Pagination } from "@/types/api";
import { mockEvents } from "../mock/event";
import type { ApiError, CreateEventRequest, UpdateEventRequest } from "@/types/api";
import { mockBookings } from "../mock/booking";

const apiError = (code: string, message: string): ApiError => ({ error: { code, message } })

const DEFAULT_LIMIT = 9; // limit column x 3 row
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// api get event
export async function getEvents({
    q, cursor, limit = DEFAULT_LIMIT
}: EventListParams = {}): Promise<Pagination<Event>> {
    await sleep(800)

    const keyword = q?.trim().toLowerCase() ?? ""
    const afterId = cursor ? Number(cursor) : 0

    const filter = mockEvents.filter((e) => e.name.toLowerCase().includes(keyword)).filter((e) => e.id > afterId)

    const items = filter.slice(0, limit)
    const hasMore = filter.length > limit

    return {
        items,
        nextCursor: hasMore ? String(items[items.length - 1].id) : null
    }
}

// api get event by id
export async function getEventById(id: number): Promise<Event | null> {
    await sleep(500);
    return mockEvents.find((e) => e.id === id) ?? null
}

// api crate event
export async function createEvent(input: CreateEventRequest): Promise<Event> {
    await sleep(600);
    const now = new Date().toISOString();
    const event: Event = {
        ...input,
        id: Math.max(0, ...mockEvents.map((e) => e.id)) + 1,
        availableSeats: input.totalSeats, // งานใหม่ยังไม่มีคนจอง
        createdAt: now,
        updatedAt: now,
    };
    mockEvents.push(event);
    return event;
}

// api update event
export async function updateEvent(id: number, input: UpdateEventRequest): Promise<Event> {
    await sleep(600);
    const event = mockEvents.find((e) => e.id === id);
    if (!event) throw new ApiRequestError(404, apiError("NOT_FOUND", "ไม่พบอีเวนต์"));

    const bookedSeats = event.totalSeats - event.availableSeats;
    if (input.totalSeats < bookedSeats) {
        throw new ApiRequestError(409, apiError("SEATS_BELOW_BOOKED", `มีผู้จองไปแล้ว ${bookedSeats} ที่ ลดจำนวนที่นั่งต่ำกว่านี้ไม่ได้`));
    }

    Object.assign(event, input, {
        availableSeats: input.totalSeats - bookedSeats, // ⭐ คำนวณใหม่ ไม่รับค่าจาก admin
        updatedAt: new Date().toISOString(),
    });
    return event;
}

// api delete event
export async function deleteEvent(id: number): Promise<void> {
    await sleep(600);
    const index = mockEvents.findIndex((e) => e.id === id);
    if (index === -1) throw new ApiRequestError(404, apiError("NOT_FOUND", "ไม่พบอีเวนต์"));

    const hasActiveBookings = mockBookings.some((b) => b.event.id === id && b.status === "active");
    if (hasActiveBookings) {
        throw new ApiRequestError(409, apiError("EVENT_HAS_BOOKINGS", "มีผู้จองอีเวนต์นี้อยู่ ลบไม่ได้"));
    }
    mockEvents.splice(index, 1);
}