"use client";

import React from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { DegradationState } from "@/lib/types";
import { formatPhoneClock } from "@/lib/fadeEngine";
import MockSnsApp from "./MockSnsApp";

interface PhoneFrameProps {
  elapsedMinutes: number;
  degradation: DegradationState;
}

export default function PhoneFrame({
  elapsedMinutes,
  degradation,
}: PhoneFrameProps) {
  const clockText = formatPhoneClock(elapsedMinutes);

  const statusMeta =
    degradation.status === "normal"
      ? { label: "通常表示", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
      : degradation.status === "fading"
      ? { label: "フェードアウト中", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" }
      : { label: "最大退屈化", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" };

  return (
    <div className="flex h-full w-full flex-col items-center justify-center min-h-0">
      {/* Smartphone Hardware Shell */}
      <div className="relative mx-auto flex min-h-0 w-full max-w-[320px] flex-1 max-h-[650px] flex-col rounded-[2.7rem] border-[5px] border-slate-700/90 bg-slate-950 p-2 shadow-[0_20px_60px_-15px_rgba(0,0,0,0.85)] ring-1 ring-white/10">
        {/* Side Hardware Buttons */}
        <div className="absolute -left-[8px] top-24 h-9 w-[3px] rounded-l bg-slate-600" />
        <div className="absolute -left-[8px] top-36 h-12 w-[3px] rounded-l bg-slate-600" />
        <div className="absolute -right-[8px] top-32 h-14 w-[3px] rounded-r bg-slate-600" />

        {/* Screen Viewport with Dynamic Grayscale Filter */}
        <div
          className="relative flex min-h-0 flex-1 w-full flex-col overflow-hidden rounded-[2.15rem] bg-white"
          style={{
            filter: `grayscale(${degradation.grayscale}%)`,
            transition: "filter 220ms ease-out",
          }}
        >
          {/* iOS-style Status Bar + Dynamic Island */}
          <div className="relative z-10 flex shrink-0 items-center justify-between bg-white px-5 pb-1 pt-2 text-[11px] font-bold text-slate-900">
            <span className="tabular-nums tracking-tight">{clockText}</span>

            {/* Dynamic Island */}
            <div className="absolute left-1/2 top-1.5 h-4 w-20 -translate-x-1/2 rounded-full bg-slate-950" />

            <div className="flex items-center gap-1 text-slate-800">
              <Signal className="h-3 w-3" />
              <Wifi className="h-3 w-3" />
              <BatteryFull className="h-3.5 w-3.5" />
            </div>
          </div>

          {/* App Content */}
          <div className="min-h-0 flex-1 overflow-hidden">
            <MockSnsApp grayscale={degradation.grayscale} />
          </div>

          {/* Home Indicator */}
          <div className="flex shrink-0 justify-center bg-white pb-1.5 pt-1">
            <div className="h-1 w-24 rounded-full bg-slate-900/80" />
          </div>
        </div>
      </div>

      {/* Compact Live Telemetry Strip Below Phone */}
      <div className="mt-2.5 flex w-full max-w-[320px] shrink-0 items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/85 px-3 py-1.5 text-[11px] backdrop-blur">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 font-semibold ${statusMeta.cls}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {statusMeta.label}
        </span>

        <div className="flex items-center gap-2.5 font-mono text-slate-300">
          <span>使用 {elapsedMinutes}分</span>
          <span>白黒 {degradation.grayscale}%</span>
        </div>
      </div>
    </div>
  );
}
