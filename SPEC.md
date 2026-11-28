# FadeOut 仕様書（SPEC）

## 1. 概要

**FadeOut** は、ユーザーの予定・睡眠状況・目標をもとに **1日1回だけ Gemini API が「UI退屈化スケジュール（JSON）」を生成** し、SNSの連続使用時間に応じて画面を段階的に白黒化（グレースケール化）するウェルビーイングアプリのWebデモ仕様です。

### 解決する課題
- 既存のスクリーンタイム制限アプリは「時間切れによる強制ロック」が多く、ユーザーにストレスを与えて「制限を無視」されやすい。
- 常時AIで画面や行動を監視する設計は、バッテリー消費・通信量・APIコストの面で実用性に欠ける。

### アプローチ
1. **気づかれない退屈化**: 強制ブロックせず、彩度を徐々に落とすことで視覚的なドーパミン刺激を弱め、自然な離脱を促す。
2. **朝1回AIバッチ＋エッジ制御**: 文脈理解が必要な計画立案だけを朝1回 Gemini API に任せ、日中の画面制御は取得済みJSONに基づく軽量ロジックで実行する。

---

## 2. システム構成

### ディレクトリ構成

```text
.
├── README.md
├── SPEC.md
├── .env.local.example
├── src/
│   ├── app/
│   │   ├── layout.tsx              # ルートレイアウト・メタデータ
│   │   ├── globals.css             # 全体スタイル・伏せ字CSS (.masked-input)
│   │   ├── page.tsx                # 16:9 2ペイン統合画面
│   │   └── api/
│   │       └── plan/
│   │           └── route.ts        # 1日1回計画生成API (Gemini REST API)
│   ├── components/
│   │   ├── PhoneFrame.tsx          # スマホ筐体・ステータスバー・白黒フィルター適用
│   │   ├── MockSnsApp.tsx          # 架空SNSフィード (VibeScroll)
│   │   └── ControlPanel.tsx        # APIキー入力・シナリオ選択・使用時間シミュレーター
│   └── lib/
│       ├── types.ts                # 型定義 (DailyPlan, UserContext, DegradationState)
│       ├── presets.ts              # デモ用プリセットシナリオ3種
│       └── fadeEngine.ts           # 白黒強度計算エンジン (純粋関数)
```

---

## 3. API 仕様

### `POST /api/plan`

朝のバッチ処理として1日1回実行され、Gemini API から本日の白黒フェードアウト計画を取得します。

#### リクエストボディ (`application/json`)

```json
{
  "todaySchedule": "19:00 飲み会",
  "tomorrowSchedule": "08:30 重要なプレゼン",
  "lastNightSleep": "5時間（やや不足気味）",
  "goal": "毎日7時間寝る",
  "apiKey": "AIzaSy..."
}
```

| フィールド | 型 | 必須 | 説明 |
| :--- | :--- | :---: | :--- |
| `todaySchedule` | `string` | ○ | 本日の予定 |
| `tomorrowSchedule` | `string` | ○ | 明日の予定 |
| `lastNightSleep` | `string` | ○ | 昨晩の睡眠時間・状態 |
| `goal` | `string` | ○ | ユーザーの睡眠・生活目標 |
| `apiKey` | `string` | 任意* | 画面から入力された Gemini API キー（未指定時はサーバー環境変数 `GEMINI_API_KEY` を参照） |

#### 使用モデル・呼び出し方式
- **エンドポイント**: `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`
- **モデル優先順**: `gemini-flash-lite-latest` → `gemini-flash-latest`（低レイテンシ優先）
- **生成設定**: `temperature: 0.2`, `responseMimeType: "application/json"`

#### レスポンスボディ (`200 OK`)

```json
{
  "plan": {
    "reasoning": "明日は朝早くから重要なプレゼンがあり睡眠不足気味のため、SNS使用開始から早めの8分後に白黒化を開始します。",
    "trigger_after_minutes": 8,
    "fade_duration_minutes": 20,
    "max_grayscale": 100
  },
  "source": "gemini",
  "model": "gemini-flash-lite-latest",
  "generatedAt": "2026-11-28T14:30:00.000Z"
}
```

| `plan` フィールド | 型 | 範囲 | 説明 |
| :--- | :--- | :--- | :--- |
| `reasoning` | `string` | 1〜2文 | AIがこの計画にした理由（日本語） |
| `trigger_after_minutes` | `number` | `1`〜`60` | SNS使用開始から何分後に白黒化を開始するか |
| `fade_duration_minutes` | `number` | `5`〜`90` | 何分かけて `max_grayscale` に到達させるか |
| `max_grayscale` | `number` | `0`〜`100` | 最終的なグレースケール強度（%） |

#### エラーレスポンス
- `400`: APIキー未設定または不正なリクエスト
- `401` / `403`: APIキー無効・権限エラー
- `503`: Gemini API 側の一時的な混雑

---

## 4. UI退屈化ロジック (`src/lib/fadeEngine.ts`)

`computeDegradation(plan, elapsedMinutes)` により、SNSの使用経過分数 `elapsedMinutes`（`0`〜`90`）から現在の白黒強度を算出します。

- **通常状態 (`status: "normal"`)**: `elapsedMinutes <= trigger_after_minutes`
  - `progress = 0`, `grayscale = 0`
- **フェードアウト中 (`status: "fading"`)**: `trigger_after_minutes < elapsedMinutes < trigger_after_minutes + fade_duration_minutes`
  - `progress = (elapsedMinutes - trigger_after_minutes) / fade_duration_minutes`
  - `grayscale = Math.round(max_grayscale * progress)`
- **最大退屈化 (`status: "max"`)**: `elapsedMinutes >= trigger_after_minutes + fade_duration_minutes`
  - `progress = 1`, `grayscale = max_grayscale`

算出された `grayscale` は、[PhoneFrame.tsx](./src/components/PhoneFrame.tsx) の画面領域へ CSS `filter: grayscale(${grayscale}%)` として滑らかに適用されます。

---

## 5. 画面・UI仕様

### レイアウト
- **16:9 1画面完結型（下スクロール不要）**: PC幅（`md`以上）で `h-screen overflow-hidden` に収まる2ペインレイアウトを採用。
- **左ペイン（スマホ画面）**:
  - iPhone風ベゼル・Dynamic Island・ステータスバー（22:00基準で経過分数に応じて時刻が進行）
  - 架空SNS（VibeScroll）：ストーリー、おすすめ／フォロー中／トレンドタブ、カラフルな投稿カード、いいね・保存・更新操作
  - 下部ステータスバー：状態バッジ・使用経過分数・現在の白黒%
- **右ペイン（デモ用コントロールパネル）**:
  - **APIキーバー**: `type="text"`＋CSS `-webkit-text-security: disc` による伏せ字入力（ブラウザのパスワード保存ポップアップを抑止、表示切替・クリア対応）、API呼び出し回数表示、デモ全体リセット
  - **STEP 1（朝のAI計画生成）**: 3シナリオプリセット切替、任意の詳細入力折りたたみ、「朝の計画を生成」ボタン、AI理由および3数値サマリー表示
  - **STEP 2（SNS使用時間シミュレーター）**: 0分〜90分スライダー、フェード区間のタイムライン可視化、「自動で早送り」（150msごとに+1分）、「0分へ」リセット
  - **詳細調整・JSON（折りたたみ）**: 開始分数・フェード時間・最大白黒の手動微調整スライダー、Gemini出力JSONの生表示

---

## 6. セキュリティ・プライバシー方針

- 画面から入力された Gemini API キーは **React のメモリ（state）内のみ** で保持し、`localStorage` / `sessionStorage` / Cookie / ファイルには一切保存しません。
- ページリロード時にAPIキーは自動的に破棄されます。
- `.env*.local` は `.gitignore` で除外し、Git履歴に秘密情報が混入しない構成としています。

---

## 7. 今後の展開（実機アプリ化）

- **Androidネイティブ展開**: `WorkManager`（`PeriodicWorkRequest`）で毎朝1回 Gemini API から計画JSONを取得して `DataStore` に保存し、対象SNSアプリの利用時間に応じて画面彩度・オーバーレイを制御。
- **外部データ自動連携**: Googleカレンダー（翌日の予定）および Health Connect / ウェアラブル端末（睡眠時間）からの自動入力。
