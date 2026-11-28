"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

export type LatchVaultMode = "available" | "locked" | "conflict";

interface LatchVault3DProps {
  mode: LatchVaultMode;
  slotLabel?: string;
}

function getBadgeText(mode: LatchVaultMode, slotLabel?: string): string {
  if (mode === "conflict") return `409 CONTENTION · ${slotLabel ?? ""}`.trim();
  if (mode === "locked") return `LATCH ENGAGED · ${slotLabel ?? ""}`.trim();
  return `AVAILABLE · ${slotLabel ?? "READY"}`.trim();
}

export function LatchVault3D({ mode, slotLabel }: LatchVault3DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const modeRef = useRef(mode);
  const [webglFailed, setWebglFailed] = useState(false);

  modeRef.current = mode;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    const gl =
      canvas.getContext("webgl2", { antialias: true, alpha: true }) ||
      canvas.getContext("webgl", { antialias: true, alpha: true });
    if (!gl) {
      setWebglFailed(true);
      return;
    }

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
    camera.position.z = 4.2;

    const group = new THREE.Group();
    scene.add(group);

    // Outer Torus Ring
    const outerGeo = new THREE.TorusGeometry(1.35, 0.035, 12, 72);
    const outerMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.75,
    });
    const outerRing = new THREE.Mesh(outerGeo, outerMat);
    group.add(outerRing);

    // Inner Torus Ring
    const innerGeo = new THREE.TorusGeometry(0.98, 0.03, 12, 64);
    const innerMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      transparent: true,
      opacity: 0.85,
    });
    const innerRing = new THREE.Mesh(innerGeo, innerMat);
    group.add(innerRing);

    // Central Faceted Core
    const coreGeo = new THREE.IcosahedronGeometry(0.55, 0);
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0x06b6d4,
      wireframe: true,
      transparent: true,
      opacity: 0.9,
    });
    const core = new THREE.Mesh(coreGeo, coreMat);
    group.add(core);

    const updateSize = () => {
      const w = container.clientWidth || 320;
      const h = container.clientHeight || 240;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    updateSize();

    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(container);

    let rafId = 0;
    const renderFrame = () => {
      const m = modeRef.current;

      if (m === "conflict") {
        outerMat.color.setHex(0xf43f5e); // Rose 409 flash
        innerMat.color.setHex(0x10b981);
        coreMat.color.setHex(0x10b981);
      } else if (m === "locked") {
        outerMat.color.setHex(0x10b981);
        innerMat.color.setHex(0x10b981);
        coreMat.color.setHex(0x10b981);
      } else {
        outerMat.color.setHex(0x06b6d4);
        innerMat.color.setHex(0x06b6d4);
        coreMat.color.setHex(0x06b6d4);
      }

      if (!prefersReducedMotion) {
        if (m === "locked") {
          // Snap-align rings toward 0deg
          outerRing.rotation.x += (0 - outerRing.rotation.x) * 0.1;
          outerRing.rotation.y += (0 - outerRing.rotation.y) * 0.1;
          innerRing.rotation.x += (0 - innerRing.rotation.x) * 0.1;
          innerRing.rotation.y += (0 - innerRing.rotation.y) * 0.1;
          core.rotation.y += 0.008;
        } else {
          outerRing.rotation.x += 0.008;
          outerRing.rotation.y += 0.011;
          innerRing.rotation.x -= 0.01;
          innerRing.rotation.y += 0.009;
          core.rotation.y += 0.015;
        }
      }

      renderer.render(scene, camera);
      if (!prefersReducedMotion) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    renderFrame();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      outerGeo.dispose();
      outerMat.dispose();
      innerGeo.dispose();
      innerMat.dispose();
      coreGeo.dispose();
      coreMat.dispose();
      renderer.dispose();
    };
  }, []);

  const borderClass =
    mode === "conflict"
      ? "border-rose-500/50"
      : mode === "locked"
        ? "border-emerald-500/50"
        : "border-cyan-500/30";

  const dotClass =
    mode === "conflict"
      ? "bg-rose-500"
      : mode === "locked"
        ? "bg-emerald-500"
        : "bg-cyan-400";

  return (
    <div
      ref={containerRef}
      data-testid="latch-vault-3d"
      className={`relative flex h-[240px] w-full items-center justify-center overflow-hidden rounded-2xl border bg-slate-950/80 ${borderClass}`}
    >
      <div className="pointer-events-none absolute left-3.5 top-3.5 z-10 inline-flex items-center gap-2 rounded-full border border-white/10 bg-slate-900/90 px-3 py-1 font-mono text-[11px] font-medium text-slate-200">
        <span className={`h-2 w-2 rounded-full ${dotClass}`} />
        <span>{getBadgeText(mode, slotLabel)}</span>
      </div>

      {webglFailed ? (
        <div
          data-testid="latch-vault-fallback"
          className="relative flex h-36 w-36 items-center justify-center [perspective:600px]"
        >
          <div
            className={`absolute inset-0 rounded-full border-2 ${
              mode === "conflict"
                ? "border-rose-500/70"
                : mode === "locked"
                  ? "border-emerald-500/70"
                  : "border-cyan-400/60"
            } ${mode === "locked" ? "" : "animate-sl-cw"}`}
          />
          <div
            className={`absolute inset-4 rounded-full border-2 ${
              mode === "locked" || mode === "conflict"
                ? "border-emerald-400/70"
                : "border-cyan-300/50"
            } ${mode === "locked" ? "" : "animate-sl-ccw"}`}
          />
          <div
            className={`h-10 w-10 rotate-45 rounded-lg border ${
              mode === "locked" || mode === "conflict"
                ? "border-emerald-400 bg-emerald-500/20"
                : "border-cyan-400 bg-cyan-500/20"
            }`}
          />
        </div>
      ) : (
        <canvas
          ref={canvasRef}
          aria-label="3D Concurrency Latch Vault"
          className="h-full w-full"
        />
      )}
    </div>
  );
}
