import React, { useState } from 'react';
import {
  Cast,
  ChevronDown,
  Clock,
  Heart,
  ListMusic,
  Mic2,
  MoreVertical,
  Pause,
  Play,
  Radio,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { EQ_PROFILES } from '../data/catalog';
import { formatDuration } from '../utils/formatters';
import { Artwork } from './Artwork';
import { SeekSlider } from './SeekSlider';
import { LyricsPanel } from './LyricsPanel';
import { QueuePanel } from './QueuePanel';
import { SongMenuModal } from './ContextMenus';

const EQ_LABELS = ['60Hz', '230Hz', '910Hz', '3.6kHz', '14kHz'];

export const FullscreenPlayer: React.FC = () => {
  const {
    isPlayerExpanded,
    setPlayerExpanded,
    currentSong,
    isPlaying,
    positionSec,
    durationSec,
    shuffle,
    repeatMode,
    volume,
    muted,
    likedSongIds,
    settings,
    updateSettings,
    sleepTimer,
    startSleepTimer,
    setStopAfterCurrentSong,
    cancelSleepTimer,
    togglePlay,
    skipNext,
    skipPrev,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    toggleLikeSong,
    startRadio,
    setDeviceConnectOpen,
    navigate,
  } = useMetrolist();

  const [rightTab, setRightTab] = useState<'lyrics' | 'queue'>('lyrics');
  const [eqOpen, setEqOpen] = useState(false);
  const [sleepOpen, setSleepOpen] = useState(false);
  const [sleepFade, setSleepFade] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);

  if (!isPlayerExpanded || !currentSong) return null;

  const isLiked = likedSongIds.includes(currentSong.id);
  const accent = currentSong.accentColor || settings.seedColor;

  const activeProfile = EQ_PROFILES.find((p) => p.id === settings.eqProfileId);
  const currentBands =
    settings.eqProfileId === 'custom' ? settings.customEqBands : activeProfile?.bands ?? [0, 0, 0, 0, 0];

  const handleBandChange = (idx: number, val: number) => {
    const next: [number, number, number, number, number] = [...currentBands] as [
      number,
      number,
      number,
      number,
      number,
    ];
    next[idx] = val;
    updateSettings({ eqProfileId: 'custom', customEqBands: next });
  };

  return (
    <div className="fixed inset-0 z-40 bg-[var(--m3-background)] text-[var(--m3-on-surface)] flex flex-col overflow-hidden">
      {/* Dynamic Player Background */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {settings.playerBackgroundStyle === 'blurredArtwork' && (
          <img
            src={currentSong.thumbnail}
            alt=""
            className="w-full h-full object-cover scale-125 blur-3xl opacity-35"
          />
        )}
        {settings.playerBackgroundStyle === 'gradient' && (
          <div
            className="w-full h-full opacity-45"
            style={{
              background: `radial-gradient(circle at 22% 24%, ${accent}66, transparent 58%), radial-gradient(circle at 80% 78%, var(--m3-primary-container), transparent 55%)`,
            }}
          />
        )}
        {settings.playerBackgroundStyle === 'animatedGradient' && (
          <div
            className="w-full h-full opacity-50 animate-liquid-drift"
            style={{
              background: `radial-gradient(circle at 25% 30%, ${accent}80, transparent 55%), radial-gradient(circle at 75% 70%, var(--m3-primary), transparent 60%)`,
            }}
          />
        )}
        {settings.playerBackgroundStyle === 'liquid' && (
          <>
            <div
              className="absolute -top-24 -left-24 w-[420px] h-[420px] rounded-full blur-3xl opacity-45 animate-liquid-drift"
              style={{ backgroundColor: accent }}
            />
            <div
              className="absolute -bottom-24 -right-24 w-[460px] h-[460px] rounded-full blur-3xl opacity-35 animate-liquid-drift"
              style={{ backgroundColor: 'var(--m3-primary)' }}
            />
          </>
        )}
      </div>

      {/* Top Bar */}
      <header className="relative z-10 h-16 px-4 md:px-8 flex items-center justify-between shrink-0">
        <button
          type="button"
          onClick={() => setPlayerExpanded(false)}
          aria-label="Collapse player"
          className="p-2.5 rounded-full hover:bg-white/10 transition-colors"
        >
          <ChevronDown className="w-6 h-6" />
        </button>

        <div className="text-center min-w-0">
          <div className="text-[11px] uppercase tracking-widest text-[var(--m3-on-surface-variant)] font-semibold">
            Playing from Metrolist
          </div>
          <div className="text-xs font-medium truncate">{currentSong.album?.name ?? 'Single'}</div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setDeviceConnectOpen(true)}
            aria-label="Device Connect"
            className="p-2.5 rounded-full hover:bg-white/10"
          >
            <Cast className="w-5 h-5" />
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Track menu"
            className="p-2.5 rounded-full hover:bg-white/10"
          >
            <MoreVertical className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Main Split Body */}
      <div className="relative z-10 flex-1 min-h-0 max-w-7xl w-full mx-auto px-4 md:px-8 py-4 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center overflow-y-auto lg:overflow-hidden">
        {/* Left: Artwork + Controls */}
        <div className="lg:col-span-6 flex flex-col items-center justify-center gap-6 max-w-md w-full mx-auto">
          <div className="w-full max-w-[340px] aspect-square">
            <Artwork
              src={currentSong.thumbnail}
              alt={currentSong.title}
              className="w-full h-full shadow-2xl"
              rounded="rounded-3xl"
              showPlayOverlay={false}
            />
          </div>

          {/* Title & Like */}
          <div className="w-full flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h2 className="font-display text-2xl font-bold truncate">{currentSong.title}</h2>
              <p className="text-sm text-[var(--m3-on-surface-variant)] truncate">
                {currentSong.artists.map((a, idx) => (
                  <React.Fragment key={a.name}>
                    {idx > 0 && ', '}
                    {a.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          setPlayerExpanded(false);
                          navigate({ name: 'artist', id: a.id! });
                        }}
                        className="hover:underline"
                      >
                        {a.name}
                      </button>
                    ) : (
                      <span>{a.name}</span>
                    )}
                  </React.Fragment>
                ))}
              </p>
            </div>
            <button
              type="button"
              onClick={() => toggleLikeSong(currentSong.id)}
              aria-label="Toggle like"
              className={`p-2.5 rounded-full transition-colors shrink-0 ${
                isLiked ? 'text-[var(--m3-primary)] bg-[var(--m3-primary-container)]/40' : 'hover:bg-white/10'
              }`}
            >
              <Heart className={`w-6 h-6 ${isLiked ? 'fill-current' : ''}`} />
            </button>
          </div>

          {/* Seek */}
          <div className="w-full space-y-1.5">
            <SeekSlider
              value={positionSec}
              max={durationSec}
              onChange={seekTo}
              styleMode={settings.sliderStyle}
              isPlaying={isPlaying}
            />
            <div className="flex justify-between text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
              <span>{formatDuration(positionSec)}</span>
              <span>{formatDuration(durationSec)}</span>
            </div>
          </div>

          {/* Transport */}
          <div className="w-full flex items-center justify-between">
            <button
              type="button"
              onClick={toggleShuffle}
              className={`p-2.5 rounded-full ${shuffle ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface-variant)]'}`}
            >
              <Shuffle className="w-5 h-5" />
            </button>
            <button type="button" onClick={skipPrev} className="p-3 rounded-full hover:bg-white/10">
              <SkipBack className="w-7 h-7 fill-current" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              className="w-16 h-16 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-xl hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause className="w-7 h-7 fill-current" /> : <Play className="w-7 h-7 fill-current ml-0.5" />}
            </button>
            <button type="button" onClick={skipNext} className="p-3 rounded-full hover:bg-white/10">
              <SkipForward className="w-7 h-7 fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              className={`p-2.5 rounded-full ${repeatMode !== 'off' ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface-variant)]'}`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-5 h-5" /> : <Repeat className="w-5 h-5" />}
            </button>
          </div>

          {/* Utility Row: Speed, EQ, Sleep Timer, Radio, Volume */}
          <div className="w-full flex items-center justify-between gap-2 pt-1 flex-wrap">
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const speeds = [0.75, 1.0, 1.25, 1.5, 2.0];
                  const nextIdx = (speeds.indexOf(settings.playbackSpeed) + 1) % speeds.length;
                  updateSettings({ playbackSpeed: speeds[nextIdx] });
                }}
                className="px-2.5 py-1.5 rounded-xl bg-[var(--m3-surface-container)] text-xs font-semibold tabular-nums"
              >
                {settings.playbackSpeed}x
              </button>
              <button
                type="button"
                onClick={() => setEqOpen(true)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--m3-surface-container)] text-xs font-medium"
              >
                <Sliders className="w-3.5 h-3.5" /> EQ
              </button>
              <button
                type="button"
                onClick={() => setSleepOpen(true)}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs font-medium ${
                  sleepTimer.active
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'bg-[var(--m3-surface-container)]'
                }`}
              >
                <Clock className="w-3.5 h-3.5" /> Sleep
              </button>
              <button
                type="button"
                onClick={() => startRadio(currentSong)}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[var(--m3-surface-container)] text-xs font-medium"
              >
                <Radio className="w-3.5 h-3.5" /> Radio
              </button>
            </div>

            <div className="flex items-center gap-1.5 w-28">
              <button type="button" onClick={toggleMute} className="p-1">
                {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={muted ? 0 : volume}
                onChange={(e) => setVolume(parseFloat(e.target.value))}
                className="w-full accent-[var(--m3-primary)] h-1"
              />
            </div>
          </div>
        </div>

        {/* Right: Lyrics / Queue Tabbed Card */}
        <div className="lg:col-span-6 h-[420px] lg:h-[74vh] rounded-3xl bg-[var(--m3-surface-container-low)]/90 border border-[var(--m3-outline-variant)] flex flex-col overflow-hidden">
          <div className="px-4 py-2.5 border-b border-[var(--m3-outline-variant)] flex items-center gap-2">
            <button
              type="button"
              onClick={() => setRightTab('lyrics')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                rightTab === 'lyrics'
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
              }`}
            >
              <Mic2 className="w-3.5 h-3.5" /> Lyrics
            </button>
            <button
              type="button"
              onClick={() => setRightTab('queue')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                rightTab === 'queue'
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]'
              }`}
            >
              <ListMusic className="w-3.5 h-3.5" /> Up Next
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">
            {rightTab === 'lyrics' ? <LyricsPanel embedded /> : <QueuePanel />}
          </div>
        </div>
      </div>

      {/* MetroEQ Modal */}
      {eqOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEqOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">MetroEQ (5-Band Equalizer)</h3>
              <button type="button" onClick={() => setEqOpen(false)} className="p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
              {EQ_PROFILES.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => updateSettings({ eqProfileId: p.id })}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium ${
                    settings.eqProfileId === p.id
                      ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                      : 'bg-[var(--m3-surface-container-high)]'
                  }`}
                >
                  {p.name}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-5 gap-3 pt-2">
              {currentBands.map((db, idx) => (
                <div key={EQ_LABELS[idx]} className="flex flex-col items-center gap-2">
                  <span className="text-[11px] font-mono tabular-nums text-[var(--m3-primary)]">
                    {db > 0 ? `+${db}` : db}dB
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={db}
                    onChange={(e) => handleBandChange(idx, parseInt(e.target.value, 10))}
                    className="h-28 accent-[var(--m3-primary)] [writing-mode:vertical-lr] [direction:rtl] cursor-pointer"
                  />
                  <span className="text-[11px] text-[var(--m3-on-surface-variant)]">{EQ_LABELS[idx]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Sleep Timer Modal */}
      {sleepOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setSleepOpen(false)}
        >
          <div
            className="w-full max-w-sm bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">Sleep Timer</h3>
              <button type="button" onClick={() => setSleepOpen(false)} className="p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>

            <label className="flex items-center justify-between text-sm">
              <span>Fade out volume</span>
              <input
                type="checkbox"
                checked={sleepFade}
                onChange={(e) => setSleepFade(e.target.checked)}
                className="accent-[var(--m3-primary)] w-4 h-4"
              />
            </label>

            <div className="grid grid-cols-3 gap-2">
              {[5, 10, 15, 30, 45, 60].map((mins) => (
                <button
                  key={mins}
                  type="button"
                  onClick={() => {
                    startSleepTimer(mins, sleepFade);
                    setSleepOpen(false);
                  }}
                  className="py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-primary-container)] text-sm font-semibold tabular-nums"
                >
                  {mins}m
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                setStopAfterCurrentSong(sleepFade);
                setSleepOpen(false);
              }}
              className="w-full py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-primary-container)] text-sm font-medium"
            >
              Stop after current track
            </button>

            {sleepTimer.active && (
              <button
                type="button"
                onClick={() => {
                  cancelSleepTimer();
                  setSleepOpen(false);
                }}
                className="w-full py-2.5 rounded-xl bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)] text-sm font-semibold"
              >
                Turn off sleep timer
              </button>
            )}
          </div>
        </div>
      )}

      <SongMenuModal song={menuOpen ? currentSong : null} onClose={() => setMenuOpen(false)} />
    </div>
  );
};
