import React from 'react';
import { Play, Sparkles } from 'lucide-react';
import type { GameCatalogItem } from '@/core/constants/games';
import type { GameId, GameScoresMap } from '@/core/storage/gameStorage';

interface GameCatalogGridProps {
  items: GameCatalogItem[];
  scores: GameScoresMap;
  recommendedGameId?: GameId | null;
  focusTagOverride?: string;
  ctaLabel?: string;
  onSelectGame: (item: GameCatalogItem) => void;
}

export const GameCatalogGrid: React.FC<GameCatalogGridProps> = ({
  items,
  scores,
  recommendedGameId,
  focusTagOverride,
  ctaLabel,
  onSelectGame,
}) => {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {items.map((item) => {
        const record = scores[item.id];
        const bestScore = record?.bestScore;
        const isRecommended = recommendedGameId === item.id;
        const focusLabel = focusTagOverride ?? item.focusTag;

        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectGame(item)}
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
              ) : ctaLabel ? (
                <span
                  data-testid={`game-play-badge-${item.id}`}
                  className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-primary-foreground shadow-md group-hover:brightness-110"
                >
                  <Play className="h-2.5 w-2.5 fill-current" />
                  {ctaLabel}
                </span>
              ) : (
                <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                  <Sparkles className="h-2.5 w-2.5" />
                  {item.badgeText ?? 'Mainkan'}
                </span>
              )}
            </div>

            {/* Card Text Metadata */}
            <div className="pt-3 space-y-1 w-full">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
                  {item.title}
                </h2>
                {ctaLabel && (
                  <span className="inline-flex items-center gap-1 rounded-lg bg-primary/10 px-2 py-0.5 text-[11px] font-extrabold text-primary group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
                    <Play className="h-2.5 w-2.5 fill-current" />
                    {ctaLabel}
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground leading-snug">{item.subtitle}</p>
              {focusLabel && (
                <div>
                  <span
                    data-testid={`game-focus-tag-${item.id}`}
                    className="inline-flex items-center rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary"
                  >
                    {focusLabel}
                  </span>
                </div>
              )}
              <div className="pt-0.5 text-xs font-bold">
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
  );
};
