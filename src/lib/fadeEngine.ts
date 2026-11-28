import { DailyPlan, DegradationState } from "./types";

/**
 * "HH:MM" を夜間の連続分数に変換する。
 * 00:00〜05:59 は深夜（翌日扱い: 24:00〜29:59）として扱うことで、
 * 日付をまたぐフェードアウト計算をシンプルかつ正確に行う。
 */
export function parseTimeToMinutes(hhmm: string): number {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return 22 * 60;
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return 22 * 60;
  hours = Math.max(0, Math.min(29, hours));
  const clampedMins = Math.max(0, Math.min(59, minutes));
  if (hours < 6) {
    hours += 24;
  }
  return hours * 60 + clampedMins;
}

/**
 * 分数をスマホのステータスバー表示用 "HH:MM"（00:00〜23:59）に変換する
 */
export function formatClockTime(totalMinutes: number): string {
  const normalized = ((Math.round(totalMinutes) % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

/**
 * シミュレーター表示用（24時以降は "翌 00:30" のように表記）
 */
export function formatSimulatorTime(totalMinutes: number): string {
  const rounded = Math.round(totalMinutes);
  if (rounded >= 1440) {
    return `翌 ${formatClockTime(rounded)}`;
  }
  return formatClockTime(rounded);
}

/**
 * ローカル退屈化エンジン（通信ゼロの純粋関数）
 * 朝に保存した DailyPlan と現在時刻のみから現在の白黒強度とUI遅延を算出する。
 */
export function computeDegradation(
  plan: DailyPlan,
  currentMinutes: number
): DegradationState {
  const triggerMinutes = parseTimeToMinutes(plan.trigger_time);
  const duration = Math.max(1, plan.fade_duration_minutes);
  const endMinutes = triggerMinutes + duration;

  if (currentMinutes <= triggerMinutes) {
    return {
      grayscale: 0,
      delayMs: 0,
      progress: 0,
      status: "normal",
      triggerMinutes,
      endMinutes,
    };
  }

  if (currentMinutes >= endMinutes) {
    return {
      grayscale: Math.max(0, Math.min(100, Math.round(plan.max_grayscale))),
      delayMs: Math.max(0, Math.min(3000, Math.round(plan.max_delay_ms))),
      progress: 1,
      status: "max",
      triggerMinutes,
      endMinutes,
    };
  }

  const progress = (currentMinutes - triggerMinutes) / duration;
  return {
    grayscale: Math.max(
      0,
      Math.min(100, Math.round(plan.max_grayscale * progress))
    ),
    delayMs: Math.max(
      0,
      Math.min(3000, Math.round(plan.max_delay_ms * progress))
    ),
    progress,
    status: "fading",
    triggerMinutes,
    endMinutes,
  };
}
