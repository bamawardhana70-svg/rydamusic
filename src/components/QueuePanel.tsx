import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Lock,
  Plus,
  Trash2,
  Unlock,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { Artwork } from './Artwork';
import { formatDuration } from '../utils/formatters';

export const QueuePanel: React.FC = () => {
  const {
    queue,
    queueIndex,
    relatedSongs,
    queueLocked,
    isPlaying,
    playQueue,
    togglePlay,
    addToQueue,
    removeFromQueue,
    moveQueueItem,
    clearQueueAfterCurrent,
    toggleQueueLock,
    setQueueOpen,
  } = useMetrolist();

  return (
    <aside className="w-full lg:w-96 shrink-0 border-l border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex flex-col h-full overflow-hidden">
      <div className="px-4 py-3.5 border-b border-[var(--m3-outline-variant)] flex items-center justify-between">
        <div>
          <h2 className="font-display font-bold text-base">Up Next</h2>
          <p className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
            {queue.length} track(s) in queue
          </p>
        </div>
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={toggleQueueLock}
            title={queueLocked ? 'Unlock queue' : 'Lock queue'}
            className={`p-2 rounded-full ${
              queueLocked ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]' : 'hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            {queueLocked ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={clearQueueAfterCurrent}
            title="Clear upcoming tracks"
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
          >
            <Trash2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => setQueueOpen(false)}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-5">
        <div className="space-y-1">
          {queue.map((song, idx) => {
            const active = idx === queueIndex;
            return (
              <div
                key={`${song.id}-${idx}`}
                onClick={() => (active ? togglePlay() : playQueue(queue, idx))}
                className={`group flex items-center gap-2.5 p-2 rounded-xl cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--m3-primary-container)]/50'
                    : 'hover:bg-[var(--m3-surface-container)]'
                }`}
              >
                <Artwork
                  src={song.thumbnail}
                  alt={song.title}
                  className="w-10 h-10"
                  isActive={active}
                  isPlaying={isPlaying}
                  showPlayOverlay={false}
                />
                <div className="min-w-0 flex-1">
                  <div className={`text-xs font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                    {song.title}
                  </div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                    {song.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
                <span className="text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums">
                  {formatDuration(song.duration)}
                </span>
                {!queueLocked && (
                  <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveQueueItem(idx, idx - 1);
                      }}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === queue.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        moveQueueItem(idx, idx + 1);
                      }}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                    {!active && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeFromQueue(idx);
                        }}
                        className="p-1 rounded hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)]"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {relatedSongs.length > 0 && (
          <div className="space-y-2 pt-3 border-t border-[var(--m3-outline-variant)]">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)] px-1">
              Related Auto-Play Suggestions
            </h3>
            {relatedSongs.map((song) => (
              <div
                key={song.id}
                className="flex items-center gap-2.5 p-2 rounded-xl hover:bg-[var(--m3-surface-container)]"
              >
                <Artwork src={song.thumbnail} alt={song.title} className="w-9 h-9" showPlayOverlay={false} />
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">{song.title}</div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                    {song.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addToQueue([song])}
                  className="p-1.5 rounded-full bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-primary-container)]"
                  title="Add to queue"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </aside>
  );
};
