"use client";

import { RotateCcw, Zap } from "lucide-react";
import type { BookingAttemptResult } from "@/lib/types";

export interface InspectorLane {
  actor: string;
  result: BookingAttemptResult;
}

interface ApiConcurrencyInspectorProps {
  serviceTitle: string;
  targetSlot: string;
  storageMode: "demo" | "postgres";
  simulating: boolean;
  lanes: InspectorLane[] | null;
  onSimulate: () => void;
  onReset: () => void;
}

export function ApiConcurrencyInspector({
  serviceTitle,
  targetSlot,
  storageMode,
  simulating,
  lanes,
  onSimulate,
  onReset,
}: ApiConcurrencyInspectorProps) {
  const hasConflict = lanes?.some((l) => l.result.httpStatus === 409);
  const hasCreated = lanes?.some((l) => l.result.httpStatus === 201);

  const badgeLabel = simulating
    ? "ACQUIRING"
    : hasConflict
      ? "409 CONFLICT"
      : hasCreated
        ? "201 CREATED"
        : "IDLE";

  const badgeClass = simulating
    ? "bg-[#FEF3C7] text-[#B45309]"
    : hasConflict
      ? "bg-[#FEE2E2] text-[#B91C1C]"
      : hasCreated
        ? "bg-[#DCFCE7] text-[#15803D]"
        : "bg-[#F1F5F9] text-[#475569]";

  return (
    <aside className="sl-card overflow-hidden rounded-xl">
      {/* Enterprise White Header */}
      <div className="border-b border-[#E2E8F0] bg-white p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="rounded-md bg-[#F1F5F9] px-2 py-1 font-mono text-[11px] font-semibold text-[#0F172A]">
            POST /api/v1/bookings
          </code>
          <span
            className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold ${badgeClass}`}
          >
            {badgeLabel}
          </span>
        </div>

        <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
          <div>
            <dt className="text-[#475569]">Service</dt>
            <dd className="mt-0.5 truncate font-medium text-[#0F172A]">
              {serviceTitle}
            </dd>
          </div>
          <div>
            <dt className="text-[#475569]">Target Slot</dt>
            <dd className="mt-0.5 font-mono font-semibold text-[#1D4ED8]">
              {targetSlot}
            </dd>
          </div>
          <div>
            <dt className="text-[#475569]">Isolation</dt>
            <dd className="mt-0.5 font-mono font-semibold text-[#0F172A]">
              {storageMode === "postgres" ? "PG_SERIAL" : "MUTEX_TX"}
            </dd>
          </div>
        </dl>
      </div>

      {/* Dark Request Trace Console (#0B1120) */}
      <div className="space-y-4 bg-[#0B1120] p-4 text-[#F8FAFC] sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            disabled={simulating}
            onClick={onSimulate}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#2563EB] disabled:opacity-60"
          >
            <Zap className="h-3.5 w-3.5" />
            {simulating ? "Running Race..." : "Simulate Concurrent Request"}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1E293B] bg-[#0F172A] px-3 py-2 text-xs font-medium text-[#94A3B8] transition hover:text-white"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset Slots
          </button>
        </div>

        {!lanes ? (
          <div className="rounded-lg border border-dashed border-[#1E293B] p-4 text-xs text-[#94A3B8]">
            Trigger{" "}
            <strong className="text-white">Simulate Concurrent Request</strong>{" "}
            to dispatch two simultaneous requests for{" "}
            <span className="font-mono text-white">{targetSlot}</span> and
            inspect the transaction lock trace.
          </div>
        ) : (
          <div data-testid="race-results" className="space-y-3">
            {lanes.map((lane) => {
              const isWin = lane.result.httpStatus === 201;
              return (
                <div
                  key={lane.actor}
                  className="rounded-lg border border-[#1E293B] bg-[#0F172A] p-3.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-white">
                      {lane.actor}
                    </span>
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-semibold ${
                        isWin
                          ? "bg-[#15803D]/20 text-[#22C55E]"
                          : "bg-[#B91C1C]/20 text-[#EF4444]"
                      }`}
                    >
                      {isWin ? "201 Created" : "409 Conflict"}
                    </span>
                  </div>

                  {/* Latency Bar */}
                  <div className="mt-2 flex items-center gap-2 font-mono text-[11px] text-[#94A3B8]">
                    <span>{lane.result.lockId}</span>
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#1E293B]">
                      <div
                        className={`h-full rounded-full ${
                          isWin ? "bg-[#22C55E]" : "bg-[#EF4444]"
                        }`}
                        style={{
                          width: isWin ? "42%" : "86%",
                        }}
                      />
                    </div>
                    <span className="tabular-nums text-white">
                      {lane.result.durationMs} ms
                    </span>
                  </div>

                  <p className="mt-2 font-mono text-[11px] text-[#94A3B8]">
                    {isWin
                      ? `COMMIT · Row lock acquired on ${targetSlot}`
                      : `ROLLBACK (row lock held) · Double-booking prevented`}
                  </p>
                </div>
              );
            })}
          </div>
        )}

        <p className="border-t border-[#1E293B] pt-3 font-mono text-[11px] text-[#94A3B8]">
          {lanes
            ? "Audit: 1 transaction committed, conflicting request rejected cleanly (0 double-bookings)."
            : "Ready · Per-tenant mutex / PostgreSQL unique index active."}
        </p>
      </div>
    </aside>
  );
}
