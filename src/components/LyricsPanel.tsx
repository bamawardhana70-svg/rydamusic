import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Languages,
  Minus,
  Plus,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';

interface LyricsPanelProps {
  embedded?: boolean;
}

export const LyricsPanel: React.FC<LyricsPanelProps> = ({ embedded = false }) => {
  const {
    currentSong,
    positionSec,
    seekTo,
    lyricsOffsets,
    adjustLyricsOffset,
    resetLyricsOffset,
    settings,
    updateSettings,
    setLyricsOpen,
  } = useMetrolist();

  const [activeProvider, setActiveProvider] = useState(settings.lyricsProviderOrder[0] || 'LRCLIB');
  const activeLineRef = useRef<HTMLButtonElement | null>(null);

  const offsetMs = currentSong ? lyricsOffsets[currentSong.id] ?? 0 : 0;
  const effectiveMs = positionSec * 1000 + offsetMs;

  const lines = useMemo(() => currentSong?.lyrics ?? [], [currentSong]);

  const activeIndex = useMemo(() => {
    if (lines.length === 0) return -1;
    let idx = 0;
    for (let i = 0; i < lines.length; i++) {
      if (effectiveMs >= lines[i].timeMs) idx = i;
      else break;
    }
    return idx;
  }, [lines, effectiveMs]);

  useEffect(() => {
    activeLineRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [activeIndex]);

  if (!currentSong) return null;

  return (
    <aside
      className={
        embedded
          ? 'flex flex-col h-full overflow-hidden'
          : 'w-full lg:w-96 shrink-0 border-l border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex flex-col h-full overflow-hidden'
      }
    >
      <div className="px-4 py-3.5 border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-display font-bold text-base">Synced Lyrics</h2>
          <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
            Source: {activeProvider}
          </p>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => updateSettings({ lyricsRomanization: !settings.lyricsRomanization })}
            title="Toggle romanization"
            className={`p-2 rounded-full text-xs ${
              settings.lyricsRomanization
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                : 'hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            <Sparkles className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ lyricsTranslation: !settings.lyricsTranslation })}
            title="Toggle translation"
            className={`p-2 rounded-full text-xs ${
              settings.lyricsTranslation
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                : 'hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            <Languages className="w-4 h-4" />
          </button>
          {!embedded && (
            <button
              type="button"
              onClick={() => setLyricsOpen(false)}
              className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Provider & Offset Controls */}
      <div className="px-4 py-2.5 border-b border-[var(--m3-outline-variant)] flex items-center justify-between gap-2 text-xs">
        <select
          value={activeProvider}
          onChange={(e) => setActiveProvider(e.target.value)}
          aria-label="Lyrics provider"
          className="bg-[var(--m3-surface-container)] rounded-lg px-2 py-1 outline-none font-medium"
        >
          {settings.lyricsProviderOrder.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => adjustLyricsOffset(currentSong.id, -500)}
            className="p-1 rounded-md bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
            title="Shift -0.5s"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="tabular-nums min-w-[54px] text-center font-mono text-[11px]">
            {offsetMs >= 0 ? `+${(offsetMs / 1000).toFixed(1)}s` : `${(offsetMs / 1000).toFixed(1)}s`}
          </span>
          <button
            type="button"
            onClick={() => adjustLyricsOffset(currentSong.id, 500)}
            className="p-1 rounded-md bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
            title="Shift +0.5s"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          {offsetMs !== 0 && (
            <button
              type="button"
              onClick={() => resetLyricsOffset(currentSong.id)}
              className="p-1 rounded-md hover:bg-[var(--m3-surface-container-high)]"
              title="Reset offset"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Synced Lines */}
      <div className="flex-1 overflow-y-auto px-5 py-6 space-y-5">
        {lines.length === 0 ? (
          <div className="text-center py-12 space-y-2">
            <p className="font-display font-semibold text-sm">Instrumental / No synced lyrics</p>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              Try switching lyrics provider above or enjoy the ambient instrumentation.
            </p>
          </div>
        ) : (
          lines.map((line, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={`${line.timeMs}-${idx}`}
                ref={isActive ? activeLineRef : undefined}
                type="button"
                onClick={() => seekTo(Math.max(0, (line.timeMs - offsetMs) / 1000))}
                className={`block w-full text-left transition-all duration-200 ${
                  isActive
                    ? 'text-[var(--m3-on-surface)] scale-[1.01] origin-left'
                    : 'text-[var(--m3-on-surface-variant)]/65 hover:text-[var(--m3-on-surface)]'
                }`}
              >
                <div className={`font-display leading-snug ${isActive ? 'text-xl font-bold' : 'text-base font-medium'}`}>
                  {line.text}
                </div>
                {settings.lyricsRomanization && line.romanized && (
                  <div className="text-xs text-[var(--m3-primary)] mt-1">{line.romanized}</div>
                )}
                {settings.lyricsTranslation && line.translation && (
                  <div className="text-xs text-[var(--m3-on-surface-variant)] italic mt-0.5">{line.translation}</div>
                )}
              </button>
            );
          })
        )}
      </div>
    </aside>
  );
};
