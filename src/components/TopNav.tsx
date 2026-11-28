"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Code2, Cpu, Lock, ShieldCheck } from "lucide-react";

export function TopNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "1. Concurrency Stage", icon: Cpu, active: pathname === "/" },
    {
      href: "/embed",
      label: "2. Embed Widget",
      icon: Code2,
      active: pathname.startsWith("/embed"),
    },
    {
      href: "/dashboard",
      label: "3. RBAC Dashboard",
      icon: ShieldCheck,
      active: pathname.startsWith("/dashboard"),
    },
  ];

  return (
    <nav className="sticky top-0 z-40 border-b border-white/10 bg-[#090A0F]/85 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-cyan-500 text-slate-950 shadow-[0_0_20px_rgba(6,182,212,0.4)]">
            <Lock className="h-4 w-4" />
          </span>
          <span className="text-sm font-bold tracking-tight text-white">
            SlotLatch
          </span>
        </Link>

        <div className="flex w-full flex-wrap items-center gap-1.5 sm:w-auto">
          {items.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition sm:flex-initial ${
                  item.active
                    ? "border-cyan-400/40 bg-cyan-500/15 text-cyan-200"
                    : "border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>

        <span className="hidden items-center gap-2 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 font-mono text-[11px] text-emerald-300 md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
          Vercel $0 · No-Login Demo
        </span>
      </div>
    </nav>
  );
}
