import type { Event } from "@/types/api";

const NAMES = ["Rock Festival", "Jazz Night", "Tech Conference", "Food Fair", "Comedy Show"];
const LOCATIONS = ["Impact Arena", "Thunder Dome", "Chiang Mai Hall", "Phuket Beach Stage"];

export const mockEvents: Event[] = Array.from({ length: 25 }, (_, i) => {
    const id = i + 1;
    const startsAt = new Date(Date.UTC(2027, 0, 1 + i * 3, 12, 0)); // 19:00 Thai timeZone
    const endsAt = new Date(startsAt.getTime() + 3 * 60 * 60 * 1000); // +3 hour.
    const totalSeats = 50 + (i % 5) * 50; // 50–250

    return {
        id,
        name: `${NAMES[i % NAMES.length]} #${id}`,
        description: `รายละเอียดของงาน ${NAMES[i % NAMES.length]} ครั้งที่ ${id}`,
        location: LOCATIONS[i % LOCATIONS.length],
        totalSeats,
        availableSeats: id % 7 === 0 ? 0 : Math.floor(totalSeats / 2) + (i % 3), // บางงานเต็ม
        startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(),
        createdAt: "2026-12-01T00:00:00Z",
        updatedAt: "2026-12-01T00:00:00Z",
    };
});