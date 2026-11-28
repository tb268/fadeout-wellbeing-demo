import { DailyPlan, UserContext } from "./types";

export interface DemoPreset {
  id: string;
  label: string;
  badge: string;
  context: UserContext;
  fallbackPlan: DailyPlan;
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
    fallbackPlan: {
      reasoning:
        "明日は朝早くから重要なプレゼンがあり、現在睡眠不足気味です。飲み会後の夜更かしを確実に防ぐため、早めの22時から1時間かけて強制力の高い退屈化を行います。",
      trigger_time: "22:00",
      fade_duration_minutes: 60,
      max_grayscale: 100,
      max_delay_ms: 2000,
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
    fallbackPlan: {
      reasoning:
        "昨晩の睡眠はまずまずですが、明日も通常通り朝の会議があります。気づかれにくいよう22時30分から75分かけて穏やかに彩度と反応速度を落とし、自然な就寝を促します。",
      trigger_time: "22:30",
      fade_duration_minutes: 75,
      max_grayscale: 85,
      max_delay_ms: 1400,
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
    fallbackPlan: {
      reasoning:
        "明日は休日で睡眠も十分に取れているため、リラックスタイムを尊重します。生活リズムが崩れすぎないよう23時30分から90分かけて控えめな退屈化を行います。",
      trigger_time: "23:30",
      fade_duration_minutes: 90,
      max_grayscale: 65,
      max_delay_ms: 900,
    },
  },
];

export function buildSmartFallbackPlan(ctx: UserContext): DailyPlan {
  // Exact preset match
  const matched = DEMO_PRESETS.find(
    (p) =>
      p.context.todaySchedule === ctx.todaySchedule &&
      p.context.tomorrowSchedule === ctx.tomorrowSchedule &&
      p.context.lastNightSleep === ctx.lastNightSleep &&
      p.context.goal === ctx.goal
  );
  if (matched) {
    return matched.fallbackPlan;
  }

  const combined = `${ctx.todaySchedule} ${ctx.tomorrowSchedule} ${ctx.lastNightSleep} ${ctx.goal}`;
  const isEarlyMorning =
    /0[5-8]:|朝早|プレゼン|試験|出張|面接|早朝/.test(ctx.tomorrowSchedule);
  const isLowSleep =
    /[1-5](\.\d)?時間|不足|寝不足|徹夜/.test(ctx.lastNightSleep);
  const isHoliday = /休日|休み|予定なし|オフ/.test(ctx.tomorrowSchedule);

  if (isEarlyMorning || isLowSleep) {
    return {
      reasoning:
        "明日の早い予定や睡眠不足の傾向を踏まえ、夜更かしを防ぐために21時45分から60分かけて強めの白黒化と操作遅延を段階的に適用します。",
      trigger_time: "21:45",
      fade_duration_minutes: 60,
      max_grayscale: 100,
      max_delay_ms: 2200,
    };
  }

  if (isHoliday && !combined.includes("不足")) {
    return {
      reasoning:
        "明日は余裕のあるスケジュールのため制限開始を遅めに設定し、23時15分から90分かけて緩やかに退屈化することで自然な入眠へ導きます。",
      trigger_time: "23:15",
      fade_duration_minutes: 90,
      max_grayscale: 70,
      max_delay_ms: 1000,
    };
  }

  return {
    reasoning:
      "生活リズムを安定させるため、22時30分から60分かけてユーザーに違和感を与えにくいペースで画面の色味と反応速度を落としていきます。",
    trigger_time: "22:30",
    fade_duration_minutes: 60,
    max_grayscale: 90,
    max_delay_ms: 1500,
  };
}
