import { NextResponse } from "next/server";
import { DailyPlan, PlanApiResponse, UserContext } from "@/lib/types";

const SYSTEM_INSTRUCTION = `あなたはユーザーのスマホ依存を防ぎ、生活リズムを整える「ウェルビーイング・プランナーAI」です。
1日1回、朝に実行されます。
ユーザーの「本日の予定」「明日の予定」「昨晩の睡眠データ」「目標」を分析し、今夜スマホのUIをどのように退屈にさせるか（フェードアウト計画）を作成してください。

【ルール】
1. 早めにリラックス状態へ移行させるため、制限開始時刻（trigger_time）は全体的に早めの時間帯（20:00〜22:00の間）で設定してください。
   - 明日の予定が早い場合や昨晩の睡眠が不足している場合: 20:00〜20:45頃（強めの制限）
   - 通常の日: 20:45〜21:15頃
   - 休日の前夜など余裕がある日: 21:30〜22:00頃
2. ユーザーに「制限されている」と気づかれないよう、フェードアウトにかける時間（fade_duration_minutes）を適切に設定してください（30〜90分が目安）。
3. reasoning は日本語で1〜2文、簡潔かつ納得感のある理由にしてください。
4. trigger_time は "HH:MM" 形式（例: "20:30", "21:00", "21:30"）で指定してください。
5. 出力は必ず以下のJSONフォーマットのみで行ってください（Markdownのコードブロックは不要です）。

{
  "reasoning": "なぜこの計画にしたのかの理由（1〜2文）",
  "trigger_time": "20:30",
  "fade_duration_minutes": 60,
  "max_grayscale": 100,
  "max_delay_ms": 2000
}`;

const FAST_MODELS = ["gemini-flash-lite-latest", "gemini-flash-latest"];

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

async function fetchGeminiModel(
  model: string,
  apiKey: string,
  promptText: string
): Promise<DailyPlan> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: SYSTEM_INSTRUCTION }],
      },
      contents: [{ parts: [{ text: promptText }] }],
      generationConfig: {
        temperature: 0.2,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errData = (await response.json().catch(() => ({}))) as {
      error?: { message?: string };
    };
    const err = new Error(
      errData.error?.message || `HTTPステータス ${response.status}`
    ) as Error & { status?: number };
    err.status = response.status;
    throw err;
  }

  const data = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  let rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) {
    throw new Error("Gemini APIからの応答が空でした。");
  }

  rawText = rawText
    .replace(/^```json\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return sanitizePlan(JSON.parse(rawText) as Partial<DailyPlan>);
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

  const promptText = `・本日の予定: ${context.todaySchedule}
・明日の予定: ${context.tomorrowSchedule}
・昨晩の睡眠: ${context.lastNightSleep}
・ユーザーの目標: ${context.goal}`;

  let lastError: unknown = null;

  for (const model of FAST_MODELS) {
    try {
      const plan = await fetchGeminiModel(model, apiKey, promptText);
      const response: PlanApiResponse = {
        plan,
        source: "gemini",
        model,
        generatedAt: new Date().toISOString(),
      };
      return NextResponse.json(response);
    } catch (err) {
      lastError = err;
      console.warn(`Gemini model ${model} failed:`, err);
    }
  }

  const status =
    typeof lastError === "object" && lastError !== null && "status" in lastError
      ? Number((lastError as { status?: number }).status)
      : 500;
  const message =
    status === 503
      ? "Gemini APIが一時的に混雑しています（503）。数秒後に再試行してください。"
      : status === 401 || status === 403 || status === 400
      ? "APIキーが無効またはリクエストエラーです。キーを確認してください。"
      : lastError instanceof Error
      ? lastError.message.slice(0, 180)
      : "Gemini APIの呼び出しに失敗しました。";

  return NextResponse.json(
    { error: message },
    { status: status >= 400 && status < 600 ? status : 502 }
  );
}
