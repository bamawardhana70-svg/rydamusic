import React, { useMemo, useState } from 'react';
import {
  ChevronRight,
  Database,
  Download,
  HardDrive,
  Info,
  Mic2,
  Palette,
  RotateCcw,
  Search,
  Shield,
  Sliders,
  Upload,
  Users,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { EQ_PROFILES, SEED_COLOR_PRESETS } from '../data/catalog';
import {
  ExplicitFilterMode,
  FontChoice,
  PlayerBackgroundStyle,
  SliderStyle,
  ThemeMode,
} from '../types/music';

type SettingsTab =
  | 'overview'
  | 'appearance'
  | 'player'
  | 'content'
  | 'lyrics'
  | 'storage'
  | 'backup'
  | 'integrations'
  | 'about';

export const SettingsScreen: React.FC<{ initialPage?: string }> = ({ initialPage }) => {
  const {
    settings,
    updateSettings,
    resetSettings,
    blockedArtistIds,
    unblockArtist,
    blockedSongIds,
    unblockSong,
    artists,
    allSongs,
    cachedSongIds,
    clearCachedSongs,
    exportBackupJson,
    restoreBackupJson,
    navigate,
  } = useMetrolist();

  const [tab, setTab] = useState<SettingsTab>((initialPage as SettingsTab) || 'overview');
  const [search, setSearch] = useState('');

  const categories: Array<{ id: SettingsTab; title: string; subtitle: string; icon: React.ReactNode }> = useMemo(
    () => [
      {
        id: 'appearance',
        title: 'Appearance & Theme',
        subtitle: 'Dark mode, Pure Black OLED, Dynamic seed color, player canvas, slider style, font',
        icon: <Palette className="w-5 h-5" />,
      },
      {
        id: 'player',
        title: 'Player & Audio (MetroEQ)',
        subtitle: '5-band equalizer, playback speed, volume normalization, crossfade, skip silence',
        icon: <Sliders className="w-5 h-5" />,
      },
      {
        id: 'content',
        title: 'Content & Privacy',
        subtitle: 'Explicit filter, hide AI-generated tracks, hide podcasts, pause listen history, blocked items',
        icon: <Shield className="w-5 h-5" />,
      },
      {
        id: 'lyrics',
        title: 'Lyrics & Translation',
        subtitle: 'Lyrics provider priority, romanization, translation target language',
        icon: <Mic2 className="w-5 h-5" />,
      },
      {
        id: 'storage',
        title: 'Storage & Offline Cache',
        subtitle: 'Manage cached tracks and local audio files',
        icon: <HardDrive className="w-5 h-5" />,
      },
      {
        id: 'backup',
        title: 'Backup & Restore',
        subtitle: 'Export full library, playlists, history, and settings as JSON or restore from file',
        icon: <Database className="w-5 h-5" />,
      },
      {
        id: 'integrations',
        title: 'Integrations & Listen Together',
        subtitle: 'Last.fm scrobbling, ListenBrainz, Discord Rich Presence, Device Connect',
        icon: <Users className="w-5 h-5" />,
      },
      {
        id: 'about',
        title: 'About Metrolist',
        subtitle: 'Material 3 Expressive YouTube Music client for the web',
        icon: <Info className="w-5 h-5" />,
      },
    ],
    [],
  );

  const filteredCategories = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return categories;
    return categories.filter(
      (c) => c.title.toLowerCase().includes(q) || c.subtitle.toLowerCase().includes(q),
    );
  }, [categories, search]);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Changes apply immediately and persist locally
          </p>
        </div>

        <div className="flex items-center gap-2">
          {tab !== 'overview' && (
            <button
              type="button"
              onClick={() => setTab('overview')}
              className="px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-semibold"
            >
              All Categories
            </button>
          )}
          <button
            type="button"
            onClick={resetSettings}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Defaults
          </button>
        </div>
      </div>

      {/* Quick Search */}
      {tab === 'overview' && (
        <>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search settings (e.g. Pure Black, Equalizer, Lyrics, Backup)..."
              className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-[var(--m3-surface-container)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {filteredCategories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setTab(cat.id)}
                className="flex items-center gap-4 p-4 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-left transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                  {cat.icon}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold">{cat.title}</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)] line-clamp-2 mt-0.5">
                    {cat.subtitle}
                  </div>
                </div>
                <ChevronRight className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0" />
              </button>
            ))}
          </div>
        </>
      )}

      {/* Sub-pages */}
      {tab === 'appearance' && (
        <SectionCard title="Appearance & Theme">
          <div className="space-y-5">
            <div>
              <Label>Theme Mode</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {(['system', 'light', 'dark'] as ThemeMode[]).map((mode) => (
                  <ChoiceButton
                    key={mode}
                    active={settings.themeMode === mode}
                    onClick={() => updateSettings({ themeMode: mode })}
                  >
                    {mode}
                  </ChoiceButton>
                ))}
              </div>
            </div>

            <ToggleRow
              title="Pure Black OLED Mode"
              subtitle="Use true #000000 surfaces when dark theme is active"
              checked={settings.pureBlack}
              onChange={(v) => updateSettings({ pureBlack: v })}
            />

            <ToggleRow
              title="Dynamic Album Color Theme"
              subtitle="Extract palette seed dynamically from the currently playing track"
              checked={settings.dynamicTheme}
              onChange={(v) => updateSettings({ dynamicTheme: v })}
            />

            <div>
              <Label>Manual Accent Seed Color</Label>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                {SEED_COLOR_PRESETS.map((p) => (
                  <button
                    key={p.hex}
                    type="button"
                    onClick={() => updateSettings({ seedColor: p.hex, dynamicTheme: false })}
                    className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-medium border ${
                      !settings.dynamicTheme && settings.seedColor === p.hex
                        ? 'border-[var(--m3-primary)] bg-[var(--m3-primary-container)]/30'
                        : 'border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-high)]'
                    }`}
                  >
                    <span className="w-3.5 h-3.5 rounded-full" style={{ backgroundColor: p.hex }} />
                    <span>{p.name}</span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <Label>Fullscreen Player Background</Label>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-2">
                {(
                  [
                    ['gradient', 'Gradient'],
                    ['animatedGradient', 'Animated'],
                    ['blurredArtwork', 'Blur Art'],
                    ['liquid', 'Liquid'],
                    ['solid', 'Solid'],
                  ] as Array<[PlayerBackgroundStyle, string]>
                ).map(([key, label]) => (
                  <ChoiceButton
                    key={key}
                    active={settings.playerBackgroundStyle === key}
                    onClick={() => updateSettings({ playerBackgroundStyle: key })}
                  >
                    {label}
                  </ChoiceButton>
                ))}
              </div>
            </div>

            <div>
              <Label>Seek Slider Style</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {(['standard', 'wavy', 'squiggly'] as SliderStyle[]).map((style) => (
                  <ChoiceButton
                    key={style}
                    active={settings.sliderStyle === style}
                    onClick={() => updateSettings({ sliderStyle: style })}
                  >
                    {style}
                  </ChoiceButton>
                ))}
              </div>
            </div>

            <div>
              <Label>Display Font</Label>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-2">
                {(['Plus Jakarta Sans', 'DM Sans', 'Outfit', 'Manrope'] as FontChoice[]).map((font) => (
                  <ChoiceButton
                    key={font}
                    active={settings.fontChoice === font}
                    onClick={() => updateSettings({ fontChoice: font })}
                  >
                    {font}
                  </ChoiceButton>
                ))}
              </div>
            </div>
          </div>
        </SectionCard>
      )}

      {tab === 'player' && (
        <SectionCard title="Player & Audio (MetroEQ)">
          <div className="space-y-5">
            <div>
              <Label>Equalizer Preset</Label>
              <div className="flex flex-wrap gap-2 mt-2">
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
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Playback Speed</span>
                <span className="font-mono tabular-nums">{settings.playbackSpeed.toFixed(2)}x</span>
              </div>
              <input
                type="range"
                min={0.5}
                max={2.0}
                step={0.05}
                value={settings.playbackSpeed}
                onChange={(e) => updateSettings({ playbackSpeed: parseFloat(e.target.value) })}
                className="w-full accent-[var(--m3-primary)]"
              />
            </div>

            <div>
              <div className="flex justify-between text-sm mb-1">
                <span>Crossfade Duration</span>
                <span className="font-mono tabular-nums">{settings.crossfadeSeconds}s</span>
              </div>
              <input
                type="range"
                min={0}
                max={12}
                step={1}
                value={settings.crossfadeSeconds}
                onChange={(e) => updateSettings({ crossfadeSeconds: parseInt(e.target.value, 10) })}
                className="w-full accent-[var(--m3-primary)]"
              />
            </div>

            <ToggleRow
              title="Audio Normalization (Dynamics Compressor)"
              subtitle="Balance loudness peaks across catalog tracks and local audio files"
              checked={settings.audioNormalization}
              onChange={(v) => updateSettings({ audioNormalization: v })}
            />
            <ToggleRow
              title="Skip Silence"
              subtitle="Automatically trim quiet gaps between tracks"
              checked={settings.skipSilence}
              onChange={(v) => updateSettings({ skipSilence: v })}
            />
          </div>
        </SectionCard>
      )}

      {tab === 'content' && (
        <SectionCard title="Content & Privacy">
          <div className="space-y-5">
            <div>
              <Label>Explicit Content Filter</Label>
              <div className="grid grid-cols-3 gap-2 mt-2">
                {(
                  [
                    ['allow', 'Allow All'],
                    ['sfwOnly', 'Clean Only'],
                    ['explicitOnly', 'Explicit Only'],
                  ] as Array<[ExplicitFilterMode, string]>
                ).map(([key, label]) => (
                  <ChoiceButton
                    key={key}
                    active={settings.explicitFilter === key}
                    onClick={() => updateSettings({ explicitFilter: key })}
                  >
                    {label}
                  </ChoiceButton>
                ))}
              </div>
            </div>

            <ToggleRow
              title="Hide AI-Generated Content"
              subtitle="Filter out tracks tagged as AI-generated remixes"
              checked={settings.hideAiContent}
              onChange={(v) => updateSettings({ hideAiContent: v })}
            />
            <ToggleRow
              title="Hide Podcasts"
              subtitle="Exclude podcasts and episodes from Library and Search"
              checked={settings.hidePodcasts}
              onChange={(v) => updateSettings({ hidePodcasts: v })}
            />
            <ToggleRow
              title="Pause Listen History"
              subtitle="Stop recording newly played tracks to History and Statistics"
              checked={settings.pauseListenHistory}
              onChange={(v) => updateSettings({ pauseListenHistory: v })}
            />

            {(blockedArtistIds.length > 0 || blockedSongIds.length > 0) && (
              <div className="pt-3 border-t border-[var(--m3-outline-variant)] space-y-2">
                <Label>Blocked Items</Label>
                {blockedArtistIds.map((id) => {
                  const artist = artists.find((a) => a.id === id);
                  return (
                    <div key={id} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm">
                      <span>Artist: {artist?.title ?? id}</span>
                      <button type="button" onClick={() => unblockArtist(id)} className="text-xs text-[var(--m3-primary)] font-semibold">
                        Unblock
                      </button>
                    </div>
                  );
                })}
                {blockedSongIds.map((id) => {
                  const song = allSongs.find((s) => s.id === id);
                  return (
                    <div key={id} className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm">
                      <span>Track: {song?.title ?? id}</span>
                      <button type="button" onClick={() => unblockSong(id)} className="text-xs text-[var(--m3-primary)] font-semibold">
                        Unblock
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </SectionCard>
      )}

      {tab === 'lyrics' && (
        <SectionCard title="Lyrics & Translation">
          <div className="space-y-5">
            <ToggleRow
              title="Show Romanization"
              subtitle="Display romanized phonetic lines beneath original lyrics when available"
              checked={settings.lyricsRomanization}
              onChange={(v) => updateSettings({ lyricsRomanization: v })}
            />
            <ToggleRow
              title="Show Lyrics Translation"
              subtitle="Display translated lyric lines in synced lyrics view"
              checked={settings.lyricsTranslation}
              onChange={(v) => updateSettings({ lyricsTranslation: v })}
            />
            <div>
              <Label>Preferred Translation Language</Label>
              <select
                value={settings.lyricsTargetLanguage}
                onChange={(e) => updateSettings({ lyricsTargetLanguage: e.target.value })}
                className="mt-2 w-full max-w-xs px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none"
              >
                {['English', 'Japanese', 'Spanish', 'French', 'German', 'Korean'].map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </SectionCard>
      )}

      {tab === 'storage' && (
        <SectionCard title="Storage & Offline Cache">
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 rounded-2xl bg-[var(--m3-surface-container-high)]">
              <div>
                <div className="text-sm font-semibold">Cached Tracks</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                  {cachedSongIds.length} track(s) stored in offline cache
                </div>
              </div>
              <button
                type="button"
                onClick={clearCachedSongs}
                disabled={cachedSongIds.length === 0}
                className="px-4 py-2 rounded-xl bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)] text-xs font-semibold disabled:opacity-40"
              >
                Clear Cache
              </button>
            </div>
          </div>
        </SectionCard>
      )}

      {tab === 'backup' && (
        <SectionCard title="Backup & Restore">
          <div className="space-y-4">
            <p className="text-sm text-[var(--m3-on-surface-variant)]">
              Export your playlists, liked songs, listening history, recognition log, and appearance settings into a portable JSON archive.
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={exportBackupJson}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
              >
                <Download className="w-4 h-4" /> Export Backup (.json)
              </button>
              <label className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-sm font-semibold cursor-pointer">
                <Upload className="w-4 h-4" /> Restore from JSON
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const reader = new FileReader();
                    reader.onload = () => restoreBackupJson(String(reader.result ?? ''));
                    reader.readAsText(file);
                    e.target.value = '';
                  }}
                />
              </label>
            </div>
          </div>
        </SectionCard>
      )}

      {tab === 'integrations' && (
        <SectionCard title="Integrations & Listen Together">
          <div className="space-y-5">
            <ToggleRow
              title="Enable Listen Together"
              subtitle="Allow creating and joining cross-tab synchronized listening rooms"
              checked={settings.listenTogetherEnabled}
              onChange={(v) => updateSettings({ listenTogetherEnabled: v })}
            />
            <div className="p-4 rounded-2xl bg-[var(--m3-surface-container-high)] space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <div className="text-sm font-semibold">Last.fm Scrobbling</div>
                  <div className="text-xs text-[var(--m3-on-surface-variant)]">
                    Browser integration preview (no external OAuth secret stored)
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={settings.lastFmConnected}
                  onChange={(e) => updateSettings({ lastFmConnected: e.target.checked })}
                  className="accent-[var(--m3-primary)] w-4 h-4"
                />
              </div>
              {settings.lastFmConnected && (
                <input
                  type="text"
                  value={settings.lastFmUsername}
                  onChange={(e) => updateSettings({ lastFmUsername: e.target.value })}
                  placeholder="Last.fm username..."
                  className="w-full px-3 py-2 rounded-xl bg-[var(--m3-surface-container)] text-sm outline-none"
                />
              )}
            </div>
            <ToggleRow
              title="ListenBrainz Scrobbling"
              subtitle="Log play telemetry locally for ListenBrainz export"
              checked={settings.listenBrainzConnected}
              onChange={(v) => updateSettings({ listenBrainzConnected: v })}
            />
            <ToggleRow
              title="Discord Rich Presence Status"
              subtitle="Requires desktop companion bridge when running in browser"
              checked={settings.discordRpcEnabled}
              onChange={(v) => updateSettings({ discordRpcEnabled: v })}
            />
            <button
              type="button"
              onClick={() => navigate({ name: 'listenTogether' })}
              className="px-4 py-2 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-xs font-semibold"
            >
              Open Listen Together Room Manager
            </button>
          </div>
        </SectionCard>
      )}

      {tab === 'about' && (
        <SectionCard title="About Metrolist">
          <div className="space-y-3 text-sm text-[var(--m3-on-surface-variant)]">
            <p className="text-[var(--m3-on-surface)] font-semibold">
              Metrolist — Material 3 Expressive Music Client (React Web Edition)
            </p>
            <p>
              Rewritten as a responsive React + TypeScript application preserving Metrolist’s Material 3 Expressive surface hierarchy, dynamic palette seeding, 5-band Web Audio MetroEQ, synced lyrics with romanization/translation, playlist import/export, music recognition, statistics &amp; Wrapped, and cross-tab Listen Together sync.
            </p>
            <p className="text-xs">
              Note: Native YouTube Music InnerTube playback and mDNS hardware casting are adapted to browser-safe Web Audio synthesis, local audio file playback, and BroadcastChannel session sync.
            </p>
          </div>
        </SectionCard>
      )}
    </div>
  );
};

const SectionCard: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-6 space-y-5">
    <h2 className="font-display text-lg font-bold">{title}</h2>
    {children}
  </div>
);

const Label: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">{children}</div>
);

const ChoiceButton: React.FC<{ active: boolean; onClick: () => void; children: React.ReactNode }> = ({
  active,
  onClick,
  children,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-colors ${
      active
        ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
        : 'bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)]'
    }`}
  >
    {children}
  </button>
);

const ToggleRow: React.FC<{
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (val: boolean) => void;
}> = ({ title, subtitle, checked, onChange }) => (
  <label className="flex items-center justify-between gap-4 p-3.5 rounded-2xl bg-[var(--m3-surface-container-high)] cursor-pointer">
    <div>
      <div className="text-sm font-medium">{title}</div>
      <div className="text-xs text-[var(--m3-on-surface-variant)]">{subtitle}</div>
    </div>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="accent-[var(--m3-primary)] w-4 h-4 shrink-0"
    />
  </label>
);
