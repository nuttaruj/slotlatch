import { randomUUID } from "node:crypto";
import type { BookingAttemptResult, BookingRecord, BookingStatus } from "./types";

class KeyedMutex {
  private tails = new Map<string, Promise<void>>();

  async runExclusive<T>(key: string, fn: () => Promise<T>): Promise<T> {
    const prev = this.tails.get(key) ?? Promise.resolve();
    let release!: () => void;
    const next = new Promise<void>((resolve) => {
      release = resolve;
    });
    this.tails.set(key, next);

    await prev;
    try {
      return await fn();
    } finally {
      release();
      if (this.tails.get(key) === next) {
        this.tails.delete(key);
      }
    }
  }
}

export class InMemoryBookingStore {
  private mutex = new KeyedMutex();
  private bookings: BookingRecord[] = [];

  constructor(seed?: BookingRecord[]) {
    this.bookings = seed ? [...seed] : createSeedBookings();
  }

  list(tenantId = "demo"): BookingRecord[] {
    return this.bookings
      .filter((b) => b.tenantId === tenantId)
      .sort((a, b) => a.slotKey.localeCompare(b.slotKey));
  }

  getById(id: string): BookingRecord | null {
    return this.bookings.find((b) => b.id === id) ?? null;
  }

  async attemptBook(params: {
    tenantId: string;
    slotKey: string;
    customerName: string;
    serviceName: string;
    simulateWorkMs?: number;
  }): Promise<BookingAttemptResult> {
    const t0 = performance.now();
    const lockKey = `${params.tenantId}:${params.slotKey}`;
    const lockId = `mtx_${randomUUID().slice(0, 8)}`;
    const trace = [{ step: "BEGIN TX", ms: 0 }];

    return this.mutex.runExclusive(lockKey, async () => {
      trace.push({
        step: `ROW LOCK (${params.slotKey})`,
        ms: Math.max(1, Math.round(performance.now() - t0)),
      });

      if (params.simulateWorkMs && params.simulateWorkMs > 0) {
        await new Promise((r) => setTimeout(r, params.simulateWorkMs));
      }

      const existing = this.bookings.find(
        (b) =>
          b.tenantId === params.tenantId &&
          b.slotKey === params.slotKey &&
          b.status !== "cancelled"
      );

      if (existing) {
        const durationMs = Math.max(
          2,
          Math.round(performance.now() - t0)
        );
        trace.push({ step: "409 CONFLICT · ROLLBACK", ms: durationMs });
        return {
          httpStatus: 409,
          outcome: "conflict",
          error: `Slot ${params.slotKey} is already locked by ${existing.customerName}`,
          lockId,
          durationMs,
          trace,
        };
      }

      const booking: BookingRecord = {
        id: `bk_${randomUUID().slice(0, 8)}`,
        tenantId: params.tenantId,
        slotKey: params.slotKey,
        customerName: params.customerName,
        serviceName: params.serviceName,
        status: "confirmed",
        lockId,
        createdAt: new Date().toISOString(),
      };
      this.bookings.push(booking);

      const durationMs = Math.max(2, Math.round(performance.now() - t0));
      trace.push({ step: "201 COMMITTED", ms: durationMs });

      return {
        httpStatus: 201,
        outcome: "confirmed",
        booking,
        lockId,
        durationMs,
        trace,
      };
    });
  }

  updateStatus(id: string, status: BookingStatus): BookingRecord | null {
    const idx = this.bookings.findIndex((b) => b.id === id);
    if (idx < 0) return null;
    const updated = { ...this.bookings[idx], status };
    this.bookings[idx] = updated;
    return updated;
  }

  delete(id: string): boolean {
    const len = this.bookings.length;
    this.bookings = this.bookings.filter((b) => b.id !== id);
    return this.bookings.length < len;
  }

  reset(tenantId = "demo"): BookingRecord[] {
    this.bookings = [
      ...this.bookings.filter((b) => b.tenantId !== tenantId),
      ...createSeedBookings(tenantId),
    ];
    return this.list(tenantId);
  }
}

export function createSeedBookings(tenantId = "demo"): BookingRecord[] {
  return [
    {
      id: "bk_seed_0900",
      tenantId,
      slotKey: "09:00",
      customerName: "Alex Chen",
      serviceName: "Architecture Review",
      status: "confirmed",
      lockId: "mtx_seed01",
      createdAt: "2026-11-28T02:00:00.000Z",
    },
    {
      id: "bk_seed_1400",
      tenantId,
      slotKey: "14:00",
      customerName: "Narin Patel",
      serviceName: "WordPress Performance Audit",
      status: "pending",
      lockId: "mtx_seed02",
      createdAt: "2026-11-28T03:15:00.000Z",
    },
  ];
}

const globalForStore = globalThis as unknown as {
  __slotLatchStore?: InMemoryBookingStore;
};

export function getDemoStore(): InMemoryBookingStore {
  if (!globalForStore.__slotLatchStore) {
    globalForStore.__slotLatchStore = new InMemoryBookingStore();
  }
  return globalForStore.__slotLatchStore;
}
