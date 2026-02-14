import React, { useState, useEffect, useCallback } from 'react';
import { Language } from '../types';

interface EmojiItem {
  emoji: string;
  id: string;
}

export interface MatchingMemoryProps {
  items: string[];
  viewTime: number;
  actionTime: number;
  onComplete: (success: boolean, resetToStage1?: boolean) => void;
  lang: Language;
  stageNo: number;
  chapterId?: number;
  transitionMessage?: string;

  onBack?: () => void;
  onHome?: () => void;
}

interface Card {
  id: number;
  item: EmojiItem;
  isRevealed: boolean;
  isMatched: boolean;
}

export const MatchingMemory: React.FC<MatchingMemoryProps> = ({
  items,
  viewTime,
  actionTime,
  onComplete,
  lang,
  stageNo,
  chapterId,
  transitionMessage,

  onBack,
  onHome
}) => {
  const findLabels: Record<string, { tr: string; en: string }> = {
    "🐶": { tr: "Köpek", en: "Dog" },
    "🐱": { tr: "Kedi", en: "Cat" },
    "🦁": { tr: "Aslan", en: "Lion" },
    "🐼": { tr: "Panda", en: "Panda" },
    "🦊": { tr: "Tilki", en: "Fox" },
    "🐨": { tr: "Koala", en: "Koala" },
    "0️⃣": { tr: "Sıfır", en: "Zero" },
    "1️⃣": { tr: "Bir", en: "One" },
    "2️⃣": { tr: "İki", en: "Two" },
    "3️⃣": { tr: "Üç", en: "Three" },
    "💻": { tr: "Laptop", en: "Laptop" },
    "📱": { tr: "Telefon", en: "Phone" },
    "⌚️": { tr: "Akıllı Saat", en: "Smart Watch" },
    "🎧": { tr: "Kulaklık", en: "Headphones" },
    "🚗": { tr: "Araba", en: "Car" },
    "🚙": { tr: "SUV", en: "SUV" },
    "🚕": { tr: "Taksi", en: "Taxi" },
    "🏎️": { tr: "Yarış Arabası", en: "Race Car" },
    "🚲": { tr: "Bisiklet", en: "Bicycle" },
    "🛴": { tr: "Scooter", en: "Scooter" },
    "🚀": { tr: "Roket", en: "Rocket" },
    "🚁": { tr: "Helikopter", en: "Helicopter" }
  };
  const getFindLabel = (emoji: string) => findLabels[emoji]?.[lang] || (lang === 'tr' ? 'Görsel' : 'Image');
  const [cards, setCards] = useState<Card[]>([]);
  const [phase, setPhase] = useState<'show' | 'play'>('show');
  const [timeLeft, setTimeLeft] = useState<number>(viewTime);
  const [selectedCards, setSelectedCards] = useState<number[]>([]);
  const [matchedPairs, setMatchedPairs] = useState<number>(0);
  const [message, setMessage] = useState<string>('');
  const [viewport, setViewport] = useState({ width: 1024, height: 768 });
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [wrongAttempts, setWrongAttempts] = useState<number>(3);
  const [showIntro, setShowIntro] = useState<boolean>(true);
  const [showNextPhaseButton, setShowNextPhaseButton] = useState<boolean>(false);
  const [showGameOverModal, setShowGameOverModal] = useState<boolean>(false);
  const [isResetting, setIsResetting] = useState<boolean>(false);
  const [targetItems, setTargetItems] = useState<EmojiItem[]>([]);
  const [foundTargets, setFoundTargets] = useState<string[]>([]);
  const isFindMode = chapterId === 11;

  // Initialize cards - create pairs with shuffling
  useEffect(() => {
    const initializeCards = () => {
      // Convert string emojis to Item objects
      const emojiItems: EmojiItem[] = items.map((emoji, idx) => ({
        emoji,
        id: `${emoji}-${idx}`
      }));

      // Create cards (pairs for matching mode, unique for find mode)
      const pairs: Card[] = [];
      if (isFindMode) {
        emojiItems.forEach((item) => {
          pairs.push({ id: Math.random(), item, isRevealed: false, isMatched: false });
        });
      } else {
        emojiItems.forEach((item) => {
          pairs.push({ id: Math.random(), item, isRevealed: false, isMatched: false });
          pairs.push({ id: Math.random(), item, isRevealed: false, isMatched: false });
        });
      }

      // Shuffle
      for (let i = pairs.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pairs[i], pairs[j]] = [pairs[j], pairs[i]];
      }

      // İlk açılışta tüm kartları aç
      setCards(pairs.map(card => ({ ...card, isRevealed: true })));
      setPhase('show');
      setTimeLeft(viewTime);
      setTargetItems([]);
      setFoundTargets([]);
    };

    initializeCards();
  }, [items, viewTime, stageNo, isFindMode]);

  // Reset wrong attempts only when returning to stage 1
  useEffect(() => {
    if (stageNo === 1) {
      setWrongAttempts(3);
      setShowIntro(true);
    } else {
      // Diğer aşamalarda intro'yu gösterme, hemen oyuna başla
      setShowIntro(false);
    }
  }, [stageNo]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const updateViewport = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    updateViewport();
    window.addEventListener('resize', updateViewport);
    return () => window.removeEventListener('resize', updateViewport);
  }, []);

  // Show phase timer - kartlar gösterilir, sonra kapanır
  useEffect(() => {
    if (phase !== 'show' || showIntro) return;

    const timer = setTimeout(() => {
      if (timeLeft <= 1) {
        // Kartları kapat ve oyun fazına geç
        setCards(prev => prev.map(card => ({ ...card, isRevealed: false })));
        setPhase('play');
        setTimeLeft(actionTime);
        setMessage('');
      } else {
        setTimeLeft(prev => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [phase, timeLeft, viewTime, actionTime, showIntro]);

  useEffect(() => {
    if (!isFindMode || phase !== 'play' || targetItems.length > 0) return;
    if (cards.length === 0) return;
    const targetCount = Math.min(cards.length, Math.max(3, 2 + stageNo));
    const shuffledTargets = [...cards]
      .map(card => card.item)
      .sort(() => Math.random() - 0.5)
      .slice(0, targetCount);
    setTargetItems(shuffledTargets);
    setFoundTargets([]);
  }, [cards, isFindMode, phase, stageNo, targetItems.length]);

  // Play phase timer
  useEffect(() => {
    if (phase !== 'play' || showIntro) return;

    const timer = setTimeout(() => {
      if (timeLeft <= 0) {
        // Time's up
        const allMatched = isFindMode
          ? targetItems.length > 0 && foundTargets.length === targetItems.length
          : cards.every(card => card.isMatched);
        onComplete(allMatched);
      } else {
        setTimeLeft(prev => prev - 1);
      }
    }, 1000);

    return () => clearTimeout(timer);
  }, [phase, timeLeft, cards, onComplete, showIntro, isFindMode, targetItems.length, foundTargets.length]);

  const handleCardClick = useCallback((clickedCardId: number) => {
    if (isProcessing || phase !== 'play') return;

    if (isFindMode) {
      const clickedCard = cards.find(c => c.id === clickedCardId);
      if (!clickedCard || clickedCard.isMatched) return;

      setIsProcessing(true);
      setCards(prev =>
        prev.map(card =>
          card.id === clickedCardId ? { ...card, isRevealed: true } : card
        )
      );

      const isTarget = targetItems.some(t => t.id === clickedCard.item.id);
      if (isTarget) {
        setMessage('✓ Doğru!');
        setCards(prev =>
          prev.map(card =>
            card.id === clickedCardId ? { ...card, isMatched: true, isRevealed: true } : card
          )
        );
        setFoundTargets(prev => {
          const next = prev.includes(clickedCard.item.id) ? prev : [...prev, clickedCard.item.id];
          if (next.length === targetItems.length) {
            setShowNextPhaseButton(true);
          }
          return next;
        });
        setTimeout(() => {
          setMessage('');
          setIsProcessing(false);
        }, 400);
      } else {
        setMessage('✗ Yanlış!');
        const newWrongAttempts = wrongAttempts - 1;
        setWrongAttempts(newWrongAttempts);
        setTimeout(() => {
          if (newWrongAttempts <= 0) {
            setShowGameOverModal(true);
            setIsProcessing(false);
            return;
          }
          setCards(prev =>
            prev.map(card =>
              card.id === clickedCardId ? { ...card, isRevealed: false } : card
            )
          );
          setMessage('');
          setIsProcessing(false);
        }, 500);
      }
      return;
    }

    const clickedCard = cards.find(c => c.id === clickedCardId);
    if (!clickedCard || clickedCard.isMatched || selectedCards.includes(clickedCardId)) return;

    const newSelected = [...selectedCards, clickedCardId];

    if (newSelected.length === 2) {
      setIsProcessing(true);
      const [firstId, secondId] = newSelected;
      const firstCard = cards.find(c => c.id === firstId);
      const secondCard = cards.find(c => c.id === secondId);

      setCards(prev =>
        prev.map(card => {
          if (card.id === firstId || card.id === secondId) {
            return { ...card, isRevealed: true };
          }
          return card;
        })
      );

      // Check if match
      const isMatch = firstCard?.item.id === secondCard?.item.id;

      setTimeout(() => {
        if (isMatch) {
          setMessage('✓ Doğru eşleştirme!');
          setCards(prev =>
            prev.map(card => {
              if (card.id === firstId || card.id === secondId) {
                return { ...card, isMatched: true, isRevealed: true };
              }
              return card;
            })
          );
          setMatchedPairs(prev => prev + 1);

          // Check if all matched
          const newCards = cards.map(card => {
            if (card.id === firstId || card.id === secondId) {
              return { ...card, isMatched: true };
            }
            return card;
          });

          if (newCards.every(c => c.isMatched)) {
            // Show next phase button instead of auto-completing
            setShowNextPhaseButton(true);
          }
        } else {
          setMessage('✗ Yanlış eşleştirme!');

          // Decrease wrong attempts
          const newWrongAttempts = wrongAttempts - 1;
          setWrongAttempts(newWrongAttempts);

          // Get all currently matched cards
          const matchedCardIds = cards.filter(c => c.isMatched).map(c => c.id);

          // After mismatch, close newly selected cards AND all previously matched cards
          setTimeout(() => {
            // If no more attempts left, show game over modal
            if (newWrongAttempts <= 0) {
              setShowGameOverModal(true);
              return;
            }

            setCards(prev =>
              prev.map(card => {
                // If it's one of the newly selected cards OR one of the matched cards, close it
                if (card.id === firstId || card.id === secondId || matchedCardIds.includes(card.id)) {
                  return { ...card, isRevealed: false, isMatched: false };
                }
                return card;
              })
            );
            setMatchedPairs(0); // Reset matched pairs count
            setMessage('');
          }, 600);
        }

        setSelectedCards([]);
        setIsProcessing(false);
      }, 400);
    } else {
      setCards(prev =>
        prev.map(card => {
          if (card.id === clickedCardId) {
            return { ...card, isRevealed: true };
          }
          return card;
        })
      );
      setSelectedCards(newSelected);
    }
  }, [selectedCards, cards, phase, isProcessing, onComplete, isFindMode, targetItems, wrongAttempts]);

  const handleStart = () => {
    setShowIntro(false);
    setPhase('show');
    setTimeLeft(viewTime);
    setMessage('');
    setSelectedCards([]);
    setMatchedPairs(0);
    setShowNextPhaseButton(false);
    setTargetItems([]);
    setFoundTargets([]);
    setCards(prev => prev.map(card => ({ ...card, isRevealed: true, isMatched: false })));
  };

  const handleNextPhase = () => {
    setShowNextPhaseButton(false);
    onComplete(true);
  };

  const handleRetry = () => {
    // Set resetting flag to hide all content immediately
    setIsResetting(true);

    // Reset all states
    setWrongAttempts(3);
    setShowIntro(true);
    setPhase('show');
    setSelectedCards([]);
    setMatchedPairs(0);
    setMessage('');
    setShowNextPhaseButton(false);
    setTargetItems([]);
    setFoundTargets([]);
    setIsProcessing(false);
    setShowGameOverModal(false);

    // Call onComplete immediately to reset to stage 1
    onComplete(false, true);

    // Reset the flag after a brief moment
    setTimeout(() => {
      setIsResetting(false);
    }, 100);
  };

  const totalPairs = items.length;
  const totalCards = cards.length;

  // Calculate optimal grid columns (2-4 rows for proportional display)
  const getGridCols = (): number => {
    // Try to find factors that give 2-4 rows
    for (let rows = 2; rows <= 4; rows++) {
      const cols = totalCards / rows;
      if (Number.isInteger(cols)) {
        return cols;
      }
    }
    // Fallback: round to nearest square
    const cols = Math.ceil(Math.sqrt(totalCards));
    return cols;
  };

  const gridCols = isFindMode ? 4 : getGridCols();
  const gridRows = isFindMode ? 3 : Math.max(1, Math.ceil(totalCards / gridCols));
  const gridGapPx = 4;
  const reservedHeight = Math.min(320, Math.max(200, Math.round(viewport.height * 0.35)));
  const availableWidth = Math.max(200, viewport.width - 32);
  const availableHeight = Math.max(160, viewport.height - reservedHeight);
  const rawCardSize = Math.min(
    (availableWidth - gridGapPx * (gridCols - 1)) / gridCols,
    (availableHeight - gridGapPx * (gridRows - 1)) / gridRows
  );
  const maxCardSize = isFindMode ? 160 : 120;
  const cardSize = Math.max(36, Math.min(maxCardSize, Math.floor(rawCardSize)));
  const cardFontSize = Math.max(18, Math.min(64, Math.floor(cardSize * (isFindMode ? 0.7 : 0.6))));

  return (
    <div className="relative flex flex-col items-center justify-center min-h-screen bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900 p-4 overflow-hidden">
      {/* Background Image */}
      <div className="fixed inset-0 z-0 pointer-events-none">
        <div className="absolute inset-0 bg-gradient-to-br from-purple-900/80 via-blue-900/80 to-cyan-900/80" aria-hidden="true" />
        <div
          className="absolute inset-0 bg-[url('/single-player.png')] bg-cover bg-center opacity-20"
          aria-hidden="true"
        />
        {/* Animated bubbles for playful effect */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute w-96 h-96 bg-pink-500/20 rounded-full blur-3xl animate-pulse top-10 left-10"></div>
          <div className="absolute w-96 h-96 bg-cyan-500/20 rounded-full blur-3xl animate-pulse bottom-10 right-10 animation-delay-2000"></div>
          <div className="absolute w-64 h-64 bg-yellow-500/20 rounded-full blur-3xl animate-pulse top-1/2 left-1/2 animation-delay-4000"></div>
        </div>
      </div>

      <div className="relative z-10 stage-frame rounded-[24px]">
        <div className="stage-topbar">
          <div className="flex items-center gap-2">
            <button
              onClick={onHome}
              className="w-12 h-12 flex items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-blue-700 border border-blue-400/30 text-slate-50 hover:scale-105 active:scale-95 transition-all"
              aria-label={lang === 'tr' ? 'Ana Sayfa' : 'Home'}
            >
              🏠
            </button>
            <button
              onClick={onBack}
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
              <span key={i} className={`text-lg transition-all ${i < (3 - wrongAttempts) ? 'opacity-100' : 'opacity-30 grayscale'}`}>❤️</span>
            ))}
          </div>
        </div>

        <div className="stage-content">
        {/* Show white screen during reset to hide old content */}
        {isResetting && (
          <div className="fixed inset-0 bg-gradient-to-br from-purple-900 via-blue-900 to-cyan-900 z-[150] flex items-center justify-center">
            <div className="text-white text-2xl font-bold animate-pulse">
              {lang === 'tr' ? 'Yükleniyor...' : 'Loading...'}
            </div>
          </div>
        )}

        <div className="stage-section-title">
          <div>
            <div className="stage-stage-label">{lang === 'tr' ? `Aşama ${stageNo}` : `Stage ${stageNo}`}</div>
            <div className="stage-main-title">{lang === 'tr' ? 'Eşleştirme Oyunu' : 'Matching Game'}</div>
          </div>
        </div>

        {showIntro && (
          <div className="flex flex-col items-center gap-4">

            <div className="stage-panel max-w-md mx-auto w-full">
              <h2 className="text-xl font-bold text-white mb-3">{lang === 'tr' ? 'Nasıl Oynanır?' : 'How to Play?'}</h2>
              <ul className="text-slate-300 space-y-2 text-sm">
                <li>✓ {lang === 'tr' ? 'Kartlar kısa süre açık kalır' : 'Cards are shown briefly'}</li>
                <li>✓ {lang === 'tr' ? 'Aynı görselleri eşleştir' : 'Match the same images'}</li>
                <li>✓ {lang === 'tr' ? 'Yanlış eşleştirme hakkını azaltır' : 'Wrong matches reduce attempts'}</li>
                <li>✓ {lang === 'tr' ? 'Toplam 3 hakkınız var' : 'You have 3 lives in total'}</li>
                <li>✓ {lang === 'tr' ? 'Oyun 10 aşamadan oluşur' : 'The game has 10 stages'}</li>
              </ul>
            </div>
            <button
              onClick={handleStart}
              className="px-12 py-4 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white font-bold rounded-lg transition-all transform hover:scale-105 active:scale-95 shadow-lg"
            >
              🎮 {lang === 'tr' ? 'OYNA' : 'PLAY'}
            </button>
          </div>
        )}

        {!showIntro && (
          <>
            {/* Message */}
            {(transitionMessage || message) && (
              <div className={`text-center mb-4 text-lg font-bold ${transitionMessage ? 'text-emerald-400' : message.startsWith('✓') ? 'text-emerald-400' : 'text-red-400'}`}>
                {transitionMessage || message}
              </div>
            )}

            {/* Phase indicator */}
            {phase === 'show' && (
              <div className="text-center mb-6 text-yellow-300 font-bold text-lg">
                {lang === 'tr' ? `Görselleri aklında tutun! (${timeLeft}s)` : `Remember the images! (${timeLeft}s)`}
              </div>
            )}

            {phase === 'play' && isFindMode && targetItems.length > 0 && (
              <div className="text-center mb-5">
                <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-slate-900/80 border border-cyan-400/40 text-cyan-300 text-sm font-semibold">
                  🤖 {lang === 'tr' ? 'AI Görevi: Bulman gereken görseller' : 'AI Task: Find these images'}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {targetItems.map(item => (
                    <div
                      key={item.id}
                      className="flex flex-col items-center justify-center px-4 py-3 rounded-3xl bg-gradient-to-br from-amber-300 via-pink-300 to-sky-300 border-2 border-white/70 shadow-2xl shadow-rose-400/40 ring-2 ring-white/60 backdrop-blur-sm transition-transform duration-200 hover:scale-105"
                    >
                      <span className="text-5xl md:text-6xl drop-shadow-[0_6px_12px_rgba(0,0,0,0.25)]">{item.emoji}</span>
                      <span className="mt-2 px-3 py-1 rounded-full bg-white/90 text-[11px] md:text-xs font-extrabold text-slate-700 tracking-wide shadow">
                        {getFindLabel(item.emoji)}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="mt-2 text-xs text-slate-300">
                  {lang === 'tr'
                    ? `Bulundu: ${foundTargets.length}/${targetItems.length}`
                    : `Found: ${foundTargets.length}/${targetItems.length}`}
                </div>
              </div>
            )}

            {/* Cards Grid */}
            <div
              className="grid mb-6"
              style={{
                gridTemplateColumns: `repeat(${gridCols}, ${cardSize}px)`,
                gap: `${gridGapPx}px`,
                maxWidth: '100%',
                justifyContent: 'center',
                justifyItems: 'center'
              }}
            >
              {cards.map((card, idx) => (
                <button
                  key={card.id}
                  onClick={() => handleCardClick(card.id)}
                  disabled={phase === 'show' || card.isMatched || isProcessing}
                  style={{ width: `${cardSize}px`, height: `${cardSize}px`, fontSize: `${cardFontSize}px` }}
                  className={`rounded-2xl font-bold transition-all duration-300 transform hover:scale-110 disabled:cursor-not-allowed flex items-center justify-center border-4 ${card.isMatched
                    ? 'bg-gradient-to-br from-emerald-400 via-green-500 to-teal-600 border-emerald-300 text-white opacity-80 scale-95 shadow-[0_8px_32px_rgba(16,185,129,0.5)] animate-pulse'
                    : card.isRevealed
                      ? 'bg-gradient-to-br from-pink-400 via-purple-400 to-indigo-500 border-pink-300 text-white shadow-[0_8px_32px_rgba(236,72,153,0.6)] scale-105'
                      : 'bg-gradient-to-br from-blue-400 via-cyan-400 to-teal-400 border-blue-300 text-white hover:from-blue-500 hover:via-cyan-500 hover:to-teal-500 shadow-[0_8px_24px_rgba(56,189,248,0.5)] hover:shadow-[0_12px_36px_rgba(56,189,248,0.7)]'
                    }`}
                >
                  {card.isRevealed || card.isMatched ? card.item.emoji : '?'}
                </button>
              ))}
            </div>

          </>
        )}

        </div>
      </div>

      {/* Next Phase Button - Fixed at bottom */}
      {!showIntro && showNextPhaseButton && (
        <div className="fixed bottom-8 left-1/2 transform -translate-x-1/2 z-50 animate-fadeIn">
          <button
            onClick={handleNextPhase}
            className="px-16 py-6 bg-gradient-to-r from-emerald-600 to-emerald-500 hover:from-emerald-500 hover:to-emerald-400 text-white text-2xl font-bold rounded-2xl transition-all transform hover:scale-105 active:scale-95 shadow-2xl shadow-emerald-500/50 animate-pulse"
          >
            {lang === 'tr' ? '🎯 BİTİR' : '🎯 FINISH'}
          </button>
        </div>
      )}

      {/* Game Over Modal - Modern Glassmorphism Design */}
      {showGameOverModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-gradient-to-br from-black/60 via-purple-900/40 to-black/60 backdrop-blur-xl animate-fadeIn">
          <div className="relative max-w-lg w-full mx-4 animate-drop">
            {/* Glow effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-red-500/30 via-pink-500/30 to-purple-500/30 rounded-[2.5rem] blur-2xl"></div>

            {/* Main card with glassmorphism */}
            <div className="relative bg-white/10 backdrop-blur-2xl rounded-[2.5rem] p-6 md:p-10 border border-white/20 shadow-[0_8px_32px_0_rgba(0,0,0,0.37)]">
              {/* Decorative circles */}
              <div className="absolute -top-12 -right-12 w-32 h-32 bg-gradient-to-br from-pink-400/30 to-red-400/30 rounded-full blur-3xl"></div>
              <div className="absolute -bottom-12 -left-12 w-32 h-32 bg-gradient-to-br from-purple-400/30 to-blue-400/30 rounded-full blur-3xl"></div>

              <div className="text-center mb-10">
                {/* Icon container */}
                <div className="mb-6 relative inline-block">
                  <div className="absolute inset-0 bg-gradient-to-br from-red-400 to-pink-500 rounded-full blur-xl opacity-60"></div>
                  <div className="relative w-24 h-24 mx-auto bg-gradient-to-br from-red-400/20 to-pink-500/20 backdrop-blur-lg rounded-full flex items-center justify-center border border-white/30 shadow-xl">
                    <span className="text-6xl">💔</span>
                  </div>
                </div>

                <h2 className="text-3xl md:text-5xl font-black mb-4 bg-gradient-to-r from-red-300 via-pink-300 to-purple-300 bg-clip-text text-transparent drop-shadow-lg">
                  {lang === 'tr' ? 'Üzgünüz!' : 'Sorry!'}
                </h2>

                <div className="space-y-3 mb-8">
                  <p className="text-2xl font-semibold text-white/90">
                    {lang === 'tr'
                      ? 'Tüm haklarınız bitti'
                      : 'You ran out of attempts'}
                  </p>
                  <p className="text-lg text-white/70">
                    {lang === 'tr'
                      ? 'Pes etme! Tekrar denemeye hazır mısın?'
                      : 'Don\'t give up! Ready to try again?'}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-4">
                {/* Primary action button */}
                <button
                  onClick={handleRetry}
                  className="group relative w-full px-8 py-5 bg-gradient-to-r from-emerald-500 via-green-500 to-teal-500 hover:from-emerald-400 hover:via-green-400 hover:to-teal-400 text-white text-xl font-bold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-95 shadow-[0_8px_24px_rgba(16,185,129,0.4)] hover:shadow-[0_12px_32px_rgba(16,185,129,0.6)] border border-white/20"
                >
                  <span className="flex items-center justify-center gap-3">
                    <span className="text-2xl group-hover:rotate-[360deg] transition-transform duration-500">🔄</span>
                    <span>{lang === 'tr' ? 'Yeniden Dene' : 'Try Again'}</span>
                  </span>
                </button>

                {/* Secondary action button */}
                <button
                  onClick={() => onBack?.()}
                  className="group relative w-full px-8 py-4 bg-white/10 hover:bg-white/20 backdrop-blur-lg text-white text-lg font-semibold rounded-2xl transition-all duration-300 transform hover:scale-[1.02] active:scale-95 border border-white/20 hover:border-white/40"
                >
                  <span className="flex items-center justify-center gap-3">
                    <span className="text-xl group-hover:-translate-x-1 transition-transform">←</span>
                    <span>{lang === 'tr' ? 'Bölüm Seçimi' : 'Chapter Select'}</span>
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
