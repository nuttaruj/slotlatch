"use client";

import { useState } from "react";
import { Check, Copy, Moon, Sun } from "lucide-react";
import { TopNav } from "@/components/TopNav";

export default function EmbedPage() {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [copied, setCopied] = useState(false);

  const embedCode = `<script src="https://slotlatch.vercel.app/widget.js" data-tenant="demo" data-theme="${theme}" async></script>`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(embedCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="bg-chrono-grid min-h-screen">
      <TopNav />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              1-Line Embeddable Widget
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Drop one script tag into WordPress, Webflow, or any static HTML
              site — isolated iframe, zero CSS leakage
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTheme("dark")}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                theme === "dark"
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                  : "border-white/10 bg-slate-900/60 text-slate-400"
              }`}
            >
              <Moon className="h-3.5 w-3.5" /> Dark Carbon
            </button>
            <button
              type="button"
              onClick={() => setTheme("light")}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium ${
                theme === "light"
                  ? "border-cyan-400/50 bg-cyan-500/20 text-cyan-200"
                  : "border-white/10 bg-slate-900/60 text-slate-400"
              }`}
            >
              <Sun className="h-3.5 w-3.5" /> Light Daylight
            </button>
          </div>
        </header>

        {/* 1-Line Embed Code Bar */}
        <section className="rounded-2xl border border-white/10 bg-slate-900/75 p-4 backdrop-blur-xl">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <code
              data-testid="embed-snippet"
              className="overflow-x-auto whitespace-nowrap rounded-xl border border-white/10 bg-slate-950 px-3 py-2.5 font-mono text-xs text-cyan-300"
            >
              {embedCode}
            </code>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-cyan-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-cyan-400"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" /> Copied!
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" /> Copy 1-Line Embed
                </>
              )}
            </button>
          </div>
        </section>

        {/* WordPress / Blog Mock Frame */}
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-900 shadow-2xl">
          <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-100 px-4 py-2.5 font-mono text-xs text-slate-500">
            <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
            <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
            <span className="ml-2">wordpress-demo.example.com/consulting</span>
          </div>

          <div className="grid grid-cols-1 gap-6 p-5 sm:p-8 lg:grid-cols-12">
            <article className="space-y-3 lg:col-span-6">
              <span className="inline-block rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                WordPress Article Block
              </span>
              <h2 className="text-xl font-bold text-slate-900">
                Book a 30-Minute Architecture Review
              </h2>
              <p className="text-sm leading-relaxed text-slate-600">
                This simulated WordPress post embeds the live{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
                  /widget
                </code>{" "}
                iframe via{" "}
                <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-xs">
                  widget.js
                </code>
                . All slot locks are enforced server-side in real time.
              </p>
            </article>

            <div className="lg:col-span-6">
              <iframe
                title="SlotLatch Embedded Widget Preview"
                src={`/widget?tenant=demo&theme=${theme}`}
                className="h-[360px] w-full rounded-2xl border border-slate-200"
              />
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
