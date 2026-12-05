"use client";

import { useActionState } from "react";
import { deleteEventAction } from "./actions";
import { idleState } from "@/lib/action-state";
import { Button } from "@/components/ui/button";

export function DeleteButton({
  eventId,
  eventName,
}: {
  eventId: number;
  eventName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    deleteEventAction.bind(null, eventId),
    idleState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!confirm(`ยืนยันลบ "${eventName}" ?`)) e.preventDefault();
      }}
      className="inline-flex flex-col items-end gap-1"
    >
      <Button
        type="submit"
        variant="danger"
        size="sm"
        isLoading={isPending}
        loadingText="กำลังลบ..."
      >
        ลบ
      </Button>
      {state.status === "error" && (
        <p className="max-w-48 text-right text-xs text-red-600">
          {state.message}
        </p>
      )}
    </form>
  );
}
