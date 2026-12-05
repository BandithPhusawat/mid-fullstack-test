import type { User } from "@/types/api";

export interface MockUserRecord extends User {
    password: string;
}

// ใช้ค่าเดียวกับ seed data ของ backend ที่จะทำ
export const mockUsers: MockUserRecord[] = [
    { id: 1, firstName: "Admin", lastName: "Demo", email: "admin@example.com", role: "admin", password: "Admin@1234" },
    { id: 2, firstName: "User", lastName: "Demo", email: "user@example.com", role: "user", password: "User@1234" },
];