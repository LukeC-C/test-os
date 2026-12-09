export interface AppItem {
  id: string;
  name: string;
  icon: string;
  color: string;
  source: 'app' | 'steam' | 'gamepass';
  lastPlayed?: number;
}

const DAY = 86_400_000;
const base = Date.UTC(2026, 11, 9);

/** Mock installed apps (spec §9.3). Games carry a last-played time. */
export const mockApps: AppItem[] = [
  { id: 'discord', name: 'Discord', icon: 'D', color: '#5865f2', source: 'app' },
  { id: 'gmail', name: 'Gmail', icon: 'G', color: '#c5221f', source: 'app' },
  { id: 'chrome', name: 'Chrome', icon: 'C', color: '#1a73e8', source: 'app' },
  { id: 'spotify', name: 'Spotify', icon: 'S', color: '#1db954', source: 'app' },
  { id: 'steam', name: 'Steam', icon: 'St', color: '#1b2838', source: 'app' },
  { id: 'xbox', name: 'Xbox', icon: 'X', color: '#107c10', source: 'app' },
  { id: 'vlc', name: 'VLC', icon: 'V', color: '#e85e00', source: 'app' },
  { id: 'obs', name: 'OBS', icon: 'O', color: '#302e31', source: 'app' },
  { id: 'gimp', name: 'GIMP', icon: 'Gi', color: '#5c5543', source: 'app' },
  { id: 'blender', name: 'Blender', icon: 'B', color: '#e87d0d', source: 'app' },
  { id: 'notes', name: 'Notes', icon: 'N', color: '#d4b26a', source: 'app' },
  { id: 'photos', name: 'Photos', icon: 'P', color: '#4a7a9b', source: 'app' },
  { id: 'maps', name: 'Maps', icon: 'M', color: '#34a853', source: 'app' },
  { id: 'calc', name: 'Calculator', icon: '=', color: '#555a61', source: 'app' },
  { id: 'torrent', name: 'Downloads', icon: '↓', color: '#3b5b7a', source: 'app' },
  { id: 'reader', name: 'Reader', icon: 'R', color: '#7a4a2f', source: 'app' },
  { id: 'weather', name: 'Weather', icon: '☁', color: '#2f6b7a', source: 'app' },
  { id: 'podcasts', name: 'Podcasts', icon: '◉', color: '#8e44ad', source: 'app' },
  { id: 'g-ridge', name: 'Ridge Runner', icon: 'RR', color: '#a8492f', source: 'steam', lastPlayed: base - 1 * DAY },
  { id: 'g-hollow', name: 'Hollow Keep', icon: 'HK', color: '#4a3a6b', source: 'steam', lastPlayed: base - 9 * DAY },
  { id: 'g-drift', name: 'Drift Circuit', icon: 'DC', color: '#2f4a7a', source: 'steam', lastPlayed: base - 3 * DAY },
  { id: 'g-starfall', name: 'Starfall Tactics', icon: 'ST', color: '#6b5a2f', source: 'gamepass', lastPlayed: base - 0.5 * DAY },
  { id: 'g-tidal', name: 'Tidal Farm', icon: 'TF', color: '#3f6b3a', source: 'gamepass', lastPlayed: base - 20 * DAY },
];
