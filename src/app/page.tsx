"use client";

import { useCallback, useEffect, useState } from "react";
import {
  ApiConcurrencyInspector,
  type InspectorLane,
} from "@/components/ApiConcurrencyInspector";
import {
  BookingStepperFlow,
  SERVICE_OPTIONS,
} from "@/components/BookingStepperFlow";
import { TopNav } from "@/components/TopNav";
import type { BookingAttemptResult, BookingRecord } from "@/lib/types";

export default function BookingStagePage() {
  const [selectedSlot, setSelectedSlot] = useState("10:30");
  const [serviceTitle, setServiceTitle] = useState(SERVICE_OPTIONS[0].title);
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [storageMode, setStorageMode] = useState<"demo" | "postgres">("demo");
  const [simulating, setSimulating] = useState(false);
  const [lanes, setLanes] = useState<InspectorLane[] | null>(null);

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

  const handleSimulateRace = async () => {
    setSimulating(true);
    setLanes(null);

    const target = selectedSlot;
    const isLocked = bookings.some(
      (b) => b.slotKey === target && b.status !== "cancelled"
    );
    if (isLocked) {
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
        slotKey: target,
        customerName: "Request A · Client #1",
        serviceName: serviceTitle,
        simulateWorkMs: 18,
      }),
    }).then((r) => r.json() as Promise<BookingAttemptResult>);

    const reqB = fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: "demo",
        slotKey: target,
        customerName: "Request B · Client #2",
        serviceName: serviceTitle,
        simulateWorkMs: 18,
      }),
    }).then((r) => r.json() as Promise<BookingAttemptResult>);

    const [resA, resB] = await Promise.all([reqA, reqB]);
    setLanes([
      { actor: "Request A · Client #1", result: resA },
      { actor: "Request B · Client #2", result: resB },
    ]);
    await loadBookings();
    setSimulating(false);
  };

  const handleReset = async () => {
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

  const handleSingleBookingComplete = async (result: BookingAttemptResult) => {
    setLanes([{ actor: "Booking Client", result }]);
    await loadBookings();
  };

  return (
    <div className="bg-enterprise-wash min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="space-y-1.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8]">
            Enterprise Scheduling · Serializable Concurrency
          </p>
          <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0F172A] sm:text-3xl">
            Schedule with Zero Double-Bookings.
          </h1>
          <p className="max-w-2xl text-sm text-[#475569]">
            Complete the 4-step booking flow or run a live concurrent request
            simulation to inspect row-level transaction locking.
          </p>
        </header>

        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12 lg:gap-8">
          <div className="lg:col-span-7">
            <BookingStepperFlow
              tenantId="demo"
              density="full"
              theme="light"
              bookings={bookings}
              selectedSlot={selectedSlot}
              onSelectSlot={(s) => {
                setSelectedSlot(s);
                setLanes(null);
              }}
              onSelectService={setServiceTitle}
              onBookingComplete={handleSingleBookingComplete}
            />
          </div>

          <div className="lg:col-span-5">
            <ApiConcurrencyInspector
              serviceTitle={serviceTitle}
              targetSlot={selectedSlot}
              storageMode={storageMode}
              simulating={simulating}
              lanes={lanes}
              onSimulate={handleSimulateRace}
              onReset={handleReset}
            />
          </div>
        </div>
      </main>
    </div>
  );
}
