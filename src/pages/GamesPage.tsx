import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { Gamepad2, Sparkles, AlertTriangle, ArrowRight } from 'lucide-react';
import { allLessons } from '@/core/constants/curriculum';
import {
  GAME_CATALOG,
  getPlayModuleConfig,
  parseKeysQueryParam,
  type GameCatalogItem,
} from '@/core/constants/games';
import { loadGameScores, type GameScoresMap } from '@/core/storage/gameStorage';
import { getTopWeakKeys, type WeakKeySummary } from '@/core/storage/weakKeyStorage';
import { saveResult } from '@/core/storage/progressStorage';
import { analyzeGameRecommendation } from '@/core/engine/recommendationEngine';
import { MobileKeyboardGuard } from '@/components/layout/MobileKeyboardGuard';
import { GameCatalogGrid } from '@/components/game/GameCatalogGrid';
import type { CommonArcadeGameProps, GameCompletionPayload } from '@/components/game/GameHudShell';
import { BubblesGame } from '@/components/game/BubblesGame';
import { RainGame } from '@/components/game/RainGame';
import { WhackAKeyGame } from '@/components/game/WhackAKeyGame';
import { LetterGardenGame } from '@/components/game/LetterGardenGame';
import { RhythmKeysGame } from '@/components/game/RhythmKeysGame';
import { CatChaseGame } from '@/components/game/CatChaseGame';
import { PatternParrotGame } from '@/components/game/PatternParrotGame';
import { WordBubblesGame } from '@/components/game/WordBubblesGame';
import { SpaceTyperGame } from '@/components/game/SpaceTyperGame';

const GAME_COMPONENTS: Record<string, React.ComponentType<CommonArcadeGameProps>> = {
  bubbles: BubblesGame,
  rain: RainGame,
  'whack-a-key': WhackAKeyGame,
  'letter-garden': LetterGardenGame,
  'rhythm-keys': RhythmKeysGame,
  'cat-chase': CatChaseGame,
  'pattern-parrot': PatternParrotGame,
  'word-bubbles': WordBubblesGame,
  'space-typer': SpaceTyperGame,
};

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

  const keysParam = searchParams.get('keys');
  const focusParam = searchParams.get('focus');
  const fromParam = searchParams.get('from');
  const lessonFromMatch = fromParam?.match(/^latihan-(.+)$/);
  const fromLessonId = lessonFromMatch?.[1] ?? null;
  const fromLessonObj = fromLessonId ? allLessons.find((l) => l.id === fromLessonId) : undefined;
  const playConfig = fromLessonObj ? getPlayModuleConfig(fromLessonObj) : undefined;
  const isFromPlayLesson = Boolean(fromLessonId && fromLessonObj);

  const parsedKeys = parseKeysQueryParam(keysParam);
  const parsedFocus = parseKeysQueryParam(focusParam);
  const focusKeys =
    parsedKeys.length > 0
      ? parsedKeys
      : playConfig
        ? playConfig.keys
        : parsedFocus.length > 0
          ? parsedFocus
          : undefined;

  const handleBackToMenu = useCallback(() => {
    setScores(loadGameScores());
    setWeakKeys(getTopWeakKeys(3));
    navigate(isFromPlayLesson && fromLessonId ? `/latihan/${fromLessonId}` : '/game');
  }, [isFromPlayLesson, fromLessonId, navigate]);

  const handleLessonSessionComplete = useCallback(
    (payload: GameCompletionPayload) => {
      if (!isFromPlayLesson || !fromLessonId) return;
      const acc = Math.max(0, Math.min(100, payload.accuracy));
      const approxErrors =
        acc < 100 && payload.hitsCount > 0
          ? Math.max(1, Math.round((payload.hitsCount * (100 - acc)) / Math.max(1, acc)))
          : 0;

      saveResult({
        lessonId: fromLessonId,
        wpm: Math.max(1, payload.wpm),
        cpm: Math.max(5, payload.wpm * 5),
        accuracy: acc,
        errors: approxErrors,
        correctChars: payload.hitsCount,
        keystrokes: payload.hitsCount + approxErrors,
        seconds: Math.max(1, payload.elapsedSeconds),
        date: Date.now(),
        weakKeys: payload.weakKeys,
      });
    },
    [isFromPlayLesson, fromLessonId]
  );

  const ActiveGameComponent = gameId ? GAME_COMPONENTS[gameId] : undefined;
  if (ActiveGameComponent) {
    const moduleLabel = playConfig ? `Latihan ${playConfig.lessonNumberLabel}` : undefined;
    return (
      <div
        className="h-screen w-screen overflow-hidden flex flex-col bg-background relative"
        data-testid="game-full-viewport"
      >
        <div className="pointer-events-auto absolute top-14 inset-x-3 z-50">
          <MobileKeyboardGuard />
        </div>
        <div className="flex-1 min-h-0 h-full w-full flex flex-col overflow-hidden">
          <ActiveGameComponent
            focusKeys={focusKeys}
            lockFocusKeys={isFromPlayLesson}
            autoStart={isFromPlayLesson}
            moduleTitle={moduleLabel}
            backLabel={moduleLabel ? `Kembali ke ${moduleLabel}` : 'Kembali ke Menu Game'}
            onSessionComplete={isFromPlayLesson ? handleLessonSessionComplete : undefined}
            onBackToMenu={handleBackToMenu}
          />
        </div>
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

      {/* Reusable Game Cards Grid */}
      <GameCatalogGrid
        items={GAME_CATALOG}
        scores={scores}
        recommendedGameId={recommendation?.gameId ?? null}
        onSelectGame={handleCardClick}
      />
    </div>
  );
};
