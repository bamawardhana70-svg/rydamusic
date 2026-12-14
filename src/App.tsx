import React from 'react';
import { X } from 'lucide-react';
import { MetrolistProvider, useMetrolist } from './context/MetrolistContext';
import { AppShell } from './components/AppShell';
import { BottomPlayer } from './components/BottomPlayer';
import { FullscreenPlayer } from './components/FullscreenPlayer';
import { QueuePanel } from './components/QueuePanel';
import { LyricsPanel } from './components/LyricsPanel';
import { DeviceConnectModal } from './components/DeviceConnectModal';
import {
  AddToPlaylistModal,
  CreatePlaylistModal,
  SongDetailsModal,
} from './components/ContextMenus';
import { HomeScreen } from './screens/HomeScreen';
import { SearchScreen } from './screens/SearchScreen';
import { LibraryScreen } from './screens/LibraryScreen';
import {
  AlbumScreen,
  ArtistScreen,
  HomeSectionScreen,
  PlaylistScreen,
  PodcastScreen,
} from './screens/DetailScreens';
import { HistoryScreen } from './screens/HistoryScreen';
import { StatsScreen, WrappedScreen } from './screens/StatsScreen';
import { RecognitionHistoryScreen, RecognitionScreen } from './screens/RecognitionScreen';
import { ListenTogetherScreen } from './screens/ListenTogetherScreen';
import { SettingsScreen } from './screens/SettingsScreen';

const MetrolistRouter: React.FC = () => {
  const { route, isQueueOpen, isLyricsOpen, toast, dismissToast } = useMetrolist();

  const renderRoute = () => {
    switch (route.name) {
      case 'home':
        return <HomeScreen />;
      case 'search':
        return <SearchScreen initialQuery={route.initialQuery} />;
      case 'library':
        return <LibraryScreen initialFilter={route.filter} />;
      case 'album':
        return <AlbumScreen albumId={route.id} />;
      case 'playlist':
        return <PlaylistScreen playlistId={route.id} />;
      case 'artist':
        return <ArtistScreen artistId={route.id} />;
      case 'podcast':
        return <PodcastScreen podcastId={route.id} />;
      case 'homeSection':
        return <HomeSectionScreen shelfId={route.shelfId} />;
      case 'history':
        return <HistoryScreen />;
      case 'statistics':
        return <StatsScreen />;
      case 'wrapped':
        return <WrappedScreen />;
      case 'recognition':
        return <RecognitionScreen />;
      case 'recognitionHistory':
        return <RecognitionHistoryScreen />;
      case 'listenTogether':
        return <ListenTogetherScreen />;
      case 'settings':
        return <SettingsScreen initialPage={route.page} />;
      default:
        return <HomeScreen />;
    }
  };

  const sideSheet = isQueueOpen ? <QueuePanel /> : isLyricsOpen ? <LyricsPanel /> : null;

  return (
    <>
      <AppShell bottomBar={<BottomPlayer />} sideSheet={sideSheet}>
        {renderRoute()}
      </AppShell>

      <FullscreenPlayer />
      <DeviceConnectModal />
      <AddToPlaylistModal />
      <CreatePlaylistModal />
      <SongDetailsModal />

      {toast && (
        <div className="fixed bottom-24 right-4 sm:right-6 z-50 flex items-center gap-3 px-4 py-3 rounded-2xl bg-[var(--m3-on-surface)] text-[var(--m3-surface)] shadow-2xl text-sm font-medium max-w-sm">
          <span className="truncate">{toast.message}</span>
          {toast.actionLabel && toast.onAction && (
            <button
              type="button"
              onClick={() => {
                toast.onAction?.();
                dismissToast();
              }}
              className="text-[var(--m3-primary-container)] font-bold hover:underline shrink-0"
            >
              {toast.actionLabel}
            </button>
          )}
          <button type="button" onClick={dismissToast} className="opacity-70 hover:opacity-100 shrink-0">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
};

export function App() {
  return (
    <MetrolistProvider>
      <MetrolistRouter />
    </MetrolistProvider>
  );
}

export default App;
