import { describe, expect, it } from "vitest";
import { InMemoryBookingStore } from "@/lib/lock-engine";
import {
  canCancelBooking,
  canConfirmBooking,
  canDeleteBooking,
  canResetTenant,
} from "@/lib/rbac";

describe("InMemoryBookingStore concurrency lock", () => {
  it("serializes two concurrent booking requests into 201 and 409", async () => {
    const store = new InMemoryBookingStore([]);

    const [resA, resB] = await Promise.all([
      store.attemptBook({
        tenantId: "demo",
        slotKey: "10:30",
        customerName: "User A",
        serviceName: "Audit",
        simulateWorkMs: 20,
      }),
      store.attemptBook({
        tenantId: "demo",
        slotKey: "10:30",
        customerName: "User B",
        serviceName: "Audit",
        simulateWorkMs: 20,
      }),
    ]);

    const statuses = [resA.httpStatus, resB.httpStatus].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
    expect(store.list("demo")).toHaveLength(1);
  });

  it("allows re-booking a slot after cancellation", async () => {
    const store = new InMemoryBookingStore([]);
    const first = await store.attemptBook({
      tenantId: "demo",
      slotKey: "15:30",
      customerName: "User A",
      serviceName: "Audit",
    });
    expect(first.httpStatus).toBe(201);

    store.updateStatus(first.booking!.id, "cancelled");

    const second = await store.attemptBook({
      tenantId: "demo",
      slotKey: "15:30",
      customerName: "User B",
      serviceName: "Audit",
    });
    expect(second.httpStatus).toBe(201);
  });
});

describe("RBAC permissions", () => {
  it("enforces Admin, Staff, and Customer boundaries", () => {
    expect(canConfirmBooking("admin")).toBe(true);
    expect(canConfirmBooking("staff")).toBe(true);
    expect(canConfirmBooking("customer")).toBe(false);

    expect(canDeleteBooking("admin")).toBe(true);
    expect(canDeleteBooking("staff")).toBe(false);
    expect(canDeleteBooking("customer")).toBe(false);

    expect(canResetTenant("admin")).toBe(true);
    expect(canResetTenant("staff")).toBe(false);

    expect(
      canCancelBooking("customer", { customerName: "Alex Chen" }, "Alex Chen")
    ).toBe(true);
    expect(
      canCancelBooking("customer", { customerName: "Narin Patel" }, "Alex Chen")
    ).toBe(false);
    expect(
      canCancelBooking("staff", { customerName: "Alex Chen" }, "Alex Chen")
    ).toBe(false);
  });
});
