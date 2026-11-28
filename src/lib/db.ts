import { randomUUID } from "node:crypto";
import { Pool } from "pg";
import type { BookingAttemptResult, BookingRecord, BookingStatus } from "./types";

let pool: Pool | null = null;
let initialized = false;

export function isDbConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

function getPool(): Pool {
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      max: 5,
    });
  }
  return pool;
}

async function ensureSchema(): Promise<void> {
  if (initialized) return;
  const db = getPool();
  await db.query(`
    CREATE TABLE IF NOT EXISTS slotlatch_bookings (
      id TEXT PRIMARY KEY,
      tenant_id TEXT NOT NULL,
      slot_key TEXT NOT NULL,
      customer_name TEXT NOT NULL,
      service_name TEXT NOT NULL,
      status TEXT NOT NULL,
      lock_id TEXT NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
  await db.query(`
    CREATE UNIQUE INDEX IF NOT EXISTS idx_slotlatch_active_slot
    ON slotlatch_bookings (tenant_id, slot_key)
    WHERE status != 'cancelled';
  `);
  initialized = true;
}

export async function listBookingsFromDb(
  tenantId = "demo"
): Promise<BookingRecord[]> {
  await ensureSchema();
  const res = await getPool().query<{
    id: string;
    tenant_id: string;
    slot_key: string;
    customer_name: string;
    service_name: string;
    status: BookingStatus;
    lock_id: string;
    created_at: Date;
  }>(
    `SELECT id, tenant_id, slot_key, customer_name, service_name, status, lock_id, created_at
     FROM slotlatch_bookings
     WHERE tenant_id = $1
     ORDER BY slot_key ASC`,
    [tenantId]
  );
  return res.rows.map((r) => ({
    id: r.id,
    tenantId: r.tenant_id,
    slotKey: r.slot_key,
    customerName: r.customer_name,
    serviceName: r.service_name,
    status: r.status,
    lockId: r.lock_id,
    createdAt: r.created_at.toISOString(),
  }));
}

export async function attemptBookingInDb(params: {
  tenantId: string;
  slotKey: string;
  customerName: string;
  serviceName: string;
}): Promise<BookingAttemptResult> {
  await ensureSchema();
  const t0 = performance.now();
  const lockId = `pg_${randomUUID().slice(0, 8)}`;
  const id = `bk_${randomUUID().slice(0, 8)}`;
  const trace = [{ step: "BEGIN TX", ms: 0 }];

  const client = await getPool().connect();
  try {
    await client.query("BEGIN");
    trace.push({
      step: `ROW LOCK (${params.slotKey})`,
      ms: Math.max(1, Math.round(performance.now() - t0)),
    });

    await client.query(
      `INSERT INTO slotlatch_bookings (id, tenant_id, slot_key, customer_name, service_name, status, lock_id)
       VALUES ($1, $2, $3, $4, $5, 'confirmed', $6)`,
      [
        id,
        params.tenantId,
        params.slotKey,
        params.customerName,
        params.serviceName,
        lockId,
      ]
    );
    await client.query("COMMIT");

    const durationMs = Math.max(2, Math.round(performance.now() - t0));
    trace.push({ step: "201 COMMITTED", ms: durationMs });

    return {
      httpStatus: 201,
      outcome: "confirmed",
      booking: {
        id,
        tenantId: params.tenantId,
        slotKey: params.slotKey,
        customerName: params.customerName,
        serviceName: params.serviceName,
        status: "confirmed",
        lockId,
        createdAt: new Date().toISOString(),
      },
      lockId,
      durationMs,
      trace,
    };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    const durationMs = Math.max(2, Math.round(performance.now() - t0));
    const pgCode = (err as { code?: string })?.code;
    if (pgCode === "23505") {
      trace.push({ step: "409 CONFLICT · ROLLBACK", ms: durationMs });
      return {
        httpStatus: 409,
        outcome: "conflict",
        error: `Slot ${params.slotKey} is already locked in PostgreSQL`,
        lockId,
        durationMs,
        trace,
      };
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function updateBookingStatusInDb(
  id: string,
  status: BookingStatus
): Promise<BookingRecord | null> {
  await ensureSchema();
  const res = await getPool().query<{
    id: string;
    tenant_id: string;
    slot_key: string;
    customer_name: string;
    service_name: string;
    status: BookingStatus;
    lock_id: string;
    created_at: Date;
  }>(
    `UPDATE slotlatch_bookings SET status = $2 WHERE id = $1
     RETURNING id, tenant_id, slot_key, customer_name, service_name, status, lock_id, created_at`,
    [id, status]
  );
  const r = res.rows[0];
  if (!r) return null;
  return {
    id: r.id,
    tenantId: r.tenant_id,
    slotKey: r.slot_key,
    customerName: r.customer_name,
    serviceName: r.service_name,
    status: r.status,
    lockId: r.lock_id,
    createdAt: r.created_at.toISOString(),
  };
}

export async function deleteBookingInDb(id: string): Promise<boolean> {
  await ensureSchema();
  const res = await getPool().query(
    "DELETE FROM slotlatch_bookings WHERE id = $1",
    [id]
  );
  return (res.rowCount ?? 0) > 0;
}
