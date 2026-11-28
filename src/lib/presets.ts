import { UserContext } from "./types";

export interface DemoPreset {
  id: string;
  label: string;
  badge: string;
  context: UserContext;
}

export const DEMO_PRESETS: DemoPreset[] = [
  {
    id: "presentation",
    label: "明日プレゼン＋睡眠不足",
    badge: "強め・早め",
    context: {
      todaySchedule: "19:00 飲み会",
      tomorrowSchedule: "08:30 重要なプレゼン",
      lastNightSleep: "5時間（やや不足気味）",
      goal: "毎日7時間寝る",
    },
  },
  {
    id: "regular",
    label: "通常勤務日",
    badge: "バランス型",
    context: {
      todaySchedule: "18:30 ジム・夕食",
      tomorrowSchedule: "09:30 チーム定例ミーティング",
      lastNightSleep: "6.5時間（おおむね良好）",
      goal: "毎日7時間寝る",
    },
  },
  {
    id: "holiday",
    label: "明日は休日",
    badge: "ゆるやか",
    context: {
      todaySchedule: "20:00 映画鑑賞",
      tomorrowSchedule: "予定なし（休日）",
      lastNightSleep: "7.5時間（十分）",
      goal: "休日でも深夜1時前には寝る",
    },
  },
];
