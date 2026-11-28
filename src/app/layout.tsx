import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FadeOut | 朝1回AIバッチ × ローカルUI退屈化デモ",
  description:
    "毎朝1回だけGemini APIでUI制限スケジュールを生成し、日中は端末ローカルで徐々にスマホ画面を退屈化させるウェルビーイングアプリのデモ",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ja">
      <body className="antialiased selection:bg-indigo-500/30">{children}</body>
    </html>
  );
}
