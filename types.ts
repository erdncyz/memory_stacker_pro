
export enum GamePhase {
  LOGIN = 'LOGIN',
  LOBBY = 'LOBBY',
  MEMORY_PHASE = 'MEMORY_PHASE',
  ACTION_PHASE = 'ACTION_PHASE',
  SUCCESS = 'SUCCESS',
  CHAPTER_COMPLETE = 'CHAPTER_COMPLETE',
  GAMEOVER = 'GAMEOVER',
}

export type Language = 'tr' | 'en';
export type GameMode = 'SINGLE';


export interface Chapter {
  id: number;
  name: { tr: string; en: string };
  items: string[];
  isMixed?: boolean;
  categories?: string[][];
  isMatching?: boolean;
  isPathFollowing?: boolean;
}

export interface LevelConfig {
  chapterId: number;
  stageNo: number;
  viewTime: number;
  actionTime: number;
  layerCount: number;
}

export interface UserData {
  username: string;
  highScore: number;
  unlockedChapters: number[];
  currentChapterId?: number;
  currentLevel?: number;
}




