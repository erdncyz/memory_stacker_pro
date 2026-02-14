
import { Chapter, LevelConfig } from './types';

const COLORS = ["Mavi", "Yeşil", "Mor", "Kırmızı", "Siyah"];
const NUMBERS = ["100", "105", "108", "109", "104"];
const COUNTRIES = ["İngiltere", "Mısır", "Rusya", "Çin", "Türkiye", "Almanya"];
export const SPORTS = ["Futbol", "Basketbol", "Tenis", "Yüzme", "Voleybol"];
export const MATCHING_ITEMS = [
  "🐶", "🐱", "🦁", "🐯", "🐼", "🐵", "🐸", "🦊", "🐨", "🦓",
  "🐘", "🦒", "🐧", "🦉", "🦄",
  "🚗", "✈️", "🚲", "⚽"
];

export const FIND_ITEMS = [
  "🐶", "🐱", "🦁", "🐼", "🦊", "🐨",
  "0️⃣", "1️⃣", "2️⃣", "3️⃣",
  "💻", "📱", "⌚️", "🎧",
  "🚗", "🚙", "🚕", "🏎️",
  "🚲", "🛴", "🚀", "🚁"
];

export const CHAPTERS: Chapter[] = [
  // 1. ETAP
  { id: 1, name: "Renkler", items: COLORS },
  { id: 2, name: "Görsel Bulma", items: FIND_ITEMS, isMatching: true },
  { id: 3, name: "Ülkeler", items: COUNTRIES },
  { id: 4, name: "Sporlar", items: SPORTS },
  // 2. ETAP (Karma)
  {
    id: 5,
    name: "Renk + Sayı",
    items: [...COLORS, ...NUMBERS],
    isMixed: true,
    categories: [COLORS, NUMBERS]
  },
  {
    id: 6,
    name: "Ülke + Spor",
    items: [...COUNTRIES, ...SPORTS],
    isMixed: true,
    categories: [COUNTRIES, SPORTS]
  },
  {
    id: 7,
    name: "Ülke + Renk",
    items: [...COUNTRIES, ...COLORS],
    isMixed: true,
    categories: [COUNTRIES, COLORS]
  },
  {
    id: 8,
    name: "Sayı + Spor",
    items: [...NUMBERS, ...SPORTS],
    isMixed: true,
    categories: [NUMBERS, SPORTS]
  },
  // 3. ETAP (Eşleştirme)
  { id: 9, name: "Eşleştirme Oyunu", items: MATCHING_ITEMS, isMatching: true },
  // 3. ETAP Bölüm 2 (Yol İzini Sür)
  { id: 10, name: "Yolun İzini Sür", items: [], isPathFollowing: true },
];

export const ITEM_TRANSLATIONS: Record<string, string> = {
  "Mavi": "Mavi",
  "Yeşil": "Yeşil",
  "Mor": "Mor",
  "Kırmızı": "Kırmızı",
  "Siyah": "Siyah",
  "İngiltere": "🇬🇧 İngiltere",
  "Mısır": "🇪🇬 Mısır",
  "Rusya": "🇷🇺 Rusya",
  "Çin": "🇨🇳 Çin",
  "Türkiye": "🇹🇷 Türkiye",
  "Almanya": "🇩🇪 Almanya",
  "Futbol": "⚽ Futbol",
  "Basketbol": "🏀 Basketbol",
  "Tenis": "🎾 Tenis",
  "Yüzme": "🏊 Yüzme",
  "Voleybol": "🏐 Voleybol"
};

export const COLOR_MAP: Record<string, string> = {
  "Mavi": "bg-blue-600 text-white",
  "Yeşil": "bg-emerald-600 text-white",
  "Mor": "bg-purple-500 text-white",
  "Kırmızı": "bg-rose-600 text-white",
  "Siyah": "bg-slate-900 text-white",
  "100": "bg-blue-900 text-white border-2 border-blue-700 shadow-2xl",
  "105": "bg-blue-900 text-white border-2 border-blue-700 shadow-2xl",
  "108": "bg-blue-900 text-white border-2 border-blue-700 shadow-2xl",
  "109": "bg-blue-900 text-white border-2 border-blue-700 shadow-2xl",
  "104": "bg-blue-900 text-white border-2 border-blue-700 shadow-2xl",
  "İngiltere": "bg-indigo-900 text-white border border-indigo-500/50",
  "Mısır": "bg-indigo-900 text-white border border-indigo-500/50",
  "Rusya": "bg-indigo-900 text-white border border-indigo-500/50",
  "Çin": "bg-indigo-900 text-white border border-indigo-500/50",
  "Türkiye": "bg-indigo-900 text-white border border-indigo-500/50",
  "Almanya": "bg-indigo-900 text-white border border-indigo-500/50",
  "Futbol": "bg-slate-900 text-white border border-cyan-500/40 ring-1 ring-cyan-800/10 shadow-lg",
  "Basketbol": "bg-slate-900 text-white border border-cyan-500/40 ring-1 ring-cyan-800/10 shadow-lg",
  "Tenis": "bg-slate-900 text-white border border-cyan-500/40 ring-1 ring-cyan-800/10 shadow-lg",
  "Yüzme": "bg-slate-900 text-white border border-cyan-500/40 ring-1 ring-cyan-800/10 shadow-lg",
  "Voleybol": "bg-slate-900 text-white border border-cyan-500/40 ring-1 ring-cyan-800/10 shadow-lg"
};

export const INITIAL_LIVES = 3;
export const CHECK_LIMIT_PER_CHAPTER = 3;

export const getLevelConfig = (chapterId: number, stageNo: number): LevelConfig => {
  // 3. ETAP - Görsel Bulma (ID 11)
  if (chapterId === 11) {
    return {
      chapterId,
      stageNo,
      viewTime: 7,
      actionTime: Math.max(10, 24 - stageNo),
      layerCount: 12
    };
  }
  // 3. ETAP - Matching Game (ID 9+)
  if (chapterId >= 9) {
    const pairCount = 3 + (stageNo - 1); // 1. aşama 3 çift (6 kart), 2. aşama 4 çift (8 kart) ... 10. aşama 12 çift (24 kart)
    return { chapterId, stageNo, viewTime: 7, actionTime: 20 + stageNo * 1.5, layerCount: pairCount };
  }

  // 2. ETAP (ID 5-8)
  if (chapterId >= 5) {
    const layerCount = Math.min(10, 6 + Math.floor((stageNo - 1))); // 1. aşama 6, 5. aşama 10
    const viewTime = 7; // Sabit 7 saniye
    const actionTime = 25 + (stageNo - 1) * 2.5; // 1. aşama 25, 5. aşama 35
    return { chapterId, stageNo, viewTime, actionTime, layerCount };
  }

  // 1. ETAP
  if (chapterId === 2) {
    return {
      chapterId,
      stageNo,
      viewTime: 7,
      actionTime: Math.max(15, 30 - stageNo),
      layerCount: Math.min(10, 3 + Math.floor(stageNo / 2))
    };
  }

  return {
    chapterId,
    stageNo,
    viewTime: 7,
    actionTime: Math.max(10, 30 - stageNo),
    layerCount: Math.min(10, 3 + Math.floor(stageNo / 2))
  };
};
