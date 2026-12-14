import { HistoryEntry } from '../types/music';

export function formatDuration(secondsOrMs: number, isMs = false): string {
  const totalSeconds = Math.max(0, Math.floor(isMs ? secondsOrMs / 1000 : secondsOrMs));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

export function formatTotalListeningTime(totalMs: number): string {
  const totalMinutes = Math.floor(totalMs / 60000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return `${hours}h ${minutes}m`;
  }
  return `${minutes}m`;
}

export type DateBucket = 'Today' | 'Yesterday' | 'This Week' | 'Last Week' | 'Earlier';

export function getDateBucket(timestampMs: number, nowMs = Date.now()): DateBucket {
  const startOfToday = new Date(nowMs);
  startOfToday.setHours(0, 0, 0, 0);
  const todayMs = startOfToday.getTime();
  const dayMs = 86_400_000;

  if (timestampMs >= todayMs) return 'Today';
  if (timestampMs >= todayMs - dayMs) return 'Yesterday';
  if (timestampMs >= todayMs - 7 * dayMs) return 'This Week';
  if (timestampMs >= todayMs - 14 * dayMs) return 'Last Week';
  return 'Earlier';
}

export function groupHistoryByBucket(entries: HistoryEntry[]): Array<{ bucket: DateBucket; items: HistoryEntry[] }> {
  const order: DateBucket[] = ['Today', 'Yesterday', 'This Week', 'Last Week', 'Earlier'];
  const map = new Map<DateBucket, HistoryEntry[]>();
  for (const bucket of order) map.set(bucket, []);
  for (const entry of entries) {
    const b = getDateBucket(entry.playedAt);
    map.get(b)?.push(entry);
  }
  return order
    .map((bucket) => ({ bucket, items: map.get(bucket) ?? [] }))
    .filter((group) => group.items.length > 0);
}

export type ParsedYouTubeUrl =
  | { type: 'video'; id: string; startSeconds?: number }
  | { type: 'playlist'; id: string }
  | { type: 'album'; id: string }
  | { type: 'artist'; id: string };

export function parseYouTubeUrl(input: string): ParsedYouTubeUrl | null {
  const trimmed = input.trim();
  if (!trimmed.startsWith('http://') && !trimmed.startsWith('https://')) return null;
  try {
    const url = new URL(trimmed);
    const host = url.hostname.replace(/^www\./, '').replace(/^music\./, '');
    if (host !== 'youtube.com' && host !== 'youtu.be' && host !== 'm.youtube.com') return null;

    if (host === 'youtu.be') {
      const id = url.pathname.slice(1).split('/')[0];
      if (!id) return null;
      const t = url.searchParams.get('t');
      return { type: 'video', id, startSeconds: t ? parseInt(t, 10) || 0 : undefined };
    }

    const v = url.searchParams.get('v');
    if (v) {
      const t = url.searchParams.get('t');
      return { type: 'video', id: v, startSeconds: t ? parseInt(t, 10) || 0 : undefined };
    }

    const list = url.searchParams.get('list');
    if (list) {
      if (list.startsWith('OLAK5uy_')) return { type: 'album', id: list };
      return { type: 'playlist', id: list };
    }

    if (url.pathname.startsWith('/channel/')) {
      const id = url.pathname.replace('/channel/', '').split('/')[0];
      if (id) return { type: 'artist', id };
    }
    if (url.pathname.startsWith('/browse/')) {
      const id = url.pathname.replace('/browse/', '').split('/')[0];
      if (id.startsWith('MPRE')) return { type: 'album', id };
      if (id.startsWith('UC')) return { type: 'artist', id };
      if (id) return { type: 'playlist', id };
    }
  } catch {
    return null;
  }
  return null;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255];
}

function rgbToHex(r: number, g: number, b: number): string {
  return (
    '#' +
    [r, g, b]
      .map((x) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0'))
      .join('')
  );
}

function mixColors(hexA: string, hexB: string, weightB: number): string {
  const [r1, g1, b1] = hexToRgb(hexA);
  const [r2, g2, b2] = hexToRgb(hexB);
  const w = Math.max(0, Math.min(1, weightB));
  return rgbToHex(r1 * (1 - w) + r2 * w, g1 * (1 - w) + g2 * w, b1 * (1 - w) + b2 * w);
}

export function applyDynamicThemeSeed(seedHex: string, isDark: boolean, pureBlack: boolean) {
  const root = document.documentElement;
  if (isDark) {
    root.style.setProperty('--m3-seed', seedHex);
    root.style.setProperty('--m3-primary', mixColors(seedHex, '#ffffff', 0.58));
    root.style.setProperty('--m3-on-primary', mixColors(seedHex, '#000000', 0.72));
    root.style.setProperty('--m3-primary-container', mixColors(seedHex, '#0a0d14', 0.45));
    root.style.setProperty('--m3-on-primary-container', mixColors(seedHex, '#ffffff', 0.82));
    root.style.setProperty('--m3-secondary-container', mixColors(seedHex, '#1c212c', 0.76));
    root.style.setProperty('--m3-on-secondary-container', mixColors(seedHex, '#ffffff', 0.82));
    if (pureBlack) {
      root.style.setProperty('--m3-background', '#000000');
      root.style.setProperty('--m3-surface', '#000000');
      root.style.setProperty('--m3-surface-container-low', '#090a0d');
      root.style.setProperty('--m3-surface-container', mixColors('#101218', seedHex, 0.04));
      root.style.setProperty('--m3-surface-container-high', mixColors('#181b22', seedHex, 0.06));
      root.style.setProperty('--m3-surface-container-highest', mixColors('#222630', seedHex, 0.08));
    } else {
      root.style.setProperty('--m3-background', mixColors('#0d0f14', seedHex, 0.04));
      root.style.setProperty('--m3-surface', mixColors('#12151c', seedHex, 0.05));
      root.style.setProperty('--m3-surface-container-low', mixColors('#171b24', seedHex, 0.05));
      root.style.setProperty('--m3-surface-container', mixColors('#1c212c', seedHex, 0.07));
      root.style.setProperty('--m3-surface-container-high', mixColors('#242a37', seedHex, 0.09));
      root.style.setProperty('--m3-surface-container-highest', mixColors('#2e3545', seedHex, 0.11));
    }
  } else {
    root.style.setProperty('--m3-seed', seedHex);
    root.style.setProperty('--m3-primary', mixColors(seedHex, '#000000', 0.18));
    root.style.setProperty('--m3-on-primary', '#ffffff');
    root.style.setProperty('--m3-primary-container', mixColors(seedHex, '#ffffff', 0.78));
    root.style.setProperty('--m3-on-primary-container', mixColors(seedHex, '#000000', 0.65));
    root.style.setProperty('--m3-secondary-container', mixColors(seedHex, '#eef0f6', 0.78));
    root.style.setProperty('--m3-on-secondary-container', mixColors(seedHex, '#111521', 0.78));
    root.style.setProperty('--m3-background', mixColors('#f8f9fc', seedHex, 0.02));
    root.style.setProperty('--m3-surface', '#ffffff');
    root.style.setProperty('--m3-surface-container-low', mixColors('#f3f5fa', seedHex, 0.03));
    root.style.setProperty('--m3-surface-container', mixColors('#eceff7', seedHex, 0.05));
    root.style.setProperty('--m3-surface-container-high', mixColors('#e4e8f2', seedHex, 0.06));
    root.style.setProperty('--m3-surface-container-highest', mixColors('#dce1ed', seedHex, 0.08));
  }
}

export function buildCustomArtworkSvg(title: string, c1: string, c2: string): string {
  const safeTitle = title.replace(/[<>&"']/g, '').slice(0, 18);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" width="400" height="400">
    <defs>
      <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${c1}" />
        <stop offset="100%" stop-color="${c2}" />
      </linearGradient>
    </defs>
    <rect width="400" height="400" fill="url(#g)" />
    <circle cx="290" cy="110" r="140" fill="rgba(255,255,255,0.08)" />
    <circle cx="110" cy="300" r="110" fill="rgba(0,0,0,0.18)" />
    <circle cx="200" cy="200" r="68" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="2" />
    <circle cx="200" cy="200" r="22" fill="rgba(255,255,255,0.18)" />
    <text x="28" y="366" fill="rgba(255,255,255,0.78)" font-family="sans-serif" font-size="22" font-weight="600" letter-spacing="0.5">${safeTitle}</text>
  </svg>`;
  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
