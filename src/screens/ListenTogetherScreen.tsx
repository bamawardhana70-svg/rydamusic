import React, { useState } from 'react';
import { Check, Copy, LogOut, Radio, UserCheck, UserPlus, Users, X } from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { Artwork } from '../components/Artwork';

export const ListenTogetherScreen: React.FC = () => {
  const {
    listenTogether,
    createListenRoom,
    joinListenRoom,
    leaveListenRoom,
    approveGuest,
    rejectGuest,
    toggleAutoApproveGuests,
    toggleListenSyncVolume,
    currentSong,
    accountName,
    showToast,
  } = useMetrolist();

  const [nameInput, setNameInput] = useState(accountName || 'Studio Listener');
  const [joinCode, setJoinCode] = useState('');

  const handleCopyCode = () => {
    if (!listenTogether.roomCode) return;
    void navigator.clipboard?.writeText(listenTogether.roomCode);
    showToast(`Copied room code ${listenTogether.roomCode}`);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight">Listen Together</h1>
        <p className="text-sm text-[var(--m3-on-surface-variant)]">
          Host or join a synchronized playback room across browser tabs on this device.
        </p>
      </div>

      {listenTogether.role === 'none' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Host Card */}
          <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-6 space-y-4">
            <div className="w-11 h-11 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center">
              <Radio className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg">Create a Room</h2>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1">
                Control playback and approve guests joining your live queue.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => createListenRoom(nameInput)}
              className="w-full py-2.5 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold"
            >
              Start Hosting
            </button>
          </div>

          {/* Join Card */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              joinListenRoom(joinCode, nameInput);
            }}
            className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-6 space-y-4"
          >
            <div className="w-11 h-11 rounded-2xl bg-[var(--m3-secondary-container)] text-[var(--m3-on-secondary-container)] flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display font-bold text-lg">Join a Room</h2>
              <p className="text-xs text-[var(--m3-on-surface-variant)] mt-1">
                Enter the 6-character code from another Metrolist tab to sync playback.
              </p>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--m3-on-surface-variant)] mb-1">
                Room Code
              </label>
              <input
                type="text"
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="e.g. A7K9P2"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--m3-surface-container-high)] text-sm font-mono uppercase tracking-widest outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={!joinCode.trim()}
              className="w-full py-2.5 rounded-xl bg-[var(--m3-surface-container-highest)] hover:bg-[var(--m3-primary)] hover:text-[var(--m3-on-primary)] text-sm font-semibold transition-colors disabled:opacity-40"
            >
              Request to Join
            </button>
          </form>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Active Room Banner */}
          <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">
                {listenTogether.role === 'host'
                  ? 'Hosting Session'
                  : listenTogether.status === 'waitingApproval'
                    ? 'Waiting for Host Approval'
                    : 'Connected as Guest'}
              </div>
              <div className="flex items-center gap-3">
                <span className="font-mono text-3xl font-bold tracking-widest">
                  {listenTogether.roomCode}
                </span>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="p-2 rounded-xl bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)]"
                  title="Copy room code"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={leaveListenRoom}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)] text-sm font-semibold shrink-0"
            >
              <LogOut className="w-4 h-4" /> Leave Room
            </button>
          </div>

          {/* Current Synced Track */}
          {currentSong && (
            <div className="rounded-2xl bg-[var(--m3-surface-container)] p-4 flex items-center gap-3.5">
              <Artwork src={currentSong.thumbnail} alt={currentSong.title} className="w-12 h-12" showPlayOverlay={false} />
              <div className="min-w-0 flex-1">
                <div className="text-xs text-[var(--m3-on-surface-variant)]">Now Syncing</div>
                <div className="text-sm font-semibold truncate">{currentSong.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {currentSong.artists.map((a) => a.name).join(', ')}
                </div>
              </div>
            </div>
          )}

          {/* Host Controls & Pending Approvals */}
          {listenTogether.role === 'host' && (
            <div className="rounded-3xl bg-[var(--m3-surface-container)] p-5 space-y-4">
              <h2 className="font-display font-bold text-base">Host Controls</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--m3-surface-container-high)] text-sm cursor-pointer">
                  <span>Auto-approve guests</span>
                  <input
                    type="checkbox"
                    checked={listenTogether.autoApproveGuests}
                    onChange={toggleAutoApproveGuests}
                    className="accent-[var(--m3-primary)] w-4 h-4"
                  />
                </label>
                <label className="flex items-center justify-between p-3 rounded-2xl bg-[var(--m3-surface-container-high)] text-sm cursor-pointer">
                  <span>Sync playback volume</span>
                  <input
                    type="checkbox"
                    checked={listenTogether.syncVolume}
                    onChange={toggleListenSyncVolume}
                    className="accent-[var(--m3-primary)] w-4 h-4"
                  />
                </label>
              </div>

              {listenTogether.pendingGuests.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-primary)]">
                    Pending Join Requests
                  </div>
                  {listenTogether.pendingGuests.map((guest) => (
                    <div
                      key={guest.id}
                      className="flex items-center justify-between p-3 rounded-2xl bg-[var(--m3-surface-container-high)]"
                    >
                      <span className="text-sm font-medium">{guest.name}</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => approveGuest(guest.id)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" /> Approve
                        </button>
                        <button
                          type="button"
                          onClick={() => rejectGuest(guest.id)}
                          className="p-1.5 rounded-xl bg-[var(--m3-error-container)] text-[var(--m3-on-error-container)]"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Participants & Activity */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-3xl bg-[var(--m3-surface-container)] p-5 space-y-3">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <Users className="w-4 h-4 text-[var(--m3-primary)]" />
                <span>Participants ({listenTogether.participants.length})</span>
              </div>
              <div className="space-y-2">
                {listenTogether.participants.map((p) => (
                  <div key={p.id} className="flex items-center justify-between text-sm py-1">
                    <span className="font-medium">{p.name}</span>
                    <span className="text-xs text-[var(--m3-on-surface-variant)]">
                      {p.isHost ? 'Host' : 'Guest'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-3xl bg-[var(--m3-surface-container)] p-5 space-y-3">
              <div className="flex items-center gap-2 font-display font-bold text-base">
                <UserCheck className="w-4 h-4 text-[var(--m3-primary)]" />
                <span>Session Log</span>
              </div>
              <div className="space-y-2 max-h-44 overflow-y-auto text-xs text-[var(--m3-on-surface-variant)]">
                {listenTogether.logs.map((log) => (
                  <div key={log.id} className="flex justify-between gap-2">
                    <span>{log.text}</span>
                    <span className="tabular-nums shrink-0">
                      {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
