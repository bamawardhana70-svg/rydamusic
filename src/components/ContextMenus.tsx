import React, { useEffect, useState } from 'react';
import {
  Ban,
  Check,
  Disc,
  Download,
  Heart,
  Info,
  ListEnd,
  ListPlus,
  Pin,
  Play,
  Plus,
  Radio,
  Share2,
  User,
  X,
} from 'lucide-react';
import { AlbumItem, ArtistItem, PlaylistItem, SongItem } from '../types/music';
import { useMetrolist } from '../context/MetrolistContext';
import { formatDuration } from '../utils/formatters';
import { Artwork } from './Artwork';

interface SongMenuModalProps {
  song: SongItem | null;
  onClose: () => void;
  playlistContextId?: string;
  onRemoveFromPlaylist?: () => void;
}

export const SongMenuModal: React.FC<SongMenuModalProps> = ({
  song,
  onClose,
  playlistContextId,
  onRemoveFromPlaylist,
}) => {
  const {
    playSong,
    startRadio,
    addToQueue,
    likedSongIds,
    toggleLikeSong,
    cachedSongIds,
    toggleCacheSong,
    speedDialIds,
    togglePinSpeedDial,
    openAddToPlaylistModal,
    navigate,
    blockSong,
    setSongDetailsTarget,
    showToast,
  } = useMetrolist();

  if (!song) return null;
  const isLiked = likedSongIds.includes(song.id);
  const isCached = cachedSongIds.includes(song.id);
  const isPinned = speedDialIds.includes(song.id);
  const primaryArtist = song.artists[0];

  const handleShare = () => {
    const link = `https://music.youtube.com/watch?v=${song.id}`;
    void navigator.clipboard?.writeText(link);
    showToast('Copied track link to clipboard');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl max-h-[85vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 pb-4 border-b border-[var(--m3-outline-variant)]">
          <Artwork src={song.thumbnail} alt={song.title} className="w-12 h-12" showPlayOverlay={false} />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm truncate text-[var(--m3-on-surface)]">{song.title}</h3>
            <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
              {song.artists.map((a) => a.name).join(', ')}
              {song.album ? ` · ${song.album.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-2 space-y-1">
          <MenuAction
            icon={<Play className="w-4 h-4" />}
            label="Play now"
            onClick={() => {
              playSong(song);
              onClose();
            }}
          />
          <MenuAction
            icon={<Radio className="w-4 h-4" />}
            label="Start radio"
            onClick={() => {
              startRadio(song);
              onClose();
            }}
          />
          <MenuAction
            icon={<ListPlus className="w-4 h-4" />}
            label="Play next"
            onClick={() => {
              addToQueue([song], true);
              onClose();
            }}
          />
          <MenuAction
            icon={<ListEnd className="w-4 h-4" />}
            label="Add to queue"
            onClick={() => {
              addToQueue([song], false);
              onClose();
            }}
          />
          <MenuAction
            icon={<Heart className={`w-4 h-4 ${isLiked ? 'fill-current text-[var(--m3-primary)]' : ''}`} />}
            label={isLiked ? 'Remove from Liked Songs' : 'Add to Liked Songs'}
            onClick={() => {
              toggleLikeSong(song.id);
              onClose();
            }}
          />
          <MenuAction
            icon={<Plus className="w-4 h-4" />}
            label="Add to playlist"
            onClick={() => {
              onClose();
              openAddToPlaylistModal([song.id]);
            }}
          />
          <MenuAction
            icon={<Download className="w-4 h-4" />}
            label={isCached ? 'Remove from Offline Cache' : 'Save for Offline Playback'}
            onClick={() => {
              toggleCacheSong(song.id);
              onClose();
            }}
          />
          <MenuAction
            icon={<Pin className="w-4 h-4" />}
            label={isPinned ? 'Unpin from Speed Dial' : 'Pin to Speed Dial'}
            onClick={() => {
              togglePinSpeedDial(song.id);
              onClose();
            }}
          />
          {song.album && (
            <MenuAction
              icon={<Disc className="w-4 h-4" />}
              label={`Go to album (${song.album.name})`}
              onClick={() => {
                navigate({ name: 'album', id: song.album!.id });
                onClose();
              }}
            />
          )}
          {primaryArtist?.id && (
            <MenuAction
              icon={<User className="w-4 h-4" />}
              label={`Go to artist (${primaryArtist.name})`}
              onClick={() => {
                navigate({ name: 'artist', id: primaryArtist.id! });
                onClose();
              }}
            />
          )}
          {playlistContextId && onRemoveFromPlaylist && (
            <MenuAction
              icon={<X className="w-4 h-4 text-[var(--m3-error)]" />}
              label="Remove from this playlist"
              onClick={() => {
                onRemoveFromPlaylist();
                onClose();
              }}
            />
          )}
          <MenuAction icon={<Share2 className="w-4 h-4" />} label="Copy share link" onClick={handleShare} />
          <MenuAction
            icon={<Info className="w-4 h-4" />}
            label="Song details & metadata"
            onClick={() => {
              setSongDetailsTarget(song);
              onClose();
            }}
          />
          <MenuAction
            icon={<Ban className="w-4 h-4" />}
            label="Hide track from recommendations"
            onClick={() => {
              blockSong(song.id);
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};

interface CollectionMenuModalProps {
  target:
    | { kind: 'album'; item: AlbumItem }
    | { kind: 'playlist'; item: PlaylistItem }
    | { kind: 'artist'; item: ArtistItem }
    | null;
  onClose: () => void;
}

export const CollectionMenuModal: React.FC<CollectionMenuModalProps> = ({ target, onClose }) => {
  const {
    allSongs,
    playQueue,
    shufflePlay,
    addToQueue,
    likedAlbumIds,
    toggleLikeAlbum,
    savedPlaylistIds,
    toggleSavePlaylist,
    subscribedArtistIds,
    toggleSubscribeArtist,
    speedDialIds,
    togglePinSpeedDial,
    navigate,
    showToast,
  } = useMetrolist();

  if (!target) return null;

  const title = target.item.title;
  const thumb = target.item.thumbnail;
  const isPinned = speedDialIds.includes(target.item.id);

  const getSongs = (): SongItem[] => {
    if (target.kind === 'album') {
      return target.item.songIds.map((id) => allSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];
    }
    if (target.kind === 'playlist') {
      return target.item.songIds.map((id) => allSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];
    }
    return target.item.topSongIds.map((id) => allSongs.find((s) => s.id === id)).filter(Boolean) as SongItem[];
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-t-3xl sm:rounded-3xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 pb-4 border-b border-[var(--m3-outline-variant)]">
          <Artwork
            src={thumb}
            alt={title}
            className="w-12 h-12"
            isCircular={target.kind === 'artist'}
            showPlayOverlay={false}
          />
          <div className="min-w-0 flex-1">
            <h3 className="font-semibold text-sm truncate">{title}</h3>
            <p className="text-xs text-[var(--m3-on-surface-variant)] capitalize">{target.kind}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="py-2 space-y-1">
          <MenuAction
            icon={<Play className="w-4 h-4" />}
            label="Play"
            onClick={() => {
              playQueue(getSongs());
              onClose();
            }}
          />
          <MenuAction
            icon={<Radio className="w-4 h-4" />}
            label="Shuffle play"
            onClick={() => {
              shufflePlay(getSongs());
              onClose();
            }}
          />
          <MenuAction
            icon={<ListEnd className="w-4 h-4" />}
            label="Add all to queue"
            onClick={() => {
              addToQueue(getSongs());
              onClose();
            }}
          />
          {target.kind === 'album' && (
            <MenuAction
              icon={<Heart className="w-4 h-4" />}
              label={likedAlbumIds.includes(target.item.id) ? 'Remove album from Library' : 'Save album to Library'}
              onClick={() => {
                toggleLikeAlbum(target.item.id);
                onClose();
              }}
            />
          )}
          {target.kind === 'playlist' && (
            <MenuAction
              icon={<Heart className="w-4 h-4" />}
              label={savedPlaylistIds.includes(target.item.id) ? 'Remove playlist from Library' : 'Save playlist to Library'}
              onClick={() => {
                toggleSavePlaylist(target.item.id);
                onClose();
              }}
            />
          )}
          {target.kind === 'artist' && (
            <MenuAction
              icon={<User className="w-4 h-4" />}
              label={subscribedArtistIds.includes(target.item.id) ? 'Unsubscribe' : 'Subscribe'}
              onClick={() => {
                toggleSubscribeArtist(target.item.id);
                onClose();
              }}
            />
          )}
          <MenuAction
            icon={<Pin className="w-4 h-4" />}
            label={isPinned ? 'Unpin from Speed Dial' : 'Pin to Speed Dial'}
            onClick={() => {
              togglePinSpeedDial(target.item.id);
              onClose();
            }}
          />
          <MenuAction
            icon={<Info className="w-4 h-4" />}
            label={`Open ${target.kind} page`}
            onClick={() => {
              navigate({ name: target.kind, id: target.item.id });
              onClose();
            }}
          />
          <MenuAction
            icon={<Share2 className="w-4 h-4" />}
            label="Copy share link"
            onClick={() => {
              void navigator.clipboard?.writeText(`https://music.youtube.com/browse/${target.item.id}`);
              showToast('Copied link to clipboard');
              onClose();
            }}
          />
        </div>
      </div>
    </div>
  );
};

const MenuAction: React.FC<{ icon: React.ReactNode; label: string; onClick: () => void }> = ({
  icon,
  label,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-[var(--m3-on-surface)] hover:bg-[var(--m3-surface-container-high)] transition-colors text-left"
  >
    <span className="text-[var(--m3-on-surface-variant)] shrink-0">{icon}</span>
    <span className="truncate">{label}</span>
  </button>
);

export const AddToPlaylistModal: React.FC = () => {
  const {
    addToPlaylistTargetIds,
    closeAddToPlaylistModal,
    playlists,
    addSongsToPlaylist,
    createPlaylist,
  } = useMetrolist();
  const [newTitle, setNewTitle] = useState('');

  if (!addToPlaylistTargetIds) return null;

  const editablePlaylists = playlists.filter((p) => p.isEditable);

  const handleCreateAndAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    createPlaylist(newTitle, '', addToPlaylistTargetIds);
    setNewTitle('');
    closeAddToPlaylistModal();
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={closeAddToPlaylistModal}
    >
      <div
        className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-display font-semibold text-lg">Add to playlist</h3>
          <button
            type="button"
            onClick={closeAddToPlaylistModal}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleCreateAndAdd} className="flex gap-2 mb-4">
          <input
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New playlist name..."
            className="flex-1 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
          />
          <button
            type="submit"
            disabled={!newTitle.trim()}
            className="px-4 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-medium disabled:opacity-40"
          >
            Create
          </button>
        </form>

        <div className="space-y-1.5 max-h-64 overflow-y-auto">
          {editablePlaylists.length === 0 ? (
            <p className="text-sm text-[var(--m3-on-surface-variant)] py-4 text-center">
              Create your first playlist above.
            </p>
          ) : (
            editablePlaylists.map((pl) => {
              const allIncluded = addToPlaylistTargetIds.every((id) => pl.songIds.includes(id));
              return (
                <button
                  key={pl.id}
                  type="button"
                  onClick={() => {
                    addSongsToPlaylist(pl.id, addToPlaylistTargetIds);
                    closeAddToPlaylistModal();
                  }}
                  className="w-full flex items-center gap-3 p-2.5 rounded-xl hover:bg-[var(--m3-surface-container-high)] transition-colors text-left"
                >
                  <Artwork src={pl.thumbnail} alt={pl.title} className="w-10 h-10" showPlayOverlay={false} />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">{pl.title}</div>
                    <div className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                      {pl.songIds.length} tracks
                    </div>
                  </div>
                  {allIncluded && <Check className="w-4 h-4 text-[var(--m3-primary)]" />}
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};

export const CreatePlaylistModal: React.FC = () => {
  const { createPlaylistModalOpen, setCreatePlaylistModalOpen, createPlaylist, navigate } = useMetrolist();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (!createPlaylistModalOpen) {
      setTitle('');
      setDescription('');
    }
  }, [createPlaylistModalOpen]);

  if (!createPlaylistModalOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const pl = createPlaylist(title, description);
    setCreatePlaylistModalOpen(false);
    navigate({ name: 'playlist', id: pl.id });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setCreatePlaylistModalOpen(false)}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg">New Playlist</h3>
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(false)}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">Title</label>
            <input
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Late Night Synthesis"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)]"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">
              Description (optional)
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes on mood, tempo, or session..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none focus:ring-2 focus:ring-[var(--m3-primary)] resize-none"
            />
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => setCreatePlaylistModalOpen(false)}
            className="px-4 py-2 rounded-xl text-sm font-medium hover:bg-[var(--m3-surface-container-high)]"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-5 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
          >
            Create
          </button>
        </div>
      </form>
    </div>
  );
};

export const SongDetailsModal: React.FC = () => {
  const { songDetailsTarget, setSongDetailsTarget, cachedSongIds } = useMetrolist();
  if (!songDetailsTarget) return null;

  const isCached = cachedSongIds.includes(songDetailsTarget.id);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={() => setSongDetailsTarget(null)}
    >
      <div
        className="w-full max-w-md bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] rounded-3xl p-6 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold text-lg">Track Details</h3>
          <button
            type="button"
            onClick={() => setSongDetailsTarget(null)}
            className="p-2 rounded-full hover:bg-[var(--m3-surface-container-high)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <Artwork src={songDetailsTarget.thumbnail} alt={songDetailsTarget.title} className="w-16 h-16" showPlayOverlay={false} />
          <div className="min-w-0">
            <h4 className="font-semibold text-base truncate">{songDetailsTarget.title}</h4>
            <p className="text-sm text-[var(--m3-on-surface-variant)] truncate">
              {songDetailsTarget.artists.map((a) => a.name).join(', ')}
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-3 text-sm pt-2 border-t border-[var(--m3-outline-variant)]">
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Track ID</dt>
            <dd className="font-mono text-xs truncate mt-0.5">{songDetailsTarget.id}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Duration</dt>
            <dd className="tabular-nums mt-0.5">{formatDuration(songDetailsTarget.duration)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Album</dt>
            <dd className="truncate mt-0.5">{songDetailsTarget.album?.name ?? 'Single'}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Release Year</dt>
            <dd className="tabular-nums mt-0.5">{songDetailsTarget.year ?? 2026}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Audio Source</dt>
            <dd className="mt-0.5">
              {songDetailsTarget.localObjectUrl ? 'Local File (Web Audio)' : 'Web Audio Synth Engine (48 kHz)'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--m3-on-surface-variant)]">Offline Cache</dt>
            <dd className="mt-0.5">{isCached ? 'Cached locally' : 'Streamed'}</dd>
          </div>
        </dl>
      </div>
    </div>
  );
};
