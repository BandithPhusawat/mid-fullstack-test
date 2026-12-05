"use client";

import { startTransition, useActionState, type SubmitEvent } from "react";
import { registerAction } from "../actions";
import { idleState } from "@/lib/action-state";
import { FormField } from "@/components/ui/form-field";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";

export default function RegisterForm({ next }: { next?: string }) {
  const [state, formAction, isPending] = useActionState(
    registerAction,
    idleState,
  );
  const errors = state.status === "error" ? (state.fieldErrors ?? {}) : {};

  function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    startTransition(() => formAction(formData));
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {state.status === "error" && !state.fieldErrors && (
        <Alert type="error">{state.message}</Alert>
      )}
      {next && <input type="hidden" name="next" value={next} />}

      <FormField
        label="อีเมล"
        name="email"
        type="email"
        autoComplete="email"
        error={errors.email}
        required
      />
      <FormField
        label="รหัสผ่าน"
        name="password"
        type="password"
        autoComplete="current-password"
        error={errors.password}
        required
      />

      <Button
        type="submit"
        className="w-full"
        isLoading={isPending}
        loadingText="กำลังเข้าสู่ระบบ..."
      >
        เข้าสู่ระบบ
      </Button>
    </form>
  );
}
