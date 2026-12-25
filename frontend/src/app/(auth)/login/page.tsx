import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/api/auth";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginFormWithNext } from "./login-form";

export const metadata: Metadata = { title: "เข้าสู่ระบบ" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  if (await getCurrentUser()) redirect("/events");

  return (
    <div className="mx-auto max-w-md space-y-6 rounded-xl border border-gray-200 bg-white p-6">
      <h1 className="text-2xl font-bold">เข้าสู่ระบบ</h1>
      <Suspense fallback={<Skeleton className="h-52 rounded-lg" />}>
        <LoginFormWithNext searchParams={searchParams} />
      </Suspense>
      <p className="text-center text-sm text-gray-600">
        ยังไม่มีบัญชี?{" "}
        <Link
          href="/register"
          className="font-medium text-indigo-600 hover:underline"
        >
          สมัครสมาชิก
        </Link>
      </p>
    </div>
  );
}
