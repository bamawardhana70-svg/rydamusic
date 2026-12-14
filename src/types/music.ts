export interface ArtistTiny {
  id: string | null;
  name: string;
}

export interface AlbumTiny {
  id: string;
  name: string;
}

export interface AudioProfile {
  bpm: number;
  rootMidi: number;
  scale: 'minor' | 'major' | 'dorian' | 'pentatonic';
  timbre: 'synth' | 'electricPiano' | 'pad' | 'acoustic';
}

export interface LyricsLine {
  timeMs: number;
  text: string;
  romanized?: string;
  translation?: string;
}

export interface SongItem {
  id: string;
  title: string;
  artists: ArtistTiny[];
  album?: AlbumTiny | null;
  duration: number; // seconds
  thumbnail: string;
  explicit?: boolean;
  isVideo?: boolean;
  isAiGenerated?: boolean;
  moods?: string[];
  year?: number;
  accentColor?: string;
  audioProfile?: AudioProfile;
  localObjectUrl?: string;
  lyrics?: LyricsLine[];
}

export interface AlbumItem {
  id: string;
  title: string;
  artists: ArtistTiny[];
  year: number;
  thumbnail: string;
  explicit?: boolean;
  description?: string;
  accentColor?: string;
  songIds: string[];
  otherVersionIds?: string[];
}

export interface ArtistItem {
  id: string;
  title: string;
  thumbnail: string;
  banner?: string;
  subscribers: string;
  monthlyListeners: string;
  bio: string;
  accentColor?: string;
  topSongIds: string[];
  albumIds: string[];
  playlistIds: string[];
  similarArtistIds: string[];
}

export interface PlaylistItem {
  id: string;
  title: string;
  author: string;
  description?: string;
  thumbnail: string;
  customCover?: string;
  songIds: string[];
  isLocal?: boolean;
  isEditable?: boolean;
  isBuiltIn?: boolean;
  createdAt?: number;
}

export interface EpisodeItem {
  id: string;
  title: string;
  podcastId: string;
  podcastTitle: string;
  author: string;
  duration: number;
  publishedAt: string;
  description: string;
  thumbnail: string;
}

export interface PodcastItem {
  id: string;
  title: string;
  author: string;
  description: string;
  thumbnail: string;
  episodeIds: string[];
}

export interface HomeShelf {
  id: string;
  title: string;
  subtitle?: string;
  kind: 'quickPicks' | 'albums' | 'playlists' | 'artists' | 'songs' | 'videos';
  itemIds: string[];
  moods?: string[];
}

export interface HistoryEntry {
  id: string;
  songId: string;
  title: string;
  artists: ArtistTiny[];
  album?: AlbumTiny | null;
  thumbnail: string;
  duration: number;
  playedAt: number; // epoch ms
  playDurationMs: number;
}

export interface RecognitionHistoryEntry {
  id: string;
  songId: string;
  title: string;
  artist: string;
  album?: string;
  thumbnail: string;
  recognizedAt: number;
  confidence: number;
}

export type RepeatMode = 'off' | 'all' | 'one';
export type ThemeMode = 'system' | 'light' | 'dark';
export type PlayerBackgroundStyle = 'gradient' | 'animatedGradient' | 'blurredArtwork' | 'liquid' | 'solid';
export type SliderStyle = 'standard' | 'wavy' | 'squiggly';
export type ExplicitFilterMode = 'allow' | 'sfwOnly' | 'explicitOnly';
export type FontChoice = 'Plus Jakarta Sans' | 'DM Sans' | 'Outfit' | 'Manrope';
export type LibraryFilter = 'all' | 'tracks' | 'playlists' | 'albums' | 'artists' | 'podcasts';
export type LibrarySort = 'dateAdded' | 'name' | 'playCount' | 'manual';
export type StatsPeriod = 'week' | 'month' | 'year' | 'all';

export interface EqProfile {
  id: string;
  name: string;
  bands: [number, number, number, number, number]; // dB (-12 to +12) for 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz
}

export interface SidebarNavItem {
  id: 'home' | 'library' | 'history' | 'statistics' | 'listenTogether';
  label: string;
  visible: boolean;
}

export interface AppSettings {
  themeMode: ThemeMode;
  pureBlack: boolean;
  dynamicTheme: boolean;
  seedColor: string;
  playerBackgroundStyle: PlayerBackgroundStyle;
  sliderStyle: SliderStyle;
  fontChoice: FontChoice;
  playbackSpeed: number;
  playbackPitch: number;
  audioNormalization: boolean;
  skipSilence: boolean;
  crossfadeSeconds: number;
  eqProfileId: string;
  customEqBands: [number, number, number, number, number];
  explicitFilter: ExplicitFilterMode;
  hideAiContent: boolean;
  hidePodcasts: boolean;
  pauseListenHistory: boolean;
  lyricsProviderOrder: string[];
  lyricsRomanization: boolean;
  lyricsTranslation: boolean;
  lyricsTargetLanguage: string;
  contentLanguage: string;
  contentCountry: string;
  listenTogetherEnabled: boolean;
  discordRpcEnabled: boolean;
  lastFmConnected: boolean;
  lastFmUsername: string;
  listenBrainzConnected: boolean;
  listenBrainzUsername: string;
  swipeToQueue: boolean;
  cropAlbumArt: boolean;
  sidebarNavItems: SidebarNavItem[];
  libraryGridView: boolean;
}

export type ScreenRoute =
  | { name: 'home' }
  | { name: 'search'; initialQuery?: string }
  | { name: 'library'; filter?: LibraryFilter }
  | { name: 'album'; id: string }
  | { name: 'playlist'; id: string }
  | { name: 'artist'; id: string }
  | { name: 'podcast'; id: string }
  | { name: 'history' }
  | { name: 'statistics' }
  | { name: 'wrapped' }
  | { name: 'recognition' }
  | { name: 'recognitionHistory' }
  | { name: 'listenTogether'; roomCode?: string }
  | { name: 'homeSection'; shelfId: string }
  | { name: 'settings'; page?: string };
