import React, { useMemo, useState } from 'react';
import {
  AudioLines,
  ChevronRight,
  Disc3,
  MoreVertical,
  Pin,
  Play,
  Shuffle,
  Sparkles,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { HOME_SHELVES, MOOD_CHIPS } from '../data/catalog';
import { AlbumItem, ArtistItem, PlaylistItem, SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';
import { CollectionMenuModal, SongMenuModal } from '../components/ContextMenus';
import { formatDuration } from '../utils/formatters';

export const HomeScreen: React.FC = () => {
  const {
    visibleSongs,
    albums,
    artists,
    playlists,
    speedDialIds,
    hiddenHomeItemIds,
    currentSong,
    isPlaying,
    playSong,
    playQueue,
    shufflePlay,
    togglePlay,
    navigate,
    refreshTrigger,
  } = useMetrolist();

  const [selectedMood, setSelectedMood] = useState<string | null>(null);
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);
  const [collectionMenu, setCollectionMenu] = useState<
    | { kind: 'album'; item: AlbumItem }
    | { kind: 'playlist'; item: PlaylistItem }
    | { kind: 'artist'; item: ArtistItem }
    | null
  >(null);

  const speedDialEntries = useMemo(() => {
    const items: Array<
      | { kind: 'song'; item: SongItem }
      | { kind: 'album'; item: AlbumItem }
      | { kind: 'playlist'; item: PlaylistItem }
      | { kind: 'artist'; item: ArtistItem }
    > = [];

    for (const id of speedDialIds) {
      if (hiddenHomeItemIds.includes(id)) continue;
      const song = visibleSongs.find((s) => s.id === id);
      if (song) {
        items.push({ kind: 'song', item: song });
        continue;
      }
      const album = albums.find((a) => a.id === id);
      if (album) {
        items.push({ kind: 'album', item: album });
        continue;
      }
      const playlist = playlists.find((p) => p.id === id);
      if (playlist) {
        items.push({ kind: 'playlist', item: playlist });
        continue;
      }
      const artist = artists.find((a) => a.id === id);
      if (artist) {
        items.push({ kind: 'artist', item: artist });
      }
    }
    return items.slice(0, 7);
  }, [speedDialIds, hiddenHomeItemIds, visibleSongs, albums, playlists, artists]);

  const filteredSongs = useMemo(() => {
    const base = selectedMood
      ? visibleSongs.filter((s) => s.moods?.includes(selectedMood))
      : visibleSongs;
    if (refreshTrigger === 0) return base;
    const shift = refreshTrigger % Math.max(1, base.length);
    return [...base.slice(shift), ...base.slice(0, shift)];
  }, [visibleSongs, selectedMood, refreshTrigger]);

  const handleSurpriseMe = () => {
    shufflePlay(filteredSongs.length > 0 ? filteredSongs : visibleSongs);
  };

  return (
    <div className="space-y-8">
      {/* Mood & Activity Filter Chips */}
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedMood(null)}
            className={`px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedMood === null
                ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            All
          </button>
          {MOOD_CHIPS.map((mood) => (
            <button
              key={mood}
              type="button"
              onClick={() => setSelectedMood((curr) => (curr === mood ? null : mood))}
              className={`px-4 py-1.5 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                selectedMood === mood
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
              }`}
            >
              {mood}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => navigate({ name: 'recognition' })}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-sm font-medium whitespace-nowrap"
          >
            <AudioLines className="w-4 h-4 text-[var(--m3-primary)]" />
            <span>Recognize</span>
          </button>
          <button
            type="button"
            onClick={() => shufflePlay(filteredSongs.length > 0 ? filteredSongs : visibleSongs)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold whitespace-nowrap hover:opacity-95"
          >
            <Shuffle className="w-4 h-4" />
            <span>Shuffle All</span>
          </button>
        </div>
      </div>

      {/* Speed Dial */}
      {!selectedMood && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-xl font-bold tracking-tight">Speed dial</h2>
            <span className="text-xs text-[var(--m3-on-surface-variant)] flex items-center gap-1">
              <Pin className="w-3.5 h-3.5" /> Pinned favorites
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
            {speedDialEntries.map((entry) => {
              const item = entry.item;
              const isCurrentSong = entry.kind === 'song' && currentSong?.id === item.id;
              return (
                <div
                  key={`${entry.kind}-${item.id}`}
                  onClick={() => {
                    if (entry.kind === 'song') playSong(entry.item);
                    else navigate({ name: entry.kind, id: entry.item.id });
                  }}
                  className="group relative rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-2.5 cursor-pointer transition-colors"
                >
                  <div className="relative aspect-square mb-2">
                    <Artwork
                      src={item.thumbnail}
                      alt={item.title}
                      className="w-full h-full"
                      isCircular={entry.kind === 'artist'}
                      isActive={isCurrentSong}
                      isPlaying={isPlaying}
                      onPlayClick={() => {
                        if (entry.kind === 'song') {
                          if (isCurrentSong) togglePlay();
                          else playSong(entry.item);
                        } else if (entry.kind === 'album') {
                          const tracks = entry.item.songIds
                            .map((id) => visibleSongs.find((s) => s.id === id))
                            .filter(Boolean) as SongItem[];
                          playQueue(tracks);
                        } else if (entry.kind === 'playlist') {
                          const tracks = entry.item.songIds
                            .map((id) => visibleSongs.find((s) => s.id === id))
                            .filter(Boolean) as SongItem[];
                          playQueue(tracks);
                        } else {
                          const tracks = entry.item.topSongIds
                            .map((id) => visibleSongs.find((s) => s.id === id))
                            .filter(Boolean) as SongItem[];
                          playQueue(tracks);
                        }
                      }}
                    />
                  </div>
                  <div className="flex items-start justify-between gap-1">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{item.title}</div>
                      <div className="text-[11px] text-[var(--m3-on-surface-variant)] capitalize truncate">
                        {entry.kind}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (entry.kind === 'song') setMenuSong(entry.item);
                        else setCollectionMenu(entry);
                      }}
                      className="p-1 rounded-full opacity-0 group-hover:opacity-100 hover:bg-[var(--m3-surface-container-highest)] transition-opacity shrink-0"
                    >
                      <MoreVertical className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}

            {/* Surprise Me Tile */}
            <button
              type="button"
              onClick={handleSurpriseMe}
              className="rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] p-3 flex flex-col items-center justify-center gap-2 text-center hover:opacity-90 transition-opacity aspect-square sm:aspect-auto"
            >
              <div className="w-11 h-11 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center">
                <Sparkles className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs font-bold">Surprise me</div>
                <div className="text-[11px] opacity-80">Instant mix</div>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Quick Picks Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-tight">
              {selectedMood ? `${selectedMood} Picks` : 'Quick picks'}
            </h2>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              {selectedMood ? `Curated for ${selectedMood.toLowerCase()} sessions` : 'Jump right back into rotation'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => playQueue(filteredSongs)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Play all</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2">
          {filteredSongs.slice(0, 9).map((song) => {
            const active = currentSong?.id === song.id;
            return (
              <div
                key={song.id}
                onClick={() => {
                  if (active) togglePlay();
                  else playSong(song, filteredSongs);
                }}
                className={`group flex items-center gap-3 p-2.5 rounded-2xl cursor-pointer transition-colors ${
                  active
                    ? 'bg-[var(--m3-primary-container)]/40'
                    : 'hover:bg-[var(--m3-surface-container)]'
                }`}
              >
                <Artwork
                  src={song.thumbnail}
                  alt={song.title}
                  className="w-12 h-12"
                  isActive={active}
                  isPlaying={isPlaying}
                  onPlayClick={() => (active ? togglePlay() : playSong(song, filteredSongs))}
                />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                    {song.title}
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {song.artists.map((a) => a.name).join(', ')}
                    {song.album ? ` · ${song.album.name}` : ''}
                    {song.explicit ? ' · Explicit' : ''}
                  </div>
                </div>
                <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums shrink-0">
                  {formatDuration(song.duration)}
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setMenuSong(song);
                  }}
                  aria-label="Track options"
                  className="p-1.5 rounded-full opacity-70 group-hover:opacity-100 hover:bg-[var(--m3-surface-container-high)] shrink-0"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Metrolist Wrapped Banner */}
      {!selectedMood && (
        <section className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-5 md:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
              <Disc3 className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base">Your Listening Wrapped & Insights</h3>
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Explore your top artists, hourly listening rhythm, and shareable summary cards.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'statistics' })}
              className="px-4 py-2 rounded-xl bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-sm font-medium whitespace-nowrap"
            >
              Statistics
            </button>
            <button
              type="button"
              onClick={() => navigate({ name: 'wrapped' })}
              className="px-4 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold whitespace-nowrap"
            >
              Open Wrapped
            </button>
          </div>
        </section>
      )}

      {/* Horizontal Shelves */}
      {HOME_SHELVES.filter((s) => s.kind !== 'quickPicks').map((shelf) => {
        if (shelf.kind === 'albums') {
          const items = shelf.itemIds
            .map((id) => albums.find((a) => a.id === id))
            .filter((a): a is AlbumItem => Boolean(a && !hiddenHomeItemIds.includes(a.id)));
          if (items.length === 0) return null;
          return (
            <section key={shelf.id} className="space-y-3">
              <ShelfHeader
                title={shelf.title}
                subtitle={shelf.subtitle}
                onSeeAll={() => navigate({ name: 'homeSection', shelfId: shelf.id })}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
                {items.map((album) => (
                  <div
                    key={album.id}
                    onClick={() => navigate({ name: 'album', id: album.id })}
                    className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer transition-colors"
                  >
                    <Artwork
                      src={album.thumbnail}
                      alt={album.title}
                      className="w-full aspect-square mb-3"
                      onPlayClick={() => {
                        const tracks = album.songIds
                          .map((id) => visibleSongs.find((s) => s.id === id))
                          .filter(Boolean) as SongItem[];
                        playQueue(tracks);
                      }}
                    />
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{album.title}</div>
                        <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                          {album.artists.map((a) => a.name).join(', ')} · {album.year}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCollectionMenu({ kind: 'album', item: album });
                        }}
                        className="p-1 rounded-full opacity-0 group-hover:opacity-100 hover:bg-[var(--m3-surface-container-highest)]"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (shelf.kind === 'playlists') {
          const items = shelf.itemIds
            .map((id) => playlists.find((p) => p.id === id))
            .filter((p): p is PlaylistItem => Boolean(p && !hiddenHomeItemIds.includes(p.id)));
          if (items.length === 0) return null;
          return (
            <section key={shelf.id} className="space-y-3">
              <ShelfHeader
                title={shelf.title}
                subtitle={shelf.subtitle}
                onSeeAll={() => navigate({ name: 'homeSection', shelfId: shelf.id })}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {items.map((pl) => (
                  <div
                    key={pl.id}
                    onClick={() => navigate({ name: 'playlist', id: pl.id })}
                    className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer transition-colors"
                  >
                    <Artwork
                      src={pl.thumbnail}
                      alt={pl.title}
                      className="w-full aspect-square mb-3"
                      onPlayClick={() => {
                        const tracks = pl.songIds
                          .map((id) => visibleSongs.find((s) => s.id === id))
                          .filter(Boolean) as SongItem[];
                        playQueue(tracks);
                      }}
                    />
                    <div className="flex items-start justify-between gap-1">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold truncate">{pl.title}</div>
                        <div className="text-xs text-[var(--m3-on-surface-variant)] truncate tabular-nums">
                          {pl.author} · {pl.songIds.length} tracks
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setCollectionMenu({ kind: 'playlist', item: pl });
                        }}
                        className="p-1 rounded-full opacity-0 group-hover:opacity-100 hover:bg-[var(--m3-surface-container-highest)]"
                      >
                        <MoreVertical className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        if (shelf.kind === 'videos') {
          const items = shelf.itemIds
            .map((id) => visibleSongs.find((s) => s.id === id))
            .filter(Boolean) as SongItem[];
          if (items.length === 0) return null;
          return (
            <section key={shelf.id} className="space-y-3">
              <ShelfHeader
                title={shelf.title}
                subtitle={shelf.subtitle}
                onSeeAll={() => navigate({ name: 'homeSection', shelfId: shelf.id })}
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {items.map((song) => {
                  const active = currentSong?.id === song.id;
                  return (
                    <div
                      key={song.id}
                      onClick={() => playSong(song)}
                      className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer transition-colors"
                    >
                      <Artwork
                        src={song.thumbnail}
                        alt={song.title}
                        className="w-full aspect-video mb-3"
                        isActive={active}
                        isPlaying={isPlaying}
                        onPlayClick={() => (active ? togglePlay() : playSong(song))}
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-semibold truncate">{song.title}</div>
                          <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                            {song.artists.map((a) => a.name).join(', ')} · {formatDuration(song.duration)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setMenuSong(song);
                          }}
                          className="p-1 rounded-full hover:bg-[var(--m3-surface-container-highest)]"
                        >
                          <MoreVertical className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        }

        if (shelf.kind === 'artists') {
          const items = shelf.itemIds
            .map((id) => artists.find((a) => a.id === id))
            .filter((a): a is ArtistItem => Boolean(a && !hiddenHomeItemIds.includes(a.id)));
          if (items.length === 0) return null;
          return (
            <section key={shelf.id} className="space-y-3">
              <ShelfHeader
                title={shelf.title}
                onSeeAll={() => navigate({ name: 'homeSection', shelfId: shelf.id })}
              />
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                {items.map((artist) => (
                  <div
                    key={artist.id}
                    onClick={() => navigate({ name: 'artist', id: artist.id })}
                    className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 text-center cursor-pointer transition-colors"
                  >
                    <div className="w-24 h-24 mx-auto mb-3">
                      <Artwork
                        src={artist.thumbnail}
                        alt={artist.title}
                        className="w-full h-full"
                        isCircular
                        onPlayClick={() => {
                          const tracks = artist.topSongIds
                            .map((id) => visibleSongs.find((s) => s.id === id))
                            .filter(Boolean) as SongItem[];
                          playQueue(tracks);
                        }}
                      />
                    </div>
                    <div className="text-sm font-semibold truncate">{artist.title}</div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] truncate mt-0.5">
                      {artist.monthlyListeners}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          );
        }

        return null;
      })}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
      <CollectionMenuModal target={collectionMenu} onClose={() => setCollectionMenu(null)} />
    </div>
  );
};

const ShelfHeader: React.FC<{ title: string; subtitle?: string; onSeeAll: () => void }> = ({
  title,
  subtitle,
  onSeeAll,
}) => (
  <div className="flex items-end justify-between gap-3">
    <div>
      <h2 className="font-display text-xl font-bold tracking-tight">{title}</h2>
      {subtitle && <p className="text-xs text-[var(--m3-on-surface-variant)]">{subtitle}</p>}
    </div>
    <button
      type="button"
      onClick={onSeeAll}
      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--m3-primary)] hover:underline shrink-0"
    >
      <span>See all</span>
      <ChevronRight className="w-3.5 h-3.5" />
    </button>
  </div>
);
