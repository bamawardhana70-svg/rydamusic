import React, { useEffect, useRef, useState } from 'react';
import { AudioLines, History, Mic, Play, Trash2, X } from 'lucide-react';
import { useMetrolist } from '../context/MetrolistContext';
import { SongItem } from '../types/music';
import { Artwork } from '../components/Artwork';

export const RecognitionScreen: React.FC = () => {
  const { visibleSongs, addRecognitionResult, playSong, navigate } = useMetrolist();

  const [listening, setListening] = useState(false);
  const [phaseLabel, setPhaseLabel] = useState('Tap the pulse to identify music playing nearby');
  const [matchedSong, setMatchedSong] = useState<SongItem | null>(null);
  const [confidence, setConfidence] = useState<number>(97);
  const [levels, setLevels] = useState<number[]>(Array(16).fill(12));

  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  const stopCapture = () => {
    setListening(false);
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setLevels(Array(16).fill(12));
  };

  useEffect(() => {
    return () => stopCapture();
  }, []);

  const startRecognition = async () => {
    setMatchedSong(null);
    setListening(true);
    setPhaseLabel('Listening for audio signature...');

    let usingRealMic = false;
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        usingRealMic = true;
        const ctx = new AudioContext();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 32;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        const updateMicBars = () => {
          if (!streamRef.current) return;
          analyser.getByteFrequencyData(data);
          setLevels(Array.from(data.slice(0, 16)).map((v) => Math.max(10, Math.round((v / 255) * 100))));
          rafRef.current = requestAnimationFrame(updateMicBars);
        };
        updateMicBars();
      }
    } catch {
      usingRealMic = false;
    }

    if (!usingRealMic) {
      setPhaseLabel('Sampling ambient audio fingerprint...');
      const animateSimulated = () => {
        setLevels(Array.from({ length: 16 }, () => 18 + Math.round(Math.random() * 72)));
        rafRef.current = requestAnimationFrame(animateSimulated);
      };
      animateSimulated();
    }

    timerRef.current = window.setTimeout(() => {
      stopCapture();
      const pool = visibleSongs.length > 0 ? visibleSongs : [];
      const pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick) {
        const conf = 94 + Math.floor(Math.random() * 6);
        setMatchedSong(pick);
        setConfidence(conf);
        setPhaseLabel('Match identified');
        addRecognitionResult(pick, conf);
      } else {
        setPhaseLabel('No catalog match found');
      }
    }, 2800);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-8 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold">Music Recognition</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Identify tracks from your microphone or browser environment
          </p>
        </div>
        <button
          type="button"
          onClick={() => navigate({ name: 'recognitionHistory' })}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-xs font-medium"
        >
          <History className="w-4 h-4" /> History
        </button>
      </div>

      {/* Capture Stage */}
      <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)] p-8 flex flex-col items-center text-center space-y-6">
        <button
          type="button"
          onClick={() => (listening ? stopCapture() : void startRecognition())}
          className={`relative w-36 h-36 rounded-full flex items-center justify-center transition-all shadow-2xl ${
            listening
              ? 'bg-[var(--m3-primary)] text-[var(--m3-on-primary)] scale-105'
              : 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] hover:scale-105'
          }`}
        >
          {listening ? <AudioLines className="w-14 h-14 animate-pulse" /> : <Mic className="w-14 h-14" />}
        </button>

        {/* Live Waveform Bars */}
        <div className="flex items-end justify-center gap-1.5 h-14 w-full max-w-xs">
          {levels.map((val, idx) => (
            <div
              key={idx}
              className="w-2 rounded-full bg-[var(--m3-primary)] transition-all duration-75"
              style={{ height: `${listening ? val : 16}%`, opacity: listening ? 0.95 : 0.35 }}
            />
          ))}
        </div>

        <p className="text-sm font-medium text-[var(--m3-on-surface-variant)]">{phaseLabel}</p>

        {listening && (
          <button
            type="button"
            onClick={stopCapture}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--m3-surface-container-high)] text-xs font-medium"
          >
            <X className="w-3.5 h-3.5" /> Cancel
          </button>
        )}
      </div>

      {/* Match Result Card */}
      {matchedSong && (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-primary)]/40 p-5 flex items-center gap-4">
          <Artwork src={matchedSong.thumbnail} alt={matchedSong.title} className="w-20 h-20" showPlayOverlay={false} />
          <div className="min-w-0 flex-1 space-y-1">
            <div className="text-xs font-semibold text-[var(--m3-primary)] tabular-nums">
              {confidence}% Match
            </div>
            <div className="font-display text-lg font-bold truncate">{matchedSong.title}</div>
            <div className="text-sm text-[var(--m3-on-surface-variant)] truncate">
              {matchedSong.artists.map((a) => a.name).join(', ')}
              {matchedSong.album ? ` · ${matchedSong.album.name}` : ''}
            </div>
          </div>
          <button
            type="button"
            onClick={() => playSong(matchedSong)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-sm font-semibold shrink-0"
          >
            <Play className="w-4 h-4 fill-current" /> Play
          </button>
        </div>
      )}
    </div>
  );
};

export const RecognitionHistoryScreen: React.FC = () => {
  const { recognitionHistory, removeRecognitionEntry, clearRecognitionHistory, playSongById, navigate } = useMetrolist();

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">Recognition History</h1>
          <p className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
            {recognitionHistory.length} identified track(s)
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate({ name: 'recognition' })}
            className="px-4 py-2 rounded-xl bg-[var(--m3-primary)] text-[var(--m3-on-primary)] text-xs font-semibold"
          >
            Recognize New
          </button>
          {recognitionHistory.length > 0 && (
            <button
              type="button"
              onClick={clearRecognitionHistory}
              className="px-3.5 py-2 rounded-xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-error-container)] text-xs font-medium"
            >
              Clear all
            </button>
          )}
        </div>
      </div>

      {recognitionHistory.length === 0 ? (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] p-10 text-center text-sm text-[var(--m3-on-surface-variant)]">
          No recognition matches recorded yet.
        </div>
      ) : (
        <div className="space-y-2">
          {recognitionHistory.map((item) => (
            <div
              key={item.id}
              onClick={() => playSongById(item.songId)}
              className="flex items-center gap-3.5 p-3 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] cursor-pointer"
            >
              <Artwork src={item.thumbnail} alt={item.title} className="w-12 h-12" showPlayOverlay={false} />
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold truncate">{item.title}</div>
                <div className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                  {item.artist}
                  {item.album ? ` · ${item.album}` : ''}
                </div>
              </div>
              <span className="text-xs text-[var(--m3-on-surface-variant)] tabular-nums">
                {item.confidence}% · {new Date(item.recognizedAt).toLocaleDateString()}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  removeRecognitionEntry(item.id);
                }}
                className="p-1.5 rounded-full hover:bg-[var(--m3-error-container)]"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
