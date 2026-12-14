import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  CheckSquare,
  Clock,
  MoreVertical,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';
import { SongMenuModal } from '../components/ContextMenus';
import { formatDuration, groupHistoryByBucket } from '../utils/formatters';

export const HistoryScreen: React.FC = () => {
  const {
    history,
    allSongs,
    playSong,
    togglePlay,
    currentSong,
    isPlaying,
    removeHistoryEntries,
    clearHistory,
  } = useMetrolist();

  const [query, setQuery] = useState('');
  const [newestFirst, setNewestFirst] = useState(true);
  const [selecting, setSelecting] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = q
      ? history.filter(
          (h) =>
            h.title.toLowerCase().includes(q) ||
            h.artists.some((a) => a.name.toLowerCase().includes(q)) ||
            (h.album?.name.toLowerCase().includes(q) ?? false),
        )
      : history;
    return newestFirst ? [...list].sort((a, b) => b.playedAt - a.playedAt) : [...list].sort((a, b) => a.playedAt - b.playedAt);
  }, [history, query, newestFirst]);

  const grouped = useMemo(() => groupHistoryByBucket(filtered), [filtered]);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleBulkDelete = () => {
    if (selectedIds.length === 0) return;
    removeHistoryEntries(selectedIds);
    setSelectedIds([]);
    setSelecting(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Listening History</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
            {history.length} logged plays
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => {
              setSelecting((v) => !v);
              setSelectedIds([]);
            }}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium ${
              selecting
                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                : 'bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            {selecting ? 'Cancel selection' : 'Select'}
          </button>

          {selecting && selectedIds.length > 0 && (
            <button
              type="button"
              onClick={handleBulkDelete}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)] text-xs font-semibold"
            >
              <Trash2 className="w-3.5 h-3.5" /> Delete ({selectedIds.length})
            </button>
          )}

          <button
            type="button"
            onClick={() => setNewestFirst((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium"
          >
            <ArrowDownUp className="w-3.5 h-3.5" />
            <span>{newestFirst ? 'Newest first' : 'Oldest first'}</span>
          </button>

          {history.length > 0 && (
            <button
              type="button"
              onClick={clearHistory}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)] text-xs font-medium transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear all
            </button>
          )}
        </div>
      </div>

      {/* Search */}
      <div className="relative max-w-md">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)]" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search listening history..."
          className="w-full pl-10 pr-8 py-2.5 rounded-xl bg-[var(--m3-surface-container)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] p-12 text-center space-y-2">
          <Clock className="w-8 h-8 mx-auto text-[var(--m3-on-surface-variant)]" />
          <p className="font-display font-semibold text-base">No listening history found</p>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Tracks you play will be grouped chronologically here.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {grouped.map((group) => (
            <section key={group.bucket} className="space-y-2">
              <h2 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--m3-primary)] px-1">
                {group.bucket}
              </h2>
              <div className="space-y-1">
                {group.items.map((entry) => {
                  const songObj = allSongs.find((s) => s.id === entry.songId);
                  const active = currentSong?.id === entry.songId;
                  const checked = selectedIds.includes(entry.id);
                  return (
                    <div
                      key={entry.id}
                      onClick={() => {
                        if (selecting) {
                          toggleSelect(entry.id);
                        } else if (songObj) {
                          if (active) togglePlay();
                          else playSong(songObj);
                        }
                      }}
                      className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] cursor-pointer"
                    >
                      {selecting && (
                        <span className="text-[var(--m3-primary)] shrink-0">
                          {checked ? <CheckSquare className="w-5 h-5" /> : <Square className="w-5 h-5 opacity-50" />}
                        </span>
                      )}
                      <Artwork
                        src={entry.thumbnail}
                        alt={entry.title}
                        className="w-11 h-11"
                        isActive={active}
                        isPlaying={isPlaying}
                        showPlayOverlay={!selecting}
                      />
                      <div className="min-w-0 flex-1">
                        <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                          {entry.title}
                        </div>
                        <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                          {entry.artists.map((a) => a.name).join(', ')}
                          {entry.album ? ` · ${entry.album.name}` : ''}
                        </div>
                      </div>
                      <span className="hidden sm:inline text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                        {new Date(entry.playedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                        {formatDuration(entry.duration)}
                      </span>
                      {!selecting && songObj && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuSong(songObj);
                          }}
                          className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)]"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
    </div>
  );
};
