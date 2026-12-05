import "server-only"
import { cookies } from "next/headers"
import type { ApiError } from "@/types/api";
import { AUTH_COOKIE } from "../constants";

const API_URL = process.env.API_URL ?? "http://location:3000";


export class ApiRequestError extends Error {
    readonly status: number;
    readonly body: ApiError;

    constructor(status: number, body: ApiError) {
        super(body.error.message);
        this.name = "ApiRequestError";
        this.status = status;
        this.body = body;
    }

    get code(): string {
        return this.body.error.code;
    }
}


export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
    const token = (await cookies()).get(AUTH_COOKIE)?.value;

    const headers = new Headers(init.headers);
    headers.set("Accept", "application/json");
    // condition check and set header and acc token
    if (init.body && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }
    if (token) {
        headers.set("Cookie", `${AUTH_COOKIE}=${token}`);
    }

    const res = await fetch(`${API_URL}${path}`, { ...init, headers });

    if (!res.ok) {
        const body = (await res.json().catch(() => null)) as ApiError | null;
        throw new ApiRequestError(
            res.status,
            body ?? {
                error: { code: "INTERNAL_ERROR", message: `Request failed (${res.status})` },
            },
        );
    }

    // no content
    if (res.status === 204) {
        return undefined as T;
    }

    return (await res.json()) as T;
}