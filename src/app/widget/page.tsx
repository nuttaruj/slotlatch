"use client";

import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CheckCircle2, Lock } from "lucide-react";
import { DEFAULT_SLOTS, type BookingRecord } from "@/lib/types";

function WidgetContent() {
  const searchParams = useSearchParams();
  const tenant = searchParams.get("tenant") || "demo";
  const theme = searchParams.get("theme") === "light" ? "light" : "dark";

  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [selectedSlot, setSelectedSlot] = useState<string>("10:30");
  const [name, setName] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    fetch(`/api/bookings?tenant=${encodeURIComponent(tenant)}`, {
      cache: "no-store",
    })
      .then((r) => r.json())
      .then((d) => setBookings(d.bookings ?? []))
      .catch(() => {});
  }, [tenant]);

  const handleBook = async () => {
    setFeedback(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tenantId: tenant,
        slotKey: selectedSlot,
        customerName: name.trim() || "WordPress Visitor",
        serviceName: "Embedded Widget Booking",
      }),
    });
    const data = await res.json();
    if (res.status === 201) {
      setFeedback(`Confirmed ${selectedSlot} (Lock ${data.lockId})`);
      const list = await fetch(
        `/api/bookings?tenant=${encodeURIComponent(tenant)}`
      ).then((r) => r.json());
      setBookings(list.bookings ?? []);
    } else {
      setFeedback(`409 Conflict: ${data.error ?? "Slot unavailable"}`);
    }
  };

  const isLight = theme === "light";

  return (
    <div
      className={`min-h-screen p-4 ${
        isLight ? "bg-white text-slate-900" : "bg-slate-950 text-slate-100"
      }`}
    >
      <div
        className={`mx-auto max-w-md rounded-2xl border p-4 ${
          isLight
            ? "border-slate-200 bg-slate-50"
            : "border-white/10 bg-slate-900"
        }`}
      >
        <div className="flex items-center justify-between border-b border-current/10 pb-3">
          <div className="flex items-center gap-2">
            <Lock className="h-4 w-4 text-cyan-500" />
            <span className="text-sm font-bold">Book a Session</span>
          </div>
          <span className="font-mono text-[10px] opacity-60">
            tenant: {tenant}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {DEFAULT_SLOTS.map((slot) => {
            const locked = bookings.some(
              (b) => b.slotKey === slot && b.status !== "cancelled"
            );
            return (
              <button
                key={slot}
                type="button"
                disabled={locked}
                onClick={() => setSelectedSlot(slot)}
                className={`min-h-[38px] rounded-lg border px-2 py-1.5 font-mono text-xs font-semibold transition ${
                  locked
                    ? "cursor-not-allowed border-current/10 opacity-40 line-through"
                    : selectedSlot === slot
                      ? "border-cyan-500 bg-cyan-500/20 text-cyan-500"
                      : "border-current/15 hover:border-cyan-500/60"
                }`}
              >
                {slot}
              </button>
            );
          })}
        </div>

        <div className="mt-3 space-y-2">
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Your name"
            className={`w-full rounded-lg border px-3 py-2 text-xs outline-none ${
              isLight
                ? "border-slate-300 bg-white text-slate-900"
                : "border-white/15 bg-slate-950 text-white"
            }`}
          />
          <button
            type="button"
            onClick={handleBook}
            className="w-full rounded-lg bg-cyan-500 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
          >
            Confirm Slot {selectedSlot}
          </button>
        </div>

        {feedback && (
          <p className="mt-3 flex items-center gap-1.5 font-mono text-[11px] text-emerald-500">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            {feedback}
          </p>
        )}
      </div>
    </div>
  );
}

export default function WidgetPage() {
  return (
    <Suspense fallback={<div className="p-4 text-xs">Loading widget...</div>}>
      <WidgetContent />
    </Suspense>
  );
}
