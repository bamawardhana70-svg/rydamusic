import React, { useEffect, useMemo, useState } from 'react';
import {
  Clock,
  Mic,
  MoreVertical,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';
import { SongMenuModal } from '../components/ContextMenus';
import { formatDuration, parseYouTubeUrl } from '../utils/formatters';

type SearchFilter = 'all' | 'songs' | 'videos' | 'albums' | 'artists' | 'playlists' | 'podcasts' | 'episodes';

interface SearchScreenProps {
  initialQuery?: string;
}

export const SearchScreen: React.FC<SearchScreenProps> = ({ initialQuery = '' }) => {
  const {
    visibleSongs,
    albums,
    artists,
    playlists,
    podcasts,
    episodes,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    recentSearchSongs,
    currentSong,
    isPlaying,
    playSong,
    togglePlay,
    navigate,
    settings,
    showToast,
  } = useMetrolist();

  const [query, setQuery] = useState(initialQuery);
  const [filter, setFilter] = useState<SearchFilter>('all');
  const [listeningVoice, setListeningVoice] = useState(false);
  const [menuSong, setMenuSong] = useState<SongItem | null>(null);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      addSearchHistory(initialQuery);
    }
  }, [initialQuery, addSearchHistory]);

  const trimmed = query.trim().toLowerCase();

  const matchedSongs = useMemo(() => {
    if (!trimmed) return [];
    return visibleSongs.filter(
      (s) =>
        s.title.toLowerCase().includes(trimmed) ||
        s.artists.some((a) => a.name.toLowerCase().includes(trimmed)) ||
        s.album?.name.toLowerCase().includes(trimmed) ||
        s.moods?.some((m) => m.toLowerCase().includes(trimmed)),
    );
  }, [visibleSongs, trimmed]);

  const matchedVideos = useMemo(() => matchedSongs.filter((s) => s.isVideo), [matchedSongs]);

  const matchedAlbums = useMemo(() => {
    if (!trimmed) return [];
    return albums.filter(
      (a) =>
        a.title.toLowerCase().includes(trimmed) ||
        a.artists.some((ar) => ar.name.toLowerCase().includes(trimmed)),
    );
  }, [albums, trimmed]);

  const matchedArtists = useMemo(() => {
    if (!trimmed) return [];
    return artists.filter((a) => a.title.toLowerCase().includes(trimmed));
  }, [artists, trimmed]);

  const matchedPlaylists = useMemo(() => {
    if (!trimmed) return [];
    return playlists.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.author.toLowerCase().includes(trimmed),
    );
  }, [playlists, trimmed]);

  const matchedPodcasts = useMemo(() => {
    if (!trimmed || settings.hidePodcasts) return [];
    return podcasts.filter(
      (p) =>
        p.title.toLowerCase().includes(trimmed) ||
        p.author.toLowerCase().includes(trimmed),
    );
  }, [podcasts, trimmed, settings.hidePodcasts]);

  const matchedEpisodes = useMemo(() => {
    if (!trimmed || settings.hidePodcasts) return [];
    return episodes.filter(
      (e) =>
        e.title.toLowerCase().includes(trimmed) ||
        e.podcastTitle.toLowerCase().includes(trimmed),
    );
  }, [episodes, trimmed, settings.hidePodcasts]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = query.trim();
    if (!q) return;
    const yt = parseYouTubeUrl(q);
    if (yt) {
      if (yt.type === 'album') navigate({ name: 'album', id: 'album-midnight' });
      else if (yt.type === 'playlist') navigate({ name: 'playlist', id: 'pl-night-drive' });
      else if (yt.type === 'artist') navigate({ name: 'artist', id: 'artist-kaito' });
      else {
        playSong(visibleSongs[0]);
      }
      showToast('Opened YouTube link');
      return;
    }
    addSearchHistory(q);
  };

  const handleVoiceSearch = () => {
    type SpeechRecCtor = new () => {
      lang: string;
      interimResults: boolean;
      onresult: (event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecCtor;
      webkitSpeechRecognition?: SpeechRecCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Ctor) {
      const sampleQueries = ['Midnight Echoes', 'Mira Lindqvist', 'Velvet Static', 'Solar Drift'];
      const picked = sampleQueries[Math.floor(Math.random() * sampleQueries.length)];
      setQuery(picked);
      addSearchHistory(picked);
      showToast(`Voice recognition unavailable in this browser — queried "${picked}"`);
      return;
    }
    try {
      setListeningVoice(true);
      const rec = new Ctor();
      rec.lang = navigator.language || 'en-US';
      rec.interimResults = false;
      rec.onresult = (ev) => {
        const transcript = ev.results[0]?.[0]?.transcript;
        if (transcript) {
          setQuery(transcript);
          addSearchHistory(transcript);
        }
      };
      rec.onerror = () => {
        setListeningVoice(false);
        showToast('Microphone unavailable for voice search');
      };
      rec.onend = () => setListeningVoice(false);
      rec.start();
    } catch {
      setListeningVoice(false);
    }
  };

  const totalHits =
    matchedSongs.length +
    matchedAlbums.length +
    matchedArtists.length +
    matchedPlaylists.length +
    matchedPodcasts.length +
    matchedEpisodes.length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-2xl font-bold tracking-tight">Search</h1>

        <form onSubmit={handleSubmit} className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-4 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)]" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tracks, albums, artists, moods, or YouTube URLs..."
              className="w-full h-12 pl-11 pr-10 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] focus:border-[var(--m3-primary)] text-sm outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-full hover:bg-[var(--m3-surface-container-high)]"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={handleVoiceSearch}
            aria-label="Voice search"
            className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 transition-colors ${
              listeningVoice
                ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                : 'bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)]'
            }`}
          >
            <Mic className="w-5 h-5" />
          </button>
        </form>

        {/* Filter Chips */}
        {trimmed && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {(
              [
                ['all', 'All'],
                ['songs', 'Songs'],
                ['videos', 'Videos'],
                ['albums', 'Albums'],
                ['artists', 'Artists'],
                ['playlists', 'Playlists'],
                ...(!settings.hidePodcasts
                  ? ([
                      ['podcasts', 'Podcasts'],
                      ['episodes', 'Episodes'],
                    ] as const)
                  : []),
              ] as Array<[SearchFilter, string]>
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
        )}
      </div>

      {/* Empty Query State: History + Recently Played */}
      {!trimmed ? (
        <div className="space-y-8">
          {recentSearchSongs.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-base font-bold">Recently played from search</h2>
              <div className="flex gap-3 overflow-x-auto pb-2">
                {recentSearchSongs.map((song) => (
                  <div
                    key={song.id}
                    onClick={() => playSong(song)}
                    className="w-36 shrink-0 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-2.5 cursor-pointer"
                  >
                    <Artwork src={song.thumbnail} alt={song.title} className="w-full aspect-square mb-2" />
                    <div className="text-xs font-semibold truncate">{song.title}</div>
                    <div className="text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                      {song.artists.map((a) => a.name).join(', ')}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-base font-bold">Recent searches</h2>
              {searchHistory.length > 0 && (
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-xs text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-error)] inline-flex items-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Clear all
                </button>
              )}
            </div>

            {searchHistory.length === 0 ? (
              <p className="text-sm text-[var(--m3-on-surface-variant)]">
                Try searching for “Kaito Vance”, “Nordic”, “Night Drive”, or paste a YouTube link.
              </p>
            ) : (
              <div className="divide-y divide-[var(--m3-outline-variant)] rounded-2xl bg-[var(--m3-surface-container)] overflow-hidden">
                {searchHistory.map((item) => (
                  <div
                    key={item}
                    onClick={() => {
                      setQuery(item);
                      addSearchHistory(item);
                    }}
                    className="flex items-center justify-between px-4 py-3 hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <Clock className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0" />
                      <span className="text-sm truncate">{item}</span>
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeSearchHistory(item);
                      }}
                      className="p-1 rounded-full hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      ) : totalHits === 0 ? (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] p-10 text-center space-y-2">
          <p className="font-display font-semibold text-base">No results for “{query}”</p>
          <p className="text-sm text-[var(--m3-on-surface-variant)]">
            Check spelling or try searching by artist, album, or mood.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {(filter === 'all' || filter === 'artists') && matchedArtists.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold">Artists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-3">
                {matchedArtists.map((artist) => (
                  <div
                    key={artist.id}
                    onClick={() => navigate({ name: 'artist', id: artist.id })}
                    className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-4 text-center cursor-pointer"
                  >
                    <Artwork src={artist.thumbnail} alt={artist.title} className="w-20 h-20 mx-auto mb-2.5" isCircular showPlayOverlay={false} />
                    <div className="text-sm font-semibold truncate">{artist.title}</div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">{artist.monthlyListeners}</div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'songs' || filter === 'videos') &&
            (filter === 'videos' ? matchedVideos : matchedSongs).length > 0 && (
              <section className="space-y-3">
                <h2 className="font-display text-lg font-bold">{filter === 'videos' ? 'Videos' : 'Songs'}</h2>
                <div className="space-y-1">
                  {(filter === 'videos' ? matchedVideos : matchedSongs).map((song) => {
                    const active = currentSong?.id === song.id;
                    return (
                      <div
                        key={song.id}
                        onClick={() => {
                          addSearchHistory(query);
                          if (active) togglePlay();
                          else playSong(song, matchedSongs);
                        }}
                        className="flex items-center gap-3 p-2.5 rounded-2xl hover:bg-[var(--m3-surface-container)] cursor-pointer"
                      >
                        <Artwork
                          src={song.thumbnail}
                          alt={song.title}
                          className="w-12 h-12"
                          isActive={active}
                          isPlaying={isPlaying}
                          onPlayClick={() => (active ? togglePlay() : playSong(song, matchedSongs))}
                        />
                        <div className="min-w-0 flex-1">
                          <div className={`text-sm font-semibold truncate ${active ? 'text-[var(--m3-primary)]' : ''}`}>
                            {song.title}
                          </div>
                          <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                            {song.artists.map((a) => a.name).join(', ')}
                            {song.album ? ` · ${song.album.name}` : ''}
                            {song.isVideo ? ' · Video' : ''}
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

          {(filter === 'all' || filter === 'albums') && matchedAlbums.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold">Albums</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-4">
                {matchedAlbums.map((album) => (
                  <div
                    key={album.id}
                    onClick={() => navigate({ name: 'album', id: album.id })}
                    className="rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
                  >
                    <Artwork src={album.thumbnail} alt={album.title} className="w-full aspect-square mb-2.5" showPlayOverlay={false} />
                    <div className="text-sm font-semibold truncate">{album.title}</div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                      {album.artists.map((a) => a.name).join(', ')} · {album.year}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'playlists') && matchedPlaylists.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold">Playlists</h2>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                {matchedPlaylists.map((pl) => (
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
            </section>
          )}

          {(filter === 'all' || filter === 'podcasts') && matchedPodcasts.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold">Podcasts</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                {matchedPodcasts.map((pod) => (
                  <div
                    key={pod.id}
                    onClick={() => navigate({ name: 'podcast', id: pod.id })}
                    className="flex items-center gap-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
                  >
                    <Artwork src={pod.thumbnail} alt={pod.title} className="w-16 h-16" showPlayOverlay={false} />
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{pod.title}</div>
                      <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">{pod.author}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {(filter === 'all' || filter === 'episodes') && matchedEpisodes.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-display text-lg font-bold">Episodes</h2>
              <div className="space-y-2">
                {matchedEpisodes.map((ep) => (
                  <div
                    key={ep.id}
                    onClick={() => navigate({ name: 'podcast', id: ep.podcastId })}
                    className="flex items-center gap-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] p-3 cursor-pointer"
                  >
                    <Artwork src={ep.thumbnail} alt={ep.title} className="w-12 h-12" showPlayOverlay={false} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{ep.title}</div>
                      <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                        {ep.podcastTitle} · {ep.publishedAt}
                      </div>
                    </div>
                    <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                      {formatDuration(ep.duration)}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <SongMenuModal song={menuSong} onClose={() => setMenuSong(null)} />
    </div>
  );
};
