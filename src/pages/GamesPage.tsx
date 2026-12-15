import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Gamepad2, Sparkles, Clock } from 'lucide-react';
import { GAME_CATALOG, type GameCatalogItem } from '@/core/constants/games';
import { loadGameScores, type GameScoresMap } from '@/core/storage/gameStorage';
import { BubblesGame } from '@/components/game/BubblesGame';

export const GamesPage: React.FC = () => {
  const { gameId } = useParams<{ gameId?: string }>();
  const navigate = useNavigate();

  const [scores, setScores] = useState<GameScoresMap>(() => loadGameScores());
  const [comingSoonGame, setComingSoonGame] = useState<GameCatalogItem | null>(null);

  useEffect(() => {
    const syncScores = () => setScores(loadGameScores());
    window.addEventListener('ketikpro-game-scores-update', syncScores);
    window.addEventListener('storage', syncScores);
    return () => {
      window.removeEventListener('ketikpro-game-scores-update', syncScores);
      window.removeEventListener('storage', syncScores);
    };
  }, []);

  if (gameId === 'bubbles') {
    return (
      <BubblesGame
        onBackToMenu={() => {
          setScores(loadGameScores());
          navigate('/game');
        }}
      />
    );
  }

  const handleCardClick = (item: GameCatalogItem) => {
    if (item.id === 'bubbles') {
      setComingSoonGame(null);
      navigate('/game/bubbles');
      return;
    }
    setComingSoonGame(item);
  };

  return (
    <div className="space-y-8">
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
            Asah refleks, kecepatan, dan memori otot jari melalui permainan interaktif. Pilih game untuk mulai bermain dan cetak rekor skor terbaikmu!
          </p>
        </div>
      </div>

      {/* Coming Soon Banner for non-playable preview cards */}
      {comingSoonGame && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
          <div className="flex items-start sm:items-center gap-3">
            <Clock className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
            <div>
              <span className="font-bold text-foreground">{comingSoonGame.title}</span>{' '}
              <span className="text-muted-foreground">
                sedang dalam tahap pengembangan dan akan segera hadir. Sementara itu, yuk mainkan{' '}
                <strong className="text-primary">Bubbles</strong> yang sudah tersedia penuh!
              </span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate('/game/bubbles')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-bold text-primary-foreground shadow-xs hover:brightness-105 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Main Bubbles Sekarang</span>
            </button>
            <button
              type="button"
              onClick={() => setComingSoonGame(null)}
              className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
            >
              Tutup
            </button>
          </div>
        </div>
      )}

      {/* Game Cards Grid matching reference layout */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {GAME_CATALOG.map((item) => {
          const record = scores[item.id];
          const bestScore = record?.bestScore;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleCardClick(item)}
              data-testid={`game-card-${item.id}`}
              className="group text-left flex flex-col focus:outline-none cursor-pointer"
            >
              {/* Rounded-xl Illustration Thumbnail */}
              <div className="relative aspect-square w-full overflow-hidden rounded-xl border border-border/70 bg-muted shadow-sm transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-md group-hover:border-primary/50">
                <img
                  src={item.thumbnail}
                  alt={item.title}
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                {item.playable ? (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/95 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-white shadow-sm">
                    <Sparkles className="h-2.5 w-2.5" />
                    Mainkan
                  </span>
                ) : (
                  <span className="absolute top-2.5 right-2.5 inline-flex items-center rounded-full bg-slate-900/70 backdrop-blur-xs px-2.5 py-0.5 text-[10px] font-semibold text-white/90">
                    Segera
                  </span>
                )}
              </div>

              {/* Card Text Metadata: Title, Subtitle, Best / Not played yet */}
              <div className="pt-3 space-y-0.5">
                <h2 className="text-base font-bold text-foreground tracking-tight group-hover:text-primary transition-colors">
                  {item.title}
                </h2>
                <p className="text-xs text-muted-foreground leading-snug">
                  {item.subtitle}
                </p>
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
