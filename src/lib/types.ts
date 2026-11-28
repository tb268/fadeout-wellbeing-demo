export interface DailyPlan {
  reasoning: string;
  trigger_time: string; // "HH:MM" (例: "22:00")
  fade_duration_minutes: number; // 例: 60
  max_grayscale: number; // 0〜100
  max_delay_ms: number; // 0〜3000
}

export interface UserContext {
  todaySchedule: string;
  tomorrowSchedule: string;
  lastNightSleep: string;
  goal: string;
}

export interface PlanApiResponse {
  plan: DailyPlan;
  source: "gemini" | "fallback";
  model?: string;
  generatedAt: string;
  note?: string;
}

export interface DegradationState {
  grayscale: number; // 0〜100
  delayMs: number; // 0〜3000
  progress: number; // 0〜1
  status: "normal" | "fading" | "max";
  triggerMinutes: number;
  endMinutes: number;
}
