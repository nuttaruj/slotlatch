"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Lock } from "lucide-react";
import {
  DEFAULT_SLOTS,
  type BookingAttemptResult,
  type BookingRecord,
} from "@/lib/types";

export interface ServiceOption {
  id: string;
  title: string;
  duration: string;
  price: string;
  desc: string;
}

export const SERVICE_OPTIONS: ServiceOption[] = [
  {
    id: "arch-review",
    title: "Architecture Review",
    duration: "30m",
    price: "฿1,500",
    desc: "System design, API boundaries & database bottleneck audit.",
  },
  {
    id: "wp-audit",
    title: "WordPress Audit",
    duration: "45m",
    price: "฿2,500",
    desc: "Core Web Vitals, WooCommerce query profiling & security check.",
  },
  {
    id: "fullstack-mvp",
    title: "Full-Stack MVP",
    duration: "60m",
    price: "฿4,000",
    desc: "Next.js, PostgreSQL schema & production deployment roadmap.",
  },
];

const DATE_OPTIONS = ["28 Nov", "29 Nov", "30 Nov", "01 Dec", "02 Dec"];

const STEP_LABELS = [
  "Select Service",
  "Date & Time",
  "Guest Details",
  "Confirmed",
];

interface BookingStepperFlowProps {
  tenantId?: string;
  density?: "full" | "compact";
  theme?: "light" | "dark";
  bookings: BookingRecord[];
  selectedSlot: string;
  onSelectSlot: (slot: string) => void;
  onSelectService?: (serviceTitle: string) => void;
  onBookingComplete: (result: BookingAttemptResult) => void;
}

export function BookingStepperFlow({
  tenantId = "demo",
  density = "full",
  theme = "light",
  bookings,
  selectedSlot,
  onSelectSlot,
  onSelectService,
  onBookingComplete,
}: BookingStepperFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedServiceId, setSelectedServiceId] = useState(
    SERVICE_OPTIONS[0].id
  );
  const [selectedDate, setSelectedDate] = useState(DATE_OPTIONS[0]);
  const [guestName, setGuestName] = useState("Nuttaruj S.");
  const [guestEmail, setGuestEmail] = useState("nuttaruj@example.com");
  const [guestNotes, setGuestNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [receipt, setReceipt] = useState<BookingAttemptResult | null>(null);

  const activeService =
    SERVICE_OPTIONS.find((s) => s.id === selectedServiceId) ??
    SERVICE_OPTIONS[0];

  const isDark = theme === "dark";
  const surfaceClass = isDark
    ? "border-[#1E293B] bg-[#0F172A] text-[#F8FAFC]"
    : "sl-card text-[#0F172A]";
  const mutedText = isDark ? "text-[#94A3B8]" : "text-[#475569]";
  const borderClass = isDark ? "border-[#1E293B]" : "border-[#E2E8F0]";

  const handleConfirm = async () => {
    setSubmitting(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          tenantId,
          slotKey: selectedSlot,
          customerName: guestName.trim() || "Guest User",
          serviceName: activeService.title,
        }),
      });
      const data = (await res.json()) as BookingAttemptResult;
      onBookingComplete(data);
      if (res.status === 409) {
        setErrorMsg(
          data.error ??
            `409 Conflict: Slot ${selectedSlot} was just locked by another request.`
        );
        setStep(2);
        return;
      }
      setReceipt(data);
      setStep(4);
    } catch {
      setErrorMsg("Network error acquiring booking lock.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetFlow = () => {
    setReceipt(null);
    setErrorMsg(null);
    setStep(1);
  };

  return (
    <div
      data-testid="booking-stepper-flow"
      className={`rounded-xl border p-4 sm:p-6 ${surfaceClass}`}
    >
      {/* Connected Stepper Header */}
      <div className={`border-b pb-4 ${borderClass}`}>
        {density === "full" && (
          <div className="hidden items-center justify-between sm:flex">
            {STEP_LABELS.map((label, idx) => {
              const num = (idx + 1) as 1 | 2 | 3 | 4;
              const done = step > num;
              const active = step === num;
              return (
                <div key={label} className="flex flex-1 items-center">
                  <button
                    type="button"
                    disabled={!done}
                    onClick={() => done && setStep(num)}
                    className={`flex items-center gap-2 text-left text-xs font-medium ${
                      done ? "cursor-pointer" : "cursor-default"
                    }`}
                  >
                    <span
                      className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[11px] font-semibold transition ${
                        active
                          ? "bg-[#1D4ED8] text-white ring-4 ring-[#1D4ED8]/15"
                          : done
                            ? "bg-[#15803D] text-white"
                            : isDark
                              ? "bg-[#1E293B] text-[#94A3B8]"
                              : "bg-[#F1F5F9] text-[#475569]"
                      }`}
                    >
                      {done ? <Check className="h-3.5 w-3.5" /> : num}
                    </span>
                    <span
                      className={
                        active
                          ? "font-semibold"
                          : done
                            ? mutedText
                            : "text-[#94A3B8]"
                      }
                    >
                      {label}
                    </span>
                  </button>
                  {idx < STEP_LABELS.length - 1 && (
                    <div
                      className={`mx-3 h-[1px] flex-1 ${
                        done
                          ? "bg-[#1D4ED8]"
                          : isDark
                            ? "bg-[#1E293B]"
                            : "bg-[#E2E8F0]"
                      }`}
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Mobile & Compact Progress Header */}
        <div
          className={
            density === "full" ? "space-y-2 sm:hidden" : "space-y-2"
          }
        >
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold">
              Step {step} of 4 · {STEP_LABELS[step - 1]}
            </span>
            <span className={`font-mono tabular-nums ${mutedText}`}>
              {Math.round((step / 4) * 100)}%
            </span>
          </div>
          <div
            className={`h-1.5 w-full overflow-hidden rounded-full ${
              isDark ? "bg-[#1E293B]" : "bg-[#F1F5F9]"
            }`}
          >
            <div
              className="h-full rounded-full bg-[#1D4ED8] transition-all duration-200"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>
      </div>

      {/* Step 1: Select Service */}
      {step === 1 && (
        <div className="animate-sl-step mt-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em]">
              Select Consultation Service
            </h2>
            <p className={`mt-0.5 text-xs ${mutedText}`}>
              Choose a session format to check real-time slot availability.
            </p>
          </div>

          <div className="space-y-2.5">
            {SERVICE_OPTIONS.map((svc) => {
              const selected = svc.id === selectedServiceId;
              return (
                <button
                  key={svc.id}
                  type="button"
                  onClick={() => {
                    setSelectedServiceId(svc.id);
                    onSelectService?.(svc.title);
                  }}
                  className={`flex min-h-[44px] w-full items-start justify-between gap-3 rounded-lg border p-3.5 text-left transition ${
                    selected
                      ? isDark
                        ? "border-[#3B82F6] bg-[#1E3A8A]/25 ring-1 ring-[#3B82F6]"
                        : "border-[#1D4ED8] bg-[#EFF6FF]/40 ring-1 ring-[#1D4ED8]"
                      : isDark
                        ? "border-[#1E293B] bg-[#0B1120] hover:border-[#334155]"
                        : "border-[#E2E8F0] bg-white hover:border-[#CBD5E1]"
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border ${
                        selected
                          ? "border-[#1D4ED8] bg-[#1D4ED8]"
                          : isDark
                            ? "border-[#475569]"
                            : "border-[#CBD5E1]"
                      }`}
                    >
                      {selected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-white" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold">
                          {svc.title}
                        </span>
                        <span
                          className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] ${
                            isDark
                              ? "bg-[#1E293B] text-[#CBD5E1]"
                              : "bg-[#F1F5F9] text-[#475569]"
                          }`}
                        >
                          {svc.duration}
                        </span>
                      </div>
                      <p className={`mt-1 text-xs ${mutedText}`}>{svc.desc}</p>
                    </div>
                  </div>
                  <span className="shrink-0 font-mono text-sm font-semibold tabular-nums">
                    {svc.price}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF]"
            >
              Continue <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Date & Time Slot */}
      {step === 2 && (
        <div className="animate-sl-step mt-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em]">
              Select Date &amp; Time Slot
            </h2>
            <p className={`mt-0.5 text-xs ${mutedText}`}>
              Asia/Bangkok (ICT) · Protected by serializable slot lock
            </p>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-xs font-medium text-[#B91C1C]"
            >
              {errorMsg}
            </div>
          )}

          {/* Horizontal Scrollable Date Pills */}
          <div className="flex gap-2 overflow-x-auto pb-1">
            {DATE_OPTIONS.map((d) => {
              const active = d === selectedDate;
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => setSelectedDate(d)}
                  className={`min-h-[38px] shrink-0 rounded-lg border px-3.5 py-1.5 font-mono text-xs font-medium transition ${
                    active
                      ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                      : isDark
                        ? "border-[#1E293B] bg-[#0B1120] text-[#CBD5E1] hover:border-[#334155]"
                        : "border-[#E2E8F0] bg-white text-[#475569] hover:border-[#CBD5E1]"
                  }`}
                >
                  {d}
                </button>
              );
            })}
          </div>

          {/* Time Grid */}
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {DEFAULT_SLOTS.map((slot) => {
              const reserved = bookings.some(
                (b) => b.slotKey === slot && b.status !== "cancelled"
              );
              const selected = selectedSlot === slot;
              return (
                <button
                  key={slot}
                  type="button"
                  disabled={reserved}
                  onClick={() => {
                    onSelectSlot(slot);
                    setErrorMsg(null);
                  }}
                  className={`flex min-h-[44px] items-center justify-between rounded-lg border px-3 py-2 font-mono text-xs font-semibold transition ${
                    reserved
                      ? isDark
                        ? "cursor-not-allowed border-[#1E293B] bg-[#0B1120]/60 text-[#64748B]"
                        : "cursor-not-allowed border-[#E2E8F0] bg-[#F8FAFC] text-[#94A3B8]"
                      : selected
                        ? "border-[#1D4ED8] bg-[#1D4ED8] text-white"
                        : isDark
                          ? "border-[#1E293B] bg-[#0B1120] text-[#F8FAFC] hover:border-[#3B82F6]"
                          : "border-[#E2E8F0] bg-white text-[#0F172A] hover:border-[#1D4ED8]"
                  }`}
                >
                  <span>{slot}</span>
                  {reserved ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[#B91C1C]">
                      <Lock className="h-3 w-3" /> Reserved
                    </span>
                  ) : (
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${
                        selected ? "bg-white" : "bg-[#15803D]"
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium ${borderClass} ${mutedText}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              onClick={() => setStep(3)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF]"
            >
              Continue <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Step 3: Guest Details & Confirm */}
      {step === 3 && (
        <div className="animate-sl-step mt-5 space-y-4">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.02em]">
              Guest Details &amp; Confirmation
            </h2>
            <p className={`mt-0.5 text-xs ${mutedText}`}>
              Confirm your details to acquire an exclusive slot lock.
            </p>
          </div>

          {/* Summary Strip */}
          <div
            className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-xs ${
              isDark
                ? "border-[#1E293B] bg-[#0B1120]"
                : "border-[#E2E8F0] bg-[#F8FAFC]"
            }`}
          >
            <span className="font-semibold">{activeService.title}</span>
            <span className={`font-mono ${mutedText}`}>
              {selectedDate} · {selectedSlot} ICT · {activeService.price}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor={`guest-name-${density}`}
                className={`block text-xs font-medium ${mutedText}`}
              >
                Full Name
              </label>
              <input
                id={`guest-name-${density}`}
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                  isDark
                    ? "border-[#1E293B] bg-[#0B1120] text-white"
                    : "border-[#E2E8F0] bg-white text-[#0F172A]"
                }`}
              />
            </div>
            <div>
              <label
                htmlFor={`guest-email-${density}`}
                className={`block text-xs font-medium ${mutedText}`}
              >
                Work Email
              </label>
              <input
                id={`guest-email-${density}`}
                type="email"
                value={guestEmail}
                onChange={(e) => setGuestEmail(e.target.value)}
                className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                  isDark
                    ? "border-[#1E293B] bg-[#0B1120] text-white"
                    : "border-[#E2E8F0] bg-white text-[#0F172A]"
                }`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`guest-notes-${density}`}
              className={`block text-xs font-medium ${mutedText}`}
            >
              Agenda / Notes (Optional)
            </label>
            <input
              id={`guest-notes-${density}`}
              type="text"
              value={guestNotes}
              onChange={(e) => setGuestNotes(e.target.value)}
              placeholder="Share context or repository URL..."
              className={`mt-1 w-full rounded-lg border px-3 py-2 text-xs outline-none focus:border-[#1D4ED8] focus:ring-2 focus:ring-[#1D4ED8]/15 ${
                isDark
                  ? "border-[#1E293B] bg-[#0B1120] text-white"
                  : "border-[#E2E8F0] bg-white text-[#0F172A]"
              }`}
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border px-3.5 py-2 text-xs font-medium ${borderClass} ${mutedText}`}
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Back
            </button>
            <button
              type="button"
              disabled={submitting}
              onClick={handleConfirm}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1E40AF] disabled:opacity-60"
            >
              {submitting ? "Acquiring Lock..." : "Confirm Booking"}
            </button>
          </div>
        </div>
      )}

      {/* Step 4: Confirmed Receipt */}
      {step === 4 && receipt?.booking && (
        <div
          data-testid="booking-confirmed-receipt"
          className="animate-sl-step mt-5 space-y-4"
        >
          <div className="flex items-center gap-3">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
              <CheckCircle2 className="h-5 w-5" />
            </span>
            <div>
              <h2 className="text-base font-semibold tracking-[-0.02em]">
                Booking Confirmed
              </h2>
              <p className={`text-xs ${mutedText}`}>
                Row lock acquired and committed for {receipt.booking.slotKey}{" "}
                ({selectedDate})
              </p>
            </div>
          </div>

          <div
            className={`grid grid-cols-2 gap-3 rounded-lg border p-3.5 text-xs ${
              isDark
                ? "border-[#1E293B] bg-[#0B1120]"
                : "border-[#E2E8F0] bg-[#F8FAFC]"
            }`}
          >
            <div>
              <span className={mutedText}>Booking ID</span>
              <p className="mt-0.5 font-mono font-semibold">
                {receipt.booking.id}
              </p>
            </div>
            <div>
              <span className={mutedText}>Transaction Lock</span>
              <p className="mt-0.5 font-mono font-semibold">{receipt.lockId}</p>
            </div>
            <div>
              <span className={mutedText}>Latency</span>
              <p className="mt-0.5 font-mono font-semibold tabular-nums">
                {receipt.durationMs} ms
              </p>
            </div>
            <div>
              <span className={mutedText}>Isolation</span>
              <p className="mt-0.5 font-mono font-semibold text-[#15803D]">
                SERIALIZABLE
              </p>
            </div>
          </div>

          <div className="rounded-md bg-[#0B1120] p-3 font-mono text-[11px] text-[#94A3B8]">
            <p className="text-[#22C55E]">
              BEGIN TX → ROW LOCK ({receipt.booking.slotKey}) → COMMIT (201
              Created)
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={handleResetFlow}
              className={`inline-flex min-h-[40px] items-center rounded-lg border px-3.5 py-2 text-xs font-medium ${borderClass} ${mutedText}`}
            >
              Book Another
            </button>
            {density === "full" && (
              <Link
                href="/dashboard"
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0F172A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E293B]"
              >
                Open Operations Console <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
