import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BarChart3,
  Cast,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Edit3,
  Eye,
  EyeOff,
  FolderUp,
  History,
  Home,
  Library,
  ListMusic,
  Mic2,
  Moon,
  Palette,
  RefreshCw,
  Search,
  Settings,
  Sun,
  Users,
  X,
} from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { MetrolistLogo } from './MetrolistLogo';
import { parseYouTubeUrl } from '../utils/formatters';
import { SEED_COLOR_PRESETS } from '../data/catalog';

interface AppShellProps {
  children: React.ReactNode;
  bottomBar: React.ReactNode;
  sideSheet: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({ children, bottomBar, sideSheet }) => {
  const {
    route,
    navigate,
    canGoBack,
    canGoForward,
    goBack,
    goForward,
    triggerRefresh,
    settings,
    updateSettings,
    updateSidebarOrder,
    uploadLocalAudioFiles,
    isQueueOpen,
    setQueueOpen,
    isLyricsOpen,
    setLyricsOpen,
    isDeviceConnectOpen,
    setDeviceConnectOpen,
    connectedDeviceName,
    accountSignedIn,
    accountName,
    toggleAccountSignIn,
    playSongById,
    allSongs,
    showToast,
  } = useMetrolist();

  const [railExpanded, setRailExpanded] = useState(true);
  const [editingSidebar, setEditingSidebar] = useState(false);
  const [searchInput, setSearchInput] = useState('');
  const [accountOpen, setAccountOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchInput.trim();
    if (!trimmed) {
      navigate({ name: 'search' });
      return;
    }
    const yt = parseYouTubeUrl(trimmed);
    if (yt) {
      if (yt.type === 'video') {
        const match = allSongs.find((s) => s.id === yt.id) ?? allSongs[0];
        if (match) {
          playSongById(match.id);
          showToast(`Opened YouTube link track: ${match.title}`);
        }
      } else if (yt.type === 'album') {
        navigate({ name: 'album', id: 'album-midnight' });
        showToast('Resolved YouTube Music album link');
      } else if (yt.type === 'playlist') {
        navigate({ name: 'playlist', id: 'pl-night-drive' });
        showToast('Resolved YouTube Music playlist link');
      } else if (yt.type === 'artist') {
        navigate({ name: 'artist', id: 'artist-kaito' });
        showToast('Resolved YouTube Music artist link');
      }
      return;
    }
    navigate({ name: 'search', initialQuery: trimmed });
  };

  const navIcon = (id: string) => {
    switch (id) {
      case 'home':
        return <Home className="w-5 h-5" />;
      case 'library':
        return <Library className="w-5 h-5" />;
      case 'history':
        return <History className="w-5 h-5" />;
      case 'statistics':
        return <BarChart3 className="w-5 h-5" />;
      case 'listenTogether':
        return <Users className="w-5 h-5" />;
      default:
        return <Home className="w-5 h-5" />;
    }
  };

  const isNavActive = (id: string) => {
    if (id === 'statistics' && (route.name === 'statistics' || route.name === 'wrapped')) return true;
    return route.name === id;
  };

  const moveSidebarItem = (index: number, delta: number) => {
    const next = [...settings.sidebarNavItems];
    const target = index + delta;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    updateSidebarOrder(next);
  };

  const toggleSidebarVisibility = (id: string) => {
    const next = settings.sidebarNavItems.map((item) =>
      item.id === id ? { ...item, visible: !item.visible } : item,
    );
    updateSidebarOrder(next);
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex flex-col bg-[var(--m3-background)] text-[var(--m3-on-surface)]">
      <div className="flex-1 min-h-0 flex overflow-hidden">
        {/* Desktop Navigation Rail / Drawer */}
        <aside
          className={`hidden md:flex flex-col shrink-0 border-r border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] transition-all duration-200 ${
            railExpanded ? 'w-60' : 'w-[76px]'
          }`}
        >
          {/* Brand Header */}
          <div className="h-16 px-4 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              onClick={() => navigate({ name: 'home' })}
              className="flex items-center gap-3 min-w-0 text-left"
            >
              <div className="w-10 h-10 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
                <MetrolistLogo className="w-6 h-6" />
              </div>
              {railExpanded && (
                <div className="min-w-0">
                  <span className="font-display font-bold text-base tracking-tight block truncate">Metrolist</span>
                </div>
              )}
            </button>
            <button
              type="button"
              onClick={() => setRailExpanded((v) => !v)}
              aria-label={railExpanded ? 'Collapse sidebar' : 'Expand sidebar'}
              className="p-1.5 rounded-lg hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] shrink-0"
            >
              {railExpanded ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>
          </div>

          {/* Primary Search Shortcut */}
          <div className="px-3 mb-2">
            <button
              type="button"
              onClick={() => navigate({ name: 'search' })}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-sm font-medium ${
                route.name === 'search'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)]'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Search className="w-5 h-5 shrink-0" />
              {railExpanded && <span className="truncate">Search</span>}
            </button>
          </div>

          {/* Editable Nav Items */}
          <nav className="flex-1 overflow-y-auto px-3 py-1 space-y-1">
            {settings.sidebarNavItems.map((item, idx) => {
              if (!editingSidebar && !item.visible) return null;
              const active = isNavActive(item.id);

              if (editingSidebar && railExpanded) {
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[var(--m3-surface-container)] text-sm"
                  >
                    <button
                      type="button"
                      onClick={() => toggleSidebarVisibility(item.id)}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
                      aria-label={`Toggle ${item.label}`}
                    >
                      {item.visible ? <Eye className="w-4 h-4 text-[var(--m3-primary)]" /> : <EyeOff className="w-4 h-4" />}
                    </button>
                    <span className={`flex-1 truncate ${item.visible ? '' : 'opacity-45'}`}>{item.label}</span>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => moveSidebarItem(idx, -1)}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === settings.sidebarNavItems.length - 1}
                      onClick={() => moveSidebarItem(idx, 1)}
                      className="p-1 rounded hover:bg-[var(--m3-surface-container-high)] disabled:opacity-25"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              }

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate({ name: item.id })}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-sm font-medium ${
                    active
                      ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold'
                      : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  <span className="shrink-0">{navIcon(item.id)}</span>
                  {railExpanded && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}

            {/* Recognize Music shortcut */}
            <button
              type="button"
              onClick={() => navigate({ name: 'recognition' })}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-sm font-medium ${
                route.name === 'recognition' || route.name === 'recognitionHistory'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <AudioLines className="w-5 h-5 shrink-0" />
              {railExpanded && <span className="truncate">Recognize</span>}
            </button>
          </nav>

          {/* Bottom Sidebar Controls */}
          <div className="p-3 border-t border-[var(--m3-outline-variant)] space-y-1 shrink-0">
            {railExpanded && (
              <button
                type="button"
                onClick={() => setEditingSidebar((v) => !v)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)]"
              >
                {editingSidebar ? <Check className="w-4 h-4 text-[var(--m3-primary)]" /> : <Edit3 className="w-4 h-4" />}
                <span>{editingSidebar ? 'Done editing sidebar' : 'Customize sidebar'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate({ name: 'settings' })}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-2xl transition-colors text-sm font-medium ${
                route.name === 'settings'
                  ? 'bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] font-semibold'
                  : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              <Settings className="w-5 h-5 shrink-0" />
              {railExpanded && <span className="truncate">Settings</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <div className="flex-1 min-w-0 flex flex-col overflow-hidden">
          {/* Top App Bar */}
          <header className="h-16 px-4 md:px-6 flex items-center justify-between gap-3 border-b border-[var(--m3-outline-variant)] bg-[var(--m3-surface)] shrink-0">
            <div className="flex items-center gap-2 min-w-0 flex-1">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  disabled={!canGoBack}
                  onClick={goBack}
                  aria-label="Go back"
                  className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] disabled:opacity-30 transition-colors"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  disabled={!canGoForward}
                  onClick={goForward}
                  aria-label="Go forward"
                  className="hidden sm:inline-flex p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] disabled:opacity-30 transition-colors"
                >
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSearchSubmit} className="relative flex-1 max-w-lg">
                <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--m3-on-surface-variant)] pointer-events-none" />
                <input
                  type="text"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  placeholder="Search songs, artists, or paste a YouTube link..."
                  className="w-full h-10 pl-10 pr-8 rounded-full bg-[var(--m3-surface-container)] border border-transparent focus:border-[var(--m3-primary)] text-sm outline-none transition-colors placeholder:text-[var(--m3-on-surface-variant)]"
                />
                {searchInput && (
                  <button
                    type="button"
                    onClick={() => setSearchInput('')}
                    aria-label="Clear search"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full hover:bg-[var(--m3-surface-container-high)]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </form>
            </div>

            {/* Right Action Cluster */}
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*"
                multiple
                className="hidden"
                onChange={(e) => {
                  if (e.target.files && e.target.files.length > 0) {
                    void uploadLocalAudioFiles(e.target.files);
                    e.target.value = '';
                  }
                }}
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                title="Load local audio files"
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium whitespace-nowrap shrink-0 transition-colors"
              >
                <FolderUp className="w-4 h-4" />
                <span>Load Audio</span>
              </button>

              <button
                type="button"
                onClick={triggerRefresh}
                aria-label="Refresh feed"
                className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] shrink-0"
              >
                <RefreshCw className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setDeviceConnectOpen(!isDeviceConnectOpen)}
                aria-label="Device Connect"
                className={`p-2 rounded-full transition-colors shrink-0 ${
                  connectedDeviceName || isDeviceConnectOpen
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                    : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <Cast className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => {
                  setLyricsOpen(!isLyricsOpen);
                  if (!isLyricsOpen) setQueueOpen(false);
                }}
                aria-label="Toggle Lyrics"
                className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isLyricsOpen
                    ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                    : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <Mic2 className="w-4 h-4" />
                <span>Lyrics</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setQueueOpen(!isQueueOpen);
                  if (!isQueueOpen) setLyricsOpen(false);
                }}
                aria-label="Toggle Queue"
                className={`hidden lg:inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                  isQueueOpen
                    ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                    : 'hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]'
                }`}
              >
                <ListMusic className="w-4 h-4" />
                <span>Queue</span>
              </button>

              {/* Quick Theme / Account Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setAccountOpen((v) => !v)}
                  className="w-9 h-9 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-display font-bold text-sm flex items-center justify-center shrink-0"
                  aria-label="Account & Quick Theme"
                >
                  {accountSignedIn ? accountName.charAt(0).toUpperCase() : '?'}
                </button>

                {accountOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setAccountOpen(false)} />
                    <div className="absolute right-0 mt-2 w-72 z-50 rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] shadow-2xl p-4 space-y-3">
                      <div className="flex items-center justify-between pb-3 border-b border-[var(--m3-outline-variant)]">
                        <div>
                          <div className="text-sm font-semibold">
                            {accountSignedIn ? accountName : 'Guest Mode'}
                          </div>
                          <div className="text-xs text-[var(--m3-on-surface-variant)]">
                            {accountSignedIn ? 'Local profile active' : 'Sign in to sync preferences'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleAccountSignIn()}
                          className="px-2.5 py-1 rounded-lg bg-[var(--m3-surface-container-high)] text-xs font-medium hover:opacity-90"
                        >
                          {accountSignedIn ? 'Sign out' : 'Sign in'}
                        </button>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1.5 flex items-center gap-1.5">
                          <Palette className="w-3.5 h-3.5" /> Appearance
                        </div>
                        <div className="grid grid-cols-3 gap-1.5">
                          {(['light', 'dark', 'system'] as const).map((mode) => (
                            <button
                              key={mode}
                              type="button"
                              onClick={() => updateSettings({ themeMode: mode })}
                              className={`py-1.5 rounded-lg text-xs font-medium capitalize flex items-center justify-center gap-1 ${
                                settings.themeMode === mode
                                  ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)]'
                                  : 'bg-[var(--m3-surface-container-high)]'
                              }`}
                            >
                              {mode === 'light' ? <Sun className="w-3 h-3" /> : mode === 'dark' ? <Moon className="w-3 h-3" /> : null}
                              {mode}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1.5">
                          Accent Seed
                        </div>
                        <div className="flex items-center gap-2">
                          {SEED_COLOR_PRESETS.map((preset) => (
                            <button
                              key={preset.hex}
                              type="button"
                              onClick={() => updateSettings({ seedColor: preset.hex, dynamicTheme: false })}
                              title={preset.name}
                              className={`w-6 h-6 rounded-full border-2 transition-transform ${
                                !settings.dynamicTheme && settings.seedColor === preset.hex
                                  ? 'border-white scale-110'
                                  : 'border-transparent'
                              }`}
                              style={{ backgroundColor: preset.hex }}
                            />
                          ))}
                          <button
                            type="button"
                            onClick={() => updateSettings({ dynamicTheme: !settings.dynamicTheme })}
                            className={`ml-auto px-2 py-1 rounded-lg text-[11px] font-medium ${
                              settings.dynamicTheme
                                ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                                : 'bg-[var(--m3-surface-container-high)]'
                            }`}
                          >
                            Dynamic
                          </button>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-[var(--m3-outline-variant)] flex justify-between text-xs">
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate({ name: 'statistics' });
                          }}
                          className="text-[var(--m3-primary)] font-medium hover:underline"
                        >
                          Listening Stats
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAccountOpen(false);
                            navigate({ name: 'settings' });
                          }}
                          className="text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]"
                        >
                          All Settings
                        </button>
                      </div>
                    </div>
                  </>
                )}
              </div>
            </div>
          </header>

          {/* Main View + Optional Side Sheet */}
          <div className="flex-1 min-h-0 flex overflow-hidden">
            <main className="flex-1 min-w-0 overflow-y-auto px-4 md:px-7 py-6">
              <div className="max-w-7xl mx-auto pb-8">{children}</div>
            </main>
            {sideSheet}
          </div>
        </div>
      </div>

      {/* Persistent Player Bar */}
      {bottomBar}

      {/* Mobile Bottom Navigation */}
      <nav className="md:hidden h-16 px-2 border-t border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] flex items-center justify-around shrink-0">
        {[
          { id: 'home' as const, label: 'Home', icon: <Home className="w-5 h-5" /> },
          { id: 'search' as const, label: 'Search', icon: <Search className="w-5 h-5" /> },
          { id: 'library' as const, label: 'Library', icon: <Library className="w-5 h-5" /> },
          { id: 'recognition' as const, label: 'Recognize', icon: <AudioLines className="w-5 h-5" /> },
          { id: 'settings' as const, label: 'Settings', icon: <Settings className="w-5 h-5" /> },
        ].map((item) => {
          const active = route.name === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigate({ name: item.id })}
              className={`flex flex-col items-center justify-center gap-0.5 px-3 py-1 rounded-xl text-[11px] font-medium ${
                active ? 'text-[var(--m3-primary)]' : 'text-[var(--m3-on-surface-variant)]'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
