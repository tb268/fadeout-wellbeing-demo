import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { DailyPlan, PlanApiResponse, UserContext } from "@/lib/types";

const SYSTEM_INSTRUCTION = `あなたはユーザーのスマホ依存を防ぎ、生活リズムを整える「ウェルビーイング・プランナーAI」です。
1日1回、朝に実行されます。
ユーザーの「本日の予定」「明日の予定」「昨晩の睡眠データ」「目標」を分析し、今夜スマホのUIをどのように退屈にさせるか（フェードアウト計画）を作成してください。

【ルール】
1. 明日の予定が早い場合や、昨晩の睡眠が不足している場合は、制限開始時間を早め、制限を強めに設定してください。
2. ユーザーに「制限されている」と気づかれないよう、フェードアウトにかける時間（fade_duration_minutes）を適切に設定してください（30〜120分が目安）。
3. reasoning は日本語で1〜2文、簡潔かつ納得感のある理由にしてください。
4. trigger_time は "HH:MM" 形式（例: "21:30", "22:00", "23:15"）で指定してください。
5. 出力は必ず指定されたJSONスキーマのみで行ってください。`;

function sanitizePlan(raw: Partial<DailyPlan>): DailyPlan {
  const triggerValid =
    typeof raw.trigger_time === "string" &&
    /^\d{2}:\d{2}$/.test(raw.trigger_time.trim());

  return {
    reasoning:
      typeof raw.reasoning === "string" && raw.reasoning.trim().length > 0
        ? raw.reasoning.trim()
        : "生活リズムを整えるため、段階的に画面の色味と反応速度を落とす計画を作成しました。",
    trigger_time: triggerValid ? raw.trigger_time!.trim() : "22:00",
    fade_duration_minutes: Math.max(
      15,
      Math.min(180, Math.round(Number(raw.fade_duration_minutes) || 60))
    ),
    max_grayscale: Math.max(
      0,
      Math.min(100, Math.round(Number(raw.max_grayscale) || 100))
    ),
    max_delay_ms: Math.max(
      0,
      Math.min(3000, Math.round(Number(raw.max_delay_ms) || 1800))
    ),
  };
}

export async function POST(request: Request) {
  let body: Partial<UserContext> & { apiKey?: string } = {};
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "リクエストのJSON形式が不正です。" },
      { status: 400 }
    );
  }

  const context: UserContext = {
    todaySchedule: String(body.todaySchedule ?? "19:00 飲み会"),
    tomorrowSchedule: String(body.tomorrowSchedule ?? "08:30 重要なプレゼン"),
    lastNightSleep: String(body.lastNightSleep ?? "5時間（やや不足気味）"),
    goal: String(body.goal ?? "毎日7時間寝る"),
  };

  const clientKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  const envKey = process.env.GEMINI_API_KEY?.trim() ?? "";
  const apiKey = clientKey || envKey;

  if (!apiKey || apiKey === "your_api_key_here") {
    return NextResponse.json(
      { error: "Gemini APIキーを入力してから実行してください。" },
      { status: 400 }
    );
  }

  const MODEL = "gemini-3.8-flash";
  const MAX_RETRIES = 2;

  try {
    const ai = new GoogleGenAI({ apiKey });

    const prompt = `・本日の予定: ${context.todaySchedule}
・明日の予定: ${context.tomorrowSchedule}
・昨晩の睡眠: ${context.lastNightSleep}
・ユーザーの目標: ${context.goal}`;

    let lastError: unknown = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      try {
        const result = await ai.models.generateContent({
          model: MODEL,
          contents: prompt,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            temperature: 0.2,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                reasoning: { type: Type.STRING },
                trigger_time: { type: Type.STRING },
                fade_duration_minutes: { type: Type.INTEGER },
                max_grayscale: { type: Type.INTEGER },
                max_delay_ms: { type: Type.INTEGER },
              },
              required: [
                "reasoning",
                "trigger_time",
                "fade_duration_minutes",
                "max_grayscale",
                "max_delay_ms",
              ],
            },
          },
        });

        const text = result.text;
        if (!text) {
          throw new Error("Gemini APIから空の応答が返されました。");
        }

        const parsed = JSON.parse(text) as Partial<DailyPlan>;
        const response: PlanApiResponse = {
          plan: sanitizePlan(parsed),
          source: "gemini",
          model: MODEL,
          generatedAt: new Date().toISOString(),
        };
        return NextResponse.json(response);
      } catch (err) {
        lastError = err;
        const status =
          typeof err === "object" && err !== null && "status" in err
            ? Number((err as { status?: number }).status)
            : 0;
        const isTransient = status === 503 || status === 429;
        console.warn(
          `Gemini ${MODEL} attempt ${attempt + 1} failed (status=${status}):`,
          err
        );
        if (!isTransient || attempt === MAX_RETRIES) {
          break;
        }
        await new Promise((r) => setTimeout(r, 800 * (attempt + 1)));
      }
    }

    throw lastError ?? new Error("Gemini API request failed");
  } catch (error) {
    console.error("Gemini API error:", error);
    const status =
      typeof error === "object" && error !== null && "status" in error
        ? Number((error as { status?: number }).status)
        : 500;
    const message =
      status === 503
        ? "Gemini APIが一時的に混雑しています（503）。数秒後に再試行してください。"
        : status === 401 || status === 403 || status === 400
        ? "APIキーが無効またはリクエストエラーです。キーを確認してください。"
        : error instanceof Error
        ? error.message.slice(0, 180)
        : "Gemini APIの呼び出しに失敗しました。";

    return NextResponse.json(
      { error: message },
      { status: status >= 400 && status < 600 ? status : 502 }
    );
  }
}
