export type BookingRole = "admin" | "staff" | "customer";

export type BookingStatus = "confirmed" | "pending" | "cancelled";

export const DEFAULT_SLOTS = [
  "09:00",
  "10:30",
  "14:00",
  "15:30",
  "17:00",
] as const;

export type SlotKey = (typeof DEFAULT_SLOTS)[number];

export interface BookingRecord {
  id: string;
  tenantId: string;
  slotKey: string;
  customerName: string;
  serviceName: string;
  status: BookingStatus;
  lockId: string;
  createdAt: string;
}

export interface TxTraceStep {
  step: string;
  ms: number;
}

export interface BookingAttemptResult {
  httpStatus: 201 | 409;
  outcome: "confirmed" | "conflict";
  booking?: BookingRecord;
  error?: string;
  lockId: string;
  durationMs: number;
  trace: TxTraceStep[];
}
