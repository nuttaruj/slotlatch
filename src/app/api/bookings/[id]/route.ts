import { NextResponse } from "next/server";
import { z } from "zod";
import {
  deleteBookingInDb,
  isDbConfigured,
  updateBookingStatusInDb,
} from "@/lib/db";
import { getDemoStore } from "@/lib/lock-engine";
import {
  canCancelBooking,
  canConfirmBooking,
  canDeleteBooking,
} from "@/lib/rbac";
import type { BookingRole } from "@/lib/types";

const patchSchema = z.object({
  status: z.enum(["confirmed", "pending", "cancelled"]),
});

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const role = (req.headers.get("x-slotlatch-role") ?? "customer") as BookingRole;
  const actingCustomer = req.headers.get("x-slotlatch-customer") ?? "Alex Chen";

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = patchSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }

  const targetStatus = parsed.data.status;
  if (targetStatus === "confirmed" && !canConfirmBooking(role)) {
    return NextResponse.json(
      { error: "Forbidden: Admin or Staff role required to confirm" },
      { status: 403 }
    );
  }

  if (isDbConfigured()) {
    const updated = await updateBookingStatusInDb(id, targetStatus);
    if (!updated) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ mode: "postgres", booking: updated });
  }

  const existing = getDemoStore().getById(id);
  if (!existing) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  if (
    targetStatus === "cancelled" &&
    !canCancelBooking(role, existing, actingCustomer)
  ) {
    return NextResponse.json(
      { error: "Forbidden: Insufficient permissions to cancel this booking" },
      { status: 403 }
    );
  }

  const updated = getDemoStore().updateStatus(id, targetStatus);
  return NextResponse.json({ mode: "demo", booking: updated });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const role = (req.headers.get("x-slotlatch-role") ?? "customer") as BookingRole;
  if (!canDeleteBooking(role)) {
    return NextResponse.json(
      { error: "Forbidden: Admin role required to delete bookings" },
      { status: 403 }
    );
  }

  if (isDbConfigured()) {
    const ok = await deleteBookingInDb(id);
    if (!ok) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    return NextResponse.json({ mode: "postgres", deleted: true });
  }

  const ok = getDemoStore().delete(id);
  if (!ok) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ mode: "demo", deleted: true });
}
