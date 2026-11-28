"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Moon, Sparkles, Trash2 } from "lucide-react";
import PhoneFrame from "@/components/PhoneFrame";
import ControlPanel from "@/components/ControlPanel";
import { computeDegradation } from "@/lib/fadeEngine";
import { DEMO_PRESETS } from "@/lib/presets";
import {
  DailyPlan,
  DegradationState,
  PlanApiResponse,
  UserContext,
} from "@/lib/types";

const STORAGE_KEY = "daily_fade_plan_v1";
const OLD_API_KEY_STORAGE = "fadeout_gemini_api_key_v1";

const NORMAL_DEGRADATION: DegradationState = {
  grayscale: 0,
  progress: 0,
  status: "normal",
  triggerAfterMinutes: 10,
  endAfterMinutes: 30,
};

export default function HomePage() {
  const defaultPreset = DEMO_PRESETS[0];

  // API key is kept strictly in React memory (never persisted to storage/cache)
  const [apiKey, setApiKey] = useState<string>("");
  const [context, setContext] = useState<UserContext>(defaultPreset.context);
  const [plan, setPlan] = useState<DailyPlan | null>(null);
  const [elapsedMinutes, setElapsedMinutes] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [apiCallCount, setApiCallCount] = useState<number>(0);
  const [planModel, setPlanModel] = useState<string | undefined>(undefined);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Clean up any previously cached API key or old storage on mount
  useEffect(() => {
    try {
      window.localStorage.removeItem(OLD_API_KEY_STORAGE);
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Fast-forward usage duration simulator playback (0 -> 90 min)
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsedMinutes((prev) => {
        if (prev >= 90) {
          setIsPlaying(false);
          return 90;
        }
        return prev + 1;
      });
    }, 150);
    return () => window.clearInterval(timer);
  }, [isPlaying]);

  const degradation = useMemo(
    () => (plan ? computeDegradation(plan, elapsedMinutes) : NORMAL_DEGRADATION),
    [plan, elapsedMinutes]
  );

  const handleSelectPreset = (presetId: string) => {
    const found = DEMO_PRESETS.find((p) => p.id === presetId);
    if (!found) return;
    setContext(found.context);
    setErrorMessage(null);
  };

  const handleGeneratePlan = async () => {
    setIsGenerating(true);
    setErrorMessage(null);
    try {
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...context, apiKey: apiKey.trim() || undefined }),
      });
      const data = (await res.json()) as PlanApiResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error ?? `HTTP ${res.status}`);
      }
      setPlan(data.plan);
      setPlanModel(data.model);
      setApiCallCount((c) => c + 1);
      setElapsedMinutes(0);
      setIsPlaying(false);
    } catch (err) {
      setErrorMessage(
        err instanceof Error
          ? err.message
          : "Gemini APIの呼び出し中にエラーが発生しました。"
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleResetDemo = () => {
    setContext(defaultPreset.context);
    setPlan(null);
    setElapsedMinutes(0);
    setApiCallCount(0);
    setPlanModel(undefined);
    setIsPlaying(false);
    setErrorMessage(null);
  };

  return (
    <div className="min-h-screen w-full overflow-x-hidden px-3 py-4 sm:px-5 lg:px-8">
      {/* Top Header */}
      <header className="mx-auto mb-5 flex max-w-6xl flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-indigo-500/25">
            <Moon className="h-5 w-5 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-white">
                FadeOut
              </h1>
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/20 px-2.5 py-0.5 text-[11px] font-bold text-indigo-300">
                <Sparkles className="h-3 w-3" />
                Hackathon Demo
              </span>
            </div>
            <p className="text-xs text-slate-400">
              朝1回のGemini APIバッチ処理 × SNS使用時間に応じた「気づかれない白黒化」デモ
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetDemo}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800 transition cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5 text-slate-400" />
          デモをリセット
        </button>
      </header>

      {/* Main 2-Pane Layout: Left = Smartphone, Right = Demo Parameter Panel */}
      <main className="mx-auto grid max-w-6xl grid-cols-1 items-start gap-6 md:grid-cols-[minmax(300px,355px)_minmax(0,1fr)]">
        {/* Left Pane: Smartphone Mockup */}
        <div className="min-w-0 md:sticky md:top-5">
          <PhoneFrame
            elapsedMinutes={elapsedMinutes}
            degradation={degradation}
          />
        </div>

        {/* Right Pane: Demo Parameter Control Panel */}
        <div className="min-w-0">
          <ControlPanel
            apiKey={apiKey}
            onApiKeyChange={setApiKey}
            context={context}
            onContextChange={setContext}
            onSelectPreset={handleSelectPreset}
            plan={plan}
            onPlanChange={setPlan}
            degradation={degradation}
            elapsedMinutes={elapsedMinutes}
            onElapsedMinutesChange={(m) => {
              setIsPlaying(false);
              setElapsedMinutes(m);
            }}
            isPlaying={isPlaying}
            onTogglePlay={() => {
              if (!isPlaying && elapsedMinutes >= 90) {
                setElapsedMinutes(0);
              }
              setIsPlaying((p) => !p);
            }}
            onResetTime={() => {
              setIsPlaying(false);
              setElapsedMinutes(0);
            }}
            onGeneratePlan={handleGeneratePlan}
            isGenerating={isGenerating}
            apiCallCount={apiCallCount}
            planModel={planModel}
            errorMessage={errorMessage}
          />
        </div>
      </main>
    </div>
  );
}
