import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { ApiError, LoginRequest, RegisterRequest, User } from "@/types/api";
import { ApiRequestError } from "@/lib/api/client";
import { AUTH_COOKIE } from "@/lib/constants";
import { mockUsers, type MockUserRecord } from "@/lib/mock/user";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const apiError = (code: string, message: string): ApiError => ({ error: { code, message } });

/** delete password before return user data */
function toPublicUser({ password: _password, ...user }: MockUserRecord): User {
    return user;
}

async function setSessionCookie(token: string) {
    (await cookies()).set(AUTH_COOKIE, token, {
        httpOnly: true,
        secure: process.env.COOKIE_SECURE === "true",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24,                          // 1 day
    });
}

export const getCurrentUser = cache(async (): Promise<User | null> => {
    const token = (await cookies()).get(AUTH_COOKIE)?.value;
    if (!token) return null;

    // TODO(backend): apiFetch<User>("/api/auth/me") ถ้าได้ 401 ให้ return null
    const id = Number(token.replace("mock-", ""));
    const record = mockUsers.find((u) => u.id === id);
    return record ? toPublicUser(record) : null;
});

export async function login(input: LoginRequest): Promise<User> {
    await sleep(500);
    // TODO(backend): POST /api/auth/login
    const record = mockUsers.find((u) => u.email === input.email.toLowerCase());
    if (!record || record.password !== input.password) {
        throw new ApiRequestError(401, apiError("INVALID_CREDENTIALS", "อีเมลหรือรหัสผ่านไม่ถูกต้อง"));
    }
    await setSessionCookie(`mock-${record.id}`);
    return toPublicUser(record);
}

export async function register(input: RegisterRequest): Promise<User> {
    await sleep(500);
    // TODO(backend): POST /api/auth/register
    const email = input.email.toLowerCase();
    if (mockUsers.some((u) => u.email === email)) {
        throw new ApiRequestError(409, apiError("EMAIL_TAKEN", "อีเมลนี้ถูกใช้แล้ว"));
    }
    const record: MockUserRecord = { ...input, email, id: mockUsers.length + 1, role: "user" };
    mockUsers.push(record);
    await setSessionCookie(`mock-${record.id}`); // login from register success.
    return toPublicUser(record);
}

export async function logout(): Promise<void> {
    // TODO(backend): POST /api/auth/logout
    (await cookies()).delete(AUTH_COOKIE);
}

export async function requireUser(): Promise<User> {
    const user = await getCurrentUser();
    if (!user) redirect("/login");
    return user;
}

export async function requireAdmin(): Promise<User> {
    const user = await requireUser();
    if (user.role !== "admin") redirect("/events");
    return user;
}