export interface DailyPlan {
  reasoning: string;
  trigger_time: string; // "HH:MM" (例: "20:30")
  fade_duration_minutes: number; // 例: 60
  max_grayscale: number; // 0〜100
}

export interface UserContext {
  todaySchedule: string;
  tomorrowSchedule: string;
  lastNightSleep: string;
  goal: string;
}

export interface PlanApiResponse {
  plan: DailyPlan;
  source: "gemini";
  model?: string;
  generatedAt: string;
}

export interface DegradationState {
  grayscale: number; // 0〜100
  progress: number; // 0〜1
  status: "normal" | "fading" | "max";
  triggerMinutes: number;
  endMinutes: number;
}
