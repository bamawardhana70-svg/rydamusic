import React from 'react';
import {
  Cast,
  Heart,
  ListMusic,
  Maximize2,
  Mic2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { formatDuration } from '../utils/formatters';
import { Artwork } from './Artwork';
import { SeekSlider } from './SeekSlider';

export const BottomPlayer: React.FC = () => {
  const {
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
    isQueueOpen,
    isLyricsOpen,
    isDeviceConnectOpen,
    connectedDeviceName,
    togglePlay,
    skipNext,
    skipPrev,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    toggleLikeSong,
    setPlayerExpanded,
    setQueueOpen,
    setLyricsOpen,
    setDeviceConnectOpen,
    navigate,
  } = useMetrolist();

  if (!currentSong) return null;

  const isLiked = likedSongIds.includes(currentSong.id);

  return (
    <div className="border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] px-3 md:px-5 py-2 shrink-0 z-30">
      <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-3 md:gap-6">
        {/* Track Info */}
        <div
          onClick={() => setPlayerExpanded(true)}
          className="flex items-center gap-3 min-w-0 w-1/3 md:w-1/4 cursor-pointer group"
        >
          <Artwork
            src={currentSong.thumbnail}
            alt={currentSong.title}
            className="w-11 h-11 md:w-12 md:h-12"
            showPlayOverlay={false}
          />
          <div className="min-w-0">
            <div className="text-sm font-semibold truncate group-hover:text-[var(--m3-primary)] transition-colors">
              {currentSong.title}
            </div>
            <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
              {currentSong.artists.map((a, idx) => (
                <React.Fragment key={a.name}>
                  {idx > 0 && ', '}
                  {a.id ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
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
            </div>
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              toggleLikeSong(currentSong.id);
            }}
            aria-label={isLiked ? 'Unlike' : 'Like'}
            className={`hidden sm:inline-flex p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)] shrink-0 ${
              isLiked ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface-variant)]'
            }`}
          >
            <Heart className={`w-4 h-4 ${isLiked ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Center Controls + Seek */}
        <div className="flex-1 max-w-xl flex flex-col items-center gap-1">
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              className={`hidden sm:inline-flex p-1.5 rounded-full transition-colors ${
                shuffle ? 'text-[var(--m3-primary)] bg-[var(--m3-primary-container)]/50' : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
              }`}
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={skipPrev}
              aria-label="Previous track"
              className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)]"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={togglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="w-10 h-10 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow hover:scale-105 transition-transform"
            >
              {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={skipNext}
              aria-label="Next track"
              className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)]"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
            <button
              type="button"
              onClick={cycleRepeat}
              aria-label="Cycle repeat mode"
              className={`hidden sm:inline-flex p-1.5 rounded-full transition-colors ${
                repeatMode !== 'off'
                  ? 'text-[var(--m3-primary)] bg-[var(--m3-primary-container)]/50'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
              }`}
            >
              {repeatMode === 'one' ? <Repeat1 className="w-4 h-4" /> : <Repeat className="w-4 h-4" />}
            </button>
          </div>

          <div className="hidden sm:flex items-center gap-2.5 w-full">
            <span className="text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums w-9 text-right">
              {formatDuration(positionSec)}
            </span>
            <SeekSlider
              value={positionSec}
              max={durationSec}
              onChange={seekTo}
              styleMode={settings.sliderStyle}
              isPlaying={isPlaying}
              compact
            />
            <span className="text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums w-9">
              {formatDuration(durationSec)}
            </span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center justify-end gap-1.5 md:w-1/4 shrink-0">
          <button
            type="button"
            onClick={() => {
              setLyricsOpen(!isLyricsOpen);
              if (!isLyricsOpen) setQueueOpen(false);
            }}
            aria-label="Lyrics"
            className={`p-2 rounded-full transition-colors ${
              isLyricsOpen ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]' : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            <Mic2 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => {
              setQueueOpen(!isQueueOpen);
              if (!isQueueOpen) setLyricsOpen(false);
            }}
            aria-label="Queue"
            className={`p-2 rounded-full transition-colors ${
              isQueueOpen ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]' : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
            }`}
          >
            <ListMusic className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setDeviceConnectOpen(!isDeviceConnectOpen)}
            aria-label="Cast / Device Connect"
            className={`hidden md:inline-flex p-2 rounded-full transition-colors ${
              connectedDeviceName ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            <Cast className="w-4 h-4" />
          </button>

          <div className="hidden xl:flex items-center gap-1.5 w-28 ml-1">
            <button
              type="button"
              onClick={toggleMute}
              aria-label={muted ? 'Unmute' : 'Mute'}
              className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min={0}
              max={1}
              step={0.02}
              value={muted ? 0 : volume}
              onChange={(e) => setVolume(parseFloat(e.target.value))}
              aria-label="Volume"
              className="w-full accent-[var(--m3-primary)] cursor-pointer h-1"
            />
          </div>

          <button
            type="button"
            onClick={() => setPlayerExpanded(true)}
            aria-label="Expand player"
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
