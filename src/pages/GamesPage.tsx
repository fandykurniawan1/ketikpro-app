import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Gamepad2, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import { GAME_CATALOG, type GameCatalogItem } from '@/core/constants/games';
import { loadGameScores, type GameScoresMap } from '@/core/storage/gameStorage';
import { getTopWeakKeys, type WeakKeySummary } from '@/core/storage/weakKeyStorage';
import { analyzeGameRecommendation } from '@/core/engine/recommendationEngine';
import { MobileKeyboardGuard } from '@/components/layout/MobileKeyboardGuard';
import { BubblesGame } from '@/components/game/BubblesGame';
import { RainGame } from '@/components/game/RainGame';
import { WhackAKeyGame } from '@/components/game/WhackAKeyGame';
import { LetterGardenGame } from '@/components/game/LetterGardenGame';
import { RhythmKeysGame } from '@/components/game/RhythmKeysGame';
import { CatChaseGame } from '@/components/game/CatChaseGame';
import { PatternParrotGame } from '@/components/game/PatternParrotGame';
import { WordBubblesGame } from '@/components/game/WordBubblesGame';
import { SpaceTyperGame } from '@/components/game/SpaceTyperGame';

export const GamesPage: React.FC = () => {
  const { gameId } = useParams<{ gameId?: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());
  const [weakKeys, setWeakKeys] = useState<WeakKeySummary[]>(() => getTopWeakKeys(3));

  useEffect(() => {
    const syncAll = () => {
      setScores(loadGameScores());
      setWeakKeys(getTopWeakKeys(3));
    };
    window.addEventListener('ketikpro-game-scores-update', syncAll);
    window.addEventListener('ketikpro-key-stats-update', syncAll);
    window.addEventListener('storage', syncAll);
    return () => {
      window.removeEventListener('ketikpro-game-scores-update', syncAll);
      window.removeEventListener('ketikpro-key-stats-update', syncAll);
      window.removeEventListener('storage', syncAll);
    };
  }, []);

  const focusParam = searchParams.get('focus');
  const focusKeys = focusParam
    ? focusParam
        .split(',')
        .map((k) => k.trim().toLowerCase())
        .filter((k) => k.length === 1)
    : undefined;

  const handleBackToMenu = () => {
    setScores(loadGameScores());
    setWeakKeys(getTopWeakKeys(3));
    navigate('/game');
  };

  if (gameId === 'bubbles') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <BubblesGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'rain') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <RainGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'whack-a-key') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <WhackAKeyGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'letter-garden') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <LetterGardenGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'rhythm-keys') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <RhythmKeysGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'cat-chase') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <CatChaseGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'pattern-parrot') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <PatternParrotGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'word-bubbles') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <WordBubblesGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }
  if (gameId === 'space-typer') {
    return (
      <div className="space-y-4">
        <MobileKeyboardGuard />
        <SpaceTyperGame focusKeys={focusKeys} onBackToMenu={handleBackToMenu} />
      </div>
    );
  }

  const recommendation = analyzeGameRecommendation(weakKeys);

  const handleCardClick = (item: GameCatalogItem) => {
    navigate(`/game/${item.id}`);
  };

  const handleLaunchRecommended = () => {
    if (!recommendation) return;
    const focusQuery = encodeURIComponent(recommendation.weakKeys.join(','));
    navigate(`/game/${recommendation.gameId}?focus=${focusQuery}`);
  };

  return (
    <div className="space-y-8">
      <MobileKeyboardGuard />

      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
            <Gamepad2 className="h-3.5 w-3.5" />
            <span>Arcade Latihan Mengetik 10 Jari</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            Menu Game Mengetik
          </h1>
          <p className="text-sm text-muted-foreground max-w-2xl">
            Asah refleks, kecepatan, dan memori otot jari melalui 9 permainan interaktif. Pilih game untuk mulai bermain dan cetak rekor skor terbaikmu!
          </p>
        </div>
      </div>

      {/* Automatic Recommendation Banner Based on User's Top 3 Weak Keys */}
      {recommendation && (
        <div
          className="rounded-3xl border-2 border-primary/40 bg-gradient-to-r from-primary/15 via-amber-500/10 to-card p-5 sm:p-6 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-5"
          data-testid="weak-keys-recommendation-banner"
        >
          <div className="space-y-2 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-primary-foreground shadow-2xs">
                <Sparkles className="h-3 w-3" />
                <span>{recommendation.badgeLabel}</span>
              </span>
              <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-700 dark:text-amber-300">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Analisis 3 Tombol Terlemahmu</span>
              </span>
            </div>

            <h2 className="text-lg sm:text-xl font-extrabold text-foreground">
              Latih Tombol Lemah di Game <span className="text-primary">{recommendation.gameTitle}</span>
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
              {recommendation.reason}
            </p>

            {/* Weak Keys Summary Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {weakKeys.map((wk) => (
                <span
                  key={wk.key}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-xs font-bold text-rose-700 dark:text-rose-300"
                >
                  <span className="font-mono uppercase font-black">{wk.key}</span>
                  <span className="text-[10px] opacity-80">
                    ({wk.errorCount} salah · {wk.errorRate}%)
                  </span>
                </span>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleLaunchRecommended}
            data-testid="train-weak-keys-btn"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-primary px-6 py-3.5 text-sm font-bold text-primary-foreground shadow-md hover:brightness-105 active:scale-95 transition-all shrink-0 cursor-pointer"
          >
            <span>{recommendation.ctaLabel}</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Game Cards Grid (4 columns on desktop) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {GAME_CATALOG.map((item) => {
          const record = scores[item.id];
          const bestScore = record?.bestScore;
          const isRecommended = recommendation?.gameId === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleCardClick(item)}
              data-testid={`game-card-${item.id}`}
              className="group text-left flex flex-col focus:outline-none cursor-pointer"
            >
              {/* Rounded-xl Illustration Thumbnail */}
              <div
                className={`relative aspect-square w-full overflow-hidden rounded-xl border bg-muted shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md ${
                  isRecommended
                    ? 'border-2 border-primary ring-2 ring-primary/30'
                    : 'border-border/70 group-hover:border-primary/50'
                }`}
              >
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {isRecommended ? (
                  <span
                    className="absolute top-2.5 left-2.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary-foreground shadow-md"
                    data-testid={`recommended-badge-${item.id}`}
                  >
                    <Sparkles className="h-2.5 w-2.5" />
                    Direkomendasikan Untukmu
                  </span>
                ) : (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                    <Sparkles className="h-2.5 w-2.5" />
                    {item.badgeText ?? 'Mainkan'}
                  </span>
                )}
              </div>

              {/* Card Text Metadata */}
              <div className="pt-3 space-y-0.5">
                <h2 className="text-base font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs text-muted-foreground leading-snug">{item.subtitle}</p>
                <div className="pt-1 text-xs font-bold">
                  {typeof bestScore === 'number' ? (
                    <span className="text-foreground" data-testid={`game-best-${item.id}`}>
                      Best {bestScore}
                    </span>
                  ) : (
                    <span className="text-sky-600 dark:text-sky-400" data-testid={`game-best-${item.id}`}>
                      Not played yet
                    </span>
                  )}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
