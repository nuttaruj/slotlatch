import { NextResponse } from "next/server";
import { z } from "zod";
import {
  attemptBookingInDb,
  isDbConfigured,
  listBookingsFromDb,
} from "@/lib/db";
import { getDemoStore } from "@/lib/lock-engine";
import { canResetTenant } from "@/lib/rbac";
import { DEFAULT_SLOTS, type BookingRole } from "@/lib/types";

const createBookingSchema = z.object({
  tenantId: z.string().min(1).default("demo"),
  slotKey: z.string().min(1),
  customerName: z.string().min(1).max(80),
  serviceName: z.string().min(1).max(120).default("Consultation"),
  simulateWorkMs: z.number().min(0).max(500).optional(),
});

const resetSchema = z.object({
  action: z.literal("reset"),
  tenantId: z.string().min(1).default("demo"),
});

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const tenantId = searchParams.get("tenant") || "demo";

  if (isDbConfigured()) {
    try {
      const bookings = await listBookingsFromDb(tenantId);
      return NextResponse.json({
        mode: "postgres",
        tenantId,
        slots: DEFAULT_SLOTS,
        bookings,
      });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error" },
        { status: 500 }
      );
    }
  }

  const bookings = getDemoStore().list(tenantId);
  return NextResponse.json({
    mode: "demo",
    tenantId,
    slots: DEFAULT_SLOTS,
    bookings,
  });
}

export async function POST(req: Request) {
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const resetParsed = resetSchema.safeParse(body);
  if (resetParsed.success) {
    const role = (req.headers.get("x-slotlatch-role") ?? "admin") as BookingRole;
    if (!canResetTenant(role)) {
      return NextResponse.json(
        { error: "Forbidden: Admin role required to reset slots" },
        { status: 403 }
      );
    }
    const bookings = getDemoStore().reset(resetParsed.data.tenantId);
    return NextResponse.json({ mode: "demo", bookings });
  }

  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Validation failed", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  if (isDbConfigured()) {
    try {
      const result = await attemptBookingInDb(parsed.data);
      return NextResponse.json(
        { mode: "postgres", ...result },
        { status: result.httpStatus }
      );
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Database error" },
        { status: 500 }
      );
    }
  }

  const result = await getDemoStore().attemptBook(parsed.data);
  return NextResponse.json(
    { mode: "demo", ...result },
    { status: result.httpStatus }
  );
}
