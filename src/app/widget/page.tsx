"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useState } from "react";
import { BookingStepperFlow } from "@/components/BookingStepperFlow";
import type { BookingRecord } from "@/lib/types";

function WidgetContent() {
  const searchParams = useSearchParams();
  const tenant = searchParams.get("tenant") || "demo";
  const theme = searchParams.get("theme") === "dark" ? "dark" : "light";

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [selectedSlot, setSelectedSlot] = useState("10:30");

  const loadBookings = useCallback(async () => {
    try {
      const res = await fetch(
        `/api/bookings?tenant=${encodeURIComponent(tenant)}`,
        { cache: "no-store" }
      );
      if (!res.ok) return;
      const data = await res.json();
      setBookings(data.bookings ?? []);
    } catch {
      // Ignore transient network errors
    }
  }, [tenant]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  return (
    <div
      className={`min-h-screen p-3 ${
        theme === "dark" ? "bg-[#0B1120]" : "bg-[#F8FAFC]"
      }`}
    >
      <div className="mx-auto max-w-md">
        <BookingStepperFlow
          tenantId={tenant}
          density="compact"
          theme={theme}
          bookings={bookings}
          selectedSlot={selectedSlot}
          onSelectSlot={setSelectedSlot}
          onBookingComplete={() => {
            loadBookings();
          }}
        />
      </div>
    </div>
  );
}

export default function WidgetPage() {
  return (
    <Suspense
      fallback={
        <div className="p-4 font-mono text-xs text-[#475569]">
          Loading SlotLatch widget...
        </div>
      }
    >
      <WidgetContent />
    </Suspense>
  );
}
