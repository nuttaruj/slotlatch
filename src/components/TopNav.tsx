"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export function TopNav() {
  const pathname = usePathname();

  const items = [
    { href: "/", label: "1. Booking", active: pathname === "/" },
    {
      href: "/embed",
      label: "2. Embed",
      active: pathname.startsWith("/embed"),
    },
    {
      href: "/dashboard",
      label: "3. RBAC",
      active: pathname.startsWith("/dashboard"),
    },
  ];

  return (
    <nav className="sticky top-0 z-40 border-b border-[#E2E8F0] bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2.5 px-4 py-2.5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0F172A] text-white">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="5"
                height="5"
                rx="1"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <rect
                x="9"
                y="2"
                width="5"
                height="5"
                rx="1"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <rect
                x="2"
                y="9"
                width="5"
                height="5"
                rx="1"
                stroke="currentColor"
                strokeWidth="1.5"
              />
              <rect x="9" y="9" width="5" height="5" rx="1" fill="#1D4ED8" />
            </svg>
          </span>
          <span className="text-sm font-bold tracking-[-0.025em] text-[#0F172A]">
            SlotLatch
          </span>
        </Link>

        <div className="flex w-full items-center gap-1 rounded-lg bg-[#F1F5F9] p-1 sm:w-auto">
          {items.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={`inline-flex min-h-[34px] flex-1 items-center justify-center rounded-md px-3 py-1 text-xs font-medium transition sm:flex-initial ${
                item.active
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        <span className="hidden items-center gap-2 rounded-full border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1 font-mono text-[11px] font-medium text-[#475569] md:inline-flex">
          <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
          Production · SERIALIZABLE
        </span>
      </div>
    </nav>
  );
}
