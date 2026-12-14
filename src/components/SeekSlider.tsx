import React, { useMemo, useRef } from 'react';
import { SliderStyle } from '../types/music';

interface SeekSliderProps {
  value: number;
  max: number;
  onChange: (val: number) => void;
  styleMode: SliderStyle;
  isPlaying: boolean;
  compact?: boolean;
}

export const SeekSlider: React.FC<SeekSliderProps> = ({
  value,
  max,
  onChange,
  styleMode,
  isPlaying,
  compact = false,
}) => {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const safeMax = Math.max(1, max);
  const ratio = Math.max(0, Math.min(1, value / safeMax));
  const pct = ratio * 100;

  const handlePointer = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const norm = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    onChange(norm * safeMax);
  };

  const wavePath = useMemo(() => {
    const width = 400;
    const activeW = Math.max(2, ratio * width);
    const amp = isPlaying ? (styleMode === 'squiggly' ? 4.2 : 2.6) : 1.0;
    const freq = styleMode === 'squiggly' ? 0.14 : 0.09;
    const pts: string[] = [];
    for (let x = 0; x <= activeW; x += 4) {
      const y = 8 + Math.sin(x * freq) * amp;
      pts.push(`${x === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`);
    }
    return pts.join(' ');
  }, [ratio, isPlaying, styleMode]);

  if (styleMode === 'standard') {
    return (
      <div
        ref={trackRef}
        onClick={(e) => handlePointer(e.clientX)}
        role="slider"
        aria-valuemin={0}
        aria-valuemax={safeMax}
        aria-valuenow={value}
        tabIndex={0}
        className={`relative w-full ${compact ? 'h-4' : 'h-6'} flex items-center cursor-pointer group select-none`}
      >
        <div className="w-full h-1.5 rounded-full bg-[var(--m3-surface-container-highest)] overflow-hidden">
          <div className="h-full bg-[var(--m3-primary)] rounded-full" style={{ width: `${pct}%` }} />
        </div>
        <div
          className="absolute w-3.5 h-3.5 rounded-full bg-[var(--m3-primary)] shadow -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity"
          style={{ left: `${pct}%` }}
        />
      </div>
    );
  }

  return (
    <div
      ref={trackRef}
      onClick={(e) => handlePointer(e.clientX)}
      role="slider"
      aria-valuemin={0}
      aria-valuemax={safeMax}
      aria-valuenow={value}
      tabIndex={0}
      className={`relative w-full ${compact ? 'h-5' : 'h-7'} flex items-center cursor-pointer group select-none`}
    >
      <svg viewBox="0 0 400 16" preserveAspectRatio="none" className="w-full h-4 overflow-visible">
        <line
          x1={ratio * 400}
          y1="8"
          x2="400"
          y2="8"
          stroke="var(--m3-surface-container-highest)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d={wavePath}
          fill="none"
          stroke="var(--m3-primary)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div
        className="absolute w-3.5 h-3.5 rounded-full bg-[var(--m3-primary)] ring-2 ring-[var(--m3-surface)] -translate-x-1/2 transition-transform group-hover:scale-110"
        style={{ left: `${pct}%` }}
      />
    </div>
  );
};
