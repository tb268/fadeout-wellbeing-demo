"use client";

import React from "react";
import { BatteryFull, Signal, Wifi } from "lucide-react";
import { DegradationState } from "@/lib/types";
import { formatClockTime } from "@/lib/fadeEngine";
import MockSnsApp from "./MockSnsApp";

interface PhoneFrameProps {
  currentMinutes: number;
  degradation: DegradationState;
}

export default function PhoneFrame({
  currentMinutes,
  degradation,
}: PhoneFrameProps) {
  const clockText = formatClockTime(currentMinutes);

  const statusMeta =
    degradation.status === "normal"
      ? { label: "通常表示", cls: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" }
      : degradation.status === "fading"
      ? { label: "フェードアウト進行中", cls: "bg-amber-500/15 text-amber-300 border-amber-500/30" }
      : { label: "最大退屈化モード", cls: "bg-rose-500/15 text-rose-300 border-rose-500/30" };

  return (
    <div className="flex w-full flex-col items-center">
      {/* Smartphone Hardware Shell */}
      <div className="relative mx-auto w-full max-w-[335px] xl:max-w-[355px] rounded-[3rem] border-[6px] border-slate-700/90 bg-slate-950 p-2.5 shadow-[0_25px_70px_-15px_rgba(0,0,0,0.85)] ring-1 ring-white/10">
        {/* Side Hardware Buttons */}
        <div className="absolute -left-[9px] top-28 h-10 w-[3px] rounded-l bg-slate-600" />
        <div className="absolute -left-[9px] top-42 h-14 w-[3px] rounded-l bg-slate-600" />
        <div className="absolute -right-[9px] top-36 h-16 w-[3px] rounded-r bg-slate-600" />

        {/* Screen Viewport with Dynamic Grayscale Filter */}
        <div
          className="relative flex h-[640px] w-full flex-col overflow-hidden rounded-[2.3rem] bg-white"
          style={{
            filter: `grayscale(${degradation.grayscale}%)`,
            transition: "filter 220ms ease-out",
          }}
        >
          {/* iOS-style Status Bar + Dynamic Island */}
          <div className="relative z-10 flex items-center justify-between bg-white px-6 pb-1.5 pt-2.5 text-[12px] font-bold text-slate-900">
            <span className="tabular-nums tracking-tight">{clockText}</span>

            {/* Dynamic Island */}
            <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-slate-950" />

            <div className="flex items-center gap-1.5 text-slate-800">
              <Signal className="h-3.5 w-3.5" />
              <Wifi className="h-3.5 w-3.5" />
              <BatteryFull className="h-4 w-4" />
            </div>
          </div>

          {/* App Content */}
          <div className="flex-1 overflow-hidden">
            <MockSnsApp
              delayMs={degradation.delayMs}
              grayscale={degradation.grayscale}
            />
          </div>

          {/* Home Indicator */}
          <div className="flex justify-center bg-white pb-2 pt-1">
            <div className="h-1 w-28 rounded-full bg-slate-900/80" />
          </div>
        </div>
      </div>

      {/* Live Local Telemetry Strip Below Phone */}
      <div className="mt-4 flex w-full max-w-[335px] xl:max-w-[355px] flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-3.5 py-2.5 text-xs backdrop-blur">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${statusMeta.cls}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          {statusMeta.label}
        </span>

        <div className="flex items-center gap-3 font-mono text-slate-300">
          <span>白黒 {degradation.grayscale}%</span>
          <span>遅延 {degradation.delayMs}ms</span>
        </div>
      </div>
    </div>
  );
}
