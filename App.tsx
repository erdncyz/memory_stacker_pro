
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { GamePhase, UserData, Chapter, LevelConfig, Language, GameMode } from './types';
import { CHAPTERS, COLOR_MAP, getLevelConfig, INITIAL_LIVES, CHECK_LIMIT_PER_CHAPTER, ITEM_TRANSLATIONS, SPORTS } from './constants';
import { storageService } from './services/storageService';
import { audioService } from './services/audioService';
import { MatchingMemory } from './components/MatchingMemory';
import { PathFollowing } from './components/PathFollowing';

const translations = {
  tr: {
    title: "MEMORY STACKER",
    brand: "Mind Tower",
    subtitle: "Hafızanın sınırlarını zorlamaya hazır mısın?",
    username: "Kullanıcı Adı",
    play: "GİRİŞ YAP",

    welcome: "Hoşgeldin",
    selectMode: "Oyun Modu Seç",
    singlePlayer: "Tek Oyunculu",
    competitive: "Yarışma Modu",
    createRoom: "Oda Oluştur",
    joinRoom: "Odaya Katıl",
    roomCode: "Oda Kodu",
    enterCode: "Kodu Girin",
    waitingOpponent: "Rakip Bekleniyor...",
    opponentJoined: "Rakip Bağlandı!",
    ready: "HAZIRIM",
    readyShort: "HAZIR",
    waitingShort: "BEKLENİYOR",
    waitingForHost: "Ev sahibinin oyunu başlatması bekleniyor...",
    startRace: "YARIŞI BAŞLAT",
    host: "EV SAHİBİ",
    guest: "MİSAFİR",
    score: "Skor",
    stage: "Aşama",
    chapter: "Bölüm",
    control: "Kontrol",
    targetStack: "HEDEF DİZİLİM",
    yourStack: "SENİN DİZİLİMİN",
    options: "SEÇENEKLER",
    undo: "GERİ AL",
    check: "KONTROL ET",
    finish: "BİTİR",
    nextStage: "SONRAKİ AŞAMA",
    gameOver: "OYUN BİTTİ",
    totalScore: "Toplam Skorun",
    record: "Rekorun",
    backToMenu: "ANA MENÜYE DÖN",
    goBack: "GERİ DÖN",
    copy: "KOPYALA",
    or: "VEYA",
    memoryPrompt: "Dizilimi aklında tut!",
    actionPrompt: "Şimdi dizmeye başla!",
    victory: "TEBRİKLER, KAZANDINIZ!",
    defeat: "MAĞLUP OLDUNUZ, TEKRAR DENE!",
    draw: "BERABERE!",
    roomCodeCopied: "Oda kodu kopyalandı!",
    opponentProgress: "Rakip İlerlemesi",
    perfectBonus: "Kusursuz seri bonusu!",
    wrongStack: "Yanlış dizilim!",
    noChecksLeft: "Kontrol hakkın kalmadı.",
    stage1: "TEMELLER",
    stage2: "KARMA",
    finalMastery: "Final Mastery! +1000",
    noLives: "Canın bitti! Baştan başlıyorsun.",
    progress: "Bölüm Seçimi",
    continue: "DEVAM ET",
    cancel: "VAZGEÇ",
    leaveRoom: "ODADAN AYRIL",
    opponentLeft: "Rakip odadan ayrıldı.",
    noDataYet: "Henüz veri yok.",
    chapterCompleted: "BÖLÜM TAMAMLANDI!",
    nextChapter: "SONRAKİ BÖLÜME GİT"
  },
  en: {
    title: "MEMORY STACKER",
    brand: "Mind Tower",
    subtitle: "Ready to push the limits of your memory?",
    username: "Username",
    play: "LOGIN",

    welcome: "Welcome",
    selectMode: "Select Game Mode",
    singlePlayer: "Single Player",
    competitive: "Competition Mode",
    createRoom: "Create Room",
    joinRoom: "Join Room",
    roomCode: "Room Code",
    enterCode: "Enter Code",
    waitingOpponent: "Waiting for Opponent...",
    opponentJoined: "Opponent Connected!",
    ready: "I'M READY",
    readyShort: "READY",
    waitingShort: "WAITING",
    waitingForHost: "Waiting for the host to start the game...",
    startRace: "START RACE",
    host: "HOST",
    guest: "GUEST",
    score: "Score",
    stage: "Stage",
    chapter: "Chapter",
    control: "Check",
    targetStack: "TARGET STACK",
    yourStack: "YOUR STACK",
    options: "OPTIONS",
    undo: "UNDO",
    check: "CHECK",
    finish: "FINISH",
    nextStage: "NEXT STAGE",
    gameOver: "GAME OVER",
    totalScore: "Total Score",
    record: "Record",
    backToMenu: "MAIN MENU",
    goBack: "GO BACK",
    copy: "COPY",
    or: "OR",
    memoryPrompt: "Memorize it!",
    actionPrompt: "Stack it!",
    victory: "CONGRATULATIONS, YOU WON!",
    defeat: "YOU LOST, TRY AGAIN!",
    draw: "IT'S A DRAW!",
    roomCodeCopied: "Room code copied!",
    opponentProgress: "Opponent Progress",
    perfectBonus: "Perfect streak bonus!",
    wrongStack: "Wrong sequence!",
    noChecksLeft: "No checks left.",
    stage1: "BASICS",
    stage2: "MIXED",
    finalMastery: "Final Mastery! +1000",
    noLives: "Out of lives! Starting over.",
    progress: "Chapter Selection",
    continue: "CONTINUE",
    cancel: "CANCEL",
    leaveRoom: "LEAVE ROOM",
    opponentLeft: "Opponent left the room.",
    noDataYet: "No data yet.",
    chapterCompleted: "CHAPTER COMPLETED!",
    nextChapter: "GO TO NEXT CHAPTER"
  }
};

const App: React.FC = () => {
  const [lang, setLang] = useState<Language>(storageService.getLanguage() ?? 'tr');
  const [user, setUser] = useState<UserData | null>(() => {
    const existing = storageService.getUser();
    if (existing) return existing;
    const guestUser: UserData = {
      username: 'Misafir',
      highScore: 0,
      unlockedChapters: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      currentChapterId: 1,
      currentLevel: 1
    };
    storageService.saveUser(guestUser);
    return guestUser;
  });
  const [phase, setPhase] = useState<GamePhase>(GamePhase.LOBBY);

  const t = translations[lang];

  const [currentChapter, setCurrentChapter] = useState<Chapter>(CHAPTERS[0]);
  const [currentLevel, setCurrentLevel] = useState<number>(1);
  const [lives, setLives] = useState<number>(INITIAL_LIVES);
  const [checksRemaining, setChecksRemaining] = useState<number>(CHECK_LIMIT_PER_CHAPTER);
  const [targetStack, setTargetStack] = useState<string[]>([]);
  const [userStack, setUserStack] = useState<string[]>([]);
  const [validationResults, setValidationResults] = useState<boolean[] | null>(null);
  const [timeLeft, setTimeLeft] = useState<number>(0);
  const [aiMessage, setAiMessage] = useState<string>("");
  const [showIntro, setShowIntro] = useState<boolean>(false);

  // Special Game Modes State
  const [matchingItems, setMatchingItems] = useState<string[]>([]);
  const [isMatchingGameActive, setIsMatchingGameActive] = useState<boolean>(false);
  const [matchingTransitionMessage, setMatchingTransitionMessage] = useState<string>("");
  const [isPathFollowingActive, setIsPathFollowingActive] = useState<boolean>(false);
  const [pathRetryToken, setPathRetryToken] = useState<number>(0);

  // UI State
  const [lastValidationByCheck, setLastValidationByCheck] = useState<boolean>(false);
  const [heroLoaded, setHeroLoaded] = useState<boolean>(false);
  const [modeHeroLoaded, setModeHeroLoaded] = useState<boolean>(false);
  const [singleHeroLoaded, setSingleHeroLoaded] = useState<boolean>(false);

  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // persist language choice
  useEffect(() => {
    storageService.saveLanguage(lang);
  }, [lang]);


  const getItemLabel = (item: string) => ITEM_TRANSLATIONS[item]?.[lang] || item;

  // helper: mark sport items to apply the special (teal-stroked) pill style
  const isSport = (item: string) => SPORTS.includes(item);

  // helper: detect numeric items — used to apply a darker pill specifically in the single-player "Sayılar" chapter
  const isNumber = (item: string) => /^\d+$/.test(item);

  const startLevel = useCallback((chapter: Chapter, levelNum: number, seed?: string[], showIntroScreen: boolean = true) => {
    setChecksRemaining(CHECK_LIMIT_PER_CHAPTER);

    // Handle path following game
    if (chapter.isPathFollowing) {
      setCurrentLevel(levelNum);
      setCurrentChapter(chapter);
      setIsPathFollowingActive(true);
      return;
    }

    // Handle matching game
    if (chapter.isMatching) {
      const config = getLevelConfig(chapter.id, levelNum);
      const shuffled = [...chapter.items].sort(() => Math.random() - 0.5);
      const selected = shuffled.slice(0, Math.min(config.layerCount, shuffled.length));
      setMatchingItems(selected);
      setMatchingTransitionMessage("");
      setIsMatchingGameActive(true);
      setCurrentLevel(levelNum);
      setCurrentChapter(chapter);
      return;
    }

    const config = getLevelConfig(chapter.id, levelNum);
    const newStack: string[] = seed || [];

    // Generate stack only if seed not provided
    if (!seed) {
      if (chapter.isMixed && chapter.categories) {
        for (let i = 0; i < config.layerCount; i++) {
          const catIdx = Math.floor(Math.random() * chapter.categories.length);
          const category = chapter.categories[catIdx];
          newStack.push(category[Math.floor(Math.random() * category.length)]);
        }
      } else {
        for (let i = 0; i < config.layerCount; i++) {
          newStack.push(chapter.items[Math.floor(Math.random() * chapter.items.length)]);
        }
      }


    }

    setTargetStack(newStack);
    setUserStack([]);
    setValidationResults(null);
    setPhase(GamePhase.MEMORY_PHASE);
    setTimeLeft(config.viewTime);
    setAiMessage(`${t.chapter} ${chapter.id} - ${t.stage} ${levelNum}: ${t.memoryPrompt}`);
    setShowIntro(showIntroScreen);
  }, [t]);



  const handleStartIntro = () => {
    const config = getLevelConfig(currentChapter.id, currentLevel);
    setTimeLeft(config.viewTime);
    setAiMessage(t.memoryPrompt);
    setShowIntro(false);
  };

  useEffect(() => {
    if (showIntro) {
      return () => { if (timerRef.current) clearTimeout(timerRef.current); };
    }
    if (timeLeft > 0 && (phase === GamePhase.MEMORY_PHASE || phase === GamePhase.ACTION_PHASE)) {
      timerRef.current = setTimeout(() => setTimeLeft(prev => prev - 1), 1000);
    } else if (timeLeft === 0) {
      if (phase === GamePhase.MEMORY_PHASE) {
        setPhase(GamePhase.ACTION_PHASE);
        setTimeLeft(15);
        setAiMessage(t.actionPrompt);
      } else if (phase === GamePhase.ACTION_PHASE) {
        handleFinish();
      }
    }
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [timeLeft, phase, t, showIntro]);





  useEffect(() => {
    if (phase !== GamePhase.MEMORY_PHASE && phase !== GamePhase.ACTION_PHASE && phase !== GamePhase.SUCCESS) {
      setShowIntro(false);
    }
  }, [phase]);





  const handleSelectItem = useCallback((item: string) => {
    audioService.playClick();
    setValidationResults(null);
    setUserStack(prev => [...prev, item]);
  }, []);

  const handleFinish = () => {
    const isCorrect = userStack.length === targetStack.length &&
      userStack.every((val, idx) => val === targetStack[idx]);

    if (isCorrect) {
      audioService.playSuccess();
      const maxStages = (currentChapter.id >= 3) ? 5 : 10;
      if (currentLevel >= maxStages) {
        // İlerleme durumunu kaydet - bölüm tamamlandı, sonraki bölümün 1. level'ine geç
        storageService.saveProgress(currentChapter.id + 1, 1);
        setPhase(GamePhase.CHAPTER_COMPLETE);
      } else {
        const nextLevel = currentLevel + 1;
        setCurrentLevel(nextLevel);
        // İlerleme durumunu kaydet
        // İlerleme durumunu kaydet
        storageService.saveProgress(currentChapter.id, nextLevel);
        setPhase(GamePhase.SUCCESS);
      }
    } else {
      audioService.playError();
      const newLives = lives - 1;
      setLives(newLives);
      if (newLives > 0) {
        setLastValidationByCheck(false);
        setValidationResults(userStack.map((item, idx) => item === targetStack[idx]));
        setTimeout(() => {
          setValidationResults(null);
          startLevel(currentChapter, currentLevel, undefined, false);
        }, 1500);
      } else {
        setAiMessage(t.noLives);
        setTimeout(() => {
          setPhase(GamePhase.GAMEOVER);
        }, 800);
      }
    }
  }


  const handleMatchingGameComplete = (success: boolean, _resetToStage1?: boolean) => {
    if (success) {
      audioService.playSuccess();
      // Matching game has 10 stages
      const maxStages = 10;
      if (currentLevel >= maxStages) {
        // Bölüm tamamlandı - Sonraki bölümü aç
        storageService.unlockNextChapter(currentChapter.id);
        setMatchingTransitionMessage(t.victory);
        setTimeout(() => {
          setIsMatchingGameActive(false);
          setMatchingTransitionMessage("");
          setPhase(GamePhase.CHAPTER_COMPLETE);
        }, 2000);
      } else {
        // Sonraki aşamaya geçiş - Hemen geç
        const nextLevel = currentLevel + 1;
        setCurrentLevel(nextLevel);
        // İlerleme durumunu kaydet
        // İlerleme durumunu kaydet
        storageService.saveProgress(currentChapter.id, nextLevel);
        startLevel(currentChapter, nextLevel);
        setMatchingTransitionMessage("");
      }
    } else {
      audioService.playError();

      const newLives = lives - 1;
      setLives(newLives);
      if (newLives > 0) {
        setTimeout(() => {
          startLevel(currentChapter, currentLevel);
        }, 800);
      } else {
        setMatchingTransitionMessage("");
        setTimeout(() => {
          setIsMatchingGameActive(false);
          setPhase(GamePhase.GAMEOVER);
        }, 800);
      }
    }
  };

  // Compare current user stack with the target and mark incorrect items.
  // Consumes one check from the chapter's allowance (reset per chapter).
  const handleCheck = () => {
    if (phase !== GamePhase.ACTION_PHASE || userStack.length === 0) return;
    if (checksRemaining <= 0) {
      audioService.playError();
      setAiMessage(t.noChecksLeft);
      setTimeout(() => setAiMessage(''), 1200);
      return;
    }

    audioService.playClick();
    setLastValidationByCheck(true);
    const results = targetStack.map((val, idx) => userStack[idx] === val);
    setValidationResults(results);
    setChecksRemaining(prev => Math.max(0, prev - 1));

    // feedback sound
    if (results.every(Boolean)) audioService.playSuccess();
    else audioService.playError();

    // clear markers after short delay so player can correct their stack
    setTimeout(() => setValidationResults(null), 2000);
  };

  const resetToMenu = () => {
    setPhase(GamePhase.LOBBY);
    setLives(INITIAL_LIVES);
    setChecksRemaining(CHECK_LIMIT_PER_CHAPTER);
    setCurrentLevel(1);
  };

  const handleBackFromMatchingGame = () => {
    setIsMatchingGameActive(false);
    setMatchingTransitionMessage("");
    setCurrentLevel(1);
    setPhase(GamePhase.LOBBY);
  };

  const handleHomeFromMatchingGame = () => {
    setIsMatchingGameActive(false);
    setMatchingTransitionMessage("");
    resetToMenu();
  };

  const handlePathFollowingComplete = (success: boolean) => {
    if (success) {
      audioService.playSuccess();
      // Path following has 10 stages
      const maxStages = 10;
      if (currentLevel >= maxStages) {
        // Chapter complete - Sonraki bölümü aç
        storageService.unlockNextChapter(currentChapter.id);
        setIsPathFollowingActive(false);
        setPhase(GamePhase.CHAPTER_COMPLETE);
      } else {
        // Move to next stage immediately (component already waited 2 seconds)
        const nextLevel = currentLevel + 1;
        setCurrentLevel(nextLevel);
        // İlerleme durumunu kaydet
        storageService.saveProgress(currentChapter.id, nextLevel);
        startLevel(currentChapter, nextLevel);
      }
    } else {
      audioService.playError();
      const newLives = lives - 1;
      setLives(newLives);
      if (newLives > 0) {
        setTimeout(() => {
          setPathRetryToken(prev => prev + 1);
        }, 800);
      } else {
        setTimeout(() => {
          setIsPathFollowingActive(false);
          setPhase(GamePhase.GAMEOVER);
        }, 800);
      }
    }
  };

  const handleBackFromPathFollowing = () => {
    setIsPathFollowingActive(false);
    setCurrentLevel(1);
    setPhase(GamePhase.LOBBY);
  };

  const handleHomeFromPathFollowing = () => {
    setIsPathFollowingActive(false);
    resetToMenu();
  };

  const handleChapterSelect = (chapter: Chapter) => {
    setCurrentChapter(chapter);
    setCurrentLevel(1);
    setLives(INITIAL_LIVES);
    setChecksRemaining(CHECK_LIMIT_PER_CHAPTER);
    // İlerleme durumunu kaydet
    storageService.saveProgress(chapter.id, 1);
    startLevel(chapter, 1);
  };

  const handleReplayFromStart = () => {
    setLives(INITIAL_LIVES);
    setChecksRemaining(CHECK_LIMIT_PER_CHAPTER);
    setCurrentLevel(1);
    setIsMatchingGameActive(false);
    setIsPathFollowingActive(false);
    startLevel(currentChapter, 1, undefined, true);
  };

  // updated: larger hit target, stronger weight and subtle elevation for better readability
  const cubeBaseStyle = "w-full h-14 md:h-16 rounded-2xl shadow-[0_8px_24px_rgba(0,0,0,0.3)] flex items-center justify-center font-extrabold text-center px-4 mb-3 animate-drop transition-all duration-300 hover:scale-105 border-4 border-white/20 backdrop-blur-sm";
  const cubeTextStyle = "text-sm md:text-lg tracking-tight font-sans leading-tight text-white drop-shadow-sm";

  // Render matching game
  if (isMatchingGameActive && currentChapter.isMatching) {
    const config = getLevelConfig(currentChapter.id, currentLevel);
    return (
      <MatchingMemory
        items={matchingItems}
        viewTime={config.viewTime}
        actionTime={config.actionTime}
        onComplete={handleMatchingGameComplete}
        lang={lang}
        stageNo={currentLevel}
        lives={lives}
        chapterId={currentChapter.id}
        transitionMessage={matchingTransitionMessage}

        onBack={handleBackFromMatchingGame}
        onHome={handleHomeFromMatchingGame}
      />
    );
  }

  // Render path following game
  if (isPathFollowingActive && currentChapter.isPathFollowing) {
    return (
      <PathFollowing
        stageNo={currentLevel}
        onComplete={handlePathFollowingComplete}
        lang={lang}
        lives={lives}
        restartToken={pathRetryToken}
        onBack={handleBackFromPathFollowing}
        onHome={handleHomeFromPathFollowing}
      />
    );
  }

  const isChapterOneScreen = (phase === GamePhase.MEMORY_PHASE || phase === GamePhase.ACTION_PHASE || phase === GamePhase.SUCCESS)
    && currentChapter.id === 1;
  const singlePlayerBgImage = isChapterOneScreen ? '/1bolum.png' : '/single-player.png';
  const singlePlayerBgOpacity = isChapterOneScreen ? 'opacity-40' : 'opacity-100';

  return (
    <div className={`relative z-10 min-h-[100dvh] ${phase === GamePhase.LOGIN ? 'bg-white' : 'bg-slate-900'} flex flex-col items-center ${(phase === GamePhase.LOGIN || phase === GamePhase.GAMEOVER || phase === GamePhase.CHAPTER_COMPLETE) ? 'justify-center' : 'justify-start'} p-2 sm:p-4 overflow-x-hidden`}>

      {/* full-viewport hero background for the LOGIN screen */}
      {phase === GamePhase.LOGIN && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          {/* white page background (ensures transparent/letterboxed areas appear white) */}
          <div className="absolute inset-0 bg-white" aria-hidden="true" />

          {/* always-available PNG background (use the uploaded PNG as primary) */}
          <div className="absolute inset-0 bg-[url('/hero-login.png')] bg-cover bg-center opacity-70 transition-opacity duration-300 hero-bg-fallback" aria-hidden="true" />

          <img
            src="/hero-login.png"
            alt=""
            aria-hidden="true"
            className={`hero-img w-full h-full object-cover transition-transform transition-opacity duration-700 ${heroLoaded ? 'opacity-70 scale-100' : 'opacity-0 scale-105'}`}
            onLoad={() => setHeroLoaded(true)}
            onError={() => {
              // PNG failed to load — keep heroLoaded false so a plain white background is visible
              setHeroLoaded(false);
            }}
          />

          {/* remove dark gradient & vignette on the LOGIN screen per design — keep elements but force transparent so they can be re-used later */}
          <div className={`absolute inset-0 transition-opacity duration-700 ${heroLoaded ? 'opacity-0' : 'opacity-0'}`} aria-hidden="true" />
          <div className="absolute inset-0 pointer-events-none opacity-0" aria-hidden="true" />
        </div>
      )}

      {/* full-viewport hero background for the MODE_SELECT screen (uses uploaded PNG the same way as the login hero) */}


      {/* full-viewport hero background for SINGLE-PLAYER screens (uses `public/single-player.png` and mirrors the login placement) */}
      {phase !== GamePhase.LOGIN && (
        <div className="fixed inset-0 z-0 pointer-events-none">
          {/* Colorful gradient background */}
          <div className="absolute inset-0 bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900" aria-hidden="true" />

          {/* always-available PNG background (primary) */}
          <div
            className={`absolute inset-0 bg-cover bg-center transition-opacity duration-300 hero-bg-fallback ${singlePlayerBgOpacity}`}
            style={{ backgroundImage: `url(${singlePlayerBgImage})` }}
            aria-hidden="true"
          />

          <img
            src={singlePlayerBgImage}
            alt=""
            aria-hidden="true"
            className={`hero-img w-full h-full object-cover transition-transform transition-opacity duration-700 ${singleHeroLoaded ? `${singlePlayerBgOpacity} scale-100` : 'opacity-0 scale-105'}`}
            onLoad={() => setSingleHeroLoaded(true)}
            onError={() => {
              // PNG failed to load — keep singleHeroLoaded false so the dark fallback remains
              setSingleHeroLoaded(false);
            }}
          />

          {/* modern soft overlay for readability + appeal across ages */}
          <div className="absolute inset-0" aria-hidden="true">
            <div className="absolute inset-0 bg-gradient-to-b from-black/25 via-black/10 to-black/35" />
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_20%_20%,rgba(59,130,246,0.18),transparent_45%),radial-gradient(circle_at_80%_30%,rgba(236,72,153,0.18),transparent_45%),radial-gradient(circle_at_50%_80%,rgba(16,185,129,0.16),transparent_45%)]" />
            {/* depth + playful glow blobs */}
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-cyan-400/15 blur-3xl rounded-full" />
            <div className="absolute top-1/3 -right-20 w-80 h-80 bg-pink-400/15 blur-3xl rounded-full" />
            <div className="absolute bottom-[-120px] left-1/4 w-[28rem] h-[28rem] bg-emerald-400/12 blur-[80px] rounded-full" />
            {/* subtle grain for texture */}
            <div className="absolute inset-0 opacity-[0.04] mix-blend-soft-light" style={{ backgroundImage: "url('data:image/svg+xml;utf8,<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"160\" height=\"160\" viewBox=\"0 0 160 160\"><filter id=\"n\"><feTurbulence type=\"fractalNoise\" baseFrequency=\"0.8\" numOctaves=\"2\" stitchTiles=\"stitch\"/></filter><rect width=\"160\" height=\"160\" filter=\"url(%23n)\" opacity=\"0.6\"/></svg>')" }} />
          </div>

          {/* subtle vignette to improve contrast for the gameplay UI */}
          <div className={`absolute inset-0 transition-opacity duration-700 ${singleHeroLoaded ? 'opacity-100' : 'opacity-0'}`} aria-hidden="true">
            <div className="absolute inset-0 bg-gradient-to-b from-black/10 via-transparent to-black/40 pointer-events-none" />
          </div>
        </div>
      )}

      {/* Unified Top Bar for Lobby */}
      {phase === GamePhase.LOBBY && (
        <div className="fixed top-0 left-0 w-full z-50 bg-[#3C3063] backdrop-blur-md border-b border-white/5 px-3 sm:px-4 py-2 sm:py-3 flex justify-between items-center shadow-lg" style={{ paddingTop: 'calc(8px + env(safe-area-inset-top, 0px))', paddingLeft: 'max(12px, env(safe-area-inset-left, 0px))', paddingRight: 'max(12px, env(safe-area-inset-right, 0px))' }}>
          <div className="flex items-center gap-2">
            <img src="/logo.png" alt="Memory Stacker Logo" className="h-12 sm:h-14 md:h-16 w-auto object-contain origin-left scale-125" />
          </div>

          <div className="flex items-center gap-3">

            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Language)}
              className="bg-slate-800 text-xs text-slate-200 rounded-full py-1.5 px-3 border border-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/50 cursor-pointer hover:bg-slate-700 transition-colors"
              aria-label="Language selector"
            >
              <option value="tr">🇹🇷 TR</option>
              <option value="en">🇬🇧 EN</option>
            </select>
          </div>
        </div>
      )}

      {/* spacer for fixed header */}
      {phase === GamePhase.LOBBY && <div className="w-full" style={{ height: 'calc(64px + env(safe-area-inset-top, 0px))' }}></div>}

      <div className={`w-full max-w-6xl flex flex-col items-center ${phase === GamePhase.LOBBY ? 'mt-4 sm:mt-6' : 'mt-0'} relative`}>

        {/* Old language selector removed */}







        {phase === GamePhase.LOBBY && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-10 w-full max-w-6xl animate-drop px-2 sm:px-4 md:px-0">
            <div className="bg-slate-800/90 backdrop-blur-xl p-4 sm:p-6 md:p-10 rounded-3xl border border-blue-500/40 hover:border-blue-500/60 transition-all hover:shadow-blue-500/15 hover:shadow-2xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-1 h-8 bg-gradient-to-b from-blue-400 to-cyan-500 rounded-full"></div>
                <div>
                  <div className="text-blue-300 text-xs font-bold uppercase tracking-wider opacity-75">Aşama 1</div>
                  <div className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text text-transparent uppercase tracking-tight">{t.stage1}</div>
                </div>
              </div>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">Temel kavramları öğrenin ve hafızanız geliştirin</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5">
                {CHAPTERS.slice(0, 4).map(chapter => (
                  <ChapterCard key={chapter.id} chapter={chapter} user={user} onClick={() => handleChapterSelect(chapter)} lang={lang} t={t} />
                ))}
              </div>
            </div>
            <div className="bg-slate-800/90 backdrop-blur-xl p-4 sm:p-6 md:p-10 rounded-3xl border border-purple-500/40 hover:border-purple-500/60 transition-all hover:shadow-purple-500/15 hover:shadow-2xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-1 h-8 bg-gradient-to-b from-purple-400 to-pink-500 rounded-full"></div>
                <div>
                  <div className="text-purple-300 text-xs font-bold uppercase tracking-wider opacity-75">Aşama 2</div>
                  <div className="text-2xl font-bold bg-gradient-to-r from-purple-400 to-pink-300 bg-clip-text text-transparent uppercase tracking-tight">{t.stage2}</div>
                </div>
              </div>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">Birden fazla kategoride ustalışın ve zorlukları aşın</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 md:gap-5">
                {CHAPTERS.slice(4, 8).map(chapter => (
                  <ChapterCard key={chapter.id} chapter={chapter} user={user} onClick={() => handleChapterSelect(chapter)} lang={lang} t={t} />
                ))}
              </div>
            </div>
            <div className="bg-slate-800/90 backdrop-blur-xl p-4 sm:p-6 md:p-10 rounded-3xl border border-emerald-500/40 hover:border-emerald-500/60 transition-all hover:shadow-emerald-500/15 hover:shadow-2xl">
              <div className="flex items-center gap-3 mb-8">
                <div className="w-1 h-8 bg-gradient-to-b from-emerald-400 to-cyan-500 rounded-full"></div>
                <div>
                  <div className="text-emerald-300 text-xs font-bold uppercase tracking-wider opacity-75">Aşama 3</div>
                  <div className="text-2xl font-bold bg-gradient-to-r from-emerald-400 to-cyan-300 bg-clip-text text-transparent uppercase tracking-tight">{lang === 'tr' ? 'EŞLEŞTİRME OYUNU' : 'MATCHING GAME'}</div>
                </div>
              </div>
              <p className="text-slate-400 text-xs mb-6 leading-relaxed">{lang === 'tr' ? 'Kartları eşleştirerek hafızanızı geliştirin' : 'Match cards and enhance your memory'}</p>
              <div className="grid grid-cols-1 gap-3 md:gap-5">
                {CHAPTERS.slice(8, 11).map(chapter => (
                  <ChapterCard key={chapter.id} chapter={chapter} user={user} onClick={() => handleChapterSelect(chapter)} lang={lang} t={t} />
                ))}
              </div>
            </div>
          </div>
        )}



        {(phase === GamePhase.MEMORY_PHASE || phase === GamePhase.ACTION_PHASE || phase === GamePhase.SUCCESS) && (
          <div
            className="w-full flex flex-col items-center gap-6 relative"

          >
            <div className="relative z-10 stage-frame rounded-[24px] flex flex-col">
              {/* Player Info Header */}
              {/* Unified Top Bar for Game Phase */}
              {/* Unified Top Bar for Game Phase */}
              <div className="stage-topbar">
                <div className="flex items-center gap-2">
                  <button
                    onClick={resetToMenu}
                    className="w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 border border-blue-400/30 text-slate-50 hover:scale-105 active:scale-95 transition-all"
                    aria-label={t.backToMenu}
                  >
                    🏠
                  </button>
                </div>

                <div className="absolute left-1/2 transform -translate-x-1/2 flex flex-col items-center">
                  <span className="text-[10px] text-slate-400 uppercase tracking-widest leading-none">{t.stage}</span>
                  <span className="text-xl font-orbitron font-bold text-blue-400 leading-none">{currentLevel}</span>
                </div>

                <div className="flex items-center gap-1 bg-slate-900/70 px-3 py-1.5 rounded-xl border border-slate-700/60">
                  {Array.from({ length: INITIAL_LIVES }).map((_, i) => (
                    <span key={i} className={`text-lg transition-all ${i < lives ? 'opacity-100' : 'opacity-30 grayscale'}`}>❤️</span>
                  ))}
                </div>
              </div>
              <div className="stage-content flex flex-col items-center gap-6">

                {showIntro ? (
                  <div className="w-full flex flex-col items-center gap-6">
                    <div className="w-full stage-section-title">
                      <div>
                        <div className="stage-stage-label">{lang === 'tr' ? `Aşama ${currentLevel}` : `Stage ${currentLevel}`}</div>
                        <div className="stage-main-title">{currentChapter.name[lang]}</div>
                      </div>
                    </div>
                    <div className="stage-panel max-w-md w-full text-center">
                      <h2 className="text-xl font-bold text-white mb-3">{lang === 'tr' ? 'Nasıl Oynanır?' : 'How to Play?'}</h2>
                      <ul className="text-slate-300 space-y-2 text-sm">
                      <li>✓ {lang === 'tr' ? 'Dizilimi 7 sn içinde aklında tut' : 'Memorize the sequence in 7 seconds'}</li>
                        <li>✓ {lang === 'tr' ? 'Seçeneklerden aynı sırayla diz' : 'Stack the same order from options'}</li>
                        <li>✓ {lang === 'tr' ? 'Kontrol et ve doğruysa bitir' : 'Check and finish when correct'}</li>
                        <li>✓ {lang === 'tr' ? 'Yanlış dizilim can harcar' : 'Wrong sequence costs a life'}</li>
                        <li>✓ {lang === 'tr' ? 'Toplam 3 hakkınız var' : 'You have 3 lives in total'}</li>
                        <li>✓ {lang === 'tr' ? 'Oyun 10 aşamadan oluşur' : 'The game has 10 stages'}</li>
                        <li>✓ {lang === 'tr' ? 'Dizilim aşağıdan yukarıya doğru yapılır' : 'Stacking is done from bottom to top'}</li>
                      </ul>
                    </div>
                    <button
                      onClick={handleStartIntro}
                      className="px-10 sm:px-12 py-4 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      🎮 {lang === 'tr' ? 'OYNA' : 'PLAY'}
                    </button>
                  </div>
                ) : (
                <>
                  {phase === GamePhase.MEMORY_PHASE && (
                    <div className="px-4 py-2 rounded-full bg-slate-900/70 border border-cyan-400/40 text-cyan-200 font-bold text-sm">
                      ⏱️ {lang === 'tr' ? `Gösterim geri sayım: ${timeLeft}s` : `Display countdown: ${timeLeft}s`}
                    </div>
                  )}
                  {phase === GamePhase.ACTION_PHASE && (
                    <div className="px-4 py-2 rounded-full bg-slate-900/70 border border-amber-400/40 text-amber-200 font-bold text-sm">
                      ⏱️ {lang === 'tr' ? `Seçim geri sayım: ${timeLeft}s` : `Selection countdown: ${timeLeft}s`}
                    </div>
                  )}
                  <div className="glass px-6 py-3 rounded-2xl border-l-4 border-blue-500 max-w-lg text-center shadow-xl">
                    <p className="text-base sm:text-lg font-bold italic text-slate-100">{aiMessage || (phase === GamePhase.MEMORY_PHASE ? t.memoryPrompt : t.actionPrompt)}</p>
                  </div>

                    <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-center md:items-start justify-center w-full min-h-0 md:min-h-[450px]">
                      {(phase === GamePhase.MEMORY_PHASE || phase === GamePhase.SUCCESS) && (
                        <div className="flex flex-col items-center gap-2 w-full max-w-[220px] md:w-48 animate-drop">
                          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">{t.targetStack}</h3>
                          <div className="flex flex-col-reverse w-full min-h-[220px] md:min-h-[350px] bg-slate-800/50 rounded-2xl p-3 md:p-4 border-2 border-dashed border-slate-700">
                            {targetStack.map((item, idx) => (
                              <div key={idx} className={`${cubeBaseStyle} ${isNumber(item) && currentChapter.id === 2 ? 'number-cube--dark' : ''} ${COLOR_MAP[item]} ${cubeTextStyle}`}>{getItemLabel(item)}</div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(phase === GamePhase.ACTION_PHASE || phase === GamePhase.SUCCESS) && (
                        <div className="flex flex-col items-center gap-2 w-full max-w-[16rem] md:w-64 animate-drop">
                          <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">{t.yourStack}</h3>
                          <div className="flex flex-col-reverse w-full min-h-[220px] md:min-h-[400px] bg-gradient-to-br from-purple-900/30 via-blue-900/30 to-cyan-900/30 rounded-3xl p-3 md:p-6 border-4 border-purple-500/30 shadow-[0_0_50px_rgba(168,85,247,0.2)] relative backdrop-blur-xl">
                            {userStack.map((item, idx) => {
                              const isValidated = !!validationResults && typeof validationResults[idx] === 'boolean';
                              const isCorrect = isValidated && validationResults![idx] === true;
                              const isWrong = isValidated && validationResults![idx] === false;

                              const showGreen = isCorrect && lastValidationByCheck;
                              const showRed = isWrong;

                              return (
                                <div
                                  key={idx}
                                  className={`${cubeBaseStyle} ${isNumber(item) && currentChapter.id === 2 ? 'number-cube--dark' : ''} ${COLOR_MAP[item]} ${cubeTextStyle} ${showRed ? 'animate-shake ring-4 ring-red-500/60' : ''} ${showGreen ? 'ring-4 ring-emerald-400/40 bg-emerald-900/5' : ''}`}
                                >
                                  {getItemLabel(item)}

                                  {showRed && (
                                    <span className="absolute -right-9 w-8 h-8 rounded-full bg-red-600 text-white text-lg font-black flex items-center justify-center shadow-lg shadow-red-500/60 ring-2 ring-red-300/60">✕</span>
                                  )}

                                  {showGreen && (
                                    <span className="absolute -right-8 text-emerald-400 text-2xl font-bold">✓</span>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                      {phase === GamePhase.ACTION_PHASE && (
                        <div className="flex flex-col gap-4 w-full max-w-sm animate-drop">
                          <h3 className="text-[10px] font-bold text-slate-500 uppercase tracking-widest text-center md:text-left">{t.options}</h3>
                          <div className="flex flex-col gap-4">
                            {currentChapter.isMixed && currentChapter.categories ? (
                              <div className="flex flex-col gap-4">
                                {currentChapter.categories.map((cat, catIdx) => (
                                  <div key={catIdx} className="bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-xl p-4 rounded-2xl border-2 border-cyan-500/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)] selection-panel">
                                    <div className="grid grid-cols-3 gap-3">
                                      {cat.map((item, idx) => (
                                        <button
                                          key={idx}
                                          onClick={() => handleSelectItem(item)}
                                          aria-pressed={userStack.includes(item)}
                                          className={`item-btn ${isNumber(item) && currentChapter.id === 2 ? 'item-btn--number' : ''} ${isSport(item) ? 'item-btn--sport' : ''} ${userStack.includes(item) ? 'item-btn--selected' : 'item-btn--idle'} ${COLOR_MAP[item]} ${cubeTextStyle}`}
                                        >
                                          <span className="item-label">{getItemLabel(item)}</span>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            ) : (
                              <div className="grid grid-cols-3 gap-3 bg-gradient-to-br from-slate-800/60 to-slate-900/60 backdrop-blur-xl p-4 rounded-2xl border-2 border-cyan-500/20 shadow-[0_8px_32px_rgba(0,0,0,0.3)] selection-panel">
                                {currentChapter.items.map((item, idx) => (
                                  <button
                                    key={idx}
                                    onClick={() => handleSelectItem(item)}
                                    aria-pressed={userStack.includes(item)}
                                    className={`item-btn ${isSport(item) ? 'item-btn--sport' : ''} ${userStack.includes(item) ? 'item-btn--selected' : 'item-btn--idle'} ${COLOR_MAP[item]} ${cubeTextStyle}`}
                                  >
                                    <span className="item-label">{getItemLabel(item)}</span>
                                  </button>
                                ))}
                              </div>
                            )}
                            <div className="space-y-3">
                              <button onClick={() => { setUserStack(prev => prev.slice(0, -1)); setValidationResults(null); }} className="w-full py-3 rounded-xl font-bold bg-gradient-to-r from-slate-700 to-slate-600 hover:from-slate-600 hover:to-slate-500 text-white border-2 border-slate-500/30 shadow-lg hover:shadow-xl transition-all hover:scale-105 active:scale-95 text-xs uppercase tracking-widest">{t.undo}</button>

                              <div className="flex gap-3">
                                <div className="flex-1">
                                  <button
                                    onClick={handleCheck}
                                    disabled={userStack.length === 0 || checksRemaining <= 0}
                                    className={`w-full py-4 px-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl font-extrabold text-base shadow-[0_8px_24px_rgba(6,182,212,0.4)] hover:shadow-[0_12px_32px_rgba(6,182,212,0.6)] border-2 border-cyan-300/30 transition-all active:scale-95 focus:ring-4 focus:ring-cyan-300/50`}
                                    aria-live="polite"
                                    aria-pressed="false"
                                    title={`${t.check} — ${checksRemaining}/${CHECK_LIMIT_PER_CHAPTER}`}
                                  >
                                    {t.check}
                                    <span className="ml-3 inline-block bg-cyan-900/50 text-xs font-mono px-2 py-1 rounded-xl text-white border border-cyan-400/30">{checksRemaining}/{CHECK_LIMIT_PER_CHAPTER}</span>
                                  </button>
                                </div>

                                <div className="flex-1">
                                  <button onClick={handleFinish} disabled={userStack.length === 0} className="w-full py-4 bg-gradient-to-r from-emerald-500 to-green-600 hover:from-emerald-400 hover:to-green-500 disabled:opacity-40 disabled:cursor-not-allowed rounded-2xl font-bold text-lg shadow-[0_8px_24px_rgba(16,185,129,0.4)] hover:shadow-[0_12px_32px_rgba(16,185,129,0.6)] border-2 border-emerald-300/30 transition-all active:scale-95">{t.finish}</button>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {phase === GamePhase.SUCCESS && (
                      <div className="mt-8 animate-drop">
                        <button onClick={() => startLevel(currentChapter, currentLevel, undefined, false)} className="px-9 sm:px-12 py-4 sm:py-5 bg-blue-600 hover:bg-blue-500 rounded-2xl font-bold text-lg sm:text-2xl animate-bounce shadow-xl border-b-4 border-blue-800">{t.nextStage} →</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {phase === GamePhase.CHAPTER_COMPLETE && (
          <div className="glass p-6 sm:p-12 rounded-3xl text-center max-w-2xl w-full border-t-4 border-emerald-500 shadow-2xl animate-drop">
            <div className="space-y-8">
              <div className="text-6xl sm:text-8xl mb-4">🎉</div>
              <h2 className="text-3xl sm:text-5xl font-orbitron font-bold tracking-tighter text-emerald-400">
                {t.chapterCompleted}
              </h2>

              <div className="bg-emerald-500/10 p-6 rounded-2xl border border-emerald-500/20">
                <p className="text-slate-300 text-lg font-bold">{currentChapter.name[lang]}</p>
                <p className="text-slate-500 text-sm mt-2">{t.chapter} {currentChapter.id}</p>
              </div>

              <button
                onClick={() => {
                  setCurrentLevel(1);
                  setLives(INITIAL_LIVES);
                  setUserStack([]);
                  setUser(storageService.getUser());
                  setPhase(GamePhase.LOBBY);
                }}
                className="w-full bg-emerald-600 hover:bg-emerald-500 p-4 sm:p-5 rounded-2xl font-bold text-base sm:text-xl shadow-lg border-b-4 border-emerald-800 hover:scale-105 active:scale-95 transition-transform"
              >
                {t.nextChapter} →
              </button>
            </div>
          </div>
        )}



        {phase === GamePhase.GAMEOVER && (
          <div className="glass p-6 sm:p-12 rounded-3xl text-center max-w-md w-full border-t-4 border-red-500 shadow-2xl animate-drop">
            <h2 className="text-3xl sm:text-5xl font-orbitron font-bold text-red-500 mb-4 tracking-tighter">{t.gameOver}</h2>
            <div className="space-y-3">
              <button onClick={handleReplayFromStart} className="w-full bg-emerald-600 hover:bg-emerald-500 p-4 sm:p-5 rounded-2xl font-bold text-base sm:text-xl shadow-lg border-b-4 border-emerald-800 hover:scale-105 active:scale-95 transition-transform">
                {lang === 'tr' ? 'TEKRAR OYNA' : 'PLAY AGAIN'}
              </button>
              <button onClick={resetToMenu} className="w-full bg-blue-600 hover:bg-blue-500 p-4 sm:p-5 rounded-2xl font-bold text-base sm:text-xl shadow-lg border-b-4 border-blue-800 hover:scale-105 active:scale-95 transition-transform">{t.backToMenu}</button>
            </div>
          </div>
        )}
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }

        /* HERO background / cropping helpers ------------------------------------------------- */
        .hero-img {
          object-fit: cover;
          /* tuned for the provided artwork: show the artwork more to the left so title appears left-of-center */
          object-position: 32% 34%;
          transform-origin: center;
          will-change: transform, opacity;
          backface-visibility: hidden;
          max-height: 120vh; /* avoid extreme vertical crop on very tall viewports */
        }

        /* fallback background positioning for SVG fallback */
        .hero-bg-fallback { background-position: 32% 34%; background-size: cover; }

        /* tablet / desktop: prioritize left area of the artwork so title sits beside the card */
        @media (min-width: 1024px) {
          .hero-img { object-position: 30% 36%; }
          .hero-bg-fallback { background-position: 30% 36%; }
        }

        /* mobile: show slightly lower portion so card doesn't overlap important artwork */
        @media (max-width: 768px) {
          .hero-img { object-position: 50% 48%; transform: scale(1.02); }
          .hero-bg-fallback { background-position: 50% 48%; }
        }

        /* subtle reduce of busy-ness near the card area */
        .glass { --tw-backdrop-blur: 8px; }

        /* Selection panel & item buttons - modern, readable, theme-aware */
        .selection-panel {
          background-image: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01));
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.02), 0 18px 48px rgba(2,6,23,0.56);
          border-radius: 22px;
          position: relative;
          overflow: visible;
          border: 1px solid rgba(255,255,255,0.02);
          padding: 10px;
        }
        .selection-panel::before {
          /* stronger teal inner stroke for the panel */
          content: '';
          position: absolute;
          inset: 10px;
          border-radius: 18px;
          border: 1px solid rgba(6,182,212,0.06);
          pointer-events: none;
          mix-blend-mode: overlay;
        }

        .item-btn {
          position: relative;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 1rem;
          min-height: 72px;
          padding: 1rem 1.6rem;
          border-radius: 20px;
          font-weight: 900;
          font-size: 1.12rem;
          letter-spacing: -0.02em;
          color: #fbfdff;
          text-shadow: 0 3px 8px rgba(0,0,0,0.4);
          transition: all .3s cubic-bezier(.2,.9,.2,1);
          box-shadow: 0 8px 24px rgba(0,0,0,0.3), inset 0 1px 0 rgba(255,255,255,0.1);
          border: 3px solid rgba(255,255,255,0.15);
          backdrop-filter: blur(12px) saturate(150%);
          overflow: visible;
          margin-bottom: 12px;
        }

        /* explicit sport-pill class (guarantees consistent look regardless of Tailwind utilities) */
        .item-btn--sport {
          background: linear-gradient(180deg, rgba(10,16,28,0.95), rgba(15,23,34,0.9));
          box-shadow: 0 32px 80px rgba(2,6,23,0.78), inset 0 1px 0 rgba(255,255,255,0.02);
          border-color: rgba(6,182,212,0.14) !important;
          color: #ffffff;
        }
        .item-btn--sport::before {
          /* crisp inner teal stroke */
          content: '';
          position: absolute;
          inset: 10px;
          border-radius: 20px;
          border: 1px solid rgba(6,182,212,0.22);
          pointer-events: none;
          mix-blend-mode: overlay;
        }

        /* UNIFIED, dark-blue number surface used everywhere numbers appear */
        .item-btn--number {
          background: linear-gradient(180deg, #071033 0%, #071a3a 100%);
          color: #f8fafc !important;
          border-color: rgba(59,130,246,0.18) !important; /* blue-500-ish */
          box-shadow: 0 36px 84px rgba(2,6,23,0.76), inset 0 1px 0 rgba(255,255,255,0.02);
        }
        .item-btn--number::before {
          content: '';
          position: absolute;
          inset: 10px;
          border-radius: 20px;
          border: 1px solid rgba(99,102,241,0.06);
          pointer-events: none;
          mix-blend-mode: overlay;
        }

        /* stacked cubes (target / user) should match the option-pill color exactly */
        .number-cube--dark {
          background: linear-gradient(180deg, #071033 0%, #071a3a 100%) !important;
          color: #f8fafc !important;
          border-color: rgba(59,130,246,0.22) !important;
          box-shadow: 0 44px 110px rgba(2,6,23,0.78) !important;
        }
        .number-cube--dark::after {
          content: '';
          position: absolute;
          inset: 0;
          border-radius: 16px;
          box-shadow: inset 0 1px 0 rgba(255,255,255,0.02);
          pointer-events: none;
        }

        .item-btn--idle:hover { 
          transform: translateY(-8px) scale(1.05); 
          filter: brightness(1.15) saturate(1.2); 
          box-shadow: 0 12px 32px rgba(0,0,0,0.4), 0 0 20px rgba(6,182,212,0.3); 
        }
        .item-btn:active { transform: translateY(-2px) scale(.98); }

        .item-btn--selected {
          transform: translateY(-8px) scale(1.05);
          box-shadow: 0 12px 36px rgba(6,182,212,0.5), 0 0 30px rgba(6,182,212,0.4), inset 0 1px 0 rgba(255,255,255,0.2);
          outline: none;
          border-color: rgba(6,182,212,0.6);
          filter: brightness(1.2) saturate(1.3);
        }

        .item-btn:focus-visible {
          outline: 3px solid rgba(6,182,212,0.18);
          outline-offset: 6px;
          box-shadow: 0 22px 60px rgba(6,182,212,0.08);
        }

        .item-label { display: inline-block; font-variant-numeric: tabular-nums; font-size: 1.12rem; line-height: 1; font-weight: 900; }

        @media (max-width: 640px) {
          .item-btn { min-height: 64px; padding: .9rem 1.1rem; border-radius: 18px; font-size: 1rem; }
          .item-btn--selected::after { width: 24px; height: 24px; }
        }

        /* --- Login card: liquid glassmorphism enhancements --- */
        .login-card {
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          background: linear-gradient(180deg, rgba(255,255,255,0.72), rgba(250,250,250,0.58));
          border: 1px solid rgba(255,255,255,0.5);
          backdrop-filter: blur(20px) saturate(140%);
          -webkit-backdrop-filter: blur(20px) saturate(140%);
          box-shadow: 0 30px 60px rgba(16,24,40,0.18), inset 0 1px 0 rgba(255,255,255,0.6);
          color: #071133; /* darker slate for better contrast */
          transition: transform .32s cubic-bezier(.2,.9,.2,1), box-shadow .32s ease, background .32s ease;
        }

        /* animated soft gradient layer to create a flowing (liquid) feel */
        .login-card::before {
          content: '';
          position: absolute;
          inset: -40% -20% -40% -20%;
          background: radial-gradient(600px 200px at 10% 20%, rgba(99,102,241,0.08), transparent 12%),
                      radial-gradient(500px 180px at 90% 80%, rgba(34,197,94,0.06), transparent 10%),
                      linear-gradient(120deg, rgba(99,102,241,0.04), rgba(59,130,246,0.03));
          transform: translate3d(0,0,0) rotate(0.001deg);
          filter: blur(14px) saturate(130%);
          animation: liquidShift 9s linear infinite;
          pointer-events: none;
          z-index: 0;
        }

        /* subtle glossy sheen that moves across the card */
        .login-card::after {
          content: '';
          position: absolute;
          left: -120%;
          top: -20%;
          width: 240%;
          height: 120%;
          background: linear-gradient(120deg, rgba(255,255,255,0.18) 0%, rgba(255,255,255,0.06) 40%, rgba(255,255,255,0.02) 60%, rgba(255,255,255,0.0) 100%);
          transform: skewX(-18deg);
          filter: blur(8px);
          opacity: 0.9;
          animation: sheenMove 2.8s ease-in-out infinite;
          pointer-events: none;
          z-index: 1;
        }

        /* make content sit above animated layers */
        .login-card > * { position: relative; z-index: 2; }

        .login-card:hover { transform: translateY(-6px) scale(1.006); box-shadow: 0 40px 80px rgba(16,24,40,0.22); }

        .login-input {
          background: linear-gradient(180deg, rgba(255,255,255,0.82), rgba(250,250,250,0.7));
          color: #071133;
          border: 1px solid rgba(11,22,50,0.06);
          box-shadow: inset 0 6px 18px rgba(10,20,40,0.04), 0 6px 18px rgba(2,6,23,0.04);
          transition: box-shadow .22s cubic-bezier(.2,.9,.2,1), transform .18s ease;
          backdrop-filter: blur(6px);
        }
        .login-input::placeholder { color: rgba(7,17,51,0.38); }
        .login-input:focus {
          outline: none;
          border-color: rgba(99,102,241,0.9);
          box-shadow: 0 12px 30px rgba(99,102,241,0.12), 0 0 0 6px rgba(99,102,241,0.06) inset;
          transform: translateY(-2px);
        }

        .login-btn {
          /* vibrant multi-color gradient with more prominent text */
          background: linear-gradient(90deg, #ff6b6b 0%, #f7b267 25%, #ffd93d 50%, #6be5b5 75%, #6b9cff 100%);
          background-size: 200% 100%;
          color: #fff;
          font-weight: 800;
          text-transform: uppercase;
          font-size: 1.03rem;
          letter-spacing: 0.9px;
          -webkit-text-stroke: 0.6px rgba(7,17,51,0.10);
          text-shadow: 0 8px 30px rgba(107,156,255,0.22), 0 2px 8px rgba(0,0,0,0.25);
          border-radius: 14px;
          box-shadow: 0 22px 60px rgba(107,156,255,0.16), inset 0 -6px 18px rgba(255,255,255,0.06);
          transition: transform .18s cubic-bezier(.2,.9,.2,1), box-shadow .18s ease, filter .14s ease, background-position .8s ease, text-shadow .18s ease;
          will-change: transform, background-position, text-shadow;
        }
        .login-btn:hover {
          background-position: 100% 50%;
          transform: translateY(-4px) scale(1.02);
          filter: brightness(1.04);
          text-shadow: 0 18px 48px rgba(107,156,255,0.28), 0 4px 12px rgba(0,0,0,0.28);
        }
        .login-btn:active { transform: translateY(-1px); box-shadow: 0 10px 28px rgba(59,130,246,0.16); }
        .login-btn:focus-visible {
          outline: none;
          box-shadow: 0 0 0 6px rgba(99,102,241,0.12), 0 20px 60px rgba(107,156,255,0.12);
        }
        @media (prefers-reduced-motion: reduce) {
          .login-btn { transition: none; background-position: 50% 50%; }
        }

        /* keyframes for liquid motion */
        @keyframes sheenMove { 0%{ left:-120%; } 50%{ left:20%; } 100%{ left:120%; } }
        @keyframes liquidShift { 0%{ transform: translateY(0) translateX(0) rotate(0deg); } 50%{ transform: translateY(-6px) translateX(4px) rotate(.3deg); } 100%{ transform: translateY(0) translateX(0) rotate(0deg); } }

        /* responsive: slightly more opaque on small screens for legibility */
        @media (max-width: 640px) {
          .login-card { background: linear-gradient(180deg, rgba(255,255,255,0.94), rgba(255,255,255,0.9)); box-shadow: 0 18px 40px rgba(16,24,40,0.16); border-radius: 20px; }
          .login-input { background: rgba(255,255,255,0.96); }
          .login-card::after { display: none; }
        }

        /* Mode select card: darker glass so the artwork shows through — echoes the login card's liquid feel */
        .mode-card {
          position: relative;
          overflow: hidden;
          border-radius: 28px;
          background: linear-gradient(180deg, rgba(15,23,42,0.48), rgba(15,23,42,0.32));
          border: 1px solid rgba(255,255,255,0.04);
          backdrop-filter: blur(18px) saturate(120%);
          -webkit-backdrop-filter: blur(18px) saturate(120%);
          box-shadow: 0 30px 60px rgba(2,6,23,0.6), inset 0 1px 0 rgba(255,255,255,0.02);
          color: #e6eef8;
          transition: transform .32s cubic-bezier(.2,.9,.2,1), box-shadow .32s ease, background .32s ease;
        }
        .mode-card::before {
          content: '';
          position: absolute;
          inset: -30% -10% -30% -10%;
          background: radial-gradient(420px 140px at 12% 22%, rgba(99,102,241,0.04), transparent 10%),
                      radial-gradient(380px 140px at 88% 78%, rgba(168,85,247,0.03), transparent 8%);
          filter: blur(12px) saturate(120%);
          animation: liquidShift 10s linear infinite;
          pointer-events: none;
          z-index: 0;
        }
        .mode-card::after {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01));
          mix-blend-mode: overlay;
          pointer-events: none;
          z-index: 1;
        }
        .mode-card > * { position: relative; z-index: 2; }
        .mode-card:hover { transform: translateY(-6px) scale(1.004); box-shadow: 0 44px 90px rgba(2,6,23,0.6); }

        /* individual mode option (cards) */
        .mode-option {
          background: linear-gradient(180deg, rgba(255,255,255,0.02), rgba(255,255,255,0.01));
          border-radius: 18px;
          padding: 1.9rem;
          box-shadow: inset 0 -6px 18px rgba(0,0,0,0.35), 0 10px 30px rgba(2,6,23,0.5);
          transition: transform .22s cubic-bezier(.2,.9,.2,1), box-shadow .22s ease, background .28s ease;
          backdrop-filter: blur(6px);
        }
        .mode-option:hover { transform: translateY(-6px) scale(1.02); box-shadow: 0 34px 70px rgba(2,6,23,0.6); }
        .mode-option .text-5xl { filter: drop-shadow(0 8px 24px rgba(0,0,0,0.45)); }

        @media (max-width: 640px) {
          .mode-card { padding: 1.25rem; border-radius: 18px; }
          .mode-option { padding: 1.25rem; border-radius: 14px; }
        }

        /* Competitive mode background overlay */
      `}</style>
    </div>
  );
};

// Chapter Card
const ChapterCard = ({ chapter, user, onClick, lang, t }: any) => {
  // Tüm bölümler kilit açık
  const isUnlocked = true;
  const chapterColors = [
    { bg: 'bg-blue-600/15', border: 'border-blue-500/40', text: 'text-blue-300', hover: 'hover:bg-blue-600/25 hover:border-blue-500/60' },
    { bg: 'bg-emerald-600/15', border: 'border-emerald-500/40', text: 'text-emerald-300', hover: 'hover:bg-emerald-600/25 hover:border-emerald-500/60' },
    { bg: 'bg-purple-600/15', border: 'border-purple-500/40', text: 'text-purple-300', hover: 'hover:bg-purple-600/25 hover:border-purple-500/60' },
    { bg: 'bg-pink-600/15', border: 'border-pink-500/40', text: 'text-pink-300', hover: 'hover:bg-pink-600/25 hover:border-pink-500/60' },
    { bg: 'bg-amber-600/15', border: 'border-amber-500/40', text: 'text-amber-300', hover: 'hover:bg-amber-600/25 hover:border-amber-500/60' },
    { bg: 'bg-cyan-600/15', border: 'border-cyan-500/40', text: 'text-cyan-300', hover: 'hover:bg-cyan-600/25 hover:border-cyan-500/60' },
    { bg: 'bg-violet-600/15', border: 'border-violet-500/40', text: 'text-violet-300', hover: 'hover:bg-violet-600/25 hover:border-violet-500/60' },
    { bg: 'bg-rose-600/15', border: 'border-rose-500/40', text: 'text-rose-300', hover: 'hover:bg-rose-600/25 hover:border-rose-500/60' }
  ];
  const colors = chapterColors[chapter.id % chapterColors.length];

  return (
    <button
      onClick={onClick}
      className={`relative overflow-hidden p-5 rounded-2xl border transition-all transform duration-300 group ${colors.bg} ${colors.border} ${colors.hover} hover:scale-105 shadow-lg hover:shadow-xl active:scale-95 cursor-pointer backdrop-blur-sm`}
    >
      {chapter.id === 1 && (
        <div
          className="absolute inset-0 bg-[url('/1bolum.png')] bg-cover bg-center opacity-30"
          aria-hidden="true"
        />
      )}
      <div className="text-left relative z-20">
        <div className={`text-[10px] font-bold ${colors.text} uppercase tracking-wider mb-2 opacity-90`}>{t.chapter} {chapter.id}</div>
        <div className="text-sm font-bold text-white leading-tight line-clamp-2">{chapter.name[lang]}</div>
      </div>
    </button>
  );
}

export default App;
