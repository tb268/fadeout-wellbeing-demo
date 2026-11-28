import { DailyPlan, DegradationState } from "./types";

/**
 * 基準時刻（22:00）＋使用経過分数からスマホのステータスバー用 "HH:MM" を作る
 */
export function formatPhoneClock(elapsedMinutes: number, baseHour = 22): string {
  const total = baseHour * 60 + Math.round(elapsedMinutes);
  const normalized = ((total % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * 使用経過分数（elapsedMinutes）と Gemini の計画から現在の白黒強度を算出する
 */
export function computeDegradation(
  plan: DailyPlan,
  elapsedMinutes: number
): DegradationState {
  const triggerAfterMinutes = Math.max(0, Math.round(plan.trigger_after_minutes));
  const duration = Math.max(1, Math.round(plan.fade_duration_minutes));
  const endAfterMinutes = triggerAfterMinutes + duration;

  if (elapsedMinutes <= triggerAfterMinutes) {
    return {
      grayscale: 0,
      progress: 0,
      status: "normal",
      triggerAfterMinutes,
      endAfterMinutes,
    };
  }

  if (elapsedMinutes >= endAfterMinutes) {
    return {
      grayscale: Math.max(0, Math.min(100, Math.round(plan.max_grayscale))),
      progress: 1,
      status: "max",
      triggerAfterMinutes,
      endAfterMinutes,
    };
  }

  const progress = (elapsedMinutes - triggerAfterMinutes) / duration;
  return {
    grayscale: Math.max(
      0,
      Math.min(100, Math.round(plan.max_grayscale * progress))
    ),
    progress,
    status: "fading",
    triggerAfterMinutes,
    endAfterMinutes,
  };
}
