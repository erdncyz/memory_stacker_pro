import { UserData, Language } from '../types';

const STORAGE_KEYS = {
  USER: 'memory_stacker_user',
  LANG: 'memory_stacker_lang'
};

export const storageService = {
  saveUser(user: UserData) {
    localStorage.setItem(STORAGE_KEYS.USER, JSON.stringify(user));
  },

  getUser(): UserData | null {
    const data = localStorage.getItem(STORAGE_KEYS.USER);
    if (!data) return null;
    const parsed = JSON.parse(data);
    // Tüm bölümler kilit açık
    if (!parsed.unlockedChapters) {
      parsed.unlockedChapters = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
    }
    // İlerleme durumu için varsayılan değerler
    if (!parsed.currentChapterId) {
      parsed.currentChapterId = 1;
    }
    if (!parsed.currentLevel) {
      parsed.currentLevel = 1;
    }
    return parsed;
  },

  unlockNextChapter(currentChapterId: number): void {
    const user = this.getUser();
    if (user) {
      const nextChapterId = currentChapterId + 1;
      if (nextChapterId <= 11 && !user.unlockedChapters.includes(nextChapterId)) {
        user.unlockedChapters.push(nextChapterId);
        this.saveUser(user);
      }
    }
  },

  saveProgress(chapterId: number, level: number): void {
    const user = this.getUser();
    if (user) {
      user.currentChapterId = chapterId;
      user.currentLevel = level;
      this.saveUser(user);
    }
  },

  // Language persistence
  saveLanguage(lang: Language) {
    localStorage.setItem(STORAGE_KEYS.LANG, lang);
  },

  getLanguage(): Language | null {
    const v = localStorage.getItem(STORAGE_KEYS.LANG);
    return (v === 'tr' || v === 'en') ? (v as Language) : null;
  }
};


