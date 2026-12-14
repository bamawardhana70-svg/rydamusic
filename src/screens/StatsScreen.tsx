import React, { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, Disc3, Play, Sparkles } from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { StatsPeriod } from '../types/music';
import { Artwork } from '../components/Artwork';
import { formatTotalListeningTime } from '../utils/formatters';

export const StatsScreen: React.FC = () => {
  const { history, allSongs, albums, artists, navigate, playSongById } = useMetrolist();
  const [period, setPeriod] = useState<StatsPeriod>('month');

  const filteredHistory = useMemo(() => {
    const now = Date.now();
    const day = 86_400_000;
    const cutoff =
      period === 'week'
        ? now - 7 * day
        : period === 'month'
          ? now - 30 * day
          : period === 'year'
            ? now - 365 * day
            : 0;
    return history.filter((h) => h.playedAt >= cutoff);
  }, [history, period]);

  const totalPlayMs = useMemo(
    () => filteredHistory.reduce((acc, h) => acc + h.playDurationMs, 0),
    [filteredHistory],
  );

  const uniqueArtists = useMemo(() => {
    const set = new Set<string>();
    filteredHistory.forEach((h) => h.artists.forEach((a) => set.add(a.name)));
    return set.size;
  }, [filteredHistory]);

  const uniqueAlbums = useMemo(() => {
    const set = new Set<string>();
    filteredHistory.forEach((h) => {
      if (h.album?.id) set.add(h.album.id);
    });
    return set.size;
  }, [filteredHistory]);

  const topTracks = useMemo(() => {
    const counts = new Map<string, { count: number; ms: number }>();
    filteredHistory.forEach((h) => {
      const prev = counts.get(h.songId) ?? { count: 0, ms: 0 };
      counts.set(h.songId, { count: prev.count + 1, ms: prev.ms + h.playDurationMs });
    });
    return Array.from(counts.entries())
      .map(([songId, stats]) => ({
        song: allSongs.find((s) => s.id === songId),
        ...stats,
      }))
      .filter((item) => Boolean(item.song))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);
  }, [filteredHistory, allSongs]);

  const topArtists = useMemo(() => {
    const counts = new Map<string, { name: string; count: number; ms: number }>();
    filteredHistory.forEach((h) => {
      const primary = h.artists[0];
      if (!primary) return;
      const key = primary.id || primary.name;
      const prev = counts.get(key) ?? { name: primary.name, count: 0, ms: 0 };
      counts.set(key, { name: primary.name, count: prev.count + 1, ms: prev.ms + h.playDurationMs });
    });
    return Array.from(counts.entries())
      .map(([id, stats]) => ({
        id,
        artist: artists.find((a) => a.id === id),
        ...stats,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredHistory, artists]);

  const topAlbums = useMemo(() => {
    const counts = new Map<string, { count: number; ms: number }>();
    filteredHistory.forEach((h) => {
      if (!h.album?.id) return;
      const prev = counts.get(h.album.id) ?? { count: 0, ms: 0 };
      counts.set(h.album.id, { count: prev.count + 1, ms: prev.ms + h.playDurationMs });
    });
    return Array.from(counts.entries())
      .map(([id, stats]) => ({
        album: albums.find((a) => a.id === id),
        ...stats,
      }))
      .filter((x) => Boolean(x.album))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);
  }, [filteredHistory, albums]);

  // Daily activity chart (Mon-Sun)
  const weekdayBars = useMemo(() => {
    const labels = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    const totals = [0, 0, 0, 0, 0, 0, 0];
    filteredHistory.forEach((h) => {
      const d = new Date(h.playedAt).getDay();
      totals[d] += Math.round(h.playDurationMs / 60_000);
    });
    const max = Math.max(1, ...totals);
    return labels.map((label, i) => ({ label, minutes: totals[i], pct: (totals[i] / max) * 100 }));
  }, [filteredHistory]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Listening Statistics</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Aggregated locally from your playback history
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1 bg-[var(--m3-surface-container)] p-1 rounded-xl">
            {(
              [
                ['week', 'Week'],
                ['month', 'Month'],
                ['year', 'Year'],
                ['all', 'All Time'],
              ] as Array<[StatsPeriod, string]>
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setPeriod(key)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  period === key
                    ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                    : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => navigate({ name: 'wrapped' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-bold"
          >
            <Sparkles className="w-4 h-4" /> View Wrapped
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard label="Total Plays" value={String(filteredHistory.length)} />
        <KpiCard label="Listening Time" value={formatTotalListeningTime(totalPlayMs)} />
        <KpiCard label="Artists Heard" value={String(uniqueArtists)} />
        <KpiCard label="Albums Explored" value={String(uniqueAlbums)} />
      </div>

      {/* Weekly Rhythm Chart */}
      <section className="rounded-3xl bg-[var(--m3-surface-container)] p-5 md:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display font-bold text-lg">Weekly Listening Rhythm (Minutes)</h2>
        </div>
        <div className="grid grid-cols-7 gap-3 items-end h-40 pt-4">
          {weekdayBars.map((bar) => (
            <div key={bar.label} className="flex flex-col items-center gap-2 h-full justify-end">
              <span className="text-[11px] text-[var(--m3-on-surface-variant)] tabular-nums">
                {bar.minutes}m
              </span>
              <div className="w-full max-w-[44px] flex-1 flex items-end bg-[var(--m3-surface-container-high)] rounded-xl overflow-hidden">
                <div
                  className="w-full bg-[var(--m3-primary)] rounded-t-xl transition-all duration-300"
                  style={{ height: `${Math.max(8, bar.pct)}%` }}
                />
              </div>
              <span className="text-xs font-medium text-[var(--m3-on-surface-variant)]">{bar.label}</span>
            </div>
          ))}
        </div>
      </section>

      {/* Top Tracks & Top Artists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-3xl bg-[var(--m3-surface-container)] p-5 space-y-3">
          <h2 className="font-display font-bold text-lg">Top Tracks</h2>
          <div className="space-y-2">
            {topTracks.map((item, idx) => (
              <div
                key={item.song!.id}
                onClick={() => playSongById(item.song!.id)}
                className="flex items-center gap-3 p-2 rounded-2xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <span className="w-5 text-center text-xs font-bold text-[var(--m3-primary)] tabular-nums">
                  {idx + 1}
                </span>
                <Artwork src={item.song!.thumbnail} alt={item.song!.title} className="w-11 h-11" showPlayOverlay={false} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{item.song!.title}</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                    {item.song!.artists.map((a) => a.name).join(', ')}
                  </div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-xs font-semibold">{item.count} plays</div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {formatTotalListeningTime(item.ms)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-3xl bg-[var(--m3-surface-container)] p-5 space-y-3">
          <h2 className="font-display font-bold text-lg">Top Artists & Albums</h2>
          <div className="space-y-2">
            {topArtists.map((item, idx) => (
              <div
                key={item.id}
                onClick={() => item.artist && navigate({ name: 'artist', id: item.artist.id })}
                className="flex items-center gap-3 p-2 rounded-2xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
              >
                <span className="w-5 text-center text-xs font-bold text-[var(--m3-primary)] tabular-nums">
                  {idx + 1}
                </span>
                <Artwork
                  src={item.artist?.thumbnail}
                  alt={item.name}
                  className="w-11 h-11"
                  isCircular
                  showPlayOverlay={false}
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold truncate">{item.name}</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)]">Artist</div>
                </div>
                <div className="text-right tabular-nums">
                  <div className="text-xs font-semibold">{item.count} plays</div>
                  <div className="text-[11px] text-[var(--m3-on-surface-variant)]">
                    {formatTotalListeningTime(item.ms)}
                  </div>
                </div>
              </div>
            ))}

            {topAlbums.length > 0 && (
              <div className="pt-3 border-t border-[var(--m3-outline-variant)] space-y-2">
                {topAlbums.slice(0, 3).map((item) => (
                  <div
                    key={item.album!.id}
                    onClick={() => navigate({ name: 'album', id: item.album!.id })}
                    className="flex items-center gap-3 p-2 rounded-2xl hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
                  >
                    <Artwork src={item.album!.thumbnail} alt={item.album!.title} className="w-10 h-10" showPlayOverlay={false} />
                    <div className="min-w-0 flex-1">
                      <div className="text-sm font-semibold truncate">{item.album!.title}</div>
                      <div className="text-xs text-[var(--m3-on-surface-variant)]">Album</div>
                    </div>
                    <span className="text-xs font-semibold tabular-nums">{item.count} plays</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="rounded-2xl bg-[var(--m3-surface-container)] p-4">
    <div className="text-xs text-[var(--m3-on-surface-variant)]">{label}</div>
    <div className="font-display text-2xl font-bold mt-1 tabular-nums">{value}</div>
  </div>
);

export const WrappedScreen: React.FC = () => {
  const { history, allSongs, artists, playSongById, navigate } = useMetrolist();
  const [slide, setSlide] = useState(0);

  const totalMinutes = Math.round(history.reduce((acc, h) => acc + h.playDurationMs, 0) / 60_000);

  const topSong = useMemo(() => {
    const counts = new Map<string, number>();
    history.forEach((h) => counts.set(h.songId, (counts.get(h.songId) ?? 0) + 1));
    const bestId = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    return allSongs.find((s) => s.id === bestId) ?? allSongs[0];
  }, [history, allSongs]);

  const topArtist = useMemo(() => {
    const counts = new Map<string, number>();
    history.forEach((h) => {
      const id = h.artists[0]?.id;
      if (id) counts.set(id, (counts.get(id) ?? 0) + 1);
    });
    const bestId = Array.from(counts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    return artists.find((a) => a.id === bestId) ?? artists[0];
  }, [history, artists]);

  const slides = [
    {
      kicker: 'Metrolist Wrapped',
      title: `${totalMinutes} Minutes in Motion`,
      subtitle: `Across ${history.length} sessions, you explored hardware synths, Nordic piano, and nocturnal dub grooves.`,
      ctaLabel: 'Play your signature track',
      onCta: () => topSong && playSongById(topSong.id),
      art: topSong?.thumbnail,
    },
    {
      kicker: 'Your #1 Track',
      title: topSong?.title ?? 'Midnight Echoes',
      subtitle: `By ${topSong?.artists.map((a) => a.name).join(', ')} — your most revisited track this season.`,
      ctaLabel: 'Play now',
      onCta: () => topSong && playSongById(topSong.id),
      art: topSong?.thumbnail,
    },
    {
      kicker: 'Your #1 Artist',
      title: topArtist?.title ?? 'Kaito Vance',
      subtitle: topArtist?.bio ?? '',
      ctaLabel: 'Open artist page',
      onCta: () => topArtist && navigate({ name: 'artist', id: topArtist.id }),
      art: topArtist?.thumbnail,
    },
  ];

  const current = slides[slide];

  return (
    <div className="max-w-2xl mx-auto space-y-6 py-4">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-2xl font-bold">Metrolist Wrapped</h1>
        <button
          type="button"
          onClick={() => navigate({ name: 'statistics' })}
          className="text-xs font-semibold text-[var(--m3-primary)] hover:underline"
        >
          Back to Statistics
        </button>
      </div>

      {/* Progress Bars */}
      <div className="grid grid-cols-3 gap-2">
        {slides.map((_, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSlide(idx)}
            className={`h-1.5 rounded-full transition-colors ${
              idx <= slide ? 'bg-[var(--m3-primary)]' : 'bg-[var(--m3-surface-container-highest)]'
            }`}
          />
        ))}
      </div>

      {/* Interactive Story Card */}
      <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-8 text-center space-y-6 shadow-xl">
        <div className="text-xs font-bold uppercase tracking-widest text-[var(--m3-primary)]">
          {current.kicker}
        </div>
        {current.art ? (
          <Artwork src={current.art} alt={current.title} className="w-44 h-44 mx-auto shadow-2xl" rounded="rounded-3xl" showPlayOverlay={false} />
        ) : (
          <Disc3 className="w-24 h-24 mx-auto text-[var(--m3-primary)]" />
        )}
        <div className="space-y-2">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">{current.title}</h2>
          <p className="text-sm text-[var(--m3-on-surface-variant)] max-w-md mx-auto">{current.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={current.onCta}
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
        >
          <Play className="w-4 h-4 fill-current" /> {current.ctaLabel}
        </button>
      </div>

      <div className="flex items-center justify-between">
        <button
          type="button"
          disabled={slide === 0}
          onClick={() => setSlide((s) => Math.max(0, s - 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--m3-surface-container)] disabled:opacity-35 text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" /> Previous
        </button>
        <button
          type="button"
          disabled={slide === slides.length - 1}
          onClick={() => setSlide((s) => Math.min(slides.length - 1, s + 1))}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--m3-surface-container)] disabled:opacity-35 text-sm font-medium"
        >
          Next <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
