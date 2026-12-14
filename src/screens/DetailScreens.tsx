import React, { useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Download,
  Edit3,
  Heart,
  MoreVertical,
  Play,
  Plus,
  RefreshCw,
  Search,
  Share2,
  Shuffle,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { HOME_SHELVES } from '../data/catalog';
import { SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';
import { SongMenuModal } from '../components/ContextMenus';
import { formatDuration } from '../utils/formatters';

export const AlbumScreen: React.FC<{ albumId: string }> = ({ albumId }) => {
  const {
    albums,
    visibleSongs,
    likedAlbumIds,
    toggleLikeAlbum,
    playQueue,
    shufflePlay,
    playSong,
    togglePlay,
    currentSong,
    isPlaying,
    cacheSongs,
    navigate,
    showToast,
  } = useMetrolist();
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);

  const album = albums.find((a) => a.id === albumId);
  if (!album) return <EmptyDetail message="Album not found" />;

  const tracks = album.songIds
    .map((id) => visibleSongs.find((s) => s.id === id))
    .filter(Boolean) as SongItem[];
  const totalSec = tracks.reduce((acc, s) => acc + s.duration, 0);
  const isSaved = likedAlbumIds.includes(album.id);
  const otherVersions = (album.otherVersionIds ?? [])
    .map((id) => albums.find((a) => a.id === id))
    .filter(Boolean);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end">
        <Artwork src={album.thumbnail} alt={album.title} className="w-44 h-44 sm:w-52 sm:h-52 shadow-xl" rounded="rounded-3xl" showPlayOverlay={false} />
        <div className="space-y-3 min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">Album</div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">{album.title}</h1>
          <div className="text-sm text-[var(--m3-on-surface-variant)]">
            {album.artists.map((a, idx) => (
              <React.Fragment key={a.name}>
                {idx > 0 && ', '}
                {a.id ? (
                  <button
                    type="button"
                    onClick={() => navigate({ name: 'artist', id: a.id! })}
                    className="font-semibold text-[var(--m3-on-surface)] hover:underline"
                  >
                    {a.name}
                  </button>
                ) : (
                  <span>{a.name}</span>
                )}
              </React.Fragment>
            ))}
            <span> · {album.year}</span>
            <span className="tabular-nums"> · {tracks.length} tracks · {Math.round(totalSec / 60)} min</span>
            {album.explicit && <span> · Explicit</span>}
          </div>
          {album.description && (
            <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-2xl">{album.description}</p>
          )}
          <div className="flex items-center gap-2.5 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => playQueue(tracks)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
            >
              <Play className="w-4 h-4 fill-current" /> Play
            </button>
            <button
              type="button"
              onClick={() => shufflePlay(tracks)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--m3-surface-container-high)] text-sm font-medium"
            >
              <Shuffle className="w-4 h-4" /> Shuffle
            </button>
            <button
              type="button"
              onClick={() => toggleLikeAlbum(album.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium ${
                isSaved ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]' : 'bg-[var(--m3-surface-container)]'
              }`}
            >
              <Heart className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
            <button
              type="button"
              onClick={() => cacheSongs(tracks.map((t) => t.id))}
              aria-label="Download album offline"
              className="p-2.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`https://music.youtube.com/browse/${album.id}`);
                showToast('Album link copied');
              }}
              aria-label="Share album"
              className="p-2.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Tracklist */}
      <div className="space-y-1">
        {tracks.map((song, idx) => {
          const active = currentSong?.id === song.id;
          return (
            <div
              key={song.id}
              onClick={() => (active ? togglePlay() : playSong(song, tracks))}
              className={`flex items-center gap-3.5 px-3 py-2.5 rounded-2xl cursor-pointer transition-colors ${
                active ? 'bg-[var(--m3-primary-container)]/35' : 'hover:bg-[var(--m3-surface-container)]'
              }`}
            >
              <span className="w-6 text-center text-xs text-[var(--m3-on-surface-variant)] tabular-nums shrink-0">
                {active && isPlaying ? '▶' : idx + 1}
              </span>
              <div className="min-w-0 flex-1">
                <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                  {song.title}
                </div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {song.artists.map((a) => a.name).join(', ')}
                  {song.explicit ? ' · Explicit' : ''}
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

      {otherVersions.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[var(--m3-outline-variant)]">
          <h2 className="font-display text-lg font-bold">Other Releases & Editions</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {otherVersions.map((ver) => ver && (
              <div
                key={ver.id}
                onClick={() => navigate({ name: 'album', id: ver.id })}
                className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
              >
                <Artwork src={ver.thumbnail} alt={ver.title} className="w-full aspect-square mb-2" showPlayOverlay={false} />
                <div className="text-sm font-semibold truncate">{ver.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)]">{ver.year}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
    </div>
  );
};

export const PlaylistScreen: React.FC<{ playlistId: string }> = ({ playlistId }) => {
  const {
    playlists,
    visibleSongs,
    likedSongIds,
    cachedSongIds,
    history,
    savedPlaylistIds,
    toggleSavePlaylist,
    playQueue,
    shufflePlay,
    playSong,
    togglePlay,
    currentSong,
    isPlaying,
    renamePlaylist,
    deletePlaylist,
    addSongsToPlaylist,
    removeSongFromPlaylist,
    reorderPlaylistSong,
    exportPlaylist,
    cacheSongs,
    navigate,
  } = useMetrolist();

  const [trackSearch, setTrackSearch] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);
  const [suggestionSeed, setSuggestionSeed] = useState(0);

  const isAutoLiked = playlistId === 'auto-liked';
  const isAutoCached = playlistId === 'auto-cached';
  const isAutoTop = playlistId === 'auto-top';

  const playlist = useMemo(() => {
    if (isAutoLiked) {
      return {
        id: 'auto-liked',
        title: 'Liked Songs',
        author: 'Auto-Playlist',
        description: 'Every track you have hearted across Metrolist.',
        thumbnail: visibleSongs.find((s) => likedSongIds.includes(s.id))?.thumbnail ?? visibleSongs[0]?.thumbnail ?? '',
        songIds: likedSongIds,
        isEditable: false,
        isBuiltIn: true,
      };
    }
    if (isAutoCached) {
      return {
        id: 'auto-cached',
        title: 'Offline & Cached',
        author: 'Auto-Playlist',
        description: 'Tracks and local audio files saved for offline playback.',
        thumbnail: visibleSongs.find((s) => cachedSongIds.includes(s.id))?.thumbnail ?? visibleSongs[1]?.thumbnail ?? '',
        songIds: cachedSongIds,
        isEditable: false,
        isBuiltIn: true,
      };
    }
    if (isAutoTop) {
      const counts = new Map<string, number>();
      history.forEach((h) => counts.set(h.songId, (counts.get(h.songId) ?? 0) + 1));
      const ranked = [...visibleSongs]
        .sort((a, b) => (counts.get(b.id) ?? 0) - (counts.get(a.id) ?? 0))
        .map((s) => s.id);
      return {
        id: 'auto-top',
        title: 'Top 100 Most Played',
        author: 'Auto-Playlist',
        description: 'Automatically ranked from your listening history.',
        thumbnail: visibleSongs.find((s) => s.id === ranked[0])?.thumbnail ?? visibleSongs[0]?.thumbnail ?? '',
        songIds: ranked,
        isEditable: false,
        isBuiltIn: true,
      };
    }
    return playlists.find((p) => p.id === playlistId);
  }, [isAutoLiked, isAutoCached, isAutoTop, playlists, playlistId, likedSongIds, cachedSongIds, history, visibleSongs]);

  const tracks = useMemo(() => {
    if (!playlist) return [];
    const list = playlist.songIds.map((id) => visibleSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];
    if (!trackSearch.trim()) return list;
    const q = trackSearch.toLowerCase();
    return list.filter(
      (s) => s.title.toLowerCase().includes(q) || s.artists.some((a) => a.name.toLowerCase().includes(q)),
    );
  }, [playlist, visibleSongs, trackSearch]);

  const suggestedTracks = useMemo(() => {
    if (!playlist) return [];
    const existing = new Set(playlist.songIds);
    const pool = visibleSongs.filter((s) => !existing.has(s.id));
    if (pool.length === 0) return [];
    const offset = suggestionSeed % pool.length;
    return [...pool.slice(offset), ...pool.slice(0, offset)].slice(0, 4);
  }, [playlist, visibleSongs, suggestionSeed]);

  if (!playlist) return <EmptyDetail message="Playlist not found" />;

  const isSaved = savedPlaylistIds.includes(playlist.id);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end">
        <Artwork src={playlist.thumbnail} alt={playlist.title} className="w-44 h-44 sm:w-52 sm:h-52 shadow-xl" rounded="rounded-3xl" showPlayOverlay={false} />
        <div className="space-y-3 min-w-0 flex-1">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">
            {playlist.isBuiltIn ? 'Smart Playlist' : 'Playlist'}
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">{playlist.title}</h1>
          <div className="text-sm text-[var(--m3-on-surface-variant)] tabular-nums">
            {playlist.author} · {tracks.length} tracks ·{' '}
            {Math.round(tracks.reduce((acc, s) => acc + s.duration, 0) / 60)} min
          </div>
          {playlist.description && (
            <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-2xl">{playlist.description}</p>
          )}
          <div className="flex items-center gap-2 flex-wrap pt-1">
            <button
              type="button"
              onClick={() => playQueue(tracks)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold disabled:opacity-40"
            >
              <Play className="w-4 h-4 fill-current" /> Play
            </button>
            <button
              type="button"
              onClick={() => shufflePlay(tracks)}
              disabled={tracks.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--m3-surface-container-high)] text-sm font-medium disabled:opacity-40"
            >
              <Shuffle className="w-4 h-4" /> Shuffle
            </button>
            {!playlist.isBuiltIn && !playlist.isEditable && (
              <button
                type="button"
                onClick={() => toggleSavePlaylist(playlist.id)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium ${
                  isSaved ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]' : 'bg-[var(--m3-surface-container)]'
                }`}
              >
                <Check className="w-4 h-4" />
                <span>{isSaved ? 'In Library' : 'Save'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => cacheSongs(tracks.map((t) => t.id))}
              title="Cache offline"
              className="p-2.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
            >
              <Download className="w-4 h-4" />
            </button>
            {!playlist.isBuiltIn && (
              <div className="flex items-center gap-1 bg-[var(--m3-surface-container)] rounded-full px-2 py-1 text-xs">
                <span className="px-1.5 text-[var(--m3-on-surface-variant)]">Export:</span>
                {(['json', 'm3u', 'csv'] as const).map((fmt) => (
                  <button
                    key={fmt}
                    type="button"
                    onClick={() => exportPlaylist(playlist.id, fmt)}
                    className="px-2 py-1 rounded-full hover:bg-[var(--m3-surface-container-high)] uppercase font-semibold"
                  >
                    {fmt}
                  </button>
                ))}
              </div>
            )}
            {playlist.isEditable && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setEditTitle(playlist.title);
                    setEditDesc(playlist.description ?? '');
                    setEditOpen(true);
                  }}
                  className="p-2.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]"
                  title="Edit playlist"
                >
                  <Edit3 className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deletePlaylist(playlist.id);
                    navigate({ name: 'library' });
                  }}
                  className="p-2.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-error-container)] hover:text-[var(--m3-on-error-container)]"
                  title="Delete playlist"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Filter within playlist */}
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)]" />
        <input
          type="text"
          value={trackSearch}
          onChange={(e) => setTrackSearch(e.target.value)}
          placeholder="Filter tracks in playlist..."
          className="w-full pl-10 pr-8 py-2 rounded-xl bg-[var(--m3-surface-container)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
        />
        {trackSearch && (
          <button
            type="button"
            onClick={() => setTrackSearch('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Tracklist */}
      {tracks.length === 0 ? (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] p-8 text-center text-sm text-[var(--m3-on-surface-variant)]">
          No tracks in this playlist yet. Add from suggestions below or from any track menu.
        </div>
      ) : (
        <div className="space-y-1">
          {tracks.map((song, idx) => {
            const active = currentSong?.id === song.id;
            return (
              <div
                key={`${song.id}-${idx}`}
                onClick={() => (active ? togglePlay() : playSong(song, tracks))}
                className={`group flex items-center gap-3 px-3 py-2.5 rounded-2xl cursor-pointer transition-colors ${
                  active ? 'bg-[var(--m3-primary-container)]/35' : 'hover:bg-[var(--m3-surface-container)]'
                }`}
              >
                <span className="w-6 text-center text-xs text-[var(--m3-on-surface-variant)] tabular-nums shrink-0">
                  {active && isPlaying ? '▶' : idx + 1}
                </span>
                <Artwork src={song.thumbnail} alt={song.title} className="w-11 h-11" showPlayOverlay={false} />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                    {song.title}
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {song.artists.map((a) => a.name).join(', ')}
                    {song.album ? ` · ${song.album.name}` : ''}
                  </div>
                </div>
                {playlist.isEditable && !trackSearch && (
                  <div className="hidden sm:flex items-center gap-0.5 opacity-0 group-hover:opacity-100">
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderPlaylistSong(playlist.id, idx, idx - 1);
                      }}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ArrowUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === tracks.length - 1}
                      onClick={(e) => {
                        e.stopPropagation();
                        reorderPlaylistSong(playlist.id, idx, idx + 1);
                      }}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ArrowDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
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
      )}

      {/* Suggestions for Editable Playlists */}
      {playlist.isEditable && suggestedTracks.length > 0 && (
        <section className="space-y-3 pt-4 border-t border-[var(--m3-outline-variant)]">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg font-bold">Suggested Tracks</h2>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">Quickly expand this playlist</p>
            </div>
            <button
              type="button"
              onClick={() => setSuggestionSeed((s) => s + 2)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Refresh
            </button>
          </div>
          <div className="space-y-1">
            {suggestedTracks.map((song) => (
              <div
                key={song.id}
                className="flex items-center gap-3 p-2.5 rounded-2xl bg-[var(--m3-surface-container)]"
              >
                <Artwork src={song.thumbnail} alt={song.title} className="w-10 h-10" showPlayOverlay={false} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{song.title}</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {song.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addSongsToPlaylist(playlist.id, [song.id])}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-semibold"
                >
                  <Plus className="w-3.5 h-3.5" /> Add
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Edit Metadata Modal */}
      {editOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditOpen(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              renamePlaylist(playlist.id, editTitle, editDesc);
              setEditOpen(false);
            }}
            className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display font-semibold text-lg">Edit Playlist</h3>
            <input
              type="text"
              required
              value={editTitle}
              onChange={(e) => setEditTitle(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none"
            />
            <textarea
              rows={3}
              value={editDesc}
              onChange={(e) => setEditDesc(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none resize-none"
            />
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setEditOpen(false)} className="px-4 py-2 rounded-xl text-sm">
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
              >
                Save
              </button>
            </div>
          </form>
        </div>
      )}

      <SongMenuModal
        song={menuSong}
        onClose={() => setMenuSong(null)}
        playlistContextId={playlist.isEditable ? playlist.id : undefined}
        onRemoveFromPlaylist={
          playlist.isEditable && menuSong
            ? () => removeSongFromPlaylist(playlist.id, menuSong.id)
            : undefined
        }
      />
    </div>
  );
};

export const ArtistScreen: React.FC<{ artistId: string }> = ({ artistId }) => {
  const {
    artists,
    visibleSongs,
    albums,
    playlists,
    subscribedArtistIds,
    toggleSubscribeArtist,
    playQueue,
    shufflePlay,
    playSong,
    togglePlay,
    currentSong,
    isPlaying,
    navigate,
    showToast,
  } = useMetrolist();

  const [menuSong, setMenuSong] = useState<SongItem | null>(null);
  const [bioOpen, setBioOpen] = useState(false);

  const artist = artists.find((a) => a.id === artistId);
  if (!artist) return <EmptyDetail message="Artist not found" />;

  const topSongs = artist.topSongIds
    .map((id) => visibleSongs.find((s) => s.id === id))
    .filter(Boolean) as SongItem[];
  const artistAlbums = artist.albumIds.map((id) => albums.find((a) => a.id === id)).filter(Boolean);
  const artistPlaylists = artist.playlistIds.map((id) => playlists.find((p) => p.id === id)).filter(Boolean);
  const similarArtists = artist.similarArtistIds.map((id) => artists.find((a) => a.id === id)).filter(Boolean);
  const isSubscribed = subscribedArtistIds.includes(artist.id);

  return (
    <div className="space-y-8">
      {/* Artist Banner */}
      <div className="relative rounded-3xl overflow-hidden bg-[var(--m3-surface-container)] min-h-[220px] flex items-end p-6">
        <img
          src={artist.banner || artist.thumbnail}
          alt={artist.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[var(--m3-background)] via-[var(--m3-background)]/55 to-transparent" />
        <div className="relative z-10 flex flex-col sm:flex-row sm:items-end justify-between gap-4 w-full">
          <div className="flex items-center gap-4">
            <Artwork src={artist.thumbnail} alt={artist.title} className="w-20 h-20 sm:w-24 sm:h-24 shadow-xl" isCircular showPlayOverlay={false} />
            <div>
              <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight">{artist.title}</h1>
              <p className="text-sm text-[var(--m3-on-surface-variant)] mt-1">
                {artist.monthlyListeners} · {artist.subscribers}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => playQueue(topSongs)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
            >
              <Play className="w-4 h-4 fill-current" /> Play
            </button>
            <button
              type="button"
              onClick={() => shufflePlay(topSongs)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[var(--m3-surface-container-high)] text-sm font-medium"
            >
              <Shuffle className="w-4 h-4" /> Radio
            </button>
            <button
              type="button"
              onClick={() => toggleSubscribeArtist(artist.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-sm font-medium ${
                isSubscribed
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                  : 'bg-[var(--m3-surface-container)]'
              }`}
            >
              {isSubscribed ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
              <span>{isSubscribed ? 'Subscribed' : 'Subscribe'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard?.writeText(`https://music.youtube.com/channel/${artist.id}`);
                showToast('Artist link copied');
              }}
              className="p-2.5 rounded-full bg-[var(--m3-surface-container)]"
            >
              <Share2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Bio */}
      <button
        type="button"
        onClick={() => setBioOpen(true)}
        className="w-full text-left rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 transition-colors"
      >
        <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)] mb-1">About</div>
        <p className="text-sm text-[var(--m3-on-surface-variant)] line-clamp-2">{artist.bio}</p>
      </button>

      {/* Top Songs */}
      <section className="space-y-3">
        <h2 className="font-display text-xl font-bold">Top Songs</h2>
        <div className="space-y-1">
          {topSongs.map((song, idx) => {
            const active = currentSong?.id === song.id;
            return (
              <div
                key={song.id}
                onClick={() => (active ? togglePlay() : playSong(song, topSongs))}
                className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] cursor-pointer"
              >
                <span className="w-6 text-center text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                  {idx + 1}
                </span>
                <Artwork src={song.thumbnail} alt={song.title} className="w-11 h-11" isActive={active} isPlaying={isPlaying} showPlayOverlay={false} />
                <div className="min-w-0 flex-1">
                  <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                    {song.title}
                  </div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {song.album?.name ?? 'Single'}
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

      {/* Albums */}
      {artistAlbums.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">Albums</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {artistAlbums.map((al) => al && (
              <div
                key={al.id}
                onClick={() => navigate({ name: 'album', id: al.id })}
                className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
              >
                <Artwork src={al.thumbnail} alt={al.title} className="w-full aspect-square mb-2.5" showPlayOverlay={false} />
                <div className="text-sm font-semibold truncate">{al.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)]">{al.year}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Featured Playlists */}
      {artistPlaylists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">Featured Playlists</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {artistPlaylists.map((pl) => pl && (
              <div
                key={pl.id}
                onClick={() => navigate({ name: 'playlist', id: pl.id })}
                className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
              >
                <Artwork src={pl.thumbnail} alt={pl.title} className="w-full aspect-square mb-2.5" showPlayOverlay={false} />
                <div className="text-sm font-semibold truncate">{pl.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">{pl.songIds.length} tracks</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Fans Also Like */}
      {similarArtists.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-xl font-bold">Fans Also Like</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {similarArtists.map((sim) => sim && (
              <div
                key={sim.id}
                onClick={() => navigate({ name: 'artist', id: sim.id })}
                className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 text-center cursor-pointer"
              >
                <Artwork src={sim.thumbnail} alt={sim.title} className="w-20 h-20 mx-auto mb-2.5" isCircular showPlayOverlay={false} />
                <div className="text-sm font-semibold truncate">{sim.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)]">{sim.monthlyListeners}</div>
              </div>
            ))}
          </div>
        </section>
      )}

      {bioOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setBioOpen(false)}
        >
          <div
            className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 space-y-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display font-bold text-lg">{artist.title}</h3>
              <button type="button" onClick={() => setBioOpen(false)} className="p-1.5 rounded-full">
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">{artist.bio}</p>
            <p className="text-xs text-[var(--m3-on-surface-variant)]">
              {artist.monthlyListeners} · {artist.subscribers}
            </p>
          </div>
        </div>
      )}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
    </div>
  );
};

export const PodcastScreen: React.FC<{ podcastId: string }> = ({ podcastId }) => {
  const { podcasts, episodes, visibleSongs, playSong } = useMetrolist();
  const podcast = podcasts.find((p) => p.id === podcastId);
  if (!podcast) return <EmptyDetail message="Podcast not found" />;

  const list = podcast.episodeIds.map((id) => episodes.find((e) => e.id === id)).filter(Boolean);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-end">
        <Artwork src={podcast.thumbnail} alt={podcast.title} className="w-44 h-44 shadow-xl" rounded="rounded-3xl" showPlayOverlay={false} />
        <div className="space-y-2">
          <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">Podcast</div>
          <h1 className="font-display text-3xl font-extrabold">{podcast.title}</h1>
          <p className="text-sm font-medium">{podcast.author}</p>
          <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-2xl">{podcast.description}</p>
        </div>
      </div>

      <div className="space-y-2">
        <h2 className="font-display text-lg font-bold">Episodes</h2>
        {list.map((ep) => ep && (
          <div
            key={ep.id}
            onClick={() => {
              const epAsSong: SongItem = {
                id: ep.id,
                title: ep.title,
                artists: [{ id: null, name: ep.author }],
                album: { id: podcast.id, name: podcast.title },
                duration: ep.duration,
                thumbnail: ep.thumbnail,
                audioProfile: { bpm: 84, rootMidi: 58, scale: 'pentatonic', timbre: 'pad' },
              };
              playSong(epAsSong, [epAsSong, ...visibleSongs.slice(0, 3)]);
            }}
            className="flex items-start gap-4 p-4 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
          >
            <Artwork src={ep.thumbnail} alt={ep.title} className="w-14 h-14" showPlayOverlay />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm font-semibold">{ep.title}</div>
              <p className="text-xs text-[var(--m3-on-surface-variant)]">{ep.description}</p>
              <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                {ep.publishedAt} · {formatDuration(ep.duration)}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export const HomeSectionScreen: React.FC<{ shelfId: string }> = ({ shelfId }) => {
  const { albums, playlists, artists, visibleSongs, navigate, playSong, playQueue } = useMetrolist();
  const shelf = HOME_SHELVES.find((s) => s.id === shelfId);
  if (!shelf) return <EmptyDetail message="Section not found" />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold">{shelf.title}</h1>
        {shelf.subtitle && <p className="text-sm text-[var(--m3-on-surface-variant)]">{shelf.subtitle}</p>}
      </div>

      {shelf.kind === 'albums' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {albums.map((al) => (
            <div
              key={al.id}
              onClick={() => navigate({ name: 'album', id: al.id })}
              className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
            >
              <Artwork
                src={al.thumbnail}
                alt={al.title}
                className="w-full aspect-square mb-2.5"
                onPlayClick={() => {
                  const tracks = al.songIds.map((id) => visibleSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];
                  playQueue(tracks);
                }}
              />
              <div className="text-sm font-semibold truncate">{al.title}</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                {al.artists.map((a) => a.name).join(', ')} · {al.year}
              </div>
            </div>
          ))}
        </div>
      )}

      {shelf.kind === 'playlists' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
          {playlists.map((pl) => (
            <div
              key={pl.id}
              onClick={() => navigate({ name: 'playlist', id: pl.id })}
              className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
            >
              <Artwork src={pl.thumbnail} alt={pl.title} className="w-full aspect-square mb-2.5" showPlayOverlay={false} />
              <div className="text-sm font-semibold truncate">{pl.title}</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)] truncate tabular-nums">
                {pl.author} · {pl.songIds.length} tracks
              </div>
            </div>
          ))}
        </div>
      )}

      {shelf.kind === 'artists' && (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
          {artists.map((ar) => (
            <div
              key={ar.id}
              onClick={() => navigate({ name: 'artist', id: ar.id })}
              className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 text-center cursor-pointer"
            >
              <Artwork src={ar.thumbnail} alt={ar.title} className="w-24 h-24 mx-auto mb-2.5" isCircular showPlayOverlay={false} />
              <div className="text-sm font-semibold truncate">{ar.title}</div>
              <div className="text-xs text-[var(--m3-on-surface-variant)]">{ar.monthlyListeners}</div>
            </div>
          ))}
        </div>
      )}

      {(shelf.kind === 'videos' || shelf.kind === 'quickPicks') && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {visibleSongs.map((song) => (
            <div
              key={song.id}
              onClick={() => playSong(song)}
              className="flex items-center gap-3 p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
            >
              <Artwork src={song.thumbnail} alt={song.title} className="w-12 h-12" showPlayOverlay />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{song.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {song.artists.map((a) => a.name).join(', ')}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const EmptyDetail: React.FC<{ message: string }> = ({ message }) => (
  <div className="rounded-3xl bg-[var(--m3-surface-container)] p-12 text-center">
    <p className="font-display font-semibold text-base">{message}</p>
  </div>
);
