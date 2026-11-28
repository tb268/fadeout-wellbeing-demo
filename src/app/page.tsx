"use client";

import React, { useEffect, useMemo, useState } from "react";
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
    <div className="min-h-screen w-full overflow-x-hidden p-3 sm:p-4 md:flex md:h-screen md:items-center md:justify-center md:overflow-hidden">
      {/* 16:9 Single-Viewport 2-Pane Container */}
      <main className="mx-auto grid w-full max-w-[1260px] grid-cols-1 gap-4 md:h-full md:max-h-[760px] md:grid-cols-[minmax(280px,330px)_minmax(0,1fr)] md:items-stretch">
        {/* Left Pane: Smartphone Mockup */}
        <div className="min-w-0 min-h-0 flex items-center justify-center">
          <PhoneFrame
            elapsedMinutes={elapsedMinutes}
            degradation={degradation}
          />
        </div>

        {/* Right Pane: Demo Parameter Control Panel */}
        <div className="min-w-0 min-h-0 flex flex-col">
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
            onResetDemo={handleResetDemo}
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
