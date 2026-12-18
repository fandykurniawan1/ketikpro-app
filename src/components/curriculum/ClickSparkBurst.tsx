import React from 'react';

export const CLICK_SPARK_ANGLES = [0, 60, 120, 180, 240, 300] as const;

const SPARK_COLORS = [
  '#fb923c',
  '#fbbf24',
  '#38bdf8',
  '#34d399',
  '#f472b6',
  '#a78bfa',
];

interface ClickSparkBurstProps {
  /** Naikkan angka trigger untuk memutar animasi ripple & confetti spark baru */
  burstKey: number;
  ringColorClass?: string;
}

/**
 * Efek ripple cahaya melingkar & 6 percikan confetti mini (GPU transform + opacity).
 * Merender ringan hanya ketika burstKey > 0 dan selesai otomatis dalam 520ms.
 */
export const ClickSparkBurst: React.FC<ClickSparkBurstProps> = ({
  burstKey,
  ringColorClass = 'border-amber-400',
}) => {
  const [activeKey, setActiveKey] = React.useState(0);

  React.useEffect(() => {
    if (burstKey <= 0) return;
    setActiveKey(burstKey);
    const timer = window.setTimeout(() => setActiveKey(0), 540);
    return () => window.clearTimeout(timer);
  }, [burstKey]);

  if (activeKey === 0) return null;

  return (
    <span
      key={activeKey}
      aria-hidden="true"
      data-testid="click-spark-burst"
      className="pointer-events-none absolute inset-0 flex items-center justify-center z-40"
    >
      {/* Expanding luminous ripple ring */}
      <span
        className={`absolute h-12 w-12 rounded-full border-[3px] ${ringColorClass} animate-click-ripple-ring`}
      />

      {/* 6 miniature confetti/star sparks radiating outward */}
      {CLICK_SPARK_ANGLES.map((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const tx = Math.round(Math.cos(rad) * 30);
        const ty = Math.round(Math.sin(rad) * 30);
        return (
          <span
            key={deg}
            className="absolute h-2 w-2 rounded-full animate-click-confetti-pop"
            style={
              {
                backgroundColor: SPARK_COLORS[idx % SPARK_COLORS.length],
                '--tx': `${tx}px`,
                '--ty': `${ty}px`,
              } as React.CSSProperties
            }
          />
        );
      })}
    </span>
  );
};
