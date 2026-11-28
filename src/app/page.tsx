"use client";

import dynamic from "next/dynamic";
import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  Zap,
} from "lucide-react";
import type { LatchVaultMode } from "@/components/LatchVault3D";
import { TopNav } from "@/components/TopNav";
import {
  DEFAULT_SLOTS,
  type BookingAttemptResult,
  type BookingRecord,
} from "@/lib/types";

const LatchVault3D = dynamic(
  () => import("@/components/LatchVault3D").then((m) => m.LatchVault3D),
  { ssr: false }
);

interface LaneResult {
  actor: string;
  result: BookingAttemptResult;
}

export default function ConcurrencyStagePage() {
  const [selectedSlot, setSelectedSlot] = useState<string>("10:30");
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [storageMode, setStorageMode] = useState<"demo" | "postgres">("demo");
  const [vaultMode, setVaultMode] = useState<LatchVaultMode>("available");
  const [simulating, setSimulating] = useState(false);
  const [lanes, setLanes] = useState<LaneResult[] | null>(null);
  const [customerName, setCustomerName] = useState("Nuttaruj");

  const loadBookings = useCallback(async () => {
    const res = await fetch("/api/bookings?tenant=demo", {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      mode: "demo" | "postgres";
      bookings: BookingRecord[];
    };
    setStorageMode(data.mode);
    setBookings(data.bookings);
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const activeSlotBooking = bookings.find(
    (b) => b.slotKey === selectedSlot && b.status !== "cancelled"
  );

  useEffect(() => {
    if (lanes?.some((l) => l.result.httpStatus === 409)) {
      setVaultMode("conflict");
      return;
    }
    setVaultMode(activeSlotBooking ? "locked" : "available");
  }, [activeSlotBooking, lanes]);

  const handleBookSingle = async () => {
    setLanes(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: "demo",
        slotKey: selectedSlot,
        customerName: customerName.trim() || "Guest User",
        serviceName: "Tech Lead Consultation",
      }),
    });
    const data = (await res.json()) as BookingAttemptResult;
    setLanes([{ actor: customerName.trim() || "Guest User", result: data }]);
    await loadBookings();
  };

  const handleSimulateRace = async () => {
    setSimulating(true);
    setLanes(null);

    // Ensure target slot is free first if it was already locked
    if (activeSlotBooking) {
      await fetch("/api/bookings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-slotlatch-role": "admin",
        },
        body: JSON.stringify({ action: "reset", tenantId: "demo" }),
      });
    }

    const reqA = fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: "demo",
        slotKey: selectedSlot,
        customerName: "User A",
        serviceName: "Concurrent Booking A",
        simulateWorkMs: 25,
      }),
    }).then((r) => r.json() as Promise<BookingAttemptResult>);

    const reqB = fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: "demo",
        slotKey: selectedSlot,
        customerName: "User B",
        serviceName: "Concurrent Booking B",
        simulateWorkMs: 25,
      }),
    }).then((r) => r.json() as Promise<BookingAttemptResult>);

    const [resA, resB] = await Promise.all([reqA, reqB]);
    setLanes([
      { actor: "User A", result: resA },
      { actor: "User B", result: resB },
    ]);
    await loadBookings();
    setSimulating(false);
  };

  const handleResetSlots = async () => {
    setLanes(null);
    await fetch("/api/bookings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-slotlatch-role": "admin",
      },
      body: JSON.stringify({ action: "reset", tenantId: "demo" }),
    });
    await loadBookings();
  };

  return (
    <div className="bg-chrono-grid min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Hero */}
        <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="font-mono text-xs font-medium uppercase tracking-widest text-cyan-400">
              ChronoVault · Transaction-Safe Booking Engine
            </p>
            <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-white sm:text-3xl">
              Zero Double-Bookings. Proven Under Concurrency.
            </h1>
          </div>
          <span className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-slate-900/80 px-3 py-1 font-mono text-xs text-slate-300">
            Mode:{" "}
            <strong className="text-cyan-300">
              {storageMode === "postgres" ? "PostgreSQL TX" : "In-Memory Mutex"}
            </strong>
          </span>
        </header>

        {/* 2-Column Stage */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: 3D Latch + Slot Picker */}
          <section className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/75 p-4 backdrop-blur-xl sm:p-6 lg:col-span-5">
            <LatchVault3D mode={vaultMode} slotLabel={selectedSlot} />

            <div>
              <p className="text-xs font-medium text-slate-300">
                Select Time Slot (Bangkok ICT)
              </p>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                {DEFAULT_SLOTS.map((slot) => {
                  const locked = bookings.some(
                    (b) => b.slotKey === slot && b.status !== "cancelled"
                  );
                  const active = selectedSlot === slot;
                  return (
                    <button
                      key={slot}
                      type="button"
                      onClick={() => {
                        setSelectedSlot(slot);
                        setLanes(null);
                      }}
                      className={`flex min-h-[44px] items-center justify-between rounded-xl border px-3 py-2 font-mono text-xs font-semibold transition ${
                        active
                          ? "border-cyan-400 bg-cyan-500/20 text-cyan-200"
                          : "border-white/10 bg-slate-950/60 text-slate-300 hover:border-white/25"
                      }`}
                    >
                      <span>{slot}</span>
                      <span
                        className={`h-2 w-2 rounded-full ${
                          locked ? "bg-emerald-400" : "bg-cyan-400/50"
                        }`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="text"
                aria-label="Customer name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="Your name"
                className="flex-1 rounded-xl border border-white/10 bg-slate-950/70 px-3 py-2.5 text-xs text-white outline-none focus:border-cyan-400"
              />
              <button
                type="button"
                onClick={handleBookSingle}
                className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 transition hover:bg-cyan-400"
              >
                <Play className="h-3.5 w-3.5" />
                Book {selectedSlot}
              </button>
            </div>
          </section>

          {/* Right: Race-Condition Simulator */}
          <section className="space-y-4 rounded-2xl border border-white/10 bg-slate-900/75 p-4 backdrop-blur-xl sm:p-6 lg:col-span-7">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-white">
                  Race-Condition Simulator
                </h2>
                <p className="text-xs text-slate-400">
                  Fire 2 parallel requests for slot{" "}
                  <code className="font-mono text-cyan-300">
                    {selectedSlot}
                  </code>{" "}
                  simultaneously via{" "}
                  <code className="font-mono text-slate-300">Promise.all</code>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={simulating}
                  onClick={handleSimulateRace}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-[0_0_24px_rgba(16,185,129,0.3)] transition hover:bg-emerald-400 disabled:opacity-60"
                >
                  <Zap className="h-4 w-4" />
                  {simulating
                    ? "Running Race..."
                    : "Simulate 2 Concurrent Users"}
                </button>
                <button
                  type="button"
                  onClick={handleResetSlots}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition hover:bg-white/10"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Slots
                </button>
              </div>
            </div>

            {!lanes ? (
              <div className="rounded-xl border border-dashed border-white/10 bg-slate-950/50 p-6 text-center text-xs text-slate-400">
                Click{" "}
                <strong className="text-emerald-300">
                  Simulate 2 Concurrent Users
                </strong>{" "}
                to watch the mutex / row-lock serialize two simultaneous
                bookings into one <span className="font-mono">201 Created</span>{" "}
                and one <span className="font-mono">409 Conflict</span>.
              </div>
            ) : (
              <div
                data-testid="race-results"
                className="grid grid-cols-1 gap-3 sm:grid-cols-2"
              >
                {lanes.map((lane) => {
                  const isWin = lane.result.httpStatus === 201;
                  return (
                    <div
                      key={lane.actor}
                      className={`rounded-xl border p-4 ${
                        isWin
                          ? "border-emerald-500/40 bg-emerald-500/10"
                          : "border-rose-500/40 bg-rose-500/10"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-bold text-white">
                          {lane.actor}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-bold ${
                            isWin
                              ? "bg-emerald-500/20 text-emerald-300"
                              : "bg-rose-500/20 text-rose-300"
                          }`}
                        >
                          {isWin ? (
                            <CheckCircle2 className="h-3 w-3" />
                          ) : (
                            <AlertTriangle className="h-3 w-3" />
                          )}
                          {isWin ? "201 Created" : "409 Conflict"}
                        </span>
                      </div>

                      <p className="mt-1 font-mono text-[11px] text-slate-400">
                        Lock: {lane.result.lockId} · {lane.result.durationMs} ms
                      </p>

                      <ol className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 font-mono text-[11px]">
                        {lane.result.trace.map((t, i) => (
                          <li
                            key={`${t.step}-${i}`}
                            className="flex items-center justify-between text-slate-300"
                          >
                            <span>{t.step}</span>
                            <span className="tabular-nums text-slate-400">
                              +{t.ms} ms
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
