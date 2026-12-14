# Metrolist (React Web Edition)

A Material 3 Expressive music client rewritten in React, TypeScript, Vite, and Tailwind CSS v4.

## Features

- **Home & Discovery**: Mood filter chips, customizable Speed Dial, Surprise Me radio mix, Quick Picks, horizontal shelves, and Metrolist Wrapped.
- **Web Audio Playback & MetroEQ**: Built-in Web Audio synthesizer per track plus local audio file playback (`Load Audio`), 5-band parametric equalizer (`MetroEQ`), dynamics normalization, playback speed control, and sleep timer with optional fade-out.
- **Material 3 Expressive Theming**: Light, Dark, and Pure Black OLED modes, dynamic accent seed extraction from album artwork, customizable seek slider styles (`standard`, `wavy`, `squiggly`), and 5 fullscreen player canvas backgrounds.
- **Synced Lyrics & Queue**: Auto-scrolling synced lyrics with click-to-seek, timing offset adjustment, romanization/translation toggles, and a reorderable, lockable Up Next queue with undo removal.
- **Library & Playlists**: Liked Songs, Offline/Cached, and Top 100 auto-playlists, custom playlist creation/reordering, and JSON/M3U/CSV import & export.
- **History, Statistics & Recognition**: Chronologically grouped listening history, weekly/monthly/yearly/all-time analytics, microphone/ambient music recognition with history, and cross-tab **Listen Together** rooms via `BroadcastChannel`.
- **Local Persistence & Backup**: Full client-side `localStorage` persistence plus portable `.json` backup export and restore.

## Development

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
```
