import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BookOpen, Sparkles, ChevronDown, ChevronUp, Gamepad2, CheckCircle2 } from 'lucide-react';
import { allLessons, levelOf, defaultPassCriteria } from '@/core/constants/curriculum';
import { GAME_CATALOG } from '@/core/constants/games';
import { loadGameScores, type GameScoresMap } from '@/core/storage/gameStorage';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useTypingSession } from '@/hooks/useTypingSession';
import { useSound } from '@/hooks/useSound';
import { HomeRowGuide } from '@/components/keyboard/HomeRowGuide';
import { VirtualKeyboard } from '@/components/keyboard/VirtualKeyboard';
import { MetricsBar } from '@/components/typing/MetricsBar';
import { TypingDisplay } from '@/components/typing/TypingDisplay';
import { ResultDialog } from '@/components/typing/ResultDialog';
import { LevelOneGuide } from '@/components/keyboard/LevelOneGuide';
import { BalloonNinjaGame } from '@/components/game/BalloonNinjaGame';
import { GameCatalogGrid } from '@/components/game/GameCatalogGrid';
import { NewKeyIntroGuide } from '@/components/keyboard/NewKeyIntroGuide';
import { ReviewKeyGuide } from '@/components/keyboard/ReviewKeyGuide';
import { FirstEightKeysGuide } from '@/components/keyboard/FirstEightKeysGuide';
import { LeftHandGuide } from '@/components/keyboard/LeftHandGuide';
import { RightHandGuide } from '@/components/keyboard/RightHandGuide';
import { GHIntroGuide } from '@/components/keyboard/GHIntroGuide';
import { RUIntroGuide } from '@/components/keyboard/RUIntroGuide';
import { RUReviewGuide } from '@/components/keyboard/RUReviewGuide';
import { RUPracticeGuide } from '@/components/keyboard/RUPracticeGuide';
import { EIIntroGuide } from '@/components/keyboard/EIIntroGuide';
import { EIReviewGuide } from '@/components/keyboard/EIReviewGuide';
import { EIPracticeGuide } from '@/components/keyboard/EIPracticeGuide';
import { WOIntroGuide } from '@/components/keyboard/WOIntroGuide';
import { WOReviewGuide } from '@/components/keyboard/WOReviewGuide';
import { WOPracticeGuide } from '@/components/keyboard/WOPracticeGuide';
import { QYIntroGuide } from '@/components/keyboard/QYIntroGuide';
import { QYReviewGuide } from '@/components/keyboard/QYReviewGuide';
import { QYPracticeGuide } from '@/components/keyboard/QYPracticeGuide';
import { TPIntroGuide } from '@/components/keyboard/TPIntroGuide';
import { TPReviewGuide } from '@/components/keyboard/TPReviewGuide';
import { TPPracticeGuide } from '@/components/keyboard/TPPracticeGuide';
import { VMIntroGuide } from '@/components/keyboard/VMIntroGuide';
import { VMReviewGuide } from '@/components/keyboard/VMReviewGuide';
import { VMPracticeGuide } from '@/components/keyboard/VMPracticeGuide';
import { CCommaIntroGuide } from '@/components/keyboard/CCommaIntroGuide';
import { CCommaReviewGuide } from '@/components/keyboard/CCommaReviewGuide';
import { CCommaPracticeGuide } from '@/components/keyboard/CCommaPracticeGuide';
import { XDotIntroGuide } from '@/components/keyboard/XDotIntroGuide';
import { XDotReviewGuide } from '@/components/keyboard/XDotReviewGuide';
import { XDotPracticeGuide } from '@/components/keyboard/XDotPracticeGuide';
import { ZSlashIntroGuide } from '@/components/keyboard/ZSlashIntroGuide';
import { ZSlashReviewGuide } from '@/components/keyboard/ZSlashReviewGuide';
import { ZSlashPracticeGuide } from '@/components/keyboard/ZSlashPracticeGuide';
import { BNIntroGuide } from '@/components/keyboard/BNIntroGuide';
import { BNReviewGuide } from '@/components/keyboard/BNReviewGuide';
import { BNPracticeGuide } from '@/components/keyboard/BNPracticeGuide';
import { MobileKeyboardGuard } from '@/components/layout/MobileKeyboardGuard';
import { recordActivityProgress } from '@/core/storage/gamificationStorage';
import type { Stats } from '@/types/typing';

export const LessonPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { saveSessionResult, stars, isPassed, criteria, results } = useUserProgress();
  const { triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const lesson = allLessons.find((l) => l.id === id);
  const lessonIndex = allLessons.findIndex((l) => l.id === id);
  const nextLesson = allLessons[lessonIndex + 1];

  const lessonResults = results.filter((r) => r.lessonId === id);
  const personalBestWpm = lessonResults.reduce((max, r) => Math.max(max, r.wpm), 0);

  const [finishedStats, setFinishedStats] = useState<Stats | null>(null);
  const [sessionWeakKeys, setSessionWeakKeys] = useState<Record<string, number>>({});
  const [showHints, setShowHints] = useState(!lesson?.blind);
  const [sessionKey, setSessionKey] = useState(0);
  const [showLevelOneReference, setShowLevelOneReference] = useState(false);
  const [gameScores, setGameScores] = useState<GameScoresMap>(() => loadGameScores());

  useEffect(() => {
    const syncGameScores = () => setGameScores(loadGameScores());
    window.addEventListener('ketikpro-game-scores-update', syncGameScores);
    window.addEventListener('storage', syncGameScores);
    return () => {
      window.removeEventListener('ketikpro-game-scores-update', syncGameScores);
      window.removeEventListener('storage', syncGameScores);
    };
  }, []);

  const isLatihan08Arcade = lesson?.id === '1-8';
  const isPlayLesson = lesson?.title.toLowerCase().includes('play') || false;
  const isGHLesson =
    lesson?.id === '1-19' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys g & h')) && !isPlayLesson);

  const isRULesson =
    lesson?.id === '2-1' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys r & u')) && !isPlayLesson);

  const isRUReviewLesson =
    lesson?.id === '2-2' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: r & u')) && !isPlayLesson);

  const isRUPracticeLesson =
    lesson?.id === '2-3' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: r & u')) && !isPlayLesson);

  const isEILesson =
    lesson?.id === '2-4' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys e & i')) && !isPlayLesson);

  const isEIReviewLesson =
    lesson?.id === '2-5' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: e & i')) && !isPlayLesson);

  const isEIPracticeLesson =
    lesson?.id === '2-6' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: e & i')) && !isPlayLesson);

  const isWOLesson =
    lesson?.id === '2-12' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys w & o')) && !isPlayLesson);

  const isWOReviewLesson =
    lesson?.id === '2-13' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: w & o')) && !isPlayLesson);

  const isWOPracticeLesson =
    lesson?.id === '2-14' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: w & o')) && !isPlayLesson);

  const isQYLesson =
    lesson?.id === '2-16' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys q & y')) && !isPlayLesson);

  const isQYReviewLesson =
    lesson?.id === '2-17' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: q & y')) && !isPlayLesson);

  const isQYPracticeLesson =
    lesson?.id === '2-18' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: q & y')) && !isPlayLesson);

  const isTPLesson =
    lesson?.id === '2-19' ||
    ((Boolean(lesson?.title.toLowerCase().includes('keys t & p')) ||
      Boolean(lesson?.title.toLowerCase().includes('keys p & t'))) &&
      !isPlayLesson);

  const isTPReviewLesson =
    lesson?.id === '2-20' ||
    ((Boolean(lesson?.title.toLowerCase().startsWith('review: t & p')) ||
      Boolean(lesson?.title.toLowerCase().startsWith('review: p & t'))) &&
      !isPlayLesson);

  const isTPPracticeLesson =
    lesson?.id === '2-21' ||
    ((Boolean(lesson?.title.toLowerCase().startsWith('practice: t & p')) ||
      Boolean(lesson?.title.toLowerCase().startsWith('practice: p & t'))) &&
      !isPlayLesson);

  const isVMLesson =
    lesson?.id === '3-1' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys v & m')) && !isPlayLesson);

  const isVMReviewLesson =
    lesson?.id === '3-2' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: v & m')) && !isPlayLesson);

  const isVMPracticeLesson =
    lesson?.id === '3-3' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: v & m')) && !isPlayLesson);

  const isCCommaLesson =
    lesson?.id === '3-6' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys c & ,')) && !isPlayLesson);

  const isCCommaReviewLesson =
    lesson?.id === '3-7' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: c & ,')) && !isPlayLesson);

  const isCCommaPracticeLesson =
    lesson?.id === '3-8' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: c & ,')) && !isPlayLesson);

  const isXDotLesson =
    lesson?.id === '3-13' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys x & .')) && !isPlayLesson);

  const isXDotReviewLesson =
    lesson?.id === '3-14' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: x & .')) && !isPlayLesson);

  const isXDotPracticeLesson =
    lesson?.id === '3-15' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: x & .')) && !isPlayLesson);

  const isZSlashLesson =
    lesson?.id === '3-18' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys z & /')) && !isPlayLesson);

  const isZSlashReviewLesson =
    lesson?.id === '3-19' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: z & /')) && !isPlayLesson);

  const isZSlashPracticeLesson =
    lesson?.id === '3-20' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: z & /')) && !isPlayLesson);

  const isBNLesson =
    lesson?.id === '3-24' ||
    (Boolean(lesson?.title.toLowerCase().includes('keys b & n')) && !isPlayLesson);

  const isBNReviewLesson =
    lesson?.id === '3-25' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: b & n')) && !isPlayLesson);

  const isBNPracticeLesson =
    lesson?.id === '3-26' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('practice: b & n')) && !isPlayLesson);

  const isNewKeyLesson =
    ((lesson?.id === '1-12' ||
      Boolean(lesson?.title.toLowerCase().includes('keys a & ;'))) &&
      !isPlayLesson &&
      !isGHLesson &&
      !isRULesson &&
      !isRUReviewLesson &&
      !isRUPracticeLesson &&
      !isEILesson &&
      !isEIReviewLesson &&
      !isEIPracticeLesson &&
      !isWOLesson &&
      !isWOReviewLesson &&
      !isWOPracticeLesson &&
      !isQYLesson &&
      !isQYReviewLesson &&
      !isQYPracticeLesson &&
      !isTPLesson &&
      !isTPReviewLesson &&
      !isTPPracticeLesson &&
      !isVMLesson &&
      !isVMReviewLesson &&
      !isVMPracticeLesson &&
      !isCCommaLesson &&
      !isCCommaReviewLesson &&
      !isCCommaPracticeLesson &&
      !isXDotLesson &&
      !isXDotReviewLesson &&
      !isXDotPracticeLesson &&
      !isZSlashLesson &&
      !isZSlashReviewLesson &&
      !isZSlashPracticeLesson &&
      !isBNLesson &&
      !isBNReviewLesson &&
      !isBNPracticeLesson);

  const isReviewLesson =
    lesson?.id === '1-13' ||
    (Boolean(lesson?.title.toLowerCase().startsWith('review: a & ;')) && !isPlayLesson);

  const isFirstEightKeysLesson =
    lesson?.id === '1-14' ||
    (Boolean(lesson?.title.toLowerCase().includes('first 8 keys')) && !isPlayLesson);

  const isLeftHandLesson =
    lesson?.id === '1-17' ||
    (Boolean(lesson?.title.toLowerCase().includes('l hand')) && !isPlayLesson && levelOf(lesson?.id ?? '') === 1);

  const isRightHandLesson =
    lesson?.id === '1-18' ||
    (Boolean(lesson?.title.toLowerCase().includes('r hand')) && !isPlayLesson && levelOf(lesson?.id ?? '') === 1);

  const newKeysList =
    lesson?.id === '1-12'
      ? ['a', ';']
      : lesson?.keys
        ? lesson.keys.replace(/\s+/g, '').split('')
        : [];

  const reviewKeysList = ['a', ';'];

  const [useGameMode, setUseGameMode] = useState<boolean>(() => isPlayLesson);
  const [showNewKeyIntro, setShowNewKeyIntro] = useState<boolean>(true);
  const [showReviewGuide, setShowReviewGuide] = useState<boolean>(true);
  const [showFirstEightKeysGuide, setShowFirstEightKeysGuide] = useState<boolean>(true);
  const [showLeftHandGuide, setShowLeftHandGuide] = useState<boolean>(true);
  const [showRightHandGuide, setShowRightHandGuide] = useState<boolean>(true);
  const [showGHGuide, setShowGHGuide] = useState<boolean>(true);
  const [showRUGuide, setShowRUGuide] = useState<boolean>(true);
  const [showRUReviewGuide, setShowRUReviewGuide] = useState<boolean>(true);
  const [showRUPracticeGuide, setShowRUPracticeGuide] = useState<boolean>(true);
  const [showEIGuide, setShowEIGuide] = useState<boolean>(true);
  const [showEIReviewGuide, setShowEIReviewGuide] = useState<boolean>(true);
  const [showEIPracticeGuide, setShowEIPracticeGuide] = useState<boolean>(true);
  const [showWOGuide, setShowWOGuide] = useState<boolean>(true);
  const [showWOReviewGuide, setShowWOReviewGuide] = useState<boolean>(true);
  const [showWOPracticeGuide, setShowWOPracticeGuide] = useState<boolean>(true);
  const [showQYGuide, setShowQYGuide] = useState<boolean>(true);
  const [showQYReviewGuide, setShowQYReviewGuide] = useState<boolean>(true);
  const [showQYPracticeGuide, setShowQYPracticeGuide] = useState<boolean>(true);
  const [showTPGuide, setShowTPGuide] = useState<boolean>(true);
  const [showTPReviewGuide, setShowTPReviewGuide] = useState<boolean>(true);
  const [showTPPracticeGuide, setShowTPPracticeGuide] = useState<boolean>(true);
  const [showVMGuide, setShowVMGuide] = useState<boolean>(true);
  const [showVMReviewGuide, setShowVMReviewGuide] = useState<boolean>(true);
  const [showVMPracticeGuide, setShowVMPracticeGuide] = useState<boolean>(true);
  const [showCCommaGuide, setShowCCommaGuide] = useState<boolean>(true);
  const [showCCommaReviewGuide, setShowCCommaReviewGuide] = useState<boolean>(true);
  const [showCCommaPracticeGuide, setShowCCommaPracticeGuide] = useState<boolean>(true);
  const [showXDotGuide, setShowXDotGuide] = useState<boolean>(true);
  const [showXDotReviewGuide, setShowXDotReviewGuide] = useState<boolean>(true);
  const [showXDotPracticeGuide, setShowXDotPracticeGuide] = useState<boolean>(true);
  const [showZSlashGuide, setShowZSlashGuide] = useState<boolean>(true);
  const [showZSlashReviewGuide, setShowZSlashReviewGuide] = useState<boolean>(true);
  const [showZSlashPracticeGuide, setShowZSlashPracticeGuide] = useState<boolean>(true);
  const [showBNGuide, setShowBNGuide] = useState<boolean>(true);
  const [showBNReviewGuide, setShowBNReviewGuide] = useState<boolean>(true);
  const [showBNPracticeGuide, setShowBNPracticeGuide] = useState<boolean>(true);

  // Synchronize state when lesson changes without cascading effect renders
  const [prevLessonId, setPrevLessonId] = useState(lesson?.id);
  if (prevLessonId !== lesson?.id) {
    setPrevLessonId(lesson?.id);
    setUseGameMode(isPlayLesson);
    setShowNewKeyIntro(true);
    setShowReviewGuide(true);
    setShowFirstEightKeysGuide(true);
    setShowLeftHandGuide(true);
    setShowRightHandGuide(true);
    setShowGHGuide(true);
    setShowRUGuide(true);
    setShowRUReviewGuide(true);
    setShowRUPracticeGuide(true);
    setShowEIGuide(true);
    setShowEIReviewGuide(true);
    setShowEIPracticeGuide(true);
    setShowWOGuide(true);
    setShowWOReviewGuide(true);
    setShowWOPracticeGuide(true);
    setShowQYGuide(true);
    setShowQYReviewGuide(true);
    setShowQYPracticeGuide(true);
    setShowTPGuide(true);
    setShowTPReviewGuide(true);
    setShowTPPracticeGuide(true);
    setShowVMGuide(true);
    setShowVMReviewGuide(true);
    setShowVMPracticeGuide(true);
    setShowCCommaGuide(true);
    setShowCCommaReviewGuide(true);
    setShowCCommaPracticeGuide(true);
    setShowXDotGuide(true);
    setShowXDotReviewGuide(true);
    setShowXDotPracticeGuide(true);
    setShowZSlashGuide(true);
    setShowZSlashReviewGuide(true);
    setShowZSlashPracticeGuide(true);
    setShowBNGuide(true);
    setShowBNReviewGuide(true);
    setShowBNPracticeGuide(true);
  }

  const handleFinish = React.useCallback(
    (stats: Stats, weakKeys: Record<string, number>) => {
      if (!lesson) return;
      setFinishedStats(stats);
      setSessionWeakKeys(weakKeys);

      // Persist full result to storage
      saveSessionResult({
        lessonId: lesson.id,
        wpm: stats.wpm,
        cpm: stats.cpm,
        accuracy: stats.accuracy,
        errors: stats.errors,
        correctChars: stats.correctChars,
        keystrokes: stats.keystrokes,
        seconds: stats.seconds,
        date: Date.now(),
        weakKeys,
      });

      // Award XP, update daily streak & evaluate badges
      recordActivityProgress({
        source: 'lesson',
        xpEarned: Math.max(20, Math.round(stats.correctChars / 4)),
        wpm: stats.wpm,
        accuracy: stats.accuracy,
        lessonId: lesson.id,
      });
    },
    [lesson, saveSessionResult, setFinishedStats, setSessionWeakKeys]
  );

  const handleRetry = () => {
    setFinishedStats(null);
    setSessionWeakKeys({});
    setSessionKey((prev) => prev + 1);
  };

  const handleNext = () => {
    if (nextLesson) {
      setFinishedStats(null);
      setSessionWeakKeys({});
      setSessionKey(0);
      navigate(`/latihan/${nextLesson.id}`);
    }
  };

  // Typing session hook (called unconditionally)
  const {
    typed,
    firstWrong,
    wpm,
    cpm,
    accuracy,
    errors,
    correctCount,
    elapsedSeconds,
    progress,
    nextRequiredKey,
    hit,
    isStarted,
    isPaused,
    isDone,
    correction,
    inputRef,
    resetSession,
    togglePause,
    toggleCorrection,
  } = useTypingSession({
    text: lesson?.text ?? '',
    timeLimit: lesson?.timeLimit,
    initialCorrection: lesson?.correction ?? false,
    requireCompleteText: true, // Never finish lesson on timer expiry if text remains
    onFinish: handleFinish,
    triggerKeySound,
    triggerErrorSound,
    triggerSuccessSound,
    disabled: isPlayLesson && useGameMode,
  });

  if (!lesson) {
    return (
      <div className="rounded-2xl border border-border bg-card p-10 text-center shadow-card max-w-lg mx-auto mt-12">
        <h2 className="text-2xl font-bold text-foreground">Pelajaran Tidak Ditemukan</h2>
        <p className="mt-2 text-sm text-muted-foreground">ID materi latihan yang Anda tuju tidak valid.</p>
        <Link
          to="/belajar"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground"
        >
          <BookOpen className="h-4 w-4" />
          Kembali ke Kurikulum
        </Link>
      </div>
    );
  }

  const currentLevel = levelOf(lesson.id);
  const currentCriteria = criteria[currentLevel] ?? defaultPassCriteria[currentLevel]!;

  const sessionStars = finishedStats ? stars(finishedStats.accuracy, finishedStats.wpm) : 0;
  const passedThisSession = finishedStats
    ? isPassed({ lessonId: lesson.id, ...finishedStats, date: 0 })
    : false;
  const lessonPassedBefore = lessonResults.some((r) => isPassed(r));

  return (
    <div
      className={`mx-auto space-y-6 animate-in fade-in duration-300 ${
        isLatihan08Arcade && useGameMode ? 'max-w-6xl' : 'max-w-4xl'
      }`}
    >
      <MobileKeyboardGuard />
      {/* Header bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link
            to="/belajar"
            className="rounded-xl border border-border bg-card p-2.5 text-muted-foreground hover:bg-muted hover:text-foreground transition-colors shadow-sm"
            title="Kembali ke Kurikulum"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <div className="font-mono text-xs font-semibold text-primary uppercase">
              Pelajaran {lesson.id} · Level {currentLevel}
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
              {lesson.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {isPlayLesson && (
            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs font-semibold">
              <button
                onClick={() => setUseGameMode(true)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${useGameMode
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
                title="Mainkan game balon ninja interaktif"
              >
                <span>🎈 Mode Game</span>
              </button>
              <button
                onClick={() => setUseGameMode(false)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg transition-all ${!useGameMode
                  ? 'bg-primary text-primary-foreground shadow-xs font-bold'
                  : 'text-muted-foreground hover:text-foreground'
                  }`}
                title="Beralih ke mode pengetikan teks klasik"
              >
                <span>⌨️ Mode Teks</span>
              </button>
            </div>
          )}

          <div className="hidden sm:block text-right">
            <div className="text-xs text-muted-foreground">Target Kelulusan:</div>
            <div className="text-xs font-semibold text-foreground">
              Akurasi ≥ {currentCriteria.minAccuracy}%{currentCriteria.minWpm > 0 ? ` · ≥ ${currentCriteria.minWpm} WPM` : ''}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground max-w-2xl">
          {lesson.desc}
        </p>

        {currentLevel === 1 && (
          <button
            onClick={() => setShowLevelOneReference((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-primary/20 bg-primary/5 px-2.5 py-1 text-xs font-semibold text-primary hover:bg-primary/10 transition-colors self-start shrink-0"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{showLevelOneReference ? 'Tutup Panduan Ergonomi' : 'Buka Panduan Ergonomi'}</span>
            {showLevelOneReference ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
          </button>
        )}
      </div>

      {/* Level 1 Quick Reference Accordion if toggled */}
      {currentLevel === 1 && showLevelOneReference && (
        <div className="animate-in fade-in zoom-in-98 duration-200">
          <LevelOneGuide />
        </div>
      )}

      {/* Screen Content: Finished OR Active Session */}
      {finishedStats ? (
        <ResultDialog
          stats={finishedStats}
          starsCount={sessionStars}
          isPassed={passedThisSession}
          minWpm={currentCriteria.minWpm}
          minAccuracy={currentCriteria.minAccuracy}
          personalBestWpm={personalBestWpm}
          weakKeys={sessionWeakKeys}
          onRetry={handleRetry}
          onNext={nextLesson ? handleNext : undefined}
          onBackToCurriculum={() => navigate('/belajar')}
        />
      ) : isLatihan08Arcade && useGameMode ? (
        <div className="space-y-6" data-testid="latihan-08-game-menu">
          <div className="rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/15 via-amber-500/10 to-card p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-primary-foreground">
                  <Gamepad2 className="h-3 w-3" />
                  <span>Latihan 08 · Fokus Tombol F, J, D, K</span>
                </span>
                {lessonPassedBefore && (
                  <span
                    data-testid="latihan-08-completed-badge"
                    className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Terselesaikan ({lessonResults.length}×)</span>
                  </span>
                )}
              </div>
              <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                Pilih Permainan untuk Menguji Tombol F, J, D, K
              </h2>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                Seluruh permainan di bawah ini otomatis dikunci khusus untuk melatih koordinasi tombol{' '}
                <strong className="text-foreground">F, J, D, K</strong> (telunjuk &amp; jari tengah kiri-kanan). Klik <strong>Play</strong> pada game mana saja untuk langsung berlatih!
              </p>
            </div>
            {nextLesson && (
              <button
                type="button"
                onClick={handleNext}
                className="shrink-0 inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-2.5 text-xs font-bold text-foreground hover:bg-muted cursor-pointer"
              >
                <span>Lanjut ke Materi Berikutnya →</span>
              </button>
            )}
          </div>

          <GameCatalogGrid
            items={GAME_CATALOG}
            scores={gameScores}
            focusTagOverride="Fokus: F, J, D, K"
            ctaLabel="Play"
            onSelectGame={(item) => navigate(`/game/${item.id}?keys=fjdk&from=latihan-1-8`)}
          />
        </div>
      ) : isPlayLesson && useGameMode ? (
        <div key={sessionKey} className="space-y-6">
          <BalloonNinjaGame
            lesson={lesson}
            onFinish={handleFinish}
            onExit={() => navigate('/belajar')}
            onSwitchToClassic={() => setUseGameMode(false)}
          />

          {/* Virtual Keyboard visual guide below the game */}
          {showHints && !lesson.blind && (
            <VirtualKeyboard
              nextChar=""
              hit={null}
              initialMode="keyboard-only"
            />
          )}
        </div>
      ) : (
        <div key={sessionKey} className="space-y-6">
          {/* New Key Introduction Guide for 1-12 (Keys a & ;) and other new keys lessons */}
          {isNewKeyLesson && (
            <NewKeyIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              keys={newKeysList}
              isOpen={showNewKeyIntro}
              onToggleOpen={() => setShowNewKeyIntro((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Review Guide for 1-13 (Review: a & ;) */}
          {isReviewLesson && (
            <ReviewKeyGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showReviewGuide}
              onToggleOpen={() => setShowReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* First 8 Keys Word Practice Guide for 1-14 */}
          {isFirstEightKeysLesson && (
            <FirstEightKeysGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showFirstEightKeysGuide}
              onToggleOpen={() => setShowFirstEightKeysGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Left Hand Isolation Guide for 1-17 */}
          {isLeftHandLesson && (
            <LeftHandGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showLeftHandGuide}
              onToggleOpen={() => setShowLeftHandGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Right Hand Isolation Guide for 1-18 */}
          {isRightHandLesson && (
            <RightHandGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showRightHandGuide}
              onToggleOpen={() => setShowRightHandGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* G & H Inward Reach Introduction Guide for 1-19 */}
          {isGHLesson && (
            <GHIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showGHGuide}
              onToggleOpen={() => setShowGHGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* R & U Upward Reach Introduction Guide for 2-1 (Keys r & u) */}
          {isRULesson && (
            <RUIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showRUGuide}
              onToggleOpen={() => setShowRUGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* R & U Review Guide for 2-2 (Review: r & u) */}
          {isRUReviewLesson && (
            <RUReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showRUReviewGuide}
              onToggleOpen={() => setShowRUReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* R & U Word Practice Guide for 2-3 (Practice: r & u) */}
          {isRUPracticeLesson && (
            <RUPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showRUPracticeGuide}
              onToggleOpen={() => setShowRUPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* E & I Upward Reach Introduction Guide for 2-4 (Keys e & i) */}
          {isEILesson && (
            <EIIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showEIGuide}
              onToggleOpen={() => setShowEIGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* E & I Review Guide for 2-5 (Review: e & i) */}
          {isEIReviewLesson && (
            <EIReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showEIReviewGuide}
              onToggleOpen={() => setShowEIReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* E & I Word Practice Guide for 2-6 (Practice: e & i) */}
          {isEIPracticeLesson && (
            <EIPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showEIPracticeGuide}
              onToggleOpen={() => setShowEIPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* W & O Upward Reach Introduction Guide for 2-12 (Keys w & o) */}
          {isWOLesson && (
            <WOIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showWOGuide}
              onToggleOpen={() => setShowWOGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* W & O Review Guide for 2-13 (Review: w & o) */}
          {isWOReviewLesson && (
            <WOReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showWOReviewGuide}
              onToggleOpen={() => setShowWOReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* W & O Word Practice Guide for 2-14 (Practice: w & o) */}
          {isWOPracticeLesson && (
            <WOPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showWOPracticeGuide}
              onToggleOpen={() => setShowWOPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Q & Y Upward Reach Introduction Guide for 2-16 (Keys q & y) */}
          {isQYLesson && (
            <QYIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showQYGuide}
              onToggleOpen={() => setShowQYGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Q & Y Review Guide for 2-17 (Review: q & y) */}
          {isQYReviewLesson && (
            <QYReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showQYReviewGuide}
              onToggleOpen={() => setShowQYReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Q & Y Word Practice Guide for 2-18 (Practice: q & y) */}
          {isQYPracticeLesson && (
            <QYPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showQYPracticeGuide}
              onToggleOpen={() => setShowQYPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* T & P Upward Reach Introduction Guide for 2-19 (Keys t & p / Keys p & t) */}
          {isTPLesson && (
            <TPIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showTPGuide}
              onToggleOpen={() => setShowTPGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* T & P Review Guide for 2-20 (Review: t & p / Review: p & t) */}
          {isTPReviewLesson && (
            <TPReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showTPReviewGuide}
              onToggleOpen={() => setShowTPReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* T & P Word Practice Guide for 2-21 (Practice: t & p / Practice: p & t) */}
          {isTPPracticeLesson && (
            <TPPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showTPPracticeGuide}
              onToggleOpen={() => setShowTPPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* V & M Downward Reach Introduction Guide for 3-1 (Keys v & m) */}
          {isVMLesson && (
            <VMIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showVMGuide}
              onToggleOpen={() => setShowVMGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* V & M Downward Reach Review Guide for 3-2 (Review: v & m) */}
          {isVMReviewLesson && (
            <VMReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showVMReviewGuide}
              onToggleOpen={() => setShowVMReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* V & M Downward Reach Practice Guide for 3-3 (Practice: v & m) */}
          {isVMPracticeLesson && (
            <VMPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showVMPracticeGuide}
              onToggleOpen={() => setShowVMPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* C & Comma Downward Reach Introduction Guide for 3-6 (Keys c & ,) */}
          {isCCommaLesson && (
            <CCommaIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showCCommaGuide}
              onToggleOpen={() => setShowCCommaGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* C & Comma Downward Reach Review Guide for 3-7 (Review: c & ,) */}
          {isCCommaReviewLesson && (
            <CCommaReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showCCommaReviewGuide}
              onToggleOpen={() => setShowCCommaReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* C & Comma Downward Reach Practice Guide for 3-8 (Practice: c & ,) */}
          {isCCommaPracticeLesson && (
            <CCommaPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showCCommaPracticeGuide}
              onToggleOpen={() => setShowCCommaPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* X & Dot Downward Reach Introduction Guide for 3-13 (Keys x & .) */}
          {isXDotLesson && (
            <XDotIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showXDotGuide}
              onToggleOpen={() => setShowXDotGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* X & Dot Downward Reach Review Guide for 3-14 (Review: x & .) */}
          {isXDotReviewLesson && (
            <XDotReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showXDotReviewGuide}
              onToggleOpen={() => setShowXDotReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* X & Dot Downward Reach Practice Guide for 3-15 (Practice: x & .) */}
          {isXDotPracticeLesson && (
            <XDotPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showXDotPracticeGuide}
              onToggleOpen={() => setShowXDotPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Z & Slash Downward Reach Introduction Guide for 3-18 (Keys z & /) */}
          {isZSlashLesson && (
            <ZSlashIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showZSlashGuide}
              onToggleOpen={() => setShowZSlashGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Z & Slash Downward Reach Review Guide for 3-19 (Review: z & /) */}
          {isZSlashReviewLesson && (
            <ZSlashReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showZSlashReviewGuide}
              onToggleOpen={() => setShowZSlashReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Z & Slash Downward Reach Practice Guide for 3-20 (Practice: z & /) */}
          {isZSlashPracticeLesson && (
            <ZSlashPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showZSlashPracticeGuide}
              onToggleOpen={() => setShowZSlashPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* B & N Downward Reach Introduction Guide for 3-24 (Keys b & n) */}
          {isBNLesson && (
            <BNIntroGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showBNGuide}
              onToggleOpen={() => setShowBNGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* B & N Downward Reach Review Guide for 3-25 (Review: b & n) */}
          {isBNReviewLesson && (
            <BNReviewGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showBNReviewGuide}
              onToggleOpen={() => setShowBNReviewGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* B & N Word & Sentence Practice Guide for 3-26 (Practice: b & n) */}
          {isBNPracticeLesson && (
            <BNPracticeGuide
              lessonId={lesson.id}
              lessonTitle={lesson.title}
              isOpen={showBNPracticeGuide}
              onToggleOpen={() => setShowBNPracticeGuide((prev) => !prev)}
              onWarmupComplete={() => {
                inputRef.current?.focus();
              }}
            />
          )}

          {/* Home row guide if specified */}
          {lesson.guide && (
            <HomeRowGuide
              activeChar={nextRequiredKey}
              highlightNewKeys={
                isBNPracticeLesson
                  ? ['b', 'n']
                  : isBNReviewLesson
                    ? ['f', 'b', 'n', 'j']
                    : isBNLesson
                      ? ['b', 'n']
                      : isZSlashPracticeLesson
                        ? ['z', '/']
                        : isZSlashReviewLesson
                          ? ['a', 'z', '/', ';']
                          : isZSlashLesson
                            ? ['z', '/']
                            : isXDotPracticeLesson
                              ? ['x', '.']
                              : isXDotReviewLesson
                                ? ['s', 'x', '.', 'l']
                                : isXDotLesson
                                  ? ['x', '.']
                                  : isCCommaPracticeLesson
                                    ? ['c', ',']
                                    : isCCommaReviewLesson
                                      ? ['d', 'c', ',', 'k']
                                      : isCCommaLesson
                                        ? ['c', ',']
                                        : isVMPracticeLesson
                                          ? ['v', 'm']
                                          : isVMReviewLesson
                                            ? ['f', 'v', 'm', 'j']
                                            : isVMLesson
                                              ? ['v', 'm']
                                              : isTPPracticeLesson
                                                ? ['t', 'p']
                                                : isTPReviewLesson
                                                  ? ['f', 't', 'p', ';']
                                                  : isTPLesson
                                                    ? ['t', 'p']
                                                    : isQYPracticeLesson
                                                      ? ['q', 'y']
                                                      : isQYReviewLesson
                                                        ? ['a', 'q', 'y', 'j']
                                                        : isQYLesson
                                                          ? ['q', 'y']
                                                          : isWOPracticeLesson
                                                            ? ['w', 'o']
                                                            : isWOReviewLesson
                                                              ? ['s', 'w', 'o', 'l']
                                                              : isWOLesson
                                                                ? ['w', 'o']
                                                                : isEIPracticeLesson
                                                                  ? ['e', 'i']
                                                                  : isEIReviewLesson
                                                                    ? ['d', 'e', 'i', 'k']
                                                                    : isEILesson
                                                                      ? ['e', 'i']
                                                                      : isRULesson
                                                                        ? ['r', 'u']
                                                                        : isRUReviewLesson
                                                                          ? ['f', 'r', 'u', 'j']
                                                                          : isRUPracticeLesson
                                                                            ? ['r', 'u']
                                                                            : isGHLesson
                                                                              ? ['g', 'h']
                                                                              : isNewKeyLesson
                                                                                ? newKeysList
                                                                                : isReviewLesson
                                                                                  ? reviewKeysList
                                                                                  : undefined
              }
              focusHand={isLeftHandLesson ? 'left' : isRightHandLesson ? 'right' : 'both'}
            />
          )}

          {/* Real-time Metrics bar */}
          <MetricsBar
            wpm={wpm}
            cpm={cpm}
            accuracy={accuracy}
            errors={errors}
            correctCount={correctCount}
            totalChars={lesson.text.length}
            elapsedSeconds={elapsedSeconds}
            timeLimit={lesson.timeLimit}
            progress={progress}
            isPaused={isPaused}
            personalBestWpm={personalBestWpm}
          />

          {/* Typing Area Display with full controls: Mulai, Jeda, Ulangi, Keluar, dan Koreksi */}
          <TypingDisplay
            text={lesson.text}
            typed={typed}
            firstWrong={firstWrong}
            isStarted={isStarted}
            isPaused={isPaused}
            isDone={isDone}
            correction={correction}
            isBlind={lesson.blind}
            showHints={showHints}
            inputRef={inputRef}
            onToggleHints={() => setShowHints((prev) => !prev)}
            onReset={resetSession}
            onTogglePause={togglePause}
            onToggleCorrection={toggleCorrection}
            onExit={() => navigate('/belajar')}
          />

          {/* Virtual Keyboard */}
          {showHints && !lesson.blind ? (
            <VirtualKeyboard
              nextChar={nextRequiredKey}
              hit={hit}
              initialMode={lesson.blind ? 'blind' : 'full'}
              newKeys={
                isBNPracticeLesson
                  ? ['b', 'n']
                  : isBNReviewLesson
                    ? ['f', 'b', 'n', 'j']
                    : isBNLesson
                      ? ['b', 'n']
                      : isZSlashPracticeLesson
                        ? ['z', '/']
                        : isZSlashReviewLesson
                          ? ['a', 'z', '/', ';']
                          : isZSlashLesson
                            ? ['z', '/']
                            : isXDotPracticeLesson
                              ? ['x', '.']
                              : isXDotReviewLesson
                                ? ['s', 'x', '.', 'l']
                                : isXDotLesson
                                  ? ['x', '.']
                                  : isCCommaPracticeLesson
                                    ? ['c', ',']
                                    : isCCommaReviewLesson
                                      ? ['d', 'c', ',', 'k']
                                      : isCCommaLesson
                                        ? ['c', ',']
                                        : isVMPracticeLesson
                                          ? ['v', 'm']
                                          : isVMReviewLesson
                                            ? ['f', 'v', 'm', 'j']
                                            : isVMLesson
                                              ? ['v', 'm']
                                              : isTPLesson
                                                ? ['t', 'p']
                                                : isQYLesson
                                                  ? ['q', 'y']
                                                  : isWOLesson
                                                    ? ['w', 'o']
                                                    : isEILesson
                                                      ? ['e', 'i']
                                                      : isRULesson
                                                        ? ['r', 'u']
                                                        : isGHLesson
                                                          ? ['g', 'h']
                                                          : isNewKeyLesson
                                                            ? newKeysList
                                                            : isReviewLesson
                                                              ? reviewKeysList
                                                              : undefined
              }
            />
          ) : (
            <p className="text-center text-xs sm:text-sm text-muted-foreground py-4">
              {lesson.blind
                ? 'Mode Tanpa Petunjuk — Percaya sepenuhnya pada memori jari Anda tanpa melihat keyboard.'
                : 'Keyboard visual disembunyikan. Klik ikon mata untuk memunculkannya kembali.'}
            </p>
          )}
        </div>
      )}
    </div>
  );
};
