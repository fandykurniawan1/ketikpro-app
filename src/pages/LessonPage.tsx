import React, { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  Sparkles,
  Gamepad2,
  CheckCircle2,
  Volume2,
  VolumeX,
  Flame,
  Target,
  Zap,
  Eye,
  EyeOff,
  Hand,
  X,
} from 'lucide-react';
import { allLessons, levelOf, defaultPassCriteria } from '@/core/constants/curriculum';
import {
  GAME_CATALOG,
  encodeKeysQueryParam,
  getPlayModuleConfig,
} from '@/core/constants/games';
import { isPlayModule } from '@/core/engine/curriculumViewHelpers';
import { getFingerInstruction } from '@/core/engine/lessonKeyboardHelpers';
import { loadGameScores, type GameScoresMap } from '@/core/storage/gameStorage';
import { useUserProgress } from '@/hooks/useUserProgress';
import { useTypingSession } from '@/hooks/useTypingSession';
import { useSound } from '@/hooks/useSound';
import { HomeRowGuide } from '@/components/keyboard/HomeRowGuide';
import { KeyboardThree3D } from '@/components/keyboard/KeyboardThree3D';
import { TypingDisplay } from '@/components/typing/TypingDisplay';
import { ResultDialog } from '@/components/typing/ResultDialog';
import { LevelOneGuide } from '@/components/keyboard/LevelOneGuide';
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
  const { soundTheme, changeSoundTheme, triggerKeySound, triggerErrorSound, triggerSuccessSound } = useSound();

  const lesson = allLessons.find((l) => l.id === id);
  const lessonIndex = allLessons.findIndex((l) => l.id === id);
  const nextLesson = allLessons[lessonIndex + 1];

  const lessonResults = results.filter((r) => r.lessonId === id);
  const personalBestWpm = lessonResults.reduce((max, r) => Math.max(max, r.wpm), 0);

  const [finishedStats, setFinishedStats] = useState<Stats | null>(null);
  const [sessionWeakKeys, setSessionWeakKeys] = useState<Record<string, number>>({});
  const [showHints, setShowHints] = useState(!lesson?.blind);
  const [showHands, setShowHands] = useState<boolean>(() => {
    if (typeof localStorage === 'undefined') return true;
    try {
      const saved = localStorage.getItem('ketikpro-show-hands');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  const [sessionKey, setSessionKey] = useState(0);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [typingStreak, setTypingStreak] = useState(0);
  const [isWrongShake, setIsWrongShake] = useState(false);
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

  const isPlayLesson = Boolean(lesson && isPlayModule(lesson));
  const playConfig = useMemo(
    () => (lesson && isPlayLesson ? getPlayModuleConfig(lesson) : null),
    [lesson, isPlayLesson]
  );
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
    setTypingStreak(0);
    setSessionKey((prev) => prev + 1);
  };

  const handleNext = () => {
    if (nextLesson) {
      setFinishedStats(null);
      setSessionWeakKeys({});
      setTypingStreak(0);
      setSessionKey(0);
      navigate(`/latihan/${nextLesson.id}`);
    }
  };

  // Typing session hook (called unconditionally)
  const {
    typed,
    firstWrong,
    wpm,
    accuracy,
    errors,
    correctCount,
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

  useEffect(() => {
    if (!hit) return;
    if (hit.ok) {
      setTypingStreak((s) => s + 1);
      return;
    }
    setTypingStreak(0);
    setIsWrongShake(true);
    const t = window.setTimeout(() => setIsWrongShake(false), 260);
    return () => window.clearTimeout(t);
  }, [hit]);

  const fingerInstruction = useMemo(
    () => getFingerInstruction(nextRequiredKey),
    [nextRequiredKey]
  );

  const highlightNewKeys = useMemo(() => {
    if (isBNPracticeLesson) return ['b', 'n'];
    if (isBNReviewLesson) return ['f', 'b', 'n', 'j'];
    if (isBNLesson) return ['b', 'n'];
    if (isZSlashPracticeLesson) return ['z', '/'];
    if (isZSlashReviewLesson) return ['a', 'z', '/', ';'];
    if (isZSlashLesson) return ['z', '/'];
    if (isXDotPracticeLesson) return ['x', '.'];
    if (isXDotReviewLesson) return ['s', 'x', '.', 'l'];
    if (isXDotLesson) return ['x', '.'];
    if (isCCommaPracticeLesson) return ['c', ','];
    if (isCCommaReviewLesson) return ['d', 'c', ',', 'k'];
    if (isCCommaLesson) return ['c', ','];
    if (isVMPracticeLesson) return ['v', 'm'];
    if (isVMReviewLesson) return ['f', 'v', 'm', 'j'];
    if (isVMLesson) return ['v', 'm'];
    if (isTPPracticeLesson) return ['t', 'p'];
    if (isTPReviewLesson) return ['f', 't', 'p', ';'];
    if (isTPLesson) return ['t', 'p'];
    if (isQYPracticeLesson) return ['q', 'y'];
    if (isQYReviewLesson) return ['a', 'q', 'y', 'j'];
    if (isQYLesson) return ['q', 'y'];
    if (isWOPracticeLesson) return ['w', 'o'];
    if (isWOReviewLesson) return ['s', 'w', 'o', 'l'];
    if (isWOLesson) return ['w', 'o'];
    if (isEIPracticeLesson) return ['e', 'i'];
    if (isEIReviewLesson) return ['d', 'e', 'i', 'k'];
    if (isEILesson) return ['e', 'i'];
    if (isRULesson) return ['r', 'u'];
    if (isRUReviewLesson) return ['f', 'r', 'u', 'j'];
    if (isRUPracticeLesson) return ['r', 'u'];
    if (isGHLesson) return ['g', 'h'];
    if (isNewKeyLesson) return newKeysList;
    if (isReviewLesson) return reviewKeysList;
    return undefined;
  }, [
    isBNPracticeLesson, isBNReviewLesson, isBNLesson,
    isZSlashPracticeLesson, isZSlashReviewLesson, isZSlashLesson,
    isXDotPracticeLesson, isXDotReviewLesson, isXDotLesson,
    isCCommaPracticeLesson, isCCommaReviewLesson, isCCommaLesson,
    isVMPracticeLesson, isVMReviewLesson, isVMLesson,
    isTPPracticeLesson, isTPReviewLesson, isTPLesson,
    isQYPracticeLesson, isQYReviewLesson, isQYLesson,
    isWOPracticeLesson, isWOReviewLesson, isWOLesson,
    isEIPracticeLesson, isEIReviewLesson, isEILesson,
    isRULesson, isRUReviewLesson, isRUPracticeLesson,
    isGHLesson, isNewKeyLesson, isReviewLesson, newKeysList, reviewKeysList,
  ]);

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

  const hasAnyGuide =
    currentLevel === 1 ||
    Boolean(lesson.guide) ||
    isNewKeyLesson ||
    isReviewLesson ||
    isFirstEightKeysLesson ||
    isLeftHandLesson ||
    isRightHandLesson ||
    isGHLesson ||
    isRULesson ||
    isRUReviewLesson ||
    isRUPracticeLesson ||
    isEILesson ||
    isEIReviewLesson ||
    isEIPracticeLesson ||
    isWOLesson ||
    isWOReviewLesson ||
    isWOPracticeLesson ||
    isQYLesson ||
    isQYReviewLesson ||
    isQYPracticeLesson ||
    isTPLesson ||
    isTPReviewLesson ||
    isTPPracticeLesson ||
    isVMLesson ||
    isVMReviewLesson ||
    isVMPracticeLesson ||
    isCCommaLesson ||
    isCCommaReviewLesson ||
    isCCommaPracticeLesson ||
    isXDotLesson ||
    isXDotReviewLesson ||
    isXDotPracticeLesson ||
    isZSlashLesson ||
    isZSlashReviewLesson ||
    isZSlashPracticeLesson ||
    isBNLesson ||
    isBNReviewLesson ||
    isBNPracticeLesson;

  // ==========================================
  // VIEW A: MENU GAME TERSTANDAR UNTUK SEMUA MODUL PLAY (08, 15, 23, 34, 38, 51, DLL.)
  // ==========================================
  if (isPlayLesson && playConfig && useGameMode && !finishedStats) {
    const encodedKeys = encodeKeysQueryParam(playConfig.keys);
    return (
      <div className="h-full w-full overflow-y-auto p-4 sm:p-6">
        <div className="max-w-6xl mx-auto space-y-6 animate-in fade-in duration-300">
          <MobileKeyboardGuard />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                to="/belajar"
                data-testid="lesson-back-btn"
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

            <div className="flex items-center gap-1 bg-muted/60 p-1 rounded-xl border border-border text-xs font-semibold">
              <button
                type="button"
                onClick={() => setUseGameMode(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground shadow-xs font-bold cursor-pointer"
              >
                <span>🎮 Mode Game</span>
              </button>
              <button
                type="button"
                onClick={() => setUseGameMode(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <span>⌨️ Mode Teks</span>
              </button>
            </div>
          </div>

          <div className="space-y-6" data-testid="play-module-game-menu">
            <div className="rounded-3xl border border-primary/30 bg-gradient-to-r from-primary/15 via-amber-500/10 to-card p-5 sm:p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="space-y-1.5 max-w-2xl">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-0.5 text-[11px] font-extrabold uppercase tracking-wider text-primary-foreground">
                    <Gamepad2 className="h-3 w-3" />
                    <span>
                      Latihan {playConfig.lessonNumberLabel} · Fokus Tombol {playConfig.focusShortLabel}
                    </span>
                  </span>
                  {lessonPassedBefore && (
                    <span
                      data-testid="play-module-completed-badge"
                      className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 border border-emerald-500/35 px-3 py-0.5 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300"
                    >
                      <CheckCircle2 className="h-3 w-3" />
                      <span>Terselesaikan ({lessonResults.length}×)</span>
                    </span>
                  )}
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold text-foreground">
                  Pilih Permainan untuk Menguji Tombol {playConfig.focusShortLabel}
                </h2>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                  Seluruh permainan di bawah ini otomatis dikunci khusus untuk melatih tombol{' '}
                  <strong className="text-foreground">{playConfig.focusShortLabel}</strong>. Klik{' '}
                  <strong>Play</strong> pada game mana saja untuk langsung berlatih!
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
              focusTagOverride={`Fokus: ${playConfig.focusShortLabel}`}
              ctaLabel="Play"
              onSelectGame={(item) =>
                navigate(`/game/${item.id}?keys=${encodeURIComponent(encodedKeys)}&from=latihan-${lesson.id}`)
              }
            />
          </div>
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW B: RESULT DIALOG (SCROLLABLE CENTRED)
  // ==========================================
  if (finishedStats) {
    return (
      <div className="h-full w-full overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-amber-50/50 via-background to-orange-50/40 dark:from-slate-950 dark:via-background dark:to-slate-950">
        <div className="max-w-4xl mx-auto py-2">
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
        </div>
      </div>
    );
  }

  // ==========================================
  // VIEW D: FULL-VIEWPORT 3D TYPING LESSON
  // ==========================================
  return (
    <div
      key={sessionKey}
      data-testid="lesson-full-viewport"
      className="h-full w-full flex flex-col gap-2 p-2 sm:p-3 overflow-hidden relative bg-gradient-to-b from-amber-50/65 via-background to-orange-50/50 dark:from-slate-950 dark:via-background dark:to-slate-950"
    >
      {/* Floating Mobile Keyboard Warning (only visible on <768px) */}
      <div className="pointer-events-auto absolute top-14 inset-x-3 z-50">
        <MobileKeyboardGuard />
      </div>

      {/* 1. Compact Floating Top HUD */}
      <header className="shrink-0 max-w-6xl w-full mx-auto rounded-2xl border border-border/80 bg-card/90 backdrop-blur-md px-3 py-2 sm:px-4 shadow-sm flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Back + Title + Session Progress Bar */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <Link
            to="/belajar"
            data-testid="lesson-back-btn"
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/90 px-2.5 py-1.5 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
            title="Kembali ke Peta Belajar"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden md:inline">Kembali</span>
          </Link>

          <div className="min-w-0">
            <div className="flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-primary">
              <span>Pelajaran {lesson.id}</span>
              <span className="text-muted-foreground font-semibold hidden sm:inline">
                · Target ≥{currentCriteria.minAccuracy}%
                {currentCriteria.minWpm > 0 ? ` · ≥${currentCriteria.minWpm} WPM` : ''}
              </span>
            </div>
            <h1 className="text-sm sm:text-base font-extrabold text-foreground truncate max-w-[200px] sm:max-w-[260px]">
              {lesson.title}
            </h1>
          </div>

          {/* Progress Bar */}
          <div className="hidden lg:flex items-center gap-2 pl-2 border-l border-border/70">
            <div className="w-28 space-y-0.5">
              <div className="flex items-center justify-between text-[10px] font-bold">
                <span className="text-muted-foreground">Progres</span>
                <span className="font-mono text-foreground">{Math.round(progress)}%</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-500 transition-all duration-200"
                  style={{ width: `${Math.min(100, Math.round(progress))}%` }}
                />
              </div>
            </div>
            <span className="text-[11px] font-mono font-bold text-muted-foreground">
              {correctCount}/{lesson.text.length}
            </span>
          </div>
        </div>

        {/* Center: Live Accuracy, WPM, Streak */}
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="text-center">
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
              <Target className="h-2.5 w-2.5 text-emerald-500" />
              <span>Akurasi</span>
            </div>
            <div
              className={`font-mono text-sm sm:text-base font-black leading-tight ${
                accuracy < 90 && errors > 0
                  ? 'text-rose-500'
                  : 'text-emerald-600 dark:text-emerald-400'
              }`}
            >
              {accuracy}%
            </div>
          </div>

          <div className="text-center">
            <div className="text-[9px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-center gap-1">
              <Zap className="h-2.5 w-2.5 text-amber-500" />
              <span>WPM</span>
            </div>
            <div className="font-mono text-sm sm:text-base font-black text-primary leading-tight">
              {wpm}
            </div>
          </div>

          <div
            className={`rounded-xl border px-2.5 py-0.5 text-center transition-all ${
              typingStreak >= 5
                ? 'border-amber-400 bg-amber-400/15 text-amber-600 dark:text-amber-300'
                : 'border-border bg-muted/40 text-muted-foreground'
            }`}
            title="Ketukan benar beruntun"
          >
            <div className="text-[9px] font-extrabold uppercase tracking-wider leading-none flex items-center justify-center gap-0.5">
              <Flame className="h-2.5 w-2.5 text-orange-500" />
              <span>Streak</span>
            </div>
            <div className="font-mono text-xs sm:text-sm font-black leading-tight">
              {typingStreak}×
            </div>
          </div>
        </div>

        {/* Right: Mode Toggle, Guide Drawer, Mute */}
        <div className="flex items-center gap-1.5 shrink-0">
          {isPlayLesson && (
            <button
              type="button"
              onClick={() => setUseGameMode(true)}
              className="hidden sm:inline-flex items-center gap-1 rounded-xl border border-purple-400/40 bg-purple-500/10 px-2.5 py-1.5 text-xs font-extrabold text-purple-700 dark:text-purple-300 hover:bg-purple-500/20 cursor-pointer"
            >
              <Gamepad2 className="h-3.5 w-3.5" />
              <span>Mode Game</span>
            </button>
          )}

          {!lesson.blind && (
            <button
              type="button"
              onClick={() => {
                setShowHands((prev) => {
                  const next = !prev;
                  if (typeof localStorage !== 'undefined') {
                    try {
                      localStorage.setItem('ketikpro-show-hands', String(next));
                    } catch {
                      // ignore storage error
                    }
                  }
                  return next;
                });
                inputRef.current?.focus();
              }}
              data-testid="lesson-hands-toggle-btn"
              className={`inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-extrabold transition-colors cursor-pointer ${
                showHands
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                  : 'border-border bg-background/90 text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
              title={showHands ? 'Sembunyikan Panduan Tangan 3D' : 'Tampilkan Panduan Tangan 3D'}
            >
              <Hand className="h-3.5 w-3.5" />
              <span>Tangan: {showHands ? 'ON' : 'OFF'}</span>
            </button>
          )}

          {hasAnyGuide && (
            <button
              type="button"
              onClick={() => setShowGuideModal(true)}
              data-testid="lesson-guide-btn"
              className="inline-flex items-center gap-1 rounded-xl border border-primary/30 bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary hover:bg-primary/15 transition-colors cursor-pointer"
              title="Buka Panduan Jari & Materi"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Panduan</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off')}
            data-testid="lesson-mute-btn"
            className="rounded-xl border border-border bg-background/90 p-1.5 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            title={soundTheme === 'off' ? 'Nyalakan Audio' : 'Bisukan Audio'}
            aria-label={soundTheme === 'off' ? 'Nyalakan Audio' : 'Bisukan Audio'}
          >
            {soundTheme === 'off' ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* 2. Middle Interactive Typing Text Area */}
      <section className="shrink-0 max-w-5xl w-full mx-auto">
        <TypingDisplay
          compact
          isWrongShake={isWrongShake}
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
          onReset={() => {
            setTypingStreak(0);
            resetSession();
          }}
          onTogglePause={togglePause}
          onToggleCorrection={toggleCorrection}
          onExit={() => navigate('/belajar')}
        />
      </section>

      {/* 3. Kid-Friendly Finger Guide Pill + Three.js 3D Interactive QWERTY Keyboard */}
      <section className="flex-1 min-h-0 max-w-6xl w-full mx-auto flex flex-col gap-1.5">
        {/* Finger Instruction Strip Above 3D Keyboard */}
        <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 px-1">
          <div
            data-testid="finger-guide-pill"
            className="inline-flex items-center gap-2 rounded-full border-2 px-3.5 py-1 text-xs sm:text-sm font-extrabold text-foreground shadow-2xs transition-all"
            style={{
              borderColor: fingerInstruction.borderHex,
              backgroundColor: `color-mix(in oklab, ${fingerInstruction.cssVar} 22%, var(--card))`,
            }}
          >
            <Hand className="h-4 w-4 shrink-0" style={{ color: fingerInstruction.borderHex }} />
            <span>{fingerInstruction.instructionText}</span>
          </div>

          {!lesson.blind && (
            <button
              type="button"
              onClick={() => {
                setShowHints((prev) => !prev);
                inputRef.current?.focus();
              }}
              className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/85 px-3 py-1 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            >
              {showHints ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showHints ? 'Sembunyikan Keyboard 3D' : 'Tampilkan Keyboard 3D'}</span>
            </button>
          )}
        </div>

        {/* 3D Interactive QWERTY Canvas Container */}
        <div className="flex-1 min-h-0 relative rounded-3xl border-2 border-amber-200/80 dark:border-amber-500/30 shadow-lg overflow-hidden">
          {showHints && !lesson.blind ? (
            <KeyboardThree3D
              nextChar={nextRequiredKey}
              hit={hit}
              isDone={isDone}
              showHints={true}
              showHands={showHands}
              newKeys={highlightNewKeys}
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-b from-amber-50/60 to-sky-50/60 dark:from-slate-900 dark:to-slate-950 space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full bg-primary/15 px-3.5 py-1 text-xs font-extrabold text-primary">
                <BookOpen className="h-3.5 w-3.5" />
                <span>Mode Tanpa Petunjuk</span>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground max-w-md">
                {lesson.blind
                  ? 'Percaya sepenuhnya pada memori jari Anda tanpa melihat keyboard.'
                  : 'Keyboard 3D disembunyikan. Klik "Tampilkan Keyboard 3D" di atas kanan untuk memunculkannya kembali.'}
              </p>
            </div>
          )}
        </div>
      </section>

      {/* Floating Guide Modal Overlay (keeps main workspace scrollbar-free) */}
      {showGuideModal && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => {
            setShowGuideModal(false);
            inputRef.current?.focus();
          }}
        >
          <div
            className="max-w-4xl w-full max-h-[88vh] overflow-y-auto rounded-3xl border border-border bg-card p-5 sm:p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2 text-base font-extrabold text-foreground">
                <Sparkles className="h-4 w-4 text-primary" />
                <span>Panduan Jari · {lesson.title}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-1.5 text-xs font-bold text-primary-foreground cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Siap Mengetik!</span>
              </button>
            </div>

            {currentLevel === 1 && <LevelOneGuide />}

            {lesson.guide && (
              <HomeRowGuide
                activeChar={nextRequiredKey}
                highlightNewKeys={highlightNewKeys}
                focusHand={isLeftHandLesson ? 'left' : isRightHandLesson ? 'right' : 'both'}
              />
            )}

            {isNewKeyLesson && (
              <NewKeyIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                keys={newKeysList}
                isOpen={showNewKeyIntro}
                onToggleOpen={() => setShowNewKeyIntro((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isReviewLesson && (
              <ReviewKeyGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showReviewGuide}
                onToggleOpen={() => setShowReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isFirstEightKeysLesson && (
              <FirstEightKeysGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showFirstEightKeysGuide}
                onToggleOpen={() => setShowFirstEightKeysGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isLeftHandLesson && (
              <LeftHandGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showLeftHandGuide}
                onToggleOpen={() => setShowLeftHandGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isRightHandLesson && (
              <RightHandGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showRightHandGuide}
                onToggleOpen={() => setShowRightHandGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isGHLesson && (
              <GHIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showGHGuide}
                onToggleOpen={() => setShowGHGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isRULesson && (
              <RUIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showRUGuide}
                onToggleOpen={() => setShowRUGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isRUReviewLesson && (
              <RUReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showRUReviewGuide}
                onToggleOpen={() => setShowRUReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isRUPracticeLesson && (
              <RUPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showRUPracticeGuide}
                onToggleOpen={() => setShowRUPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isEILesson && (
              <EIIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showEIGuide}
                onToggleOpen={() => setShowEIGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isEIReviewLesson && (
              <EIReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showEIReviewGuide}
                onToggleOpen={() => setShowEIReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isEIPracticeLesson && (
              <EIPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showEIPracticeGuide}
                onToggleOpen={() => setShowEIPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isWOLesson && (
              <WOIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showWOGuide}
                onToggleOpen={() => setShowWOGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isWOReviewLesson && (
              <WOReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showWOReviewGuide}
                onToggleOpen={() => setShowWOReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isWOPracticeLesson && (
              <WOPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showWOPracticeGuide}
                onToggleOpen={() => setShowWOPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isQYLesson && (
              <QYIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showQYGuide}
                onToggleOpen={() => setShowQYGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isQYReviewLesson && (
              <QYReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showQYReviewGuide}
                onToggleOpen={() => setShowQYReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isQYPracticeLesson && (
              <QYPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showQYPracticeGuide}
                onToggleOpen={() => setShowQYPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isTPLesson && (
              <TPIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showTPGuide}
                onToggleOpen={() => setShowTPGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isTPReviewLesson && (
              <TPReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showTPReviewGuide}
                onToggleOpen={() => setShowTPReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isTPPracticeLesson && (
              <TPPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showTPPracticeGuide}
                onToggleOpen={() => setShowTPPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isVMLesson && (
              <VMIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showVMGuide}
                onToggleOpen={() => setShowVMGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isVMReviewLesson && (
              <VMReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showVMReviewGuide}
                onToggleOpen={() => setShowVMReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isVMPracticeLesson && (
              <VMPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showVMPracticeGuide}
                onToggleOpen={() => setShowVMPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isCCommaLesson && (
              <CCommaIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showCCommaGuide}
                onToggleOpen={() => setShowCCommaGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isCCommaReviewLesson && (
              <CCommaReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showCCommaReviewGuide}
                onToggleOpen={() => setShowCCommaReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isCCommaPracticeLesson && (
              <CCommaPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showCCommaPracticeGuide}
                onToggleOpen={() => setShowCCommaPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isXDotLesson && (
              <XDotIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showXDotGuide}
                onToggleOpen={() => setShowXDotGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isXDotReviewLesson && (
              <XDotReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showXDotReviewGuide}
                onToggleOpen={() => setShowXDotReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isXDotPracticeLesson && (
              <XDotPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showXDotPracticeGuide}
                onToggleOpen={() => setShowXDotPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isZSlashLesson && (
              <ZSlashIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showZSlashGuide}
                onToggleOpen={() => setShowZSlashGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isZSlashReviewLesson && (
              <ZSlashReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showZSlashReviewGuide}
                onToggleOpen={() => setShowZSlashReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isZSlashPracticeLesson && (
              <ZSlashPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showZSlashPracticeGuide}
                onToggleOpen={() => setShowZSlashPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isBNLesson && (
              <BNIntroGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showBNGuide}
                onToggleOpen={() => setShowBNGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isBNReviewLesson && (
              <BNReviewGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showBNReviewGuide}
                onToggleOpen={() => setShowBNReviewGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
            {isBNPracticeLesson && (
              <BNPracticeGuide
                lessonId={lesson.id}
                lessonTitle={lesson.title}
                isOpen={showBNPracticeGuide}
                onToggleOpen={() => setShowBNPracticeGuide((prev) => !prev)}
                onWarmupComplete={() => {
                  setShowGuideModal(false);
                  inputRef.current?.focus();
                }}
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
};
