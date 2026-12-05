"use client";

import { useActionState } from "react";
import { cancelBookingAction } from "./actions";
import { idleState } from "@/lib/action-state";
import { Button } from "@/components/ui/button";

export function CancelButton({
  bookingId,
  eventName,
}: {
  bookingId: number;
  eventName: string;
}) {
  const [state, formAction, isPending] = useActionState(
    cancelBookingAction.bind(null, bookingId),
    idleState,
  );

  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        // ถามยืนยันก่อน เพราะการยกเลิกย้อนกลับไม่ได้ (ที่นั่งอาจถูกคนอื่นจองไปทันที)
        if (!confirm(`ยืนยันยกเลิกการจอง "${eventName}" ?`)) e.preventDefault();
      }}
      className="flex flex-col items-end gap-1"
    >
      <Button
        type="submit"
        className="w-full"
        isLoading={isPending}
        loadingText="กำลังจอง..."
      >
        จองเลย
      </Button>

      {state.status === "error" && (
        <p className="text-xs text-red-600">{state.message}</p>
      )}
    </form>
  );
}
