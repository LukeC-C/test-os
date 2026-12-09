export interface LibraryItem {
  id: string;
  name: string;
  kind: 'playlist' | 'album';
  color: string;
  tracks: string[];
}

const t = (...names: string[]) => names;

/** Mock Spotify library (spec §11: Spotify is mocked). */
export const library: LibraryItem[] = [
  { id: 'pl-focus', name: 'Deep Focus', kind: 'playlist', color: '#3b5b7a', tracks: t('Slow Tide', 'Northern Glass', 'Quiet Hours', 'Paper Lanterns') },
  { id: 'pl-run', name: 'Morning Run', kind: 'playlist', color: '#a8492f', tracks: t('Pace Setter', 'Hill Repeats', 'Cool Down') },
  { id: 'al-harbor', name: 'Harbor Lights', kind: 'album', color: '#2f6b62', tracks: t('Dock 9', 'Salt Air', 'Fog Signal', 'Last Ferry') },
  { id: 'pl-late', name: 'Late Night Drive', kind: 'playlist', color: '#4a3a6b', tracks: t('Overpass', 'Neon Rain', 'Exit 41') },
  { id: 'al-orbit', name: 'Low Orbit', kind: 'album', color: '#6b5a2f', tracks: t('Launch Window', 'Apogee', 'Reentry') },
  { id: 'pl-study', name: 'Study Beats', kind: 'playlist', color: '#3f6b3a', tracks: t('Margin Notes', 'Index Cards', 'Open Book', 'Due Date') },
  { id: 'al-cedar', name: 'Cedar & Smoke', kind: 'album', color: '#7a4a2f', tracks: t('Kindling', 'Ember', 'Ash') },
  { id: 'pl-gym', name: 'Heavy Sets', kind: 'playlist', color: '#7a2f3b', tracks: t('Warm-up', 'Top Set', 'Back-off') },
  { id: 'al-static', name: 'Static Bloom', kind: 'album', color: '#2f4a7a', tracks: t('Tuning', 'Carrier Wave', 'Bloom') },
  { id: 'pl-sunday', name: 'Slow Sunday', kind: 'playlist', color: '#6b6b2f', tracks: t('Coffee Steam', 'Window Seat', 'Long Walk') },
  { id: 'al-granite', name: 'Granite', kind: 'album', color: '#555a61', tracks: t('Quarry', 'Fault Line', 'Bedrock') },
  { id: 'pl-code', name: 'Coding Flow', kind: 'playlist', color: '#2f6b7a', tracks: t('Compile', 'Hot Reload', 'Green Build', 'Ship It') },
];
