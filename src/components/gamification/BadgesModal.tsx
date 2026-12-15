import React from 'react';
import {
  Award,
  Anchor,
  Flame,
  Footprints,
  Gamepad2,
  Lock,
  Sparkles,
  Target,
  X,
  Zap,
  CheckCircle2,
} from 'lucide-react';
import { BADGE_DEFINITIONS, type BadgeDefinition } from '@/core/constants/badges';
import { DAILY_XP_TARGET, type GamificationState } from '@/core/storage/gamificationStorage';

export function renderBadgeIcon(iconName: BadgeDefinition['iconName'], className = 'h-5 w-5') {
  switch (iconName) {
    case 'footprints':
      return <Footprints className={className} />;
    case 'anchor':
      return <Anchor className={className} />;
    case 'sparkles':
      return <Sparkles className={className} />;
    case 'target':
      return <Target className={className} />;
    case 'zap':
      return <Zap className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'gamepad':
      return <Gamepad2 className={className} />;
    case 'award':
    default:
      return <Award className={className} />;
  }
}

interface BadgeCardsGridProps {
  state: GamificationState;
}

export const BadgeCardsGrid: React.FC<BadgeCardsGridProps> = ({ state }) => {
  const unlockedMap = new Map(state.unlockedBadges.map((u) => [u.id, u.unlockedAt]));

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {BADGE_DEFINITIONS.map((badge) => {
        const unlockedAt = unlockedMap.get(badge.id);
        const isUnlocked = typeof unlockedAt === 'number';

        return (
          <div
            key={badge.id}
            data-testid={`badge-card-${badge.id}`}
            className={`relative rounded-2xl border p-4 transition-all ${
              isUnlocked
                ? 'border-primary/40 bg-gradient-to-br from-card to-primary/5 shadow-sm'
                : 'border-border/70 bg-muted/30 opacity-75'
            }`}
          >
            <div className="flex items-start gap-3">
              <div
                className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl shadow-xs ${
                  isUnlocked
                    ? `bg-gradient-to-br ${badge.accentClass}`
                    : 'bg-muted text-muted-foreground border border-border'
                }`}
              >
                {isUnlocked ? (
                  renderBadgeIcon(badge.iconName, 'h-5 w-5')
                ) : (
                  <Lock className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1 text-left">
                <div className="flex items-center justify-between gap-1">
                  <h4 className="text-sm font-bold text-foreground truncate">{badge.title}</h4>
                  {isUnlocked && (
                    <CheckCircle2 className="h-4 w-4 text-emerald-500 shrink-0" />
                  )}
                </div>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
                  {badge.description}
                </p>
                {isUnlocked && (
                  <div className="mt-2 text-[10px] font-semibold text-emerald-600 dark:text-emerald-400">
                    Terbuka ·{' '}
                    {new Date(unlockedAt).toLocaleDateString('id-ID', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
};

interface BadgesModalProps {
  isOpen: boolean;
  onClose: () => void;
  state: GamificationState;
}

export const BadgesModal: React.FC<BadgesModalProps> = ({ isOpen, onClose, state }) => {
  if (!isOpen) return null;

  const unlockedCount = state.unlockedBadges.length;
  const xpPercent = Math.min(100, Math.round((state.dailyXp / DAILY_XP_TARGET) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in duration-150"
      role="dialog"
      aria-modal="true"
      aria-label="Pencapaian dan Lencana"
    >
      <div className="relative w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-3xl border border-border bg-card p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold text-primary">
              <Award className="h-3.5 w-3.5" />
              <span>Pencapaian & Lencana ({unlockedCount}/{BADGE_DEFINITIONS.length})</span>
            </div>
            <h2 className="text-2xl font-extrabold tracking-tight text-foreground">
              Koleksi Prestasi KetikPro
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Kumpulkan XP harian, jaga streak latihanmu, dan buka seluruh lencana keren di bawah ini!
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-border bg-background p-2 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
            aria-label="Tutup modal lencana"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Streak & XP Summary Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <div className="rounded-2xl border border-orange-500/30 bg-orange-500/10 p-4 flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-orange-500 text-white shadow-xs">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700 dark:text-orange-300">
                Daily Streak
              </div>
              <div className="text-xl font-black text-foreground font-mono">
                {state.streakDays} Hari
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-primary/30 bg-primary/10 p-4 sm:col-span-2 flex flex-col justify-center gap-2">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="text-primary uppercase tracking-wider">Target XP Harian</span>
              <span className="font-mono text-foreground">
                {state.dailyXp} / {DAILY_XP_TARGET} XP ({xpPercent}%) · Total: {state.totalXp} XP
              </span>
            </div>
            <div className="h-3 w-full overflow-hidden rounded-full bg-background/80 border border-border/60">
              <div
                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 transition-all duration-300"
                style={{ width: `${xpPercent}%` }}
              />
            </div>
          </div>
        </div>

        <BadgeCardsGrid state={state} />
      </div>
    </div>
  );
};
