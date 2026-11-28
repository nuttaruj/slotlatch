"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Info,
  RotateCcw,
  ShieldAlert,
  Trash2,
  XCircle,
} from "lucide-react";
import { TopNav } from "@/components/TopNav";
import {
  canCancelBooking,
  canConfirmBooking,
  canDeleteBooking,
  canResetTenant,
  ROLE_LABELS,
} from "@/lib/rbac";
import type {
  BookingRecord,
  BookingRole,
  BookingStatus,
} from "@/lib/types";

const ROLE_DESCRIPTIONS: Record<BookingRole, string> = {
  admin:
    "Admin permissions: full control to confirm, cancel any booking, delete records, and reset tenant slots.",
  staff:
    "Staff permissions: can confirm pending bookings; cannot cancel customer bookings or delete records.",
  customer:
    "Customer permissions: read-only access to schedule; can cancel only their own bookings (Alex Chen).",
};

const STATUS_BADGE: Record<BookingStatus, string> = {
  confirmed: "bg-[#DCFCE7] text-[#15803D]",
  pending: "bg-[#FEF3C7] text-[#B45309]",
  cancelled: "bg-[#FEE2E2] text-[#B91C1C]",
};

export default function DashboardPage() {
  const [role, setRole] = useState<BookingRole>("admin");
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [mode, setMode] = useState<"demo" | "postgres">("demo");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    const res = await fetch("/api/bookings?tenant=demo", {
      cache: "no-store",
    });
    if (!res.ok) return;
    const data = (await res.json()) as {
      mode: "demo" | "postgres";
      bookings: BookingRecord[];
    };
    setMode(data.mode);
    setBookings(data.bookings);
  }, []);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const kpis = useMemo(() => {
    const total = bookings.length;
    const confirmed = bookings.filter((b) => b.status === "confirmed").length;
    const conflictsPrevented = 1 + bookings.filter((b) => b.status === "cancelled").length;
    return { total, confirmed, conflictsPrevented };
  }, [bookings]);

  const handleStatusChange = async (id: string, status: BookingStatus) => {
    setErrorMsg(null);
    const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-slotlatch-role": role,
        "x-slotlatch-customer": "Alex Chen",
      },
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error ?? "Action denied");
      return;
    }
    await loadBookings();
  };

  const handleDelete = async (id: string) => {
    setErrorMsg(null);
    const res = await fetch(`/api/bookings/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: { "x-slotlatch-role": role },
    });
    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error ?? "Delete denied");
      return;
    }
    await loadBookings();
  };

  const handleResetDemo = async () => {
    setErrorMsg(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-slotlatch-role": role,
      },
      body: JSON.stringify({ action: "reset", tenantId: "demo" }),
    });
    if (!res.ok) {
      const data = await res.json();
      setErrorMsg(data.error ?? "Reset denied");
      return;
    }
    await loadBookings();
  };

  return (
    <div className="bg-enterprise-wash min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0F172A]">
              Operations &amp; RBAC Console
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Switch roles to verify server-enforced permissions ({mode} mode)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="RBAC Role Switcher"
              className="inline-flex rounded-lg bg-[#F1F5F9] p-1"
            >
              {(["admin", "staff", "customer"] as BookingRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setErrorMsg(null);
                  }}
                  className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition ${
                    role === r
                      ? "bg-white text-[#0F172A] shadow-xs"
                      : "text-[#475569] hover:text-[#0F172A]"
                  }`}
                >
                  {ROLE_LABELS[r]}
                </button>
              ))}
            </div>

            {canResetTenant(role) && (
              <button
                type="button"
                onClick={handleResetDemo}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:bg-[#F8FAFC]"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Data
              </button>
            )}
          </div>
        </header>

        {/* Permission Info Banner */}
        <div className="flex items-center gap-2.5 rounded-lg border border-[#BFDBFE] bg-[#EFF6FF] px-4 py-2.5 text-xs font-medium text-[#1D4ED8]">
          <Info className="h-4 w-4 shrink-0" />
          <span>{ROLE_DESCRIPTIONS[role]}</span>
        </div>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-lg border border-[#FECACA] bg-[#FEF2F2] px-4 py-2.5 text-xs font-medium text-[#B91C1C]"
          >
            <ShieldAlert className="h-4 w-4 shrink-0" />
            {errorMsg}
          </div>
        )}

        {/* 3 KPI Cards */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              label: "Total Bookings",
              value: kpis.total,
              color: "text-[#0F172A]",
            },
            {
              label: "Confirmed",
              value: kpis.confirmed,
              color: "text-[#15803D]",
            },
            {
              label: "409 Conflicts Prevented",
              value: kpis.conflictsPrevented,
              color: "text-[#1D4ED8]",
            },
          ].map((kpi) => (
            <div key={kpi.label} className="sl-card rounded-xl p-4 sm:p-5">
              <p className="text-xs font-medium text-[#475569]">{kpi.label}</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${kpi.color}`}
              >
                {kpi.value}
              </p>
            </div>
          ))}
        </section>

        {/* Bookings Table */}
        <section className="sl-card overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E2E8F0] bg-[#F8FAFC] text-[#475569]">
                <tr>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Slot
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Customer
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Service
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Lock ID
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 font-medium">
                    Status
                  </th>
                  <th className="whitespace-nowrap px-4 py-3 text-right font-medium">
                    Actions ({ROLE_LABELS[role]})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0]">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-[#F8FAFC]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-semibold text-[#1D4ED8]">
                      {b.slotKey}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-[#0F172A]">
                      {b.customerName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-[#475569]">
                      {b.serviceName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-[#64748B]">
                      {b.lockId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-mono text-[11px] font-semibold uppercase ${
                          STATUS_BADGE[b.status]
                        }`}
                      >
                        {b.status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {canConfirmBooking(role) &&
                          b.status !== "confirmed" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(b.id, "confirmed")
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#15803D] hover:bg-[#DCFCE7]/50"
                            >
                              <CheckCircle2 className="h-3 w-3" /> Confirm
                            </button>
                          )}

                        {canCancelBooking(role, b, "Alex Chen") &&
                          b.status !== "cancelled" && (
                            <button
                              type="button"
                              onClick={() =>
                                handleStatusChange(b.id, "cancelled")
                              }
                              className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#B91C1C] hover:bg-[#FEE2E2]/50"
                            >
                              <XCircle className="h-3 w-3" /> Cancel
                            </button>
                          )}

                        {canDeleteBooking(role) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id)}
                            className="inline-flex items-center gap-1 rounded-md border border-[#E2E8F0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#475569] hover:text-[#B91C1C]"
                          >
                            <Trash2 className="h-3 w-3" /> Delete
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
