"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { TopNav } from "@/components/TopNav";

export default function EmbedPage() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copied, setCopied] = useState(false);

  const embedCode = `<script src="https://slotlatch.vercel.app/widget.js" data-tenant="demo" data-theme="${theme}" async></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  return (
    <div className="bg-enterprise-wash min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-[-0.025em] text-[#0F172A]">
              1-Line Embeddable Widget
            </h1>
            <p className="mt-1 text-sm text-[#475569]">
              Embed the 4-step booking flow inside WordPress, Webflow, or any
              static site with zero CSS leakage.
            </p>
          </div>

          <div className="inline-flex w-fit rounded-lg bg-[#F1F5F9] p-1">
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition ${
                theme === "light"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Enterprise Light
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`min-h-[34px] rounded-md px-3 py-1 text-xs font-medium transition ${
                theme === "dark"
                  ? "bg-white text-[#0F172A] shadow-xs"
                  : "text-[#475569] hover:text-[#0F172A]"
              }`}
            >
              Midnight Slate
            </button>
          </div>
        </header>

        {/* Terminal Snippet */}
        <section className="overflow-hidden rounded-xl border border-[#1E293B] bg-[#0B1120] p-4 text-white">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <code
              data-testid="embed-snippet"
              className="overflow-x-auto whitespace-nowrap font-mono text-xs text-[#E2E8F0]"
            >
              {embedCode}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#2563EB]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy Snippet
                </>
              )}
            </button>
          </div>
        </section>

        {/* Host Website Preview */}
        <section className="sl-card overflow-hidden rounded-xl">
          <div className="flex items-center gap-2 border-b border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2.5 font-mono text-xs text-[#475569]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#CBD5E1]" />
            <span className="ml-2">
              client-portal.example.com/book-consultation
            </span>
          </div>

          <div className="grid grid-cols-1 items-start gap-6 p-5 sm:p-8 lg:grid-cols-12">
            <article className="space-y-3 lg:col-span-6">
              <span className="inline-block rounded-md bg-[#EFF6FF] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#1D4ED8]">
                WordPress / Host Site Frame
              </span>
              <h2 className="text-xl font-bold tracking-[-0.02em] text-[#0F172A]">
                Schedule an Engineering Consultation
              </h2>
              <p className="text-sm leading-relaxed text-[#475569]">
                This host page mounts{" "}
                <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-xs text-[#0F172A]">
                  /widget
                </code>{" "}
                inside an isolated iframe via{" "}
                <code className="rounded bg-[#F1F5F9] px-1.5 py-0.5 font-mono text-xs text-[#0F172A]">
                  widget.js
                </code>
                . All 4 booking steps and concurrency locks run against the live
                API.
              </p>
            </article>

            <div className="flex justify-center lg:col-span-6">
              <iframe
                title="SlotLatch Embedded Widget Preview"
                src={`/widget?tenant=demo&theme=${theme}`}
                className="h-[520px] w-full max-w-md rounded-xl border border-[#E2E8F0]"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
