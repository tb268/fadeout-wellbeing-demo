"use client";

import React, { useState } from "react";
import {
  Bell,
  Bookmark,
  Compass,
  Heart,
  Home,
  MessageCircle,
  PlaySquare,
  RefreshCw,
  Send,
  User,
} from "lucide-react";

interface MockSnsAppProps {
  grayscale: number;
}

interface Post {
  id: string;
  author: string;
  handle: string;
  avatarBg: string;
  avatarEmoji: string;
  timeAgo: string;
  title: string;
  body: string;
  tags: string[];
  gradient: string;
  accentEmoji: string;
  likes: number;
  comments: number;
  category: "forYou" | "following" | "trend";
}

const STORIES = [
  { id: "s1", name: "あなた", emoji: "✨", ring: "from-pink-500 via-red-500 to-yellow-500" },
  { id: "s2", name: "haru", emoji: "🍜", ring: "from-fuchsia-500 via-purple-500 to-cyan-400" },
  { id: "s3", name: "mina", emoji: "🎸", ring: "from-amber-400 via-orange-500 to-rose-500" },
  { id: "s4", name: "kenji", emoji: "✈️", ring: "from-emerald-400 via-teal-500 to-sky-500" },
  { id: "s5", name: "sora", emoji: "🎮", ring: "from-violet-500 via-indigo-500 to-blue-500" },
];

const INITIAL_POSTS: Post[] = [
  {
    id: "p1",
    author: "Haruグルメ速報",
    handle: "@haru_gourmet",
    avatarBg: "bg-gradient-to-br from-orange-400 to-rose-500",
    avatarEmoji: "🍜",
    timeAgo: "3分前",
    title: "深夜に絶対見ちゃダメな背脂ラーメン見つけた🔥",
    body: "スープのコクがえぐすぎて替え玉2回いった…！明日のこと考えずに今すぐ食べに行きたいレベル。",
    tags: ["#深夜飯テロ", "#ラーメン", "#おすすめ"],
    gradient: "from-orange-500 via-rose-500 to-amber-400",
    accentEmoji: "🍜🔥✨",
    likes: 1284,
    comments: 94,
    category: "forYou",
  },
  {
    id: "p2",
    author: "Mina Travel",
    handle: "@mina_trip",
    avatarBg: "bg-gradient-to-br from-cyan-400 to-blue-600",
    avatarEmoji: "🏖️",
    timeAgo: "12分前",
    title: "沖縄の隠れビーチ、加工なしでこの青さヤバすぎ🌊",
    body: "週末弾丸で行ってきたけど透明度が高すぎて帰りたくなかった！場所の詳細はリプ欄にまとめたよ👇",
    tags: ["#沖縄旅行", "#絶景", "#週末旅"],
    gradient: "from-cyan-400 via-sky-500 to-indigo-600",
    accentEmoji: "🏝️🌊☀️",
    likes: 3420,
    comments: 187,
    category: "forYou",
  },
  {
    id: "p3",
    author: "Tech & Gadget Lab",
    handle: "@gadget_mania",
    avatarBg: "bg-gradient-to-br from-violet-500 to-fuchsia-600",
    avatarEmoji: "⚡",
    timeAgo: "28分前",
    title: "【速報】今年の神ガジェットTOP5が予想外すぎた",
    body: "1位のアイテム、デスクに置くだけでテンション爆上がりする。タイムセールあと2時間らしい！",
    tags: ["#ガジェット", "#デスクツアー", "#速報"],
    gradient: "from-fuchsia-600 via-purple-600 to-indigo-500",
    accentEmoji: "⚡🎧💻",
    likes: 892,
    comments: 63,
    category: "trend",
  },
  {
    id: "p4",
    author: "Sora Gaming",
    handle: "@sora_gg",
    avatarBg: "bg-gradient-to-br from-emerald-400 to-lime-500",
    avatarEmoji: "🎮",
    timeAgo: "41分前",
    title: "残りHP1からの逆転クラッチ神プレイ見て！！",
    body: "もう1戦だけ…って言ってたら気づいたら2時間経ってた。今夜もランク回す人募集！",
    tags: ["#ゲーム実況", "#神プレイ", "#夜更かし"],
    gradient: "from-emerald-400 via-teal-500 to-cyan-600",
    accentEmoji: "🎮🏆💥",
    likes: 2150,
    comments: 142,
    category: "following",
  },
];

export default function MockSnsApp({ grayscale }: MockSnsAppProps) {
  const [activeTab, setActiveTab] = useState<"forYou" | "following" | "trend">("forYou");
  const [activeNav, setActiveNav] = useState<string>("home");
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>({});
  const [savedIds, setSavedIds] = useState<Record<string, boolean>>({});
  const [refreshCount, setRefreshCount] = useState(0);

  const visiblePosts =
    activeTab === "forYou"
      ? INITIAL_POSTS
      : INITIAL_POSTS.filter((p) => p.category === activeTab || p.id === "p1");

  return (
    <div className="flex h-full flex-col bg-white text-slate-900 select-none">
      {/* App Header */}
      <div className="flex items-center justify-between border-b border-slate-100 px-4 py-2.5">
        <span className="bg-gradient-to-r from-pink-500 via-purple-600 to-indigo-500 bg-clip-text text-lg font-black tracking-tight text-transparent">
          VibeScroll
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setRefreshCount((c) => c + 1)}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700 active:scale-95 transition cursor-pointer"
            title="タイムラインを更新"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <Bell className="h-4 w-4" />
            <span className="absolute right-1 top-1 flex h-2.5 w-2.5 items-center justify-center rounded-full bg-rose-500" />
          </div>
        </div>
      </div>

      {/* Category Tabs */}
      <div className="grid grid-cols-3 border-b border-slate-100 text-xs font-bold">
        {[
          { key: "forYou", label: "おすすめ" },
          { key: "following", label: "フォロー中" },
          { key: "trend", label: "トレンド 🔥" },
        ].map((t) => {
          const isActive = activeTab === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => setActiveTab(t.key as "forYou" | "following" | "trend")}
              className={`relative flex items-center justify-center py-2.5 transition cursor-pointer ${
                isActive ? "text-pink-600" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              {t.label}
              {isActive && (
                <span className="absolute bottom-0 left-4 right-4 h-0.5 rounded-full bg-gradient-to-r from-pink-500 to-indigo-500" />
              )}
            </button>
          );
        })}
      </div>

      {/* Scrollable Feed */}
      <div className="phone-scroll flex-1 overflow-y-auto px-3 py-3 space-y-3 bg-slate-50/80">
        {/* Stories */}
        <div className="flex gap-3 overflow-x-auto pb-1">
          {STORIES.map((story) => (
            <div key={story.id} className="flex shrink-0 flex-col items-center gap-1">
              <div className={`rounded-full bg-gradient-to-tr ${story.ring} p-[2.5px]`}>
                <div className="flex h-12 w-12 items-center justify-center rounded-full border-2 border-white bg-slate-100 text-xl">
                  {story.emoji}
                </div>
              </div>
              <span className="text-[10px] font-medium text-slate-600">{story.name}</span>
            </div>
          ))}
        </div>

        {refreshCount > 0 && (
          <div className="rounded-lg bg-indigo-50 px-2.5 py-1.5 text-center text-[11px] font-medium text-indigo-600">
            最新フィードを更新しました（{refreshCount}回目）
          </div>
        )}

        {/* Posts */}
        {visiblePosts.map((post) => {
          const isLiked = Boolean(likedIds[post.id]);
          const isSaved = Boolean(savedIds[post.id]);

          return (
            <article
              key={post.id}
              className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
            >
              {/* Author */}
              <div className="flex items-center justify-between px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full text-sm text-white ${post.avatarBg}`}
                  >
                    {post.avatarEmoji}
                  </div>
                  <div className="leading-tight">
                    <div className="text-xs font-bold text-slate-900">{post.author}</div>
                    <div className="text-[10px] text-slate-400">
                      {post.handle} · {post.timeAgo}
                    </div>
                  </div>
                </div>
                <span className="rounded-full bg-pink-50 px-2 py-0.5 text-[10px] font-bold text-pink-600">
                  フォロー
                </span>
              </div>

              {/* Vivid Photo Placeholder */}
              <div
                className={`relative flex h-36 flex-col items-center justify-center bg-gradient-to-br ${post.gradient} p-4 text-center text-white`}
              >
                <div className="text-3xl drop-shadow">{post.accentEmoji}</div>
                <p className="mt-1.5 text-xs font-extrabold leading-snug drop-shadow-sm">
                  {post.title}
                </p>
                <span className="absolute right-2.5 top-2.5 rounded-full bg-black/30 px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm">
                  LIVE人気
                </span>
              </div>

              {/* Body & Actions */}
              <div className="p-3">
                <p className="text-[12px] leading-relaxed text-slate-700">{post.body}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {post.tags.map((tag) => (
                    <span key={tag} className="text-[11px] font-semibold text-indigo-500">
                      {tag}
                    </span>
                  ))}
                </div>

                <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-slate-500">
                  <div className="flex items-center gap-4">
                    <button
                      type="button"
                      onClick={() =>
                        setLikedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                      }
                      className={`flex items-center gap-1 text-xs font-bold transition active:scale-90 cursor-pointer ${
                        isLiked ? "text-rose-500" : "hover:text-rose-500"
                      }`}
                    >
                      <Heart className={`h-4 w-4 ${isLiked ? "fill-rose-500" : ""}`} />
                      <span>{post.likes + (isLiked ? 1 : 0)}</span>
                    </button>

                    <div className="flex items-center gap-1 text-xs font-medium">
                      <MessageCircle className="h-4 w-4" />
                      <span>{post.comments}</span>
                    </div>

                    <Send className="h-4 w-4" />
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setSavedIds((prev) => ({ ...prev, [post.id]: !prev[post.id] }))
                    }
                    className={`transition active:scale-90 cursor-pointer ${
                      isSaved ? "text-amber-500" : "hover:text-amber-500"
                    }`}
                    title="保存"
                  >
                    <Bookmark className={`h-4 w-4 ${isSaved ? "fill-amber-500" : ""}`} />
                  </button>
                </div>
              </div>
            </article>
          );
        })}

        <div className="pb-2 text-center text-[10px] text-slate-400">
          {grayscale > 0
            ? `彩度低下中（白黒 ${grayscale}%）`
            : "通常モード：鮮やかなSNS表示"}
        </div>
      </div>

      {/* Bottom Navigation Bar */}
      <div className="grid grid-cols-5 border-t border-slate-200 bg-white px-2 py-2 text-slate-500">
        {[
          { id: "home", icon: Home, label: "ホーム" },
          { id: "explore", icon: Compass, label: "発見" },
          { id: "reels", icon: PlaySquare, label: "動画" },
          { id: "alerts", icon: Bell, label: "通知" },
          { id: "profile", icon: User, label: "自分" },
        ].map((item) => {
          const Icon = item.icon;
          const active = activeNav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveNav(item.id)}
              className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold transition cursor-pointer ${
                active ? "text-pink-600" : "text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
