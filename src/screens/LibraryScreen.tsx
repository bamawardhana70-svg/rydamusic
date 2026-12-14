import React, { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Heart,
  LayoutGrid,
  List,
  MoreVertical,
  Plus,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { LibraryFilter, LibrarySort, SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';
import { CollectionMenuModal, SongMenuModal } from '../components/ContextMenus';
import { formatDuration } from '../utils/formatters';

interface LibraryScreenProps {
  initialFilter?: LibraryFilter;
}

export const LibraryScreen: React.FC<LibraryScreenProps> = ({ initialFilter = 'all' }) => {
  const {
    visibleSongs,
    albums,
    artists,
    playlists,
    podcasts,
    likedSongIds,
    likedAlbumIds,
    subscribedArtistIds,
    savedPlaylistIds,
    cachedSongIds,
    history,
    settings,
    updateSettings,
    setCreatePlaylistModalOpen,
    importPlaylist,
    navigate,
    playSong,
    playQueue,
    currentSong,
    isPlaying,
    togglePlay,
  } = useMetrolist();

  const [filter, setFilter] = useState<LibraryFilter>(initialFilter);
  const [sort, setSort] = useState<LibrarySort>('dateAdded');
  const [importOpen, setImportOpen] = useState(false);
  const [importTitle, setImportTitle] = useState('');
  const [importText, setImportText] = useState('');
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);
  const [collectionMenu, setCollectionMenu] = useState<
    | { kind: 'album'; item: (typeof albums)[number] }
    | { kind: 'playlist'; item: (typeof playlists)[number] }
    | { kind: 'artist'; item: (typeof artists)[number] }
    | null
  >(null);

  const playCountMap = useMemo(() => {
    const map = new Map<string, number>();
    history.forEach((entry) => map.set(entry.songId, (map.get(entry.songId) ?? 0) + 1));
    return map;
  }, [history]);

  const likedSongs = useMemo(
    () => likedSongIds.map((id) => visibleSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[],
    [likedSongIds, visibleSongs],
  );

  const cachedSongs = useMemo(
    () => cachedSongIds.map((id) => visibleSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[],
    [cachedSongIds, visibleSongs],
  );

  const topPlayedSongs = useMemo(() => {
    return [...visibleSongs].sort((a, b) => (playCountMap.get(b.id) ?? 0) - (playCountMap.get(a.id) ?? 0));
  }, [visibleSongs, playCountMap]);

  const savedPlaylists = useMemo(() => {
    const base = playlists.filter((p) => p.isEditable || savedPlaylistIds.includes(p.id));
    if (sort === 'name') return [...base].sort((a, b) => a.title.localeCompare(b.title));
    return base;
  }, [playlists, savedPlaylistIds, sort]);

  const savedAlbums = useMemo(() => {
    const base = albums.filter((a) => likedAlbumIds.includes(a.id));
    if (sort === 'name') return [...base].sort((a, b) => a.title.localeCompare(b.title));
    return base;
  }, [albums, likedAlbumIds, sort]);

  const subscribedArtists = useMemo(() => {
    const base = artists.filter((a) => subscribedArtistIds.includes(a.id));
    if (sort === 'name') return [...base].sort((a, b) => a.title.localeCompare(b.title));
    return base;
  }, [artists, subscribedArtistIds, sort]);

  const sortedTracks = useMemo(() => {
    const list = [...likedSongs];
    if (sort === 'name') return list.sort((a, b) => a.title.localeCompare(b.title));
    if (sort === 'playCount') {
      return list.sort((a, b) => (playCountMap.get(b.id) ?? 0) - (playCountMap.get(a.id) ?? 0));
    }
    return list;
  }, [likedSongs, sort, playCountMap]);

  const handleImportSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const pl = importPlaylist(importText, importTitle);
    if (pl) {
      setImportText('');
      setImportTitle('');
      setImportOpen(false);
      navigate({ name: 'playlist', id: pl.id });
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Library</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
            {savedPlaylists.length} playlists · {savedAlbums.length} albums · {likedSongs.length} liked tracks
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setImportOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-sm font-medium"
          >
            <Upload className="w-4 h-4" />
            <span>Import Playlist</span>
          </button>
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            <span>New Playlist</span>
          </button>
        </div>
      </div>

      {/* Filter & View Controls */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {(
            [
              ['all', 'All'],
              ['playlists', 'Playlists'],
              ['tracks', 'Liked Tracks'],
              ['albums', 'Albums'],
              ['artists', 'Artists'],
              ...(!settings.hidePodcasts ? ([['podcasts', 'Podcasts']] as const) : []),
            ] as Array<[LibraryFilter, string]>
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                filter === key
                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                  : 'bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--m3-surface-container)] text-xs">
            <ArrowDownUp className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as LibrarySort)}
              aria-label="Sort library"
              className="bg-transparent outline-none text-xs font-medium cursor-pointer"
            >
              <option value="dateAdded">Recently added</option>
              <option value="name">Alphabetical</option>
              <option value="playCount">Most played</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => updateSettings({ libraryGridView: !settings.libraryGridView })}
            aria-label="Toggle grid or list view"
            className="p-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
          >
            {settings.libraryGridView ? <List className="w-4 h-4" /> : <LayoutGrid className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Built-in Auto-Playlists */}
      {(filter === 'all' || filter === 'playlists') && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            onClick={() => navigate({ name: 'playlist', id: 'auto-liked' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-left transition-colors"
          >
            <div className="w-12 h-12 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Liked Songs</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                Auto-playlist · {likedSongs.length} tracks
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'playlist', id: 'auto-cached' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-left transition-colors"
          >
            <div className="w-12 h-12 rounded-xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center shrink-0">
              <Download className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Offline & Cached</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                Auto-playlist · {cachedSongs.length} tracks
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate({ name: 'playlist', id: 'auto-top' })}
            className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-left transition-colors"
          >
            <div className="w-12 h-12 rounded-xl bg-[var(--m3-surface-container-highest)] text-[var(--m3-primary)] flex items-center justify-center shrink-0">
              <TrendingUp className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-semibold truncate">Top 100 Most Played</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                Auto-playlist · {topPlayedSongs.length} tracks
              </div>
            </div>
          </button>
        </section>
      )}

      {/* Playlists */}
      {(filter === 'all' || filter === 'playlists') && savedPlaylists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Playlists</h2>
          {settings.libraryGridView ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
              {savedPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => navigate({ name: 'playlist', id: pl.id })}
                  className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer transition-colors"
                >
                  <Artwork
                    src={pl.thumbnail}
                    alt={pl.title}
                    className="w-full aspect-square mb-2.5"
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
          ) : (
            <div className="space-y-1">
              {savedPlaylists.map((pl) => (
                <div
                  key={pl.id}
                  onClick={() => navigate({ name: 'playlist', id: pl.id })}
                  className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] cursor-pointer"
                >
                  <Artwork src={pl.thumbnail} alt={pl.title} className="w-12 h-12" showPlayOverlay={false} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold truncate">{pl.title}</div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] truncate tabular-nums">
                      Playlist · {pl.author} · {pl.songIds.length} tracks
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setCollectionMenu({ kind: 'playlist', item: pl });
                    }}
                    className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)]"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Albums */}
      {(filter === 'all' || filter === 'albums') && savedAlbums.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Saved Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {savedAlbums.map((album) => (
              <div
                key={album.id}
                onClick={() => navigate({ name: 'album', id: album.id })}
                className="group rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
              >
                <Artwork
                  src={album.thumbnail}
                  alt={album.title}
                  className="w-full aspect-square mb-2.5"
                  onPlayClick={() => {
                    const tracks = album.songIds
                      .map((id) => visibleSongs.find((s) => s.id === id))
                      .filter(Boolean) as SongItem[];
                    playQueue(tracks);
                  }}
                />
                <div className="text-sm font-semibold truncate">{album.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {album.artists.map((a) => a.name).join(', ')} · {album.year}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Artists */}
      {(filter === 'all' || filter === 'artists') && subscribedArtists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Subscribed Artists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
            {subscribedArtists.map((artist) => (
              <div
                key={artist.id}
                onClick={() => navigate({ name: 'artist', id: artist.id })}
                className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 text-center cursor-pointer"
              >
                <Artwork src={artist.thumbnail} alt={artist.title} className="w-20 h-20 mx-auto mb-2.5" isCircular showPlayOverlay={false} />
                <div className="text-sm font-semibold truncate">{artist.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">{artist.subscribers}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Podcasts */}
      {(filter === 'all' || filter === 'podcasts') && !settings.hidePodcasts && podcasts.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Podcasts</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {podcasts.map((pod) => (
              <div
                key={pod.id}
                onClick={() => navigate({ name: 'podcast', id: pod.id })}
                className="flex items-center gap-3.5 p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <Artwork src={pod.thumbnail} alt={pod.title} className="w-14 h-14" showPlayOverlay={false} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold truncate">{pod.title}</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {pod.author} · {pod.episodeIds.length} episodes
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Liked Tracks */}
      {(filter === 'all' || filter === 'tracks') && sortedTracks.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-lg font-bold">Liked Tracks</h2>
          <div className="space-y-1">
            {sortedTracks.map((song) => {
              const active = currentSong?.id === song.id;
              return (
                <div
                  key={song.id}
                  onClick={() => (active ? togglePlay() : playSong(song, sortedTracks))}
                  className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] cursor-pointer"
                >
                  <Artwork
                    src={song.thumbnail}
                    alt={song.title}
                    className="w-11 h-11"
                    isActive={active}
                    isPlaying={isPlaying}
                    onPlayClick={() => (active ? togglePlay() : playSong(song, sortedTracks))}
                  />
                  <div className="min-w-0 flex-1">
                    <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                      {song.title}
                    </div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                      {song.artists.map((a) => a.name).join(', ')}
                      {song.album ? ` · ${song.album.name}` : ''}
                    </div>
                  </div>
                  <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                    {formatDuration(song.duration)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuSong(song);
                    }}
                    className="p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)]"
                  >
                    <MoreVertical className="w-4 h-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Import Playlist Modal */}
      {importOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setImportOpen(false)}
        >
          <form
            onSubmit={handleImportSubmit}
            className="w-full max-w-lg bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-semibold text-lg">Import Playlist</h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">
                  Playlist Title
                </label>
                <input
                  type="text"
                  value={importTitle}
                  onChange={(e) => setImportTitle(e.target.value)}
                  placeholder="Imported Mix"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">
                  Paste JSON, M3U, or Track Titles (one per line)
                </label>
                <textarea
                  rows={6}
                  required
                  value={importText}
                  onChange={(e) => setImportText(e.target.value)}
                  placeholder={'Midnight Echoes\nSolar Drift\nVelvet Static'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm font-mono outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="text-xs text-[var(--m3-primary)] font-medium cursor-pointer hover:underline">
                Choose .json / .m3u / .csv file
                <input
                  type="file"
                  accept=".json,.m3u,.m3u8,.csv,.txt"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => setImportText(String(reader.result ?? ''));
                    reader.readAsText(file);
                  }}
                />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 rounded-xl text-sm hover:bg-[var(--m3-surface-container-high)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
                >
                  Import
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
      <CollectionMenuModal target={collectionMenu} onClose={() => setCollectionMenu(null)} />
    </div>
  );
};
