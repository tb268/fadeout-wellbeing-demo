"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Cpu,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Sliders,
  Sparkles,
  Sunrise,
  X,
} from "lucide-react";
import { DailyPlan, DegradationState, UserContext } from "@/lib/types";
import { DEMO_PRESETS } from "@/lib/presets";
import {
  formatClockTime,
  formatSimulatorTime,
  parseTimeToMinutes,
} from "@/lib/fadeEngine";

interface ControlPanelProps {
  apiKey: string;
  onApiKeyChange: (key: string) => void;
  context: UserContext;
  onContextChange: (next: UserContext) => void;
  onSelectPreset: (presetId: string) => void;
  plan: DailyPlan | null;
  onPlanChange: (next: DailyPlan) => void;
  degradation: DegradationState;
  currentMinutes: number;
  onCurrentMinutesChange: (mins: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onResetTime: () => void;
  onGeneratePlan: () => void;
  isGenerating: boolean;
  apiCallCount: number;
  planModel?: string;
  errorMessage: string | null;
}

const SLIDER_MIN = 19 * 60; // 19:00
const SLIDER_MAX = 25 * 60 + 30; // 翌 01:30

export default function ControlPanel({
  apiKey,
  onApiKeyChange,
  context,
  onContextChange,
  onSelectPreset,
  plan,
  onPlanChange,
  degradation,
  currentMinutes,
  onCurrentMinutesChange,
  isPlaying,
  onTogglePlay,
  onResetTime,
  onGeneratePlan,
  isGenerating,
  apiCallCount,
  planModel,
  errorMessage,
}: ControlPanelProps) {
  const [showKey, setShowKey] = useState(false);
  const [showCustomInputs, setShowCustomInputs] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const triggerMinutes = plan ? parseTimeToMinutes(plan.trigger_time) : 22 * 60;
  const endMinutes = plan
    ? triggerMinutes + plan.fade_duration_minutes
    : 23 * 60;

  const toPercent = (mins: number) =>
    Math.max(
      0,
      Math.min(100, ((mins - SLIDER_MIN) / (SLIDER_MAX - SLIDER_MIN)) * 100)
    );

  const fadeLeftPct = toPercent(triggerMinutes);
  const fadeRightPct = toPercent(endMinutes);

  const activePresetId = DEMO_PRESETS.find(
    (p) =>
      p.context.todaySchedule === context.todaySchedule &&
      p.context.tomorrowSchedule === context.tomorrowSchedule &&
      p.context.lastNightSleep === context.lastNightSleep
  )?.id;

  return (
    <div className="space-y-4">
      {/* Top Bar: Gemini API Key (Plain text, never cached) & Call Counter */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-bold text-slate-200">
            <KeyRound className="h-4 w-4 text-amber-400" />
            <span>Gemini APIキー（メモリ内のみ・保存しません）</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-bold text-emerald-300">
              <Cpu className="h-3.5 w-3.5" />
              本日API呼び出し: {apiCallCount}回
            </span>
            {planModel && (
              <span className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-2 py-0.5 text-[11px] font-semibold text-indigo-300">
                {planModel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            type="text"
            name="gemini_api_token_nocache"
            value={apiKey}
            onChange={(e) => onApiKeyChange(e.target.value)}
            placeholder="AIzaSy...（Google AI Studio の APIキーを貼り付け）"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            data-lpignore="true"
            data-1p-ignore="true"
            className={`min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-white placeholder:text-slate-500 focus:border-indigo-400 focus:outline-none ${
              showKey ? "" : "masked-input"
            }`}
          />
          <button
            type="button"
            onClick={() => setShowKey((s) => !s)}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700 cursor-pointer"
            title={showKey ? "伏せ字にする" : "表示する"}
          >
            {showKey ? (
              <EyeOff className="h-4 w-4" />
            ) : (
              <Eye className="h-4 w-4" />
            )}
          </button>
          {apiKey && (
            <button
              type="button"
              onClick={() => onApiKeyChange("")}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-800 text-slate-400 hover:text-rose-300 cursor-pointer"
              title="クリア"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* STEP 1: Morning Gemini Batch */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 shadow-lg backdrop-blur">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sunrise className="h-5 w-5 text-amber-400" />
            <h2 className="text-sm font-bold text-white">
              STEP 1. 朝のAI計画生成（Gemini API 1回実行）
            </h2>
          </div>

          <button
            type="button"
            onClick={() => setShowCustomInputs((v) => !v)}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <span>予定を編集</span>
            {showCustomInputs ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>

        {/* 3 Scenario Cards */}
        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {DEMO_PRESETS.map((preset) => {
            const selected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onSelectPreset(preset.id)}
                className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                  selected
                    ? "border-indigo-400 bg-indigo-500/15 ring-1 ring-indigo-400/40"
                    : "border-slate-800 bg-slate-950/60 hover:border-slate-600"
                }`}
              >
                <div className="text-xs font-bold text-white">
                  {preset.label}
                </div>
                <div className="mt-1 truncate text-[11px] text-slate-400">
                  明日: {preset.context.tomorrowSchedule}
                </div>
                <span className="mt-2 inline-block rounded-md bg-indigo-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-300">
                  {preset.badge}
                </span>
              </button>
            );
          })}
        </div>

        {/* Optional Custom Context Inputs */}
        {showCustomInputs && (
          <div className="mt-3 grid grid-cols-1 gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 sm:grid-cols-2">
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-400">
                本日の予定
              </span>
              <input
                type="text"
                value={context.todaySchedule}
                onChange={(e) =>
                  onContextChange({ ...context, todaySchedule: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-400">
                明日の予定
              </span>
              <input
                type="text"
                value={context.tomorrowSchedule}
                onChange={(e) =>
                  onContextChange({
                    ...context,
                    tomorrowSchedule: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-400">
                昨晩の睡眠
              </span>
              <input
                type="text"
                value={context.lastNightSleep}
                onChange={(e) =>
                  onContextChange({
                    ...context,
                    lastNightSleep: e.target.value,
                  })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              />
            </label>
            <label className="block">
              <span className="text-[11px] font-semibold text-slate-400">
                目標
              </span>
              <input
                type="text"
                value={context.goal}
                onChange={(e) =>
                  onContextChange({ ...context, goal: e.target.value })
                }
                className="mt-1 w-full rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs text-white focus:border-indigo-400 focus:outline-none"
              />
            </label>
          </div>
        )}

        {/* Primary Generate Button */}
        <div className="mt-3.5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onGeneratePlan}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 px-4 py-2.5 text-xs font-bold text-white shadow-md hover:opacity-95 disabled:opacity-60 transition cursor-pointer"
          >
            {isGenerating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            <span>
              {isGenerating
                ? "Gemini APIで計画を作成中..."
                : "朝の計画を生成（Gemini API）"}
            </span>
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mt-3 flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* AI Plan Summary Card */}
        {plan ? (
          <div className="mt-4 rounded-xl border border-indigo-500/30 bg-indigo-950/35 p-3.5">
            <div className="text-[11px] font-bold text-indigo-300">
              Geminiが作成した本日の退屈化計画
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-200">
              {plan.reasoning}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
              <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">開始時刻</div>
                <div className="font-mono text-sm font-bold text-white">
                  {plan.trigger_time}
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">フェード時間</div>
                <div className="font-mono text-sm font-bold text-white">
                  {plan.fade_duration_minutes}分
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">最大白黒</div>
                <div className="font-mono text-sm font-bold text-amber-300">
                  {plan.max_grayscale}%
                </div>
              </div>
              <div className="rounded-lg bg-slate-950/70 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-400">最大遅延</div>
                <div className="font-mono text-sm font-bold text-rose-300">
                  {plan.max_delay_ms}ms
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-700 bg-slate-950/40 p-3.5 text-center text-xs text-slate-400">
            上にGemini APIキーを貼り付けて「朝の計画を生成」を押すと、ここに本日の計画が表示されます。
          </div>
        )}
      </section>

      {/* STEP 2: Time Simulator */}
      <section className="rounded-2xl border border-slate-800 bg-slate-900/85 p-5 shadow-lg backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-indigo-400" />
            <h2 className="text-sm font-bold text-white">
              STEP 2. 夜の時間シミュレーター
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onTogglePlay}
              disabled={!plan}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-bold transition cursor-pointer disabled:opacity-40 ${
                isPlaying
                  ? "bg-amber-500 text-slate-950 hover:bg-amber-400"
                  : "bg-indigo-500 text-white hover:bg-indigo-400"
              }`}
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  一時停止
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  自動で早送り
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onResetTime}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-300 hover:bg-slate-700 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              21:00へ
            </button>
          </div>
        </div>

        {/* Big Live Readout */}
        <div className="mt-4 grid grid-cols-3 gap-3 rounded-xl border border-slate-800/80 bg-slate-950/70 p-3.5">
          <div>
            <div className="text-[11px] text-slate-400">現在時刻</div>
            <div className="mt-0.5 text-2xl font-black tabular-nums text-white">
              {formatSimulatorTime(currentMinutes)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">画面の白黒化</div>
            <div className="mt-0.5 text-2xl font-black tabular-nums text-amber-300">
              {degradation.grayscale}
              <span className="text-sm font-semibold text-slate-400">%</span>
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-400">タップ遅延</div>
            <div className="mt-0.5 text-2xl font-black tabular-nums text-rose-300">
              {degradation.delayMs}
              <span className="text-sm font-semibold text-slate-400">ms</span>
            </div>
          </div>
        </div>

        {/* Timeline Slider */}
        <div className="mt-4">
          <div className="relative mb-2 h-3 w-full overflow-hidden rounded-full bg-slate-800">
            {plan && (
              <>
                <div
                  className="absolute top-0 h-full bg-gradient-to-r from-amber-400/80 to-rose-500/80"
                  style={{
                    left: `${fadeLeftPct}%`,
                    width: `${Math.max(2, fadeRightPct - fadeLeftPct)}%`,
                  }}
                />
                <div
                  className="absolute top-0 h-full bg-rose-500/50"
                  style={{
                    left: `${fadeRightPct}%`,
                    width: `${Math.max(0, 100 - fadeRightPct)}%`,
                  }}
                />
              </>
            )}
          </div>

          <input
            type="range"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={1}
            value={currentMinutes}
            onChange={(e) => onCurrentMinutesChange(Number(e.target.value))}
            className="w-full accent-indigo-500 cursor-pointer"
          />

          <div className="mt-1 flex justify-between text-[11px] font-mono text-slate-400">
            <span>19:00</span>
            <span className="text-amber-300">
              {plan
                ? `退屈化 ${plan.trigger_time} → ${formatSimulatorTime(endMinutes)}`
                : "計画未生成"}
            </span>
            <span>翌 01:30</span>
          </div>
        </div>
      </section>

      {/* Collapsible Advanced / JSON Drawer */}
      {plan && (
        <div className="rounded-2xl border border-slate-800/80 bg-slate-900/60">
          <button
            type="button"
            onClick={() => setShowAdvanced((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-3 text-xs font-semibold text-slate-400 hover:text-slate-200 transition cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Sliders className="h-4 w-4 text-emerald-400" />
              詳細調整・Gemini出力JSONを見る
            </span>
            {showAdvanced ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </button>

          {showAdvanced && (
            <div className="space-y-4 border-t border-slate-800 p-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">開始時刻</span>
                    <span className="font-mono font-bold text-white">
                      {plan.trigger_time}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={19 * 60 + 30}
                    max={24 * 60}
                    step={15}
                    value={Math.min(
                      24 * 60,
                      Math.max(19 * 60 + 30, triggerMinutes)
                    )}
                    onChange={(e) =>
                      onPlanChange({
                        ...plan,
                        trigger_time: formatClockTime(Number(e.target.value)),
                      })
                    }
                    className="mt-1 w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">フェード時間</span>
                    <span className="font-mono font-bold text-white">
                      {plan.fade_duration_minutes}分
                    </span>
                  </div>
                  <input
                    type="range"
                    min={15}
                    max={150}
                    step={5}
                    value={plan.fade_duration_minutes}
                    onChange={(e) =>
                      onPlanChange({
                        ...plan,
                        fade_duration_minutes: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">最大白黒化</span>
                    <span className="font-mono font-bold text-white">
                      {plan.max_grayscale}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={plan.max_grayscale}
                    onChange={(e) =>
                      onPlanChange({
                        ...plan,
                        max_grayscale: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-emerald-400 cursor-pointer"
                  />
                </div>

                <div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-300">最大UI遅延</span>
                    <span className="font-mono font-bold text-white">
                      {plan.max_delay_ms}ms
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={3000}
                    step={100}
                    value={plan.max_delay_ms}
                    onChange={(e) =>
                      onPlanChange({
                        ...plan,
                        max_delay_ms: Number(e.target.value),
                      })
                    }
                    className="mt-1 w-full accent-emerald-400 cursor-pointer"
                  />
                </div>
              </div>

              <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="mb-1.5 flex items-center gap-1.5 text-[11px] font-semibold text-slate-300">
                  <Code2 className="h-3.5 w-3.5 text-indigo-400" />
                  Gemini API 出力JSON
                </div>
                <pre className="max-w-full whitespace-pre-wrap break-all font-mono text-[11px] leading-relaxed text-emerald-300/90">
                  {JSON.stringify(plan, null, 2)}
                </pre>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
