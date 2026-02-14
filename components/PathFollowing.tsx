import React, { useState, useEffect, useCallback } from 'react';
import { Language } from '../types';

export interface PathFollowingProps {
  stageNo: number;
  onComplete: (success: boolean) => void;
  lang: Language;
  lives?: number;
  onBack?: () => void;
  onHome?: () => void;
}

interface PathCell {
  col: number;
  row: number;
  isInPath: boolean;
}

interface GameState {
  phase: 'menu' | 'show' | 'play' | 'result';
  correctPath: number[];
  userPath: number[];
  gridState: ('neutral' | 'correct' | 'incorrect' | 'highlight')[][];
  timeLeft: number;
  showPath: boolean;
  error: string;
}

// AI-powered path generation with complexity patterns
const generateAIPath = (stage: number, rows: number, cols: number): number[] => {
  const pathLength = Math.min(rows, 4 + stage); // 5-14 steps based on stage
  const path: number[] = [];
  let currentCol = Math.floor(Math.random() * cols) + 1; // Start at random column

  for (let i = 0; i < pathLength; i++) {
    path.push(currentCol);

    // AI decision logic for next move based on stage complexity
    if (i < pathLength - 1) {
      const complexity = Math.min(stage / 10, 1); // 0 to 1
      const randomFactor = Math.random();

      if (randomFactor < 0.3 * complexity) {
        // High complexity: random jump
        currentCol = Math.floor(Math.random() * cols) + 1;
      } else if (randomFactor < 0.6) {
        // Medium: move left or right
        const direction = Math.random() < 0.5 ? -1 : 1;
        currentCol = Math.max(1, Math.min(cols, currentCol + direction));
      } else {
        // Low: stay in same column
        // Keep currentCol as is
      }
    }
  }

  return path;
};

// Pre-generated AI paths for consistency - path length increases with each stage
// More challenging paths with complex patterns
const PATHS: { [key: number]: number[] } = {
  1: [2, 3, 2, 3, 2],                          // 5 steps - Alternating pattern
  2: [1, 3, 2, 4, 1, 3],                       // 6 steps - Wide jumps
  3: [4, 2, 4, 1, 3, 1, 4],                    // 7 steps - Cross pattern
  4: [3, 1, 4, 2, 4, 1, 3, 2],                 // 8 steps - Diagonal chaos
  5: [2, 4, 1, 4, 2, 3, 1, 3, 4],              // 9 steps - Random jumps
  6: [1, 4, 2, 3, 1, 4, 3, 2, 4, 1],           // 10 steps - Full range
  7: [3, 1, 4, 1, 3, 2, 4, 2, 1, 3, 4],        // 11 steps - Complex maze
  8: [4, 1, 3, 2, 4, 1, 2, 4, 3, 1, 4, 2],     // 12 steps - Expert jumps
  9: [2, 4, 1, 3, 4, 2, 1, 4, 3, 1, 2, 4, 3],  // 13 steps - Master chaos
  10: [1, 4, 2, 4, 1, 3, 4, 2, 1, 4, 3, 2, 4, 1] // 14 steps - Legendary maze
};

const GRID_COLS = 4;
const SHOW_TIME = 5; // 5 seconds to memorize path
const ACTION_TIME = 60; // 60 seconds to complete path

export const PathFollowing: React.FC<PathFollowingProps> = ({
  stageNo,
  onComplete,
  lang,
  lives = 3,
  onBack,
  onHome
}) => {
  // Grid rows based on path length (vertical layout)
  const currentPath = PATHS[Math.min(stageNo, 10)] || PATHS[10];
  const gridRows = currentPath.length;

  const [gameState, setGameState] = useState<GameState>({
    phase: 'menu',
    correctPath: currentPath,
    userPath: [],
    gridState: Array(gridRows).fill(null).map(() => Array(GRID_COLS).fill('neutral')),
    timeLeft: SHOW_TIME,
    showPath: true,
    error: ''
  });

  const [showNextPhaseButton, setShowNextPhaseButton] = useState<boolean>(false);

  // Reset game state when stage changes
  useEffect(() => {
    const newPath = PATHS[Math.min(stageNo, 10)] || PATHS[10];
    const newGridRows = newPath.length;

    setGameState({
      phase: 'menu',
      correctPath: newPath,
      userPath: [],
      gridState: Array(newGridRows).fill(null).map(() => Array(GRID_COLS).fill('neutral')),
      timeLeft: SHOW_TIME,
      showPath: true,
      error: ''
    });
  }, [stageNo]);

  // Initialize grid with path highlighting
  useEffect(() => {
    if (gameState.phase === 'show') {
      const newGridState: ('neutral' | 'correct' | 'incorrect' | 'highlight')[][] = Array(gridRows)
        .fill(null)
        .map(() => Array(GRID_COLS).fill('neutral'));

      gameState.correctPath.forEach((colValue, idx) => {
        const row = idx;
        const col = colValue - 1;
        if (row < gridRows && col >= 0 && col < GRID_COLS) {
          newGridState[row][col] = 'highlight';
        }
      });

      setGameState(prev => ({ ...prev, gridState: newGridState }));
    }
  }, [gameState.phase, gameState.correctPath]);

  // Show phase timer
  useEffect(() => {
    if (gameState.phase !== 'show') return;

    const timer = setTimeout(() => {
      if (gameState.timeLeft <= 1) {
        // Hide path and start play phase
        const newGridState: ('neutral' | 'correct' | 'incorrect' | 'highlight')[][] = Array(gridRows)
          .fill(null)
          .map(() => Array(GRID_COLS).fill('neutral'));

        setGameState(prev => ({
          ...prev,
          phase: 'play',
          timeLeft: ACTION_TIME,
          showPath: false,
          gridState: newGridState
        }));
      } else {
        setGameState(prev => ({ ...prev, timeLeft: prev.timeLeft - 1 }));
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [gameState.phase, gameState.timeLeft]);

  // Play phase timer
  useEffect(() => {
    if (gameState.phase !== 'play') return;

    const timer = setTimeout(() => {
      if (gameState.timeLeft <= 1) {
        // Time's up - check if completed
        if (gameState.userPath.length === gameState.correctPath.length) {
          completeGame(true);
        } else {
          setGameState(prev => ({
            ...prev,
            phase: 'result',
            error: lang === 'tr' ? 'Süre bitti!' : 'Time is up!'
          }));
          completeGame(false);
        }
      } else {
        setGameState(prev => ({ ...prev, timeLeft: prev.timeLeft - 1 }));
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [gameState.phase, gameState.timeLeft]);

  const handleCellClick = useCallback((col: number, row: number) => {
    if (gameState.phase !== 'play') return;

    const currentStep = gameState.userPath.length;
    const expectedCol = gameState.correctPath[currentStep] - 1;
    const expectedRow = currentStep;

    const newGridState = gameState.gridState.map(r => [...r]);

    if (col === expectedCol && row === expectedRow) {
      // Correct move
      newGridState[row][col] = 'correct';
      const newUserPath = [...gameState.userPath, col + 1];

      if (newUserPath.length === gameState.correctPath.length) {
        // Completed successfully - show next phase button
        setGameState(prev => ({
          ...prev,
          userPath: newUserPath,
          gridState: newGridState,
          phase: 'result'
        }));
        setShowNextPhaseButton(true);
      } else {
        setGameState(prev => ({
          ...prev,
          userPath: newUserPath,
          gridState: newGridState,
          error: ''
        }));
      }
    } else {
      // Wrong move - Decrease life and show error modal
      newGridState[row][col] = 'incorrect';
      setGameState(prev => ({
        ...prev,
        gridState: newGridState,
        phase: 'result',
        error: lang === 'tr' ? 'Yanlış seçim!' : 'Wrong choice!'
      }));
      // Notify parent to decrease lives
      onComplete(false);
    }
  }, [gameState, lang]);

  const completeGame = (success: boolean) => {
    setTimeout(() => {
      onComplete(success);
    }, 1500);
  };

  const handleReset = () => {
    setShowNextPhaseButton(false);
    setGameState({
      phase: 'show',
      correctPath: PATHS[Math.min(stageNo, 10)] || PATHS[10],
      userPath: [],
      gridState: Array(gridRows).fill(null).map(() => Array(GRID_COLS).fill('neutral')),
      timeLeft: SHOW_TIME,
      showPath: true,
      error: ''
    });
  };

  const handleNextPhase = () => {
    setShowNextPhaseButton(false);
    onComplete(true);
  };

  const translations = {
    tr: {
      stageTitle: `AŞAMA ${stageNo}: YOLUN İZİNİ SÜR`,
      memorize: 'Yolu 5 saniyede ezberlemelisin!',
      play: 'Hatırladığın yolu takip et!',
      correctPath: 'Doğru! Devam et!',
      wrongPath: 'Yanlış seçim!',
      success: 'TEBRİKLER! AŞAMA GEÇTIM!',
      failed: 'BAŞARISIZ! TEKRAR DENE!',
      timeUp: 'ZAMANIN BİTTİ!',
      stage: 'Aşama',
      nextStage: 'SONRAKİ AŞAMA',
      backToMenu: 'ANA MENÜYE DÖN',
      tryAgain: 'TEKRAR DENE',
      timeLeft: 'Kalan Süre'
    },
    en: {
      stageTitle: `STAGE ${stageNo}: FOLLOW THE PATH`,
      memorize: 'Memorize the path within 5 seconds!',
      play: 'Follow the path you remembered!',
      correctPath: 'Correct! Keep going!',
      wrongPath: 'Wrong choice!',
      success: 'CONGRATULATIONS! STAGE PASSED!',
      failed: 'FAILED! TRY AGAIN!',
      timeUp: 'TIME IS UP!',
      stage: 'Stage',
      nextStage: 'NEXT STAGE',
      backToMenu: 'BACK TO MENU',
      tryAgain: 'TRY AGAIN',
      timeLeft: 'Time Left'
    }
  };

  const t = translations[lang];

  return (
    <div
      className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden"
      style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 25%, #f093fb 50%, #4facfe 75%, #00f2fe 100%)',
        backgroundSize: '400% 400%',
        animation: 'gradient 15s ease infinite'
      }}
    >
      {/* Animated background overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div
          className="absolute inset-0 bg-[url('/single-player.png')] bg-cover bg-center opacity-15"
          aria-hidden="true"
        />
        {/* Playful animated bubbles */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-pink-500/30 rounded-full blur-3xl animate-pulse top-20 left-20"></div>
          <div className="absolute w-80 h-80 bg-cyan-500/30 rounded-full blur-3xl animate-pulse bottom-20 right-20 animation-delay-2000"></div>
          <div className="absolute w-64 h-64 bg-yellow-500/30 rounded-full blur-3xl animate-pulse top-1/3 right-1/3 animation-delay-4000"></div>
        </div>
      </div>
      {/* Faded overlay */}
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm"></div>

      <div className="relative z-10 stage-frame rounded-[24px]">
        <div className="stage-topbar">
          <div className="flex items-center gap-2">
            <button
              onClick={() => onHome?.()}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 border border-blue-400/30 text-slate-50 hover:scale-105 active:scale-95 transition-all"
              aria-label={lang === 'tr' ? 'Ana Sayfa' : 'Home'}
            >
              🏠
            </button>
            <button
              onClick={() => onBack?.()}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-purple-600 to-purple-700 border border-purple-400/30 text-white hover:scale-105 active:scale-95 transition-all font-bold text-2xl"
              aria-label={lang === 'tr' ? 'Geri' : 'Back'}
            >
              ←
            </button>
          </div>

          <div className="absolute left-1/2 transform -translate-x-1/2 flex flex-col items-center">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest leading-none">{lang === 'tr' ? 'Aşama' : 'Stage'}</span>
            <span className="text-xl font-orbitron font-bold text-cyan-300 leading-none">{stageNo}</span>
          </div>

          <div className="flex items-center gap-1 bg-slate-900/70 px-3 py-1.5 rounded-xl border border-slate-700/60">
            {[...Array(3)].map((_, i) => (
              <span key={i} className={`text-lg transition-all ${i < lives ? 'opacity-100' : 'opacity-30 grayscale'}`}>❤️</span>
            ))}
          </div>
        </div>

        <div className="stage-content relative z-10 w-full flex flex-col items-center justify-center">
        {/* Menu Screen */}
        {gameState.phase === 'menu' && (
          <div className="flex flex-col items-center justify-center gap-8">
            <div className="w-full">
              <div className="stage-section-title">
                <div>
                  <div className="stage-stage-label">{lang === 'tr' ? `Aşama ${stageNo}` : `Stage ${stageNo}`}</div>
                  <h1 className="stage-main-title">{lang === 'tr' ? 'Yolun İzini Sür' : 'Follow The Path'}</h1>
                </div>
              </div>
              <p className="text-base text-cyan-200 mb-6">{lang === 'tr' ? 'Yolu hatırla ve takip et!' : 'Remember and follow the path!'}</p>
            </div>

            {/* Stage info removed as it is in top bar */}

            <div className="stage-panel max-w-md">
              <h2 className="text-xl font-bold text-white mb-3">{lang === 'tr' ? 'Nasıl Oynanır?' : 'How to Play?'}</h2>
              <ul className="text-slate-300 space-y-2 text-sm">
                <li>✓ {lang === 'tr' ? '5 saniye yolu hatırla' : '5 seconds to memorize the path'}</li>
                <li>✓ {lang === 'tr' ? 'Yol görseli kaybolacak' : 'The path will disappear'}</li>
                <li>✓ {lang === 'tr' ? 'Hatırladığın yolu takip et' : 'Follow the path from memory'}</li>
                <li>✓ {lang === 'tr' ? 'Yanlış seçim can harcar' : 'Wrong choice costs a life'}</li>
                <li>✓ {lang === 'tr' ? 'Toplam 3 hakkınız var' : 'You have 3 lives in total'}</li>
                <li>✓ {lang === 'tr' ? 'Oyun 10 aşamadan oluşur' : 'The game has 10 stages'}</li>
              </ul>
            </div>

            <div className="flex flex-wrap gap-4 justify-center">
              <button
                onClick={() => {
                  setGameState(prev => ({ ...prev, phase: 'show' }));
                }}
                className="px-12 py-4 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white text-xl font-bold rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-lg"
              >
                🎮 {lang === 'tr' ? 'OYNA' : 'PLAY'}
              </button>
            </div>
          </div>
        )}

        {gameState.phase !== 'menu' && (
          <>
            {/* Header */}
            {/* Header - Simplified */}
            <div className="text-center mb-6">
              <div className="flex gap-4 justify-center text-lg text-cyan-300 font-bold mb-2">
                <span className="bg-slate-800/80 px-4 py-1 rounded-full border border-cyan-500/30">⏱️ {t.timeLeft}: {gameState.timeLeft}s</span>
              </div>
            </div>

            {/* Instruction */}
            <div className="mb-6 p-4 bg-blue-900/30 border border-blue-500/50 rounded-lg text-center">
              <p className="text-white text-lg">
                {gameState.phase === 'show' ? t.memorize : t.play}
              </p>
              {gameState.error && (
                <p className="text-red-400 text-lg font-bold mt-2">{gameState.error}</p>
              )}
            </div>

            {/* Grid */}
            <div className="mb-4 p-4 md:mb-8 md:p-8 bg-slate-800/50 rounded-xl border border-cyan-500/30">
              <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${GRID_COLS}, minmax(0, 1fr))` }}>
                {Array(gridRows).fill(null).map((_, row) =>
                  Array(GRID_COLS).fill(null).map((_, col) => {
                    const cellState = gameState.gridState[row]?.[col] || 'neutral';

                    let cellClass = 'w-16 h-16 md:w-20 md:h-20 rounded-2xl font-bold text-xl cursor-pointer relative transition-all duration-300 transform hover:scale-110 border-4 ';

                    if (gameState.phase === 'show') {
                      cellClass += cellState === 'highlight'
                        ? 'bg-gradient-to-br from-yellow-400 via-orange-400 to-pink-500 border-yellow-300 text-white shadow-[0_8px_32px_rgba(251,191,36,0.7)] animate-pulse'
                        : 'bg-gradient-to-br from-slate-600 to-slate-700 text-slate-400 border-slate-500/50 shadow-lg';
                    } else {
                      if (cellState === 'correct') {
                        cellClass += 'bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 border-emerald-300 text-white shadow-[0_8px_32px_rgba(16,185,129,0.7)] animate-bounce';
                      } else if (cellState === 'incorrect') {
                        cellClass += 'bg-gradient-to-br from-red-500 via-rose-600 to-pink-700 border-red-400 text-white shadow-[0_8px_32px_rgba(239,68,68,0.7)] animate-pulse';
                      } else {
                        cellClass += 'bg-gradient-to-br from-blue-400 via-cyan-400 to-teal-400 border-blue-300 text-white hover:from-blue-500 hover:via-cyan-500 hover:to-teal-500 shadow-[0_8px_24px_rgba(56,189,248,0.5)] hover:shadow-[0_12px_36px_rgba(56,189,248,0.7)]';
                      }
                    }

                    return (
                      <button
                        key={`${row}-${col}`}
                        onClick={() => handleCellClick(col, row)}
                        disabled={gameState.phase !== 'play'}
                        className={cellClass}
                      >
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Progress */}
            <div className="mb-8 text-center">
              <p className="text-cyan-300 text-lg mb-2">
                {lang === 'tr' ? 'İlerleme' : 'Progress'}: {gameState.userPath.length} / {gameState.correctPath.length}
              </p>
              <div className="w-64 h-2 bg-slate-700 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-blue-500 transition-all"
                  style={{
                    width: `${(gameState.userPath.length / gameState.correctPath.length) * 100}%`
                  }}
                />
              </div>
            </div>

            {/* Error Modal - Full Screen Overlay */}
            {gameState.phase === 'result' && gameState.error !== '' && gameState.userPath.length !== gameState.correctPath.length && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
                <div className="bg-gradient-to-br from-red-900/90 to-slate-900/90 p-6 md:p-12 rounded-3xl border-4 border-red-500 shadow-2xl shadow-red-500/50 max-w-md w-full mx-4 animate-drop">
                  <div className="text-center mb-8">
                    <div className="text-6xl md:text-8xl mb-4">❌</div>
                    <h2 className="text-2xl md:text-4xl font-bold text-red-400 mb-4">{t.failed}</h2>
                    <p className="text-xl text-red-200 mb-2">{gameState.error}</p>
                    <p className="text-sm text-slate-300 mb-4">
                      {lang === 'tr'
                        ? `${gameState.userPath.length}/${gameState.correctPath.length} adım tamamlandı`
                        : `${gameState.userPath.length}/${gameState.correctPath.length} steps completed`
                      }
                    </p>
                    {/* Lives Display */}
                    <div className="flex items-center justify-center gap-2 mb-4">
                      <span className="text-slate-300 text-sm">
                        {lang === 'tr' ? 'Kalan Can:' : 'Lives Left:'}
                      </span>
                      <div className="flex gap-1 text-2xl">
                        {Array.from({ length: 3 }).map((_, i) => (
                          <span key={i}>{i < lives ? '❤️' : '🖤'}</span>
                        ))}
                      </div>
                    </div>
                    {lives === 0 && (
                      <p className="text-yellow-400 text-sm font-bold">
                        {lang === 'tr' ? '⚠️ Canların bitti! İlk aşamaya dönüyorsun.' : '⚠️ Out of lives! Returning to first stage.'}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-col gap-4">
                    <button
                      onClick={() => {
                        handleReset();
                      }}
                      className="w-full px-8 py-4 bg-gradient-to-r from-orange-600 to-orange-500 hover:from-orange-500 hover:to-orange-400 text-white text-xl font-bold rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-lg"
                    >
                      🔄 {t.tryAgain}
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Success Modal - Full Screen Overlay */}
            {gameState.phase === 'result' && showNextPhaseButton && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-fadeIn">
                <div className="bg-gradient-to-br from-emerald-900/90 to-slate-900/90 p-6 md:p-12 rounded-3xl border-4 border-emerald-500 shadow-2xl shadow-emerald-500/50 max-w-md w-full mx-4 animate-drop">
                  <div className="text-center mb-8">
                    <div className="text-6xl md:text-8xl mb-4">✅</div>
                    <h2 className="text-2xl md:text-4xl font-bold text-emerald-400 mb-4">{t.success}</h2>
                    <p className="text-xl text-emerald-200 mb-2">
                      {lang === 'tr'
                        ? `Tüm yolu doğru takip ettiniz!`
                        : `You followed the entire path correctly!`
                      }
                    </p>
                    <p className="text-sm text-slate-300 mb-4">
                      {lang === 'tr'
                        ? `${gameState.correctPath.length} adımı başarıyla tamamladınız!`
                        : `You completed ${gameState.correctPath.length} steps successfully!`
                      }
                    </p>
                  </div>
                </div>
              </div>
            )}



            {/* Finish Button - Fixed at bottom */}
            {gameState.phase === 'result' && showNextPhaseButton && (
              <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-[60] animate-fadeIn">
                <button
                  onClick={handleNextPhase}
                  className="px-16 py-6 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-2xl font-bold rounded-xl transition-all transform hover:scale-105 active:scale-95 shadow-lg animate-pulse"
                >
                  {stageNo < 10 ? (lang === 'tr' ? '🎯 BİTİR' : '🎯 FINISH') : (lang === 'tr' ? '🏆 BİTİR' : '🏆 FINISH')}
                </button>
              </div>
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
};
