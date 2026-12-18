import React, { useState, useEffect } from 'react';
import { NavLink, Link, useMatch } from 'react-router-dom';
import {
  LayoutDashboard,
  GraduationCap,
  Timer,
  Hand,
  Settings,
  Moon,
  Sun,
  Keyboard,
  Volume2,
  VolumeX,
  Anchor,
  Gamepad2,
  Flame,
  Award,
  Sparkles,
  Menu,
  X,
} from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { useSound } from '@/hooks/useSound';
import {
  DAILY_XP_TARGET,
  loadGamificationState,
  type GamificationState,
} from '@/core/storage/gamificationStorage';
import { BADGE_DEFINITIONS } from '@/core/constants/badges';
import { BadgesModal } from '@/components/gamification/BadgesModal';
import { BadgeUnlockToast } from '@/components/gamification/BadgeUnlockToast';

const navItems = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/belajar', label: 'Belajar', icon: GraduationCap },
  { to: '/game', label: 'Game', icon: Gamepad2 },
  { to: '/tes', label: 'Tes Kecepatan', icon: Timer },
  { to: '/home-row', label: 'Home Row', sublabel: 'Posisi Dasar Jari Tangan', icon: Anchor },
  { to: '/panduan', label: 'Panduan Jari', icon: Hand },
  { to: '/pengaturan', label: 'Pengaturan', icon: Settings },
];

interface AppShellProps {
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children }) => {
  const { isDark, toggleTheme } = useTheme();
  const { soundTheme, changeSoundTheme } = useSound();
  const [gamification, setGamification] = useState<GamificationState>(() =>
    loadGamificationState()
  );
  const [isBadgesModalOpen, setIsBadgesModalOpen] = useState(false);
  const [isCompactMenuOpen, setIsCompactMenuOpen] = useState(false);
  const gamePlayMatch = useMatch('/game/:gameId');
  const lessonMatch = useMatch('/latihan/:id');
  const isFullViewportGame = Boolean(gamePlayMatch?.params?.gameId);
  const isFullViewportLesson = Boolean(lessonMatch?.params?.id);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsCompactMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    const refresh = () => setGamification(loadGamificationState());
    window.addEventListener('ketikpro-gamification-update', refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener('ketikpro-gamification-update', refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const xpPercent = Math.min(100, Math.round((gamification.dailyXp / DAILY_XP_TARGET) * 100));

  const toggleSound = () => {
    changeSoundTheme(soundTheme === 'off' ? 'mechanical' : 'off');
  };

  if (isFullViewportGame || isFullViewportLesson) {
    return (
      <div
        className="h-screen w-screen overflow-hidden flex flex-col bg-background text-foreground transition-colors"
        data-testid="full-viewport-shell"
      >
        <main className="flex-1 min-h-0 h-full w-full overflow-hidden flex flex-col">
          {children}
        </main>
        <BadgesModal
          isOpen={isBadgesModalOpen}
          onClose={() => setIsBadgesModalOpen(false)}
          state={gamification}
        />
        <BadgeUnlockToast />
      </div>
    );
  }

  return (
    <div
      className="min-h-screen w-full overflow-x-hidden flex flex-col bg-background text-foreground transition-colors"
      data-testid="learn-fullwidth-shell"
      onClick={() => {
        if (isCompactMenuOpen) setIsCompactMenuOpen(false);
      }}
    >
      <main className="flex-1 w-full px-4 py-4 sm:px-6 sm:py-5 lg:px-10 max-w-[1600px] mx-auto space-y-5">
        {/* Thin Floating Top Bar with Compact Hamburger Menu & Gamification Widgets */}
        <header className="relative z-30 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-border/80 bg-card/85 backdrop-blur-md px-3.5 py-2 shadow-2xs">
          <div className="flex items-center gap-2.5">
            {/* Compact Hamburger Navigation Dropdown */}
            <div className="relative" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setIsCompactMenuOpen((o) => !o)}
                data-testid="learn-menu-toggle-btn"
                className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-background/90 px-3 py-1.5 text-xs font-extrabold text-foreground hover:bg-muted transition-colors cursor-pointer"
                aria-expanded={isCompactMenuOpen}
                aria-label="Buka menu navigasi"
              >
                {isCompactMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
                <span>Menu</span>
              </button>

              {isCompactMenuOpen && (
                <div
                  data-testid="learn-compact-menu-dropdown"
                  className="absolute left-0 top-full mt-2 w-60 rounded-2xl border border-border bg-card/95 backdrop-blur-xl p-2 shadow-xl z-50 space-y-1"
                >
                  {navItems.map(({ to, label, icon: Icon }) => (
                    <NavLink
                      key={to}
                      to={to}
                      end={to === '/'}
                      onClick={() => setIsCompactMenuOpen(false)}
                      className={({ isActive }) =>
                        `flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                          isActive
                            ? 'bg-primary text-primary-foreground'
                            : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                        }`
                      }
                    >
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </NavLink>
                  ))}
                  <div className="border-t border-border my-1 pt-1 flex items-center justify-between gap-1 px-1">
                    <button
                      type="button"
                      onClick={toggleSound}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      {soundTheme === 'off' ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5 text-primary" />}
                      <span>{soundTheme === 'off' ? 'Bisukan' : 'Suara'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={toggleTheme}
                      className="flex-1 flex items-center justify-center gap-1.5 rounded-xl px-2 py-1.5 text-[11px] font-bold text-muted-foreground hover:bg-muted hover:text-foreground cursor-pointer"
                    >
                      {isDark ? <Sun className="h-3.5 w-3.5 text-amber-500" /> : <Moon className="h-3.5 w-3.5 text-indigo-500" />}
                      <span>{isDark ? 'Terang' : 'Gelap'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            <Link to="/" className="flex items-center gap-2 group">
              <span className="grid h-8 w-8 place-items-center rounded-xl bg-primary text-primary-foreground shadow-2xs group-hover:scale-105 transition-transform">
                <Keyboard className="h-4 w-4" />
              </span>
              <span className="text-sm font-extrabold tracking-tight text-foreground hidden sm:inline">
                asailmu
              </span>
            </Link>
          </div>

          {/* Compact Streak, XP, Badges & Quick Utility */}
          <div className="flex flex-wrap items-center gap-2.5 sm:gap-4">
            <div
              className="flex items-center gap-1.5"
              title="Latihan beruntun setiap hari menjaga Streak tetap menyala!"
              data-testid="header-streak-widget"
            >
              <span className="grid h-7 w-7 place-items-center rounded-lg bg-orange-500/15 text-orange-500 border border-orange-500/30">
                <Flame className="h-3.5 w-3.5 fill-orange-500/80" />
              </span>
              <span className="font-mono text-xs font-extrabold text-foreground">
                {gamification.streakDays} Hari
              </span>
            </div>

            <div
              className="hidden sm:flex items-center gap-2 min-w-[155px]"
              data-testid="header-xp-widget"
            >
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary border border-primary/30">
                <Sparkles className="h-3.5 w-3.5" />
              </span>
              <div className="flex-1 space-y-0.5">
                <div className="flex items-center justify-between text-[10px] font-bold">
                  <span className="uppercase tracking-wider text-muted-foreground">XP</span>
                  <span className="font-mono text-foreground">
                    {gamification.dailyXp}/{DAILY_XP_TARGET}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-muted">
                  <div
                    className="relative h-full overflow-hidden rounded-full bg-gradient-to-r from-amber-500 to-orange-500 transition-[width] duration-700 ease-out"
                    style={{ width: `${xpPercent}%` }}
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-transparent via-white/50 to-transparent animate-progress-sheen"
                    />
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsBadgesModalOpen(true)}
              data-testid="open-badges-modal-btn"
              className="inline-flex items-center gap-1.5 rounded-xl border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary hover:bg-primary/15 transition-colors cursor-pointer"
            >
              <Award className="h-3.5 w-3.5" />
              <span>
                Lencana ({gamification.unlockedBadges.length}/{BADGE_DEFINITIONS.length})
              </span>
            </button>
          </div>
        </header>

        {children}
      </main>

      <BadgesModal
        isOpen={isBadgesModalOpen}
        onClose={() => setIsBadgesModalOpen(false)}
        state={gamification}
      />
      <BadgeUnlockToast />
    </div>
  );
};
