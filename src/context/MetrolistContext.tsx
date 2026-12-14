import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlbumItem,
  AppSettings,
  ArtistItem,
  EpisodeItem,
  HistoryEntry,
  PlaylistItem,
  PodcastItem,
  RecognitionHistoryEntry,
  RepeatMode,
  ScreenRoute,
  SidebarNavItem,
  SongItem,
} from '../types/music';
import {
  DEFAULT_SPEED_DIAL_IDS,
  EQ_PROFILES,
  INITIAL_ALBUMS,
  INITIAL_ARTISTS,
  INITIAL_EPISODES,
  INITIAL_PLAYLISTS,
  INITIAL_PODCASTS,
  INITIAL_SONGS,
} from '../data/catalog';
import { audioEngine } from '../audio/AudioEngine';
import { applyDynamicThemeSeed, buildCustomArtworkSvg } from '../utils/formatters';

const STORAGE_KEY = 'metrolist_web_state_v1';

export interface ToastMessage {
  id: number;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
}

export interface ListenTogetherParticipant {
  id: string;
  name: string;
  isHost: boolean;
  joinedAt: number;
}

export interface ListenTogetherPendingGuest {
  id: string;
  name: string;
  requestedAt: number;
}

export interface ListenTogetherLogItem {
  id: string;
  text: string;
  timestamp: number;
}

export interface ListenTogetherState {
  roomCode: string | null;
  role: 'none' | 'host' | 'guest';
  displayName: string;
  status: 'idle' | 'waitingApproval' | 'connected';
  participants: ListenTogetherParticipant[];
  pendingGuests: ListenTogetherPendingGuest[];
  logs: ListenTogetherLogItem[];
  autoApproveGuests: boolean;
  syncVolume: boolean;
}

export interface SleepTimerState {
  active: boolean;
  endTimeMs: number | null;
  stopAfterCurrentSong: boolean;
  fadeOut: boolean;
}

const DEFAULT_SIDEBAR_NAV: SidebarNavItem[] = [
  { id: 'home', label: 'Home', visible: true },
  { id: 'library', label: 'Library', visible: true },
  { id: 'history', label: 'History', visible: true },
  { id: 'statistics', label: 'Statistics', visible: true },
  { id: 'listenTogether', label: 'Listen Together', visible: true },
];

export const DEFAULT_SETTINGS: AppSettings = {
  themeMode: 'dark',
  pureBlack: false,
  dynamicTheme: true,
  seedColor: '#5b7cfa',
  playerBackgroundStyle: 'gradient',
  sliderStyle: 'wavy',
  fontChoice: 'Plus Jakarta Sans',
  playbackSpeed: 1.0,
  playbackPitch: 1.0,
  audioNormalization: true,
  skipSilence: false,
  crossfadeSeconds: 0,
  eqProfileId: 'flat',
  customEqBands: [0, 0, 0, 0, 0],
  explicitFilter: 'allow',
  hideAiContent: false,
  hidePodcasts: false,
  pauseListenHistory: false,
  lyricsProviderOrder: ['LRCLIB', 'KuGou', 'YouTube Captions', 'Musixmatch'],
  lyricsRomanization: true,
  lyricsTranslation: false,
  lyricsTargetLanguage: 'English',
  contentLanguage: 'English',
  contentCountry: 'Global',
  listenTogetherEnabled: true,
  discordRpcEnabled: false,
  lastFmConnected: false,
  lastFmUsername: '',
  listenBrainzConnected: false,
  listenBrainzUsername: '',
  swipeToQueue: true,
  cropAlbumArt: true,
  sidebarNavItems: DEFAULT_SIDEBAR_NAV,
  libraryGridView: true,
};

function createSeedHistory(): HistoryEntry[] {
  const now = Date.now();
  const hour = 3_600_000;
  const day = 86_400_000;
  const entries: Array<{ songId: string; offsetMs: number; playMs: number }> = [
    { songId: 'song-midnight-echoes', offsetMs: 1.2 * hour, playMs: 214_000 },
    { songId: 'song-solar-drift', offsetMs: 3.5 * hour, playMs: 228_000 },
    { songId: 'song-nordic-horizon', offsetMs: 5.1 * hour, playMs: 268_000 },
    { songId: 'song-sodium-glow', offsetMs: day + 2 * hour, playMs: 236_000 },
    { songId: 'song-velvet-static', offsetMs: day + 4 * hour, playMs: 245_000 },
    { songId: 'song-analog-rain', offsetMs: 2 * day + 3 * hour, playMs: 198_000 },
    { songId: 'song-glass-cathedral', offsetMs: 3 * day + 6 * hour, playMs: 242_000 },
    { songId: 'song-emerald-groove', offsetMs: 4 * day + 2 * hour, playMs: 189_000 },
    { songId: 'song-cobalt-terrace', offsetMs: 5 * day + 5 * hour, playMs: 205_000 },
    { songId: 'song-midnight-echoes', offsetMs: 6 * day + 8 * hour, playMs: 214_000 },
    { songId: 'song-glacial-tide', offsetMs: 9 * day + 1 * hour, playMs: 252_000 },
    { songId: 'song-expressway-04', offsetMs: 12 * day + 4 * hour, playMs: 211_000 },
  ];

  return entries
    .map((item, idx) => {
      const song = INITIAL_SONGS.find((s) => s.id === item.songId);
      if (!song) return null;
      return {
        id: `seed-hist-${idx}`,
        songId: song.id,
        title: song.title,
        artists: song.artists,
        album: song.album,
        thumbnail: song.thumbnail,
        duration: song.duration,
        playedAt: now - item.offsetMs,
        playDurationMs: item.playMs,
      } satisfies HistoryEntry;
    })
    .filter(Boolean) as HistoryEntry[];
}

function createSeedRecognitionHistory(): RecognitionHistoryEntry[] {
  const now = Date.now();
  return [
    {
      id: 'rec-seed-1',
      songId: 'song-sodium-glow',
      title: 'Sodium Glow',
      artist: 'Kaito Vance, Mira Lindqvist',
      album: 'Midnight Echoes',
      thumbnail: INITIAL_SONGS[2].thumbnail,
      recognizedAt: now - 86_400_000 * 2,
      confidence: 98,
    },
    {
      id: 'rec-seed-2',
      songId: 'song-velvet-static',
      title: 'Velvet Static',
      artist: 'Nolan Grey',
      album: 'Obsidian Grooves',
      thumbnail: INITIAL_SONGS[5].thumbnail,
      recognizedAt: now - 86_400_000 * 5,
      confidence: 95,
    },
  ];
}

interface PersistedState {
  settings: AppSettings;
  likedSongIds: string[];
  likedAlbumIds: string[];
  subscribedArtistIds: string[];
  savedPlaylistIds: string[];
  userPlaylists: PlaylistItem[];
  speedDialIds: string[];
  hiddenHomeItemIds: string[];
  hiddenLibraryItemIds: string[];
  blockedArtistIds: string[];
  blockedSongIds: string[];
  cachedSongIds: string[];
  history: HistoryEntry[];
  searchHistory: string[];
  recentSearchSongIds: string[];
  recognitionHistory: RecognitionHistoryEntry[];
  lyricsOffsets: Record<string, number>;
  accountSignedIn: boolean;
  accountName: string;
}

function loadPersistedState(): PersistedState {
  const defaults: PersistedState = {
    settings: DEFAULT_SETTINGS,
    likedSongIds: ['song-midnight-echoes', 'song-solar-drift', 'song-nordic-horizon', 'song-velvet-static'],
    likedAlbumIds: ['album-midnight', 'album-solar'],
    subscribedArtistIds: ['artist-kaito', 'artist-mira'],
    savedPlaylistIds: ['pl-night-drive', 'pl-deep-focus', 'pl-late-session'],
    userPlaylists: INITIAL_PLAYLISTS.filter((p) => p.isEditable),
    speedDialIds: DEFAULT_SPEED_DIAL_IDS,
    hiddenHomeItemIds: [],
    hiddenLibraryItemIds: [],
    blockedArtistIds: [],
    blockedSongIds: [],
    cachedSongIds: ['song-midnight-echoes', 'song-analog-rain', 'song-nordic-horizon'],
    history: createSeedHistory(),
    searchHistory: ['Kaito Vance', 'Nordic Horizon', 'Velvet Static', 'Midnight Echoes'],
    recentSearchSongIds: ['song-midnight-echoes', 'song-solar-drift'],
    recognitionHistory: createSeedRecognitionHistory(),
    lyricsOffsets: {},
    accountSignedIn: true,
    accountName: 'Studio Listener',
  };

  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<PersistedState>;
    return {
      ...defaults,
      ...parsed,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        sidebarNavItems:
          parsed.settings?.sidebarNavItems && parsed.settings.sidebarNavItems.length > 0
            ? parsed.settings.sidebarNavItems
            : DEFAULT_SIDEBAR_NAV,
      },
    };
  } catch {
    return defaults;
  }
}

export interface MetrolistContextValue {
  // Catalog & derived entities
  allSongs: SongItem[];
  visibleSongs: SongItem[];
  albums: AlbumItem[];
  artists: ArtistItem[];
  playlists: PlaylistItem[];
  podcasts: PodcastItem[];
  episodes: EpisodeItem[];

  // Navigation
  route: ScreenRoute;
  canGoBack: boolean;
  canGoForward: boolean;
  navigate: (route: ScreenRoute) => void;
  goBack: () => void;
  goForward: () => void;
  refreshTrigger: number;
  triggerRefresh: () => void;

  // Player & Queue
  queue: SongItem[];
  queueIndex: number;
  currentSong: SongItem | null;
  relatedSongs: SongItem[];
  isPlaying: boolean;
  positionSec: number;
  durationSec: number;
  shuffle: boolean;
  repeatMode: RepeatMode;
  volume: number;
  muted: boolean;
  queueLocked: boolean;
  isPlayerExpanded: boolean;
  isQueueOpen: boolean;
  isLyricsOpen: boolean;
  isDeviceConnectOpen: boolean;
  connectedDeviceName: string | null;
  sleepTimer: SleepTimerState;
  setPlayerExpanded: (open: boolean) => void;
  setQueueOpen: (open: boolean) => void;
  setLyricsOpen: (open: boolean) => void;
  setDeviceConnectOpen: (open: boolean) => void;
  setConnectedDeviceName: (name: string | null) => void;
  playSong: (song: SongItem, queueList?: SongItem[]) => void;
  playSongById: (songId: string, queueList?: SongItem[]) => void;
  playQueue: (songs: SongItem[], startIndex?: number) => void;
  shufflePlay: (songs: SongItem[]) => void;
  startRadio: (seedSong: SongItem) => void;
  togglePlay: () => void;
  skipNext: () => void;
  skipPrev: () => void;
  seekTo: (seconds: number) => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  setVolume: (vol: number) => void;
  toggleMute: () => void;
  addToQueue: (songs: SongItem[], playNext?: boolean) => void;
  removeFromQueue: (index: number) => void;
  moveQueueItem: (fromIndex: number, toIndex: number) => void;
  clearQueueAfterCurrent: () => void;
  toggleQueueLock: () => void;
  startSleepTimer: (minutes: number, fadeOut: boolean) => void;
  setStopAfterCurrentSong: (fadeOut: boolean) => void;
  cancelSleepTimer: () => void;

  // Library & Collections
  likedSongIds: string[];
  likedAlbumIds: string[];
  subscribedArtistIds: string[];
  savedPlaylistIds: string[];
  speedDialIds: string[];
  cachedSongIds: string[];
  hiddenHomeItemIds: string[];
  hiddenLibraryItemIds: string[];
  blockedArtistIds: string[];
  blockedSongIds: string[];
  toggleLikeSong: (songId: string) => void;
  toggleLikeAlbum: (albumId: string) => void;
  toggleSubscribeArtist: (artistId: string) => void;
  toggleSavePlaylist: (playlistId: string) => void;
  togglePinSpeedDial: (itemId: string) => void;
  toggleCacheSong: (songId: string) => void;
  cacheSongs: (songIds: string[]) => void;
  hideHomeItem: (id: string) => void;
  hideLibraryItem: (id: string) => void;
  blockArtist: (artistId: string) => void;
  unblockArtist: (artistId: string) => void;
  blockSong: (songId: string) => void;
  unblockSong: (songId: string) => void;

  // Playlist CRUD & Import/Export
  createPlaylist: (title: string, description?: string, initialSongIds?: string[]) => PlaylistItem;
  renamePlaylist: (playlistId: string, newTitle: string, newDescription?: string) => void;
  updatePlaylistCover: (playlistId: string, coverDataUrl: string) => void;
  deletePlaylist: (playlistId: string) => void;
  addSongsToPlaylist: (playlistId: string, songIds: string[]) => void;
  removeSongFromPlaylist: (playlistId: string, songId: string) => void;
  reorderPlaylistSong: (playlistId: string, fromIndex: number, toIndex: number) => void;
  importPlaylist: (rawText: string, customTitle?: string) => PlaylistItem | null;
  exportPlaylist: (playlistId: string, format: 'json' | 'm3u' | 'csv') => void;
  uploadLocalAudioFiles: (files: FileList | File[]) => Promise<void>;

  // History, Search & Recognition
  history: HistoryEntry[];
  removeHistoryEntries: (ids: string[]) => void;
  clearHistory: () => void;
  searchHistory: string[];
  addSearchHistory: (query: string) => void;
  removeSearchHistory: (query: string) => void;
  clearSearchHistory: () => void;
  recentSearchSongs: SongItem[];
  recognitionHistory: RecognitionHistoryEntry[];
  addRecognitionResult: (song: SongItem, confidence: number) => void;
  removeRecognitionEntry: (id: string) => void;
  clearRecognitionHistory: () => void;

  // Lyrics offsets & Settings
  lyricsOffsets: Record<string, number>;
  adjustLyricsOffset: (songId: string, deltaMs: number) => void;
  resetLyricsOffset: (songId: string) => void;
  settings: AppSettings;
  updateSettings: (patch: Partial<AppSettings>) => void;
  updateSidebarOrder: (items: SidebarNavItem[]) => void;
  resetSettings: () => void;
  accountSignedIn: boolean;
  accountName: string;
  toggleAccountSignIn: (name?: string) => void;
  exportBackupJson: () => void;
  restoreBackupJson: (jsonText: string) => boolean;
  clearCachedSongs: () => void;

  // Listen Together
  listenTogether: ListenTogetherState;
  createListenRoom: (displayName: string) => void;
  joinListenRoom: (code: string, displayName: string) => void;
  leaveListenRoom: () => void;
  approveGuest: (guestId: string) => void;
  rejectGuest: (guestId: string) => void;
  toggleAutoApproveGuests: () => void;
  toggleListenSyncVolume: () => void;

  // UI Modals & Toasts
  toast: ToastMessage | null;
  showToast: (message: string, actionLabel?: string, onAction?: () => void) => void;
  dismissToast: () => void;
  addToPlaylistTargetIds: string[] | null;
  openAddToPlaylistModal: (songIds: string[]) => void;
  closeAddToPlaylistModal: () => void;
  createPlaylistModalOpen: boolean;
  setCreatePlaylistModalOpen: (open: boolean) => void;
  songDetailsTarget: SongItem | null;
  setSongDetailsTarget: (song: SongItem | null) => void;
}

const MetrolistContext = createContext<MetrolistContextValue | null>(null);

export const MetrolistProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialPersisted = useMemo(() => loadPersistedState(), []);

  const [settings, setSettings] = useState<AppSettings>(initialPersisted.settings);
  const [likedSongIds, setLikedSongIds] = useState<string[]>(initialPersisted.likedSongIds);
  const [likedAlbumIds, setLikedAlbumIds] = useState<string[]>(initialPersisted.likedAlbumIds);
  const [subscribedArtistIds, setSubscribedArtistIds] = useState<string[]>(initialPersisted.subscribedArtistIds);
  const [savedPlaylistIds, setSavedPlaylistIds] = useState<string[]>(initialPersisted.savedPlaylistIds);
  const [userPlaylists, setUserPlaylists] = useState<PlaylistItem[]>(initialPersisted.userPlaylists);
  const [uploadedSongs, setUploadedSongs] = useState<SongItem[]>([]);
  const [speedDialIds, setSpeedDialIds] = useState<string[]>(initialPersisted.speedDialIds);
  const [hiddenHomeItemIds, setHiddenHomeItemIds] = useState<string[]>(initialPersisted.hiddenHomeItemIds);
  const [hiddenLibraryItemIds, setHiddenLibraryItemIds] = useState<string[]>(initialPersisted.hiddenLibraryItemIds);
  const [blockedArtistIds, setBlockedArtistIds] = useState<string[]>(initialPersisted.blockedArtistIds);
  const [blockedSongIds, setBlockedSongIds] = useState<string[]>(initialPersisted.blockedSongIds);
  const [cachedSongIds, setCachedSongIds] = useState<string[]>(initialPersisted.cachedSongIds);
  const [history, setHistory] = useState<HistoryEntry[]>(initialPersisted.history);
  const [searchHistory, setSearchHistory] = useState<string[]>(initialPersisted.searchHistory);
  const [recentSearchSongIds, setRecentSearchSongIds] = useState<string[]>(initialPersisted.recentSearchSongIds);
  const [recognitionHistory, setRecognitionHistory] = useState<RecognitionHistoryEntry[]>(
    initialPersisted.recognitionHistory,
  );
  const [lyricsOffsets, setLyricsOffsets] = useState<Record<string, number>>(initialPersisted.lyricsOffsets);
  const [accountSignedIn, setAccountSignedIn] = useState<boolean>(initialPersisted.accountSignedIn);
  const [accountName, setAccountName] = useState<string>(initialPersisted.accountName);

  // Navigation stack
  const [navStack, setNavStack] = useState<ScreenRoute[]>([{ name: 'home' }]);
  const [navIndex, setNavIndex] = useState<number>(0);
  const route = navStack[navIndex] ?? { name: 'home' };
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Playback state
  const [queue, setQueue] = useState<SongItem[]>([INITIAL_SONGS[0], INITIAL_SONGS[1], INITIAL_SONGS[2], INITIAL_SONGS[3]]);
  const [queueIndex, setQueueIndex] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [positionSec, setPositionSec] = useState<number>(0);
  const [durationSec, setDurationSec] = useState<number>(INITIAL_SONGS[0].duration);
  const [shuffle, setShuffle] = useState<boolean>(false);
  const [repeatMode, setRepeatMode] = useState<RepeatMode>('off');
  const [volume, setVolumeState] = useState<number>(0.8);
  const [muted, setMutedState] = useState<boolean>(false);
  const [queueLocked, setQueueLocked] = useState<boolean>(false);

  // Panels & modals
  const [isPlayerExpanded, setPlayerExpanded] = useState<boolean>(false);
  const [isQueueOpen, setQueueOpen] = useState<boolean>(false);
  const [isLyricsOpen, setLyricsOpen] = useState<boolean>(false);
  const [isDeviceConnectOpen, setDeviceConnectOpen] = useState<boolean>(false);
  const [connectedDeviceName, setConnectedDeviceName] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const [addToPlaylistTargetIds, setAddToPlaylistTargetIds] = useState<string[] | null>(null);
  const [createPlaylistModalOpen, setCreatePlaylistModalOpen] = useState<boolean>(false);
  const [songDetailsTarget, setSongDetailsTarget] = useState<SongItem | null>(null);

  const [sleepTimer, setSleepTimer] = useState<SleepTimerState>({
    active: false,
    endTimeMs: null,
    stopAfterCurrentSong: false,
    fadeOut: true,
  });

  // Listen Together state
  const clientIdRef = useRef<string>(`peer-${Math.random().toString(36).slice(2, 8)}`);
  const channelRef = useRef<BroadcastChannel | null>(null);
  const [listenTogether, setListenTogether] = useState<ListenTogetherState>({
    roomCode: null,
    role: 'none',
    displayName: accountName,
    status: 'idle',
    participants: [],
    pendingGuests: [],
    logs: [],
    autoApproveGuests: false,
    syncVolume: false,
  });

  // Derived collections
  const allSongs = useMemo(() => [...uploadedSongs, ...INITIAL_SONGS], [uploadedSongs]);

  const visibleSongs = useMemo(() => {
    return allSongs.filter((song) => {
      if (blockedSongIds.includes(song.id)) return false;
      if (song.artists.some((a) => a.id && blockedArtistIds.includes(a.id))) return false;
      if (settings.hideAiContent && song.isAiGenerated) return false;
      if (settings.explicitFilter === 'sfwOnly' && song.explicit) return false;
      if (settings.explicitFilter === 'explicitOnly' && !song.explicit) return false;
      return true;
    });
  }, [allSongs, blockedSongIds, blockedArtistIds, settings.hideAiContent, settings.explicitFilter]);

  const playlists = useMemo(() => {
    const curated = INITIAL_PLAYLISTS.filter((p) => !p.isEditable);
    const merged = [...userPlaylists, ...curated];
    const map = new Map<string, PlaylistItem>();
    merged.forEach((pl) => {
      if (!map.has(pl.id)) map.set(pl.id, pl);
    });
    return Array.from(map.values());
  }, [userPlaylists]);

  const currentSong = queue[queueIndex] ?? null;

  const relatedSongs = useMemo(() => {
    if (!currentSong) return visibleSongs.slice(0, 6);
    const inQueueIds = new Set(queue.map((s) => s.id));
    return visibleSongs
      .filter((s) => !inQueueIds.has(s.id))
      .sort((a, b) => {
        const aSharedMood = a.moods?.some((m) => currentSong.moods?.includes(m)) ? 1 : 0;
        const bSharedMood = b.moods?.some((m) => currentSong.moods?.includes(m)) ? 1 : 0;
        return bSharedMood - aSharedMood;
      })
      .slice(0, 8);
  }, [currentSong, visibleSongs, queue]);

  // Persist state to localStorage
  useEffect(() => {
    try {
      const payload: PersistedState = {
        settings,
        likedSongIds,
        likedAlbumIds,
        subscribedArtistIds,
        savedPlaylistIds,
        userPlaylists,
        speedDialIds,
        hiddenHomeItemIds,
        hiddenLibraryItemIds,
        blockedArtistIds,
        blockedSongIds,
        cachedSongIds,
        history: history.slice(0, 400),
        searchHistory: searchHistory.slice(0, 30),
        recentSearchSongIds: recentSearchSongIds.slice(0, 20),
        recognitionHistory: recognitionHistory.slice(0, 50),
        lyricsOffsets,
        accountSignedIn,
        accountName,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota errors
    }
  }, [
    settings,
    likedSongIds,
    likedAlbumIds,
    subscribedArtistIds,
    savedPlaylistIds,
    userPlaylists,
    speedDialIds,
    hiddenHomeItemIds,
    hiddenLibraryItemIds,
    blockedArtistIds,
    blockedSongIds,
    cachedSongIds,
    history,
    searchHistory,
    recentSearchSongIds,
    recognitionHistory,
    lyricsOffsets,
    accountSignedIn,
    accountName,
  ]);

  // Apply dynamic Material 3 Expressive theme & typography
  useEffect(() => {
    const prefersDark =
      typeof window !== 'undefined' && window.matchMedia?.('(prefers-color-scheme: dark)').matches;
    const isDark = settings.themeMode === 'dark' || (settings.themeMode === 'system' && prefersDark);

    const html = document.documentElement;
    html.classList.toggle('dark', isDark);
    html.classList.toggle('pure-black', isDark && settings.pureBlack);

    const effectiveSeed =
      settings.dynamicTheme && currentSong?.accentColor ? currentSong.accentColor : settings.seedColor;
    applyDynamicThemeSeed(effectiveSeed, isDark, settings.pureBlack);

    html.style.setProperty('--font-display', `"${settings.fontChoice}", system-ui, sans-serif`);
    html.style.setProperty('--font-body', `"${settings.fontChoice}", system-ui, sans-serif`);
  }, [settings.themeMode, settings.pureBlack, settings.dynamicTheme, settings.seedColor, settings.fontChoice, currentSong]);

  // Sync audio engine settings
  useEffect(() => {
    audioEngine.setPlaybackRate(settings.playbackSpeed);
    audioEngine.setNormalization(settings.audioNormalization);
    const activeProfile = EQ_PROFILES.find((p) => p.id === settings.eqProfileId);
    const bands = settings.eqProfileId === 'custom' ? settings.customEqBands : activeProfile?.bands ?? [0, 0, 0, 0, 0];
    audioEngine.setEqBands(bands);
  }, [settings.playbackSpeed, settings.audioNormalization, settings.eqProfileId, settings.customEqBands]);

  const showToast = useCallback((message: string, actionLabel?: string, onAction?: () => void) => {
    const id = Date.now();
    setToast({ id, message, actionLabel, onAction });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const dismissToast = useCallback(() => setToast(null), []);

  // Record listening history helper
  const recordHistory = useCallback(
    (song: SongItem) => {
      if (settings.pauseListenHistory) return;
      const entry: HistoryEntry = {
        id: `hist-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        songId: song.id,
        title: song.title,
        artists: song.artists,
        album: song.album,
        thumbnail: song.thumbnail,
        duration: song.duration,
        playedAt: Date.now(),
        playDurationMs: song.duration * 1000,
      };
      setHistory((prev) => [entry, ...prev]);
    },
    [settings.pauseListenHistory],
  );

  // Broadcast playback sync for Listen Together host
  const broadcastSync = useCallback(
    (action: string, payload?: Record<string, unknown>) => {
      if (!channelRef.current || !listenTogether.roomCode) return;
      channelRef.current.postMessage({
        roomCode: listenTogether.roomCode,
        senderId: clientIdRef.current,
        action,
        payload,
      });
    },
    [listenTogether.roomCode],
  );

  const loadAndPlayAt = useCallback(
    (list: SongItem[], index: number, autoPlay: boolean, fromSync = false) => {
      const target = list[index];
      if (!target) return;
      setQueue(list);
      setQueueIndex(index);
      setPositionSec(0);
      setDurationSec(target.duration);
      setIsPlaying(autoPlay);
      audioEngine.loadTrack(target, autoPlay, 0);
      if (autoPlay) {
        recordHistory(target);
      }
      if (!fromSync && listenTogether.role === 'host' && listenTogether.roomCode) {
        broadcastSync('HOST_PLAY_STATE', {
          songId: target.id,
          isPlaying: autoPlay,
          positionSec: 0,
        });
      }
    },
    [recordHistory, listenTogether.role, listenTogether.roomCode, broadcastSync],
  );

  // Refs for callbacks inside audioEngine ticker
  const queueRef = useRef(queue);
  const queueIndexRef = useRef(queueIndex);
  const shuffleRef = useRef(shuffle);
  const repeatRef = useRef(repeatMode);
  const sleepTimerRef = useRef(sleepTimer);

  useEffect(() => {
    queueRef.current = queue;
    queueIndexRef.current = queueIndex;
    shuffleRef.current = shuffle;
    repeatRef.current = repeatMode;
    sleepTimerRef.current = sleepTimer;
  }, [queue, queueIndex, shuffle, repeatMode, sleepTimer]);

  const handleTrackEnded = useCallback(() => {
    if (sleepTimerRef.current.active && sleepTimerRef.current.stopAfterCurrentSong) {
      setIsPlaying(false);
      setSleepTimer({ active: false, endTimeMs: null, stopAfterCurrentSong: false, fadeOut: true });
      audioEngine.setFadeMultiplier(1);
      showToast('Sleep timer stopped playback');
      return;
    }

    const q = queueRef.current;
    const idx = queueIndexRef.current;
    if (q.length === 0) return;

    if (repeatRef.current === 'one') {
      loadAndPlayAt(q, idx, true);
      return;
    }

    if (shuffleRef.current && q.length > 1) {
      let nextIdx = Math.floor(Math.random() * q.length);
      if (nextIdx === idx) nextIdx = (idx + 1) % q.length;
      loadAndPlayAt(q, nextIdx, true);
      return;
    }

    if (idx + 1 < q.length) {
      loadAndPlayAt(q, idx + 1, true);
    } else if (repeatRef.current === 'all') {
      loadAndPlayAt(q, 0, true);
    } else {
      setIsPlaying(false);
    }
  }, [loadAndPlayAt, showToast]);

  useEffect(() => {
    audioEngine.setCallbacks(
      (pos, dur) => {
        setPositionSec(pos);
        setDurationSec(dur);
      },
      handleTrackEnded,
    );
  }, [handleTrackEnded]);

  // Initialize first track silently on mount
  const initializedRef = useRef(false);
  useEffect(() => {
    if (!initializedRef.current && queue[0]) {
      initializedRef.current = true;
      audioEngine.loadTrack(queue[0], false, 0);
    }
  }, [queue]);

  // Sleep timer interval check & fade-out
  useEffect(() => {
    if (!sleepTimer.active || !sleepTimer.endTimeMs) {
      audioEngine.setFadeMultiplier(1);
      return;
    }
    const timer = window.setInterval(() => {
      const remaining = (sleepTimer.endTimeMs ?? 0) - Date.now();
      if (remaining <= 0) {
        audioEngine.pause();
        audioEngine.setFadeMultiplier(1);
        setIsPlaying(false);
        setSleepTimer({ active: false, endTimeMs: null, stopAfterCurrentSong: false, fadeOut: true });
        showToast('Sleep timer ended');
      } else if (sleepTimer.fadeOut && remaining < 10_000) {
        audioEngine.setFadeMultiplier(Math.max(0.05, remaining / 10_000));
      } else {
        audioEngine.setFadeMultiplier(1);
      }
    }, 500);
    return () => clearInterval(timer);
  }, [sleepTimer, showToast]);

  // Playback actions
  const playSong = useCallback(
    (song: SongItem, queueList?: SongItem[]) => {
      const list = queueList && queueList.length > 0 ? queueList : [song, ...visibleSongs.filter((s) => s.id !== song.id).slice(0, 7)];
      const idx = Math.max(
        0,
        list.findIndex((s) => s.id === song.id),
      );
      loadAndPlayAt(list, idx, true);
      setRecentSearchSongIds((prev) => [song.id, ...prev.filter((id) => id !== song.id)].slice(0, 15));
    },
    [visibleSongs, loadAndPlayAt],
  );

  const playSongById = useCallback(
    (songId: string, queueList?: SongItem[]) => {
      const song = allSongs.find((s) => s.id === songId);
      if (song) playSong(song, queueList);
    },
    [allSongs, playSong],
  );

  const playQueue = useCallback(
    (songs: SongItem[], startIndex = 0) => {
      if (songs.length === 0) return;
      loadAndPlayAt(songs, Math.max(0, Math.min(songs.length - 1, startIndex)), true);
    },
    [loadAndPlayAt],
  );

  const shufflePlay = useCallback(
    (songs: SongItem[]) => {
      if (songs.length === 0) return;
      const copy = [...songs];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      setShuffle(true);
      loadAndPlayAt(copy, 0, true);
    },
    [loadAndPlayAt],
  );

  const startRadio = useCallback(
    (seedSong: SongItem) => {
      const rest = visibleSongs
        .filter((s) => s.id !== seedSong.id)
        .sort((a, b) => {
          const aMatch = a.moods?.some((m) => seedSong.moods?.includes(m)) ? 1 : 0;
          const bMatch = b.moods?.some((m) => seedSong.moods?.includes(m)) ? 1 : 0;
          return bMatch - aMatch;
        });
      loadAndPlayAt([seedSong, ...rest], 0, true);
      showToast(`Started radio from "${seedSong.title}"`);
    },
    [visibleSongs, loadAndPlayAt, showToast],
  );

  const togglePlay = useCallback(() => {
    if (!currentSong) return;
    if (isPlaying) {
      audioEngine.pause();
      setIsPlaying(false);
      if (listenTogether.role === 'host') {
        broadcastSync('HOST_PLAY_STATE', { songId: currentSong.id, isPlaying: false, positionSec });
      }
    } else {
      audioEngine.play();
      setIsPlaying(true);
      if (listenTogether.role === 'host') {
        broadcastSync('HOST_PLAY_STATE', { songId: currentSong.id, isPlaying: true, positionSec });
      }
    }
  }, [currentSong, isPlaying, listenTogether.role, broadcastSync, positionSec]);

  const skipNext = useCallback(() => {
    if (queue.length === 0) return;
    if (shuffle && queue.length > 1) {
      let nextIdx = Math.floor(Math.random() * queue.length);
      if (nextIdx === queueIndex) nextIdx = (queueIndex + 1) % queue.length;
      loadAndPlayAt(queue, nextIdx, true);
      return;
    }
    const nextIdx = queueIndex + 1 < queue.length ? queueIndex + 1 : 0;
    loadAndPlayAt(queue, nextIdx, true);
  }, [queue, queueIndex, shuffle, loadAndPlayAt]);

  const skipPrev = useCallback(() => {
    if (queue.length === 0) return;
    if (positionSec > 3) {
      audioEngine.seekTo(0);
      setPositionSec(0);
      return;
    }
    const prevIdx = queueIndex - 1 >= 0 ? queueIndex - 1 : queue.length - 1;
    loadAndPlayAt(queue, prevIdx, true);
  }, [queue, queueIndex, positionSec, loadAndPlayAt]);

  const seekTo = useCallback(
    (seconds: number) => {
      audioEngine.seekTo(seconds);
      setPositionSec(seconds);
      if (listenTogether.role === 'host' && currentSong) {
        broadcastSync('HOST_SEEK', { positionSec: seconds });
      }
    },
    [listenTogether.role, currentSong, broadcastSync],
  );

  const toggleShuffle = useCallback(() => setShuffle((prev) => !prev), []);

  const cycleRepeat = useCallback(() => {
    setRepeatMode((prev) => (prev === 'off' ? 'all' : prev === 'all' ? 'one' : 'off'));
  }, []);

  const setVolume = useCallback((vol: number) => {
    const clamped = Math.max(0, Math.min(1, vol));
    setVolumeState(clamped);
    audioEngine.setVolume(clamped);
    if (clamped > 0 && muted) {
      setMutedState(false);
      audioEngine.setMuted(false);
    }
  }, [muted]);

  const toggleMute = useCallback(() => {
    setMutedState((prev) => {
      const next = !prev;
      audioEngine.setMuted(next);
      return next;
    });
  }, []);

  const addToQueue = useCallback(
    (songs: SongItem[], playNext = false) => {
      if (queueLocked) {
        showToast('Queue is locked');
        return;
      }
      if (songs.length === 0) return;
      setQueue((prev) => {
        if (playNext) {
          const copy = [...prev];
          copy.splice(queueIndex + 1, 0, ...songs);
          return copy;
        }
        return [...prev, ...songs];
      });
      showToast(playNext ? `Playing ${songs.length} track(s) next` : `Added ${songs.length} track(s) to queue`);
    },
    [queueLocked, queueIndex, showToast],
  );

  const removeFromQueue = useCallback(
    (index: number) => {
      if (queueLocked) {
        showToast('Queue is locked');
        return;
      }
      if (index === queueIndex) {
        showToast('Cannot remove currently playing track');
        return;
      }
      const removed = queue[index];
      if (!removed) return;
      const prevQueue = [...queue];
      const prevIdx = queueIndex;
      setQueue((prev) => prev.filter((_, i) => i !== index));
      if (index < queueIndex) {
        setQueueIndex((i) => Math.max(0, i - 1));
      }
      showToast(`Removed "${removed.title}" from queue`, 'Undo', () => {
        setQueue(prevQueue);
        setQueueIndex(prevIdx);
      });
    },
    [queueLocked, queue, queueIndex, showToast],
  );

  const moveQueueItem = useCallback(
    (fromIndex: number, toIndex: number) => {
      if (queueLocked) return;
      if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= queue.length || toIndex >= queue.length) return;
      setQueue((prev) => {
        const copy = [...prev];
        const [item] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, item);
        return copy;
      });
      if (fromIndex === queueIndex) {
        setQueueIndex(toIndex);
      } else if (fromIndex < queueIndex && toIndex >= queueIndex) {
        setQueueIndex((i) => i - 1);
      } else if (fromIndex > queueIndex && toIndex <= queueIndex) {
        setQueueIndex((i) => i + 1);
      }
    },
    [queueLocked, queue.length, queueIndex],
  );

  const clearQueueAfterCurrent = useCallback(() => {
    if (queueLocked) {
      showToast('Queue is locked');
      return;
    }
    const current = queue[queueIndex];
    if (!current) return;
    setQueue([current]);
    setQueueIndex(0);
    showToast('Cleared upcoming tracks');
  }, [queueLocked, queue, queueIndex, showToast]);

  const toggleQueueLock = useCallback(() => {
    setQueueLocked((prev) => {
      showToast(!prev ? 'Queue locked' : 'Queue unlocked');
      return !prev;
    });
  }, [showToast]);

  const startSleepTimer = useCallback(
    (minutes: number, fadeOut: boolean) => {
      setSleepTimer({
        active: true,
        endTimeMs: Date.now() + minutes * 60_000,
        stopAfterCurrentSong: false,
        fadeOut,
      });
      showToast(`Sleep timer set for ${minutes} min`);
    },
    [showToast],
  );

  const setStopAfterCurrentSong = useCallback(
    (fadeOut: boolean) => {
      setSleepTimer({
        active: true,
        endTimeMs: null,
        stopAfterCurrentSong: true,
        fadeOut,
      });
      showToast('Playback will stop after current track');
    },
    [showToast],
  );

  const cancelSleepTimer = useCallback(() => {
    audioEngine.setFadeMultiplier(1);
    setSleepTimer({ active: false, endTimeMs: null, stopAfterCurrentSong: false, fadeOut: true });
    showToast('Sleep timer canceled');
  }, [showToast]);

  // Navigation
  const navigate = useCallback(
    (nextRoute: ScreenRoute) => {
      setNavStack((prev) => {
        const sliced = prev.slice(0, navIndex + 1);
        return [...sliced, nextRoute];
      });
      setNavIndex((i) => i + 1);
      setPlayerExpanded(false);
    },
    [navIndex],
  );

  const goBack = useCallback(() => {
    setNavIndex((i) => Math.max(0, i - 1));
  }, []);

  const goForward = useCallback(() => {
    setNavIndex((i) => Math.min(navStack.length - 1, i + 1));
  }, [navStack.length]);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((t) => t + 1);
    showToast('Feed refreshed');
  }, [showToast]);

  // Library actions
  const toggleLikeSong = useCallback(
    (songId: string) => {
      setLikedSongIds((prev) => {
        const exists = prev.includes(songId);
        showToast(exists ? 'Removed from Liked Songs' : 'Added to Liked Songs');
        return exists ? prev.filter((id) => id !== songId) : [songId, ...prev];
      });
    },
    [showToast],
  );

  const toggleLikeAlbum = useCallback(
    (albumId: string) => {
      setLikedAlbumIds((prev) => {
        const exists = prev.includes(albumId);
        showToast(exists ? 'Removed album from Library' : 'Saved album to Library');
        return exists ? prev.filter((id) => id !== albumId) : [albumId, ...prev];
      });
    },
    [showToast],
  );

  const toggleSubscribeArtist = useCallback(
    (artistId: string) => {
      setSubscribedArtistIds((prev) => {
        const exists = prev.includes(artistId);
        showToast(exists ? 'Unsubscribed from artist' : 'Subscribed to artist');
        return exists ? prev.filter((id) => id !== artistId) : [artistId, ...prev];
      });
    },
    [showToast],
  );

  const toggleSavePlaylist = useCallback(
    (playlistId: string) => {
      setSavedPlaylistIds((prev) => {
        const exists = prev.includes(playlistId);
        showToast(exists ? 'Removed playlist from Library' : 'Saved playlist to Library');
        return exists ? prev.filter((id) => id !== playlistId) : [playlistId, ...prev];
      });
    },
    [showToast],
  );

  const togglePinSpeedDial = useCallback(
    (itemId: string) => {
      setSpeedDialIds((prev) => {
        const exists = prev.includes(itemId);
        showToast(exists ? 'Unpinned from Speed Dial' : 'Pinned to Speed Dial');
        return exists ? prev.filter((id) => id !== itemId) : [itemId, ...prev].slice(0, 12);
      });
    },
    [showToast],
  );

  const toggleCacheSong = useCallback(
    (songId: string) => {
      setCachedSongIds((prev) => {
        const exists = prev.includes(songId);
        showToast(exists ? 'Removed from Offline Cache' : 'Saved for Offline Playback');
        return exists ? prev.filter((id) => id !== songId) : [songId, ...prev];
      });
    },
    [showToast],
  );

  const cacheSongs = useCallback(
    (songIds: string[]) => {
      setCachedSongIds((prev) => Array.from(new Set([...songIds, ...prev])));
      showToast(`Cached ${songIds.length} track(s) offline`);
    },
    [showToast],
  );

  const hideHomeItem = useCallback(
    (id: string) => {
      setHiddenHomeItemIds((prev) => [...prev, id]);
      showToast('Item hidden from Home', 'Undo', () => {
        setHiddenHomeItemIds((curr) => curr.filter((x) => x !== id));
      });
    },
    [showToast],
  );

  const hideLibraryItem = useCallback(
    (id: string) => {
      setHiddenLibraryItemIds((prev) => [...prev, id]);
      showToast('Item hidden from Library', 'Undo', () => {
        setHiddenLibraryItemIds((curr) => curr.filter((x) => x !== id));
      });
    },
    [showToast],
  );

  const blockArtist = useCallback(
    (artistId: string) => {
      setBlockedArtistIds((prev) => (prev.includes(artistId) ? prev : [...prev, artistId]));
      showToast('Artist blocked from recommendations');
    },
    [showToast],
  );

  const unblockArtist = useCallback((artistId: string) => {
    setBlockedArtistIds((prev) => prev.filter((id) => id !== artistId));
  }, []);

  const blockSong = useCallback(
    (songId: string) => {
      setBlockedSongIds((prev) => (prev.includes(songId) ? prev : [...prev, songId]));
      showToast('Track hidden from playback');
    },
    [showToast],
  );

  const unblockSong = useCallback((songId: string) => {
    setBlockedSongIds((prev) => prev.filter((id) => id !== songId));
  }, []);

  // Playlist CRUD
  const createPlaylist = useCallback(
    (title: string, description = '', initialSongIds: string[] = []): PlaylistItem => {
      const id = `pl-user-${Date.now()}`;
      const newPl: PlaylistItem = {
        id,
        title: title.trim() || 'Untitled Playlist',
        author: accountName || 'You',
        description: description.trim(),
        thumbnail:
          (initialSongIds[0] && allSongs.find((s) => s.id === initialSongIds[0])?.thumbnail) ||
          buildCustomArtworkSvg(title || 'Playlist', settings.seedColor, '#12151c'),
        songIds: initialSongIds,
        isLocal: true,
        isEditable: true,
        createdAt: Date.now(),
      };
      setUserPlaylists((prev) => [newPl, ...prev]);
      setSavedPlaylistIds((prev) => [id, ...prev]);
      showToast(`Created "${newPl.title}"`);
      return newPl;
    },
    [accountName, allSongs, settings.seedColor, showToast],
  );

  const renamePlaylist = useCallback(
    (playlistId: string, newTitle: string, newDescription?: string) => {
      setUserPlaylists((prev) =>
        prev.map((pl) =>
          pl.id === playlistId
            ? {
                ...pl,
                title: newTitle.trim() || pl.title,
                description: newDescription !== undefined ? newDescription : pl.description,
              }
            : pl,
        ),
      );
      showToast('Playlist updated');
    },
    [showToast],
  );

  const updatePlaylistCover = useCallback(
    (playlistId: string, coverDataUrl: string) => {
      setUserPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, customCover: coverDataUrl, thumbnail: coverDataUrl } : pl)),
      );
      showToast('Playlist artwork updated');
    },
    [showToast],
  );

  const deletePlaylist = useCallback(
    (playlistId: string) => {
      setUserPlaylists((prev) => prev.filter((pl) => pl.id !== playlistId));
      setSavedPlaylistIds((prev) => prev.filter((id) => id !== playlistId));
      showToast('Playlist deleted');
    },
    [showToast],
  );

  const addSongsToPlaylist = useCallback(
    (playlistId: string, songIds: string[]) => {
      setUserPlaylists((prev) => {
        const exists = prev.some((p) => p.id === playlistId);
        if (!exists) {
          const base = INITIAL_PLAYLISTS.find((p) => p.id === playlistId);
          if (!base) return prev;
          return [
            { ...base, isEditable: true, songIds: Array.from(new Set([...base.songIds, ...songIds])) },
            ...prev,
          ];
        }
        return prev.map((pl) =>
          pl.id === playlistId ? { ...pl, songIds: Array.from(new Set([...pl.songIds, ...songIds])) } : pl,
        );
      });
      showToast(`Added ${songIds.length} track(s) to playlist`);
    },
    [showToast],
  );

  const removeSongFromPlaylist = useCallback(
    (playlistId: string, songId: string) => {
      setUserPlaylists((prev) =>
        prev.map((pl) => (pl.id === playlistId ? { ...pl, songIds: pl.songIds.filter((id) => id !== songId) } : pl)),
      );
      showToast('Removed track from playlist');
    },
    [showToast],
  );

  const reorderPlaylistSong = useCallback((playlistId: string, fromIndex: number, toIndex: number) => {
    setUserPlaylists((prev) =>
      prev.map((pl) => {
        if (pl.id !== playlistId) return pl;
        if (fromIndex < 0 || toIndex < 0 || fromIndex >= pl.songIds.length || toIndex >= pl.songIds.length) return pl;
        const copy = [...pl.songIds];
        const [item] = copy.splice(fromIndex, 1);
        copy.splice(toIndex, 0, item);
        return { ...pl, songIds: copy };
      }),
    );
  }, []);

  const importPlaylist = useCallback(
    (rawText: string, customTitle?: string): PlaylistItem | null => {
      const trimmed = rawText.trim();
      if (!trimmed) return null;

      // Try JSON first
      try {
        const parsed = JSON.parse(trimmed) as { title?: string; name?: string; description?: string; songIds?: string[]; tracks?: string[] };
        const title = customTitle?.trim() || parsed.title || parsed.name || 'Imported Playlist';
        const candidateIds = parsed.songIds ?? parsed.tracks ?? [];
        const validIds = candidateIds.filter((id) => allSongs.some((s) => s.id === id));
        const finalIds = validIds.length > 0 ? validIds : allSongs.slice(0, 4).map((s) => s.id);
        return createPlaylist(title, parsed.description ?? 'Imported from JSON', finalIds);
      } catch {
        // Fallback: parse M3U / CSV / plain track titles
        const lines = trimmed
          .split(/\r?\n/)
          .map((l) => l.trim())
          .filter((l) => l && !l.startsWith('#'));
        const matchedIds: string[] = [];
        for (const line of lines) {
          const lower = line.toLowerCase();
          const match = allSongs.find(
            (s) => lower.includes(s.title.toLowerCase()) || lower.includes(s.id.toLowerCase()),
          );
          if (match && !matchedIds.includes(match.id)) matchedIds.push(match.id);
        }
        const finalIds = matchedIds.length > 0 ? matchedIds : allSongs.slice(0, 3).map((s) => s.id);
        return createPlaylist(customTitle?.trim() || 'Imported Mix', 'Imported tracklist', finalIds);
      }
    },
    [allSongs, createPlaylist],
  );

  const exportPlaylist = useCallback(
    (playlistId: string, format: 'json' | 'm3u' | 'csv') => {
      const pl = playlists.find((p) => p.id === playlistId);
      if (!pl) return;
      const tracks = pl.songIds.map((id) => allSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];

      let content = '';
      let mime = 'text/plain;charset=utf-8';
      let ext: string = format;

      if (format === 'json') {
        content = JSON.stringify({ title: pl.title, author: pl.author, description: pl.description, songIds: pl.songIds, tracks }, null, 2);
        mime = 'application/json';
      } else if (format === 'm3u') {
        content = '#EXTM3U\n' + tracks.map((t) => `#EXTINF:${t.duration},${t.artists.map((a) => a.name).join(', ')} - ${t.title}\n${t.id}.m4a`).join('\n');
        ext = 'm3u';
      } else {
        content = 'Title,Artist,Album,DurationSec\n' + tracks.map((t) => `"${t.title}","${t.artists.map((a) => a.name).join('; ')}","${t.album?.name ?? ''}",${t.duration}`).join('\n');
        mime = 'text/csv';
      }

      const blob = new Blob([content], { type: mime });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${pl.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      showToast(`Exported "${pl.title}" as .${ext}`);
    },
    [playlists, allSongs, showToast],
  );

  const uploadLocalAudioFiles = useCallback(
    async (files: FileList | File[]) => {
      const list = Array.from(files);
      const added: SongItem[] = [];

      for (const file of list) {
        if (!file.type.startsWith('audio/')) continue;
        const objectUrl = URL.createObjectURL(file);
        const duration = await new Promise<number>((resolve) => {
          const audio = new Audio(objectUrl);
          audio.addEventListener('loadedmetadata', () => {
            resolve(Number.isFinite(audio.duration) ? Math.round(audio.duration) : 180);
          });
          audio.addEventListener('error', () => resolve(180));
        });

        const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
        const newSong: SongItem = {
          id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          artists: [{ id: null, name: 'Local Audio File' }],
          album: { id: 'local-uploads', name: 'Local Device Library' },
          duration,
          thumbnail: buildCustomArtworkSvg(cleanTitle, settings.seedColor, '#171b24'),
          localObjectUrl: objectUrl,
          accentColor: settings.seedColor,
          year: new Date().getFullYear(),
        };
        added.push(newSong);
      }

      if (added.length > 0) {
        setUploadedSongs((prev) => [...added, ...prev]);
        setCachedSongIds((prev) => [...added.map((s) => s.id), ...prev]);
        playSong(added[0], added);
        showToast(`Loaded ${added.length} local audio file(s)`);
      } else {
        showToast('No supported audio files selected');
      }
    },
    [settings.seedColor, playSong, showToast],
  );

  // History & Search & Recognition
  const removeHistoryEntries = useCallback(
    (ids: string[]) => {
      const set = new Set(ids);
      setHistory((prev) => prev.filter((e) => !set.has(e.id)));
      showToast(`Removed ${ids.length} history item(s)`);
    },
    [showToast],
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    showToast('Listening history cleared');
  }, [showToast]);

  const addSearchHistory = useCallback((query: string) => {
    const q = query.trim();
    if (!q) return;
    setSearchHistory((prev) => [q, ...prev.filter((item) => item.toLowerCase() !== q.toLowerCase())].slice(0, 25));
  }, []);

  const removeSearchHistory = useCallback((query: string) => {
    setSearchHistory((prev) => prev.filter((item) => item !== query));
  }, []);

  const clearSearchHistory = useCallback(() => {
    setSearchHistory([]);
    setRecentSearchSongIds([]);
    showToast('Search history cleared');
  }, [showToast]);

  const addRecognitionResult = useCallback((song: SongItem, confidence: number) => {
    const entry: RecognitionHistoryEntry = {
      id: `rec-${Date.now()}`,
      songId: song.id,
      title: song.title,
      artist: song.artists.map((a) => a.name).join(', '),
      album: song.album?.name,
      thumbnail: song.thumbnail,
      recognizedAt: Date.now(),
      confidence,
    };
    setRecognitionHistory((prev) => [entry, ...prev]);
  }, []);

  const removeRecognitionEntry = useCallback((id: string) => {
    setRecognitionHistory((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearRecognitionHistory = useCallback(() => {
    setRecognitionHistory([]);
    showToast('Recognition history cleared');
  }, [showToast]);

  // Lyrics offsets & Settings
  const adjustLyricsOffset = useCallback((songId: string, deltaMs: number) => {
    setLyricsOffsets((prev) => ({
      ...prev,
      [songId]: (prev[songId] ?? 0) + deltaMs,
    }));
  }, []);

  const resetLyricsOffset = useCallback((songId: string) => {
    setLyricsOffsets((prev) => {
      const copy = { ...prev };
      delete copy[songId];
      return copy;
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateSidebarOrder = useCallback((items: SidebarNavItem[]) => {
    setSettings((prev) => ({ ...prev, sidebarNavItems: items }));
  }, []);

  const resetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    showToast('Settings reset to defaults');
  }, [showToast]);

  const toggleAccountSignIn = useCallback(
    (name?: string) => {
      if (accountSignedIn && !name) {
        setAccountSignedIn(false);
        showToast('Signed out of account');
      } else {
        setAccountSignedIn(true);
        if (name) setAccountName(name);
        showToast(`Signed in as ${name || accountName}`);
      }
    },
    [accountSignedIn, accountName, showToast],
  );

  const exportBackupJson = useCallback(() => {
    const backup = {
      app: 'Metrolist',
      version: 1,
      exportedAt: new Date().toISOString(),
      settings,
      likedSongIds,
      likedAlbumIds,
      subscribedArtistIds,
      savedPlaylistIds,
      userPlaylists,
      speedDialIds,
      cachedSongIds,
      history,
      searchHistory,
      recognitionHistory,
      lyricsOffsets,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `metrolist-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported (.json)');
  }, [
    settings,
    likedSongIds,
    likedAlbumIds,
    subscribedArtistIds,
    savedPlaylistIds,
    userPlaylists,
    speedDialIds,
    cachedSongIds,
    history,
    searchHistory,
    recognitionHistory,
    lyricsOffsets,
    showToast,
  ]);

  const restoreBackupJson = useCallback(
    (jsonText: string): boolean => {
      try {
        const parsed = JSON.parse(jsonText) as Partial<PersistedState>;
        if (parsed.settings) setSettings({ ...DEFAULT_SETTINGS, ...parsed.settings });
        if (parsed.likedSongIds) setLikedSongIds(parsed.likedSongIds);
        if (parsed.likedAlbumIds) setLikedAlbumIds(parsed.likedAlbumIds);
        if (parsed.subscribedArtistIds) setSubscribedArtistIds(parsed.subscribedArtistIds);
        if (parsed.savedPlaylistIds) setSavedPlaylistIds(parsed.savedPlaylistIds);
        if (parsed.userPlaylists) setUserPlaylists(parsed.userPlaylists);
        if (parsed.speedDialIds) setSpeedDialIds(parsed.speedDialIds);
        if (parsed.cachedSongIds) setCachedSongIds(parsed.cachedSongIds);
        if (parsed.history) setHistory(parsed.history);
        if (parsed.searchHistory) setSearchHistory(parsed.searchHistory);
        if (parsed.recognitionHistory) setRecognitionHistory(parsed.recognitionHistory);
        if (parsed.lyricsOffsets) setLyricsOffsets(parsed.lyricsOffsets);
        showToast('Backup restored successfully');
        return true;
      } catch {
        showToast('Invalid backup JSON file');
        return false;
      }
    },
    [showToast],
  );

  const clearCachedSongs = useCallback(() => {
    setCachedSongIds([]);
    showToast('Offline audio cache cleared');
  }, [showToast]);

  // Listen Together BroadcastChannel listener
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return;
    const ch = new BroadcastChannel('metrolist-listen-together');
    channelRef.current = ch;

    ch.onmessage = (event) => {
      const data = event.data as {
        roomCode: string;
        senderId: string;
        action: string;
        payload?: Record<string, unknown>;
      };
      if (!data || data.senderId === clientIdRef.current) return;

      setListenTogether((prev) => {
        if (!prev.roomCode || prev.roomCode !== data.roomCode) return prev;

        if (data.action === 'GUEST_REQUEST_JOIN' && prev.role === 'host') {
          const guestName = String(data.payload?.name ?? 'Guest');
          if (prev.autoApproveGuests) {
            ch.postMessage({
              roomCode: prev.roomCode,
              senderId: clientIdRef.current,
              action: 'HOST_APPROVE_GUEST',
              payload: { guestId: data.senderId, guestName },
            });
            return {
              ...prev,
              participants: [
                ...prev.participants.filter((p) => p.id !== data.senderId),
                { id: data.senderId, name: guestName, isHost: false, joinedAt: Date.now() },
              ],
              logs: [{ id: `log-${Date.now()}`, text: `${guestName} auto-joined the room`, timestamp: Date.now() }, ...prev.logs],
            };
          }
          return {
            ...prev,
            pendingGuests: [
              ...prev.pendingGuests.filter((g) => g.id !== data.senderId),
              { id: data.senderId, name: guestName, requestedAt: Date.now() },
            ],
            logs: [{ id: `log-${Date.now()}`, text: `${guestName} requested to join`, timestamp: Date.now() }, ...prev.logs],
          };
        }

        if (data.action === 'HOST_APPROVE_GUEST' && prev.role === 'guest') {
          if (data.payload?.guestId === clientIdRef.current) {
            return {
              ...prev,
              status: 'connected',
              logs: [{ id: `log-${Date.now()}`, text: 'Host approved your join request', timestamp: Date.now() }, ...prev.logs],
            };
          }
        }

        if (data.action === 'HOST_REJECT_GUEST' && prev.role === 'guest') {
          if (data.payload?.guestId === clientIdRef.current) {
            return {
              ...prev,
              roomCode: null,
              role: 'none',
              status: 'idle',
              logs: [{ id: `log-${Date.now()}`, text: 'Join request was declined by host', timestamp: Date.now() }, ...prev.logs],
            };
          }
        }

        if (data.action === 'HOST_PLAY_STATE' && prev.role === 'guest' && prev.status === 'connected') {
          const songId = String(data.payload?.songId ?? '');
          const shouldPlay = Boolean(data.payload?.isPlaying);
          const pos = Number(data.payload?.positionSec ?? 0);
          const target = allSongs.find((s) => s.id === songId);
          if (target) {
            audioEngine.loadTrack(target, shouldPlay, pos);
            setQueue((q) => (q.some((s) => s.id === target.id) ? q : [target, ...q]));
            setIsPlaying(shouldPlay);
            setPositionSec(pos);
          }
        }

        if (data.action === 'HOST_SEEK' && prev.role === 'guest' && prev.status === 'connected') {
          const pos = Number(data.payload?.positionSec ?? 0);
          audioEngine.seekTo(pos);
          setPositionSec(pos);
        }

        if (data.action === 'LEAVE_ROOM') {
          return {
            ...prev,
            participants: prev.participants.filter((p) => p.id !== data.senderId),
            logs: [{ id: `log-${Date.now()}`, text: 'A participant left the session', timestamp: Date.now() }, ...prev.logs],
          };
        }

        return prev;
      });
    };

    return () => {
      ch.close();
      channelRef.current = null;
    };
  }, [allSongs]);

  const createListenRoom = useCallback(
    (displayName: string) => {
      const code = Math.random().toString(36).slice(2, 8).toUpperCase();
      setListenTogether({
        roomCode: code,
        role: 'host',
        displayName: displayName.trim() || accountName,
        status: 'connected',
        participants: [{ id: clientIdRef.current, name: displayName.trim() || accountName, isHost: true, joinedAt: Date.now() }],
        pendingGuests: [],
        logs: [{ id: `log-${Date.now()}`, text: `Room ${code} created. Open another tab to test live sync.`, timestamp: Date.now() }],
        autoApproveGuests: false,
        syncVolume: false,
      });
      showToast(`Listen Together room ${code} created`);
    },
    [accountName, showToast],
  );

  const joinListenRoom = useCallback(
    (code: string, displayName: string) => {
      const normalized = code.trim().toUpperCase();
      if (!normalized) return;
      const name = displayName.trim() || accountName;
      setListenTogether({
        roomCode: normalized,
        role: 'guest',
        displayName: name,
        status: 'waitingApproval',
        participants: [{ id: clientIdRef.current, name, isHost: false, joinedAt: Date.now() }],
        pendingGuests: [],
        logs: [{ id: `log-${Date.now()}`, text: `Requested to join room ${normalized}...`, timestamp: Date.now() }],
        autoApproveGuests: false,
        syncVolume: false,
      });
      channelRef.current?.postMessage({
        roomCode: normalized,
        senderId: clientIdRef.current,
        action: 'GUEST_REQUEST_JOIN',
        payload: { name },
      });
      showToast(`Sent join request to ${normalized}`);
    },
    [accountName, showToast],
  );

  const leaveListenRoom = useCallback(() => {
    if (listenTogether.roomCode) {
      channelRef.current?.postMessage({
        roomCode: listenTogether.roomCode,
        senderId: clientIdRef.current,
        action: 'LEAVE_ROOM',
      });
    }
    setListenTogether((prev) => ({
      ...prev,
      roomCode: null,
      role: 'none',
      status: 'idle',
      participants: [],
      pendingGuests: [],
      logs: [],
    }));
    showToast('Left Listen Together session');
  }, [listenTogether.roomCode, showToast]);

  const approveGuest = useCallback((guestId: string) => {
    setListenTogether((prev) => {
      const guest = prev.pendingGuests.find((g) => g.id === guestId);
      if (!guest || !prev.roomCode) return prev;
      channelRef.current?.postMessage({
        roomCode: prev.roomCode,
        senderId: clientIdRef.current,
        action: 'HOST_APPROVE_GUEST',
        payload: { guestId, guestName: guest.name },
      });
      if (currentSong) {
        channelRef.current?.postMessage({
          roomCode: prev.roomCode,
          senderId: clientIdRef.current,
          action: 'HOST_PLAY_STATE',
          payload: { songId: currentSong.id, isPlaying, positionSec },
        });
      }
      return {
        ...prev,
        pendingGuests: prev.pendingGuests.filter((g) => g.id !== guestId),
        participants: [...prev.participants, { id: guest.id, name: guest.name, isHost: false, joinedAt: Date.now() }],
        logs: [{ id: `log-${Date.now()}`, text: `Approved ${guest.name}`, timestamp: Date.now() }, ...prev.logs],
      };
    });
  }, [currentSong, isPlaying, positionSec]);

  const rejectGuest = useCallback((guestId: string) => {
    setListenTogether((prev) => {
      const guest = prev.pendingGuests.find((g) => g.id === guestId);
      if (!guest || !prev.roomCode) return prev;
      channelRef.current?.postMessage({
        roomCode: prev.roomCode,
        senderId: clientIdRef.current,
        action: 'HOST_REJECT_GUEST',
        payload: { guestId },
      });
      return {
        ...prev,
        pendingGuests: prev.pendingGuests.filter((g) => g.id !== guestId),
        logs: [{ id: `log-${Date.now()}`, text: `Declined ${guest.name}`, timestamp: Date.now() }, ...prev.logs],
      };
    });
  }, []);

  const toggleAutoApproveGuests = useCallback(() => {
    setListenTogether((prev) => ({ ...prev, autoApproveGuests: !prev.autoApproveGuests }));
  }, []);

  const toggleListenSyncVolume = useCallback(() => {
    setListenTogether((prev) => ({ ...prev, syncVolume: !prev.syncVolume }));
  }, []);

  const recentSearchSongs = useMemo(
    () => recentSearchSongIds.map((id) => allSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[],
    [recentSearchSongIds, allSongs],
  );

  const openAddToPlaylistModal = useCallback((songIds: string[]) => setAddToPlaylistTargetIds(songIds), []);
  const closeAddToPlaylistModal = useCallback(() => setAddToPlaylistTargetIds(null), []);

  const value: MetrolistContextValue = {
    allSongs,
    visibleSongs,
    albums: INITIAL_ALBUMS,
    artists: INITIAL_ARTISTS,
    playlists,
    podcasts: INITIAL_PODCASTS,
    episodes: INITIAL_EPISODES,
    route,
    canGoBack: navIndex > 0,
    canGoForward: navIndex < navStack.length - 1,
    navigate,
    goBack,
    goForward,
    refreshTrigger,
    triggerRefresh,
    queue,
    queueIndex,
    currentSong,
    relatedSongs,
    isPlaying,
    positionSec,
    durationSec,
    shuffle,
    repeatMode,
    volume,
    muted,
    queueLocked,
    isPlayerExpanded,
    isQueueOpen,
    isLyricsOpen,
    isDeviceConnectOpen,
    connectedDeviceName,
    sleepTimer,
    setPlayerExpanded,
    setQueueOpen,
    setLyricsOpen,
    setDeviceConnectOpen,
    setConnectedDeviceName,
    playSong,
    playSongById,
    playQueue,
    shufflePlay,
    startRadio,
    togglePlay,
    skipNext,
    skipPrev,
    seekTo,
    toggleShuffle,
    cycleRepeat,
    setVolume,
    toggleMute,
    addToQueue,
    removeFromQueue,
    moveQueueItem,
    clearQueueAfterCurrent,
    toggleQueueLock,
    startSleepTimer,
    setStopAfterCurrentSong,
    cancelSleepTimer,
    likedSongIds,
    likedAlbumIds,
    subscribedArtistIds,
    savedPlaylistIds,
    speedDialIds,
    cachedSongIds,
    hiddenHomeItemIds,
    hiddenLibraryItemIds,
    blockedArtistIds,
    blockedSongIds,
    toggleLikeSong,
    toggleLikeAlbum,
    toggleSubscribeArtist,
    toggleSavePlaylist,
    togglePinSpeedDial,
    toggleCacheSong,
    cacheSongs,
    hideHomeItem,
    hideLibraryItem,
    blockArtist,
    unblockArtist,
    blockSong,
    unblockSong,
    createPlaylist,
    renamePlaylist,
    updatePlaylistCover,
    deletePlaylist,
    addSongsToPlaylist,
    removeSongFromPlaylist,
    reorderPlaylistSong,
    importPlaylist,
    exportPlaylist,
    uploadLocalAudioFiles,
    history,
    removeHistoryEntries,
    clearHistory,
    searchHistory,
    addSearchHistory,
    removeSearchHistory,
    clearSearchHistory,
    recentSearchSongs,
    recognitionHistory,
    addRecognitionResult,
    removeRecognitionEntry,
    clearRecognitionHistory,
    lyricsOffsets,
    adjustLyricsOffset,
    resetLyricsOffset,
    settings,
    updateSettings,
    updateSidebarOrder,
    resetSettings,
    accountSignedIn,
    accountName,
    toggleAccountSignIn,
    exportBackupJson,
    restoreBackupJson,
    clearCachedSongs,
    listenTogether,
    createListenRoom,
    joinListenRoom,
    leaveListenRoom,
    approveGuest,
    rejectGuest,
    toggleAutoApproveGuests,
    toggleListenSyncVolume,
    toast,
    showToast,
    dismissToast,
    addToPlaylistTargetIds,
    openAddToPlaylistModal,
    closeAddToPlaylistModal,
    createPlaylistModalOpen,
    setCreatePlaylistModalOpen,
    songDetailsTarget,
    setSongDetailsTarget,
  };

  return <MetrolistContext.Provider value={value}>{children}</MetrolistContext.Provider>;
};

export function useMetrolist(): MetrolistContextValue {
  const ctx = useContext(MetrolistContext);
  if (!ctx) throw new Error('useMetrolist must be used inside MetrolistProvider');
  return ctx;
}
