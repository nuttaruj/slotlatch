"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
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

const STATUS_BADGE: Record<BookingStatus, string> = {
  confirmed: "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
  pending: "border-amber-500/30 bg-amber-500/15 text-amber-300",
  cancelled: "border-rose-500/30 bg-rose-500/15 text-rose-300",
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
    const pending = bookings.filter((b) => b.status === "pending").length;
    const cancelled = bookings.filter((b) => b.status === "cancelled").length;
    return { total, confirmed, pending, cancelled };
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
    <div className="bg-chrono-grid min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Header + 1-Click RBAC Role Switcher */}
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Multi-Tenant RBAC Dashboard
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Switch roles to test server-enforced permissions ({mode} mode)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="RBAC Role Switcher"
              className="inline-flex rounded-xl border border-white/10 bg-slate-900/80 p-1"
            >
              {(["admin", "staff", "customer"] as BookingRole[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => {
                    setRole(r);
                    setErrorMsg(null);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    role === r
                      ? "bg-cyan-500 text-slate-950"
                      : "text-slate-400 hover:text-white"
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
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-white/10"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Demo Data
              </button>
            )}
          </div>
        </header>

        {errorMsg && (
          <div
            role="alert"
            className="flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-3 text-xs text-rose-200"
          >
            <ShieldAlert className="h-4 w-4 shrink-0 text-rose-400" />
            {errorMsg}
          </div>
        )}

        {/* KPI Strip */}
        <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { label: "Total Bookings", value: kpis.total, color: "text-white" },
            {
              label: "Confirmed",
              value: kpis.confirmed,
              color: "text-emerald-400",
            },
            { label: "Pending", value: kpis.pending, color: "text-amber-400" },
            {
              label: "Cancelled",
              value: kpis.cancelled,
              color: "text-rose-400",
            },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-2xl border border-white/10 bg-slate-900/75 p-4 backdrop-blur-xl"
            >
              <p className="text-xs text-slate-400">{kpi.label}</p>
              <p
                className={`mt-1.5 font-mono text-2xl font-bold tabular-nums ${kpi.color}`}
              >
                {kpi.value}
              </p>
            </div>
          ))}
        </section>

        {/* Bookings Table */}
        <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-900/75 backdrop-blur-xl">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-white/10 bg-slate-950/60 text-slate-400">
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
                    RBAC Actions ({ROLE_LABELS[role]})
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-white/[0.03]">
                    <td className="whitespace-nowrap px-4 py-3 font-mono font-bold text-cyan-300">
                      {b.slotKey}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-white">
                      {b.customerName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-slate-300">
                      {b.serviceName}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-400">
                      {b.lockId}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span
                        className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] uppercase ${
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
                              className="inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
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
                              className="inline-flex items-center gap-1 rounded-lg border border-amber-500/30 bg-amber-500/15 px-2.5 py-1 text-[11px] font-medium text-amber-300 hover:bg-amber-500/25"
                            >
                              <XCircle className="h-3 w-3" /> Cancel
                            </button>
                          )}

                        {canDeleteBooking(role) && (
                          <button
                            type="button"
                            onClick={() => handleDelete(b.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/15 px-2.5 py-1 text-[11px] font-medium text-rose-300 hover:bg-rose-500/25"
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
