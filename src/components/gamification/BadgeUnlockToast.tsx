import React, { useEffect, useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { BadgeDefinition } from '@/core/constants/badges';
import { renderBadgeIcon } from './BadgesModal';

export const BadgeUnlockToast: React.FC = () => {
  const [queue, setQueue] = useState<BadgeDefinition[]>([]);

  useEffect(() => {
    const handleUnlock = (e: Event) => {
      const custom = e as CustomEvent<BadgeDefinition[]>;
      if (Array.isArray(custom.detail) && custom.detail.length > 0) {
        setQueue((prev) => [...prev, ...custom.detail]);
      }
    };
    window.addEventListener('ketikpro-badge-unlocked', handleUnlock);
    return () => window.removeEventListener('ketikpro-badge-unlocked', handleUnlock);
  }, []);

  useEffect(() => {
    if (queue.length === 0) return;
    const timer = window.setTimeout(() => {
      setQueue((prev) => prev.slice(1));
    }, 5200);
    return () => window.clearTimeout(timer);
  }, [queue]);

  const current = queue[0];
  if (!current) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 max-w-sm animate-in slide-in-from-bottom-4 fade-in duration-300"
      role="status"
      aria-live="polite"
      data-testid="badge-unlock-toast"
    >
      <div className="flex items-start gap-3.5 rounded-2xl border-2 border-amber-400/70 bg-card/95 backdrop-blur-md p-4 shadow-2xl">
        <div
          className={`grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-gradient-to-br ${current.accentClass} shadow-md`}
        >
          {renderBadgeIcon(current.iconName, 'h-6 w-6')}
        </div>

        <div className="min-w-0 flex-1">
          <div className="inline-flex items-center gap-1 text-[10px] font-black uppercase tracking-wider text-amber-600 dark:text-amber-400">
            <Sparkles className="h-3 w-3" />
            <span>Lencana Baru Terbuka!</span>
          </div>
          <div className="text-sm font-extrabold text-foreground mt-0.5">{current.title}</div>
          <p className="text-xs text-muted-foreground leading-snug mt-0.5">
            {current.description}
          </p>
        </div>

        <button
          type="button"
          onClick={() => setQueue((prev) => prev.slice(1))}
          className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
          aria-label="Tutup notifikasi lencana"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
};
