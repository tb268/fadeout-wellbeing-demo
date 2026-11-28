export interface DailyPlan {
  reasoning: string;
  trigger_after_minutes: number; // SNSを使い始めて何分後に開始するか (例: 10)
  fade_duration_minutes: number; // 何分かけて最大白黒にするか (例: 20)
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
  triggerAfterMinutes: number;
  endAfterMinutes: number;
}
