import { useRef, useState } from 'react';
import { useOverlayRegion } from '../host/regions';
import { useConfig } from '../config/configStore';
import { formatShortcut } from '../input/labels';
import { library } from '../mock/library';
import { useShellStore } from '../shell/store';
import Tooltip from '../ui/Tooltip';
import LibraryGrid from './LibraryGrid';
import { useMusicStore } from './musicStore';
import { SHUFFLE_LABEL } from './shuffle';
import './music.css';
import SampleTag from '../ui/SampleTag';

/** Spotify-style overlay, bottom right, toggled with Super+S (spec §6.5). Playback is mocked. */
export default function MusicOverlay() {
  const visible = useShellStore((s) => s.musicVisible);
  const superKey = useConfig().system.superKey;
  const { currentId, trackIndex, playing, shuffle } = useMusicStore();
  const [grid, setGrid] = useState(false);
  const box = useRef<HTMLElement>(null);
  useOverlayRegion(box, visible);
  const item = library.find((l) => l.id === currentId) ?? library[0];
  const music = useMusicStore.getState();
  const key = (k: string) => formatShortcut(['Super', k], superKey);

  return (
    <aside ref={box} className="music" data-testid="music-overlay" data-visible={String(visible)} aria-hidden={!visible}>
      <SampleTag />
      {grid ? (
        <div className="music__grid">
          <LibraryGrid onPicked={() => setGrid(false)} />
          <button className="music__back" onClick={() => setGrid(false)}>
            Back
          </button>
        </div>
      ) : (
        <div className="music__player">
          <div
            className="music__cover"
            aria-label="Cover"
            title="Scroll: shuffle/repeat · Middle-click: library"
            style={{ background: `linear-gradient(135deg, ${item.color}, #0b0c0e 85%)` }}
            onWheel={(e) => music.cycle(e.deltaY > 0 ? 1 : -1)}
            onAuxClick={(e) => {
              if (e.button === 1) setGrid(true);
            }}
            onMouseDown={(e) => {
              if (e.button === 1) e.preventDefault(); // no autoscroll
            }}
          >
            <span className="music__mode">{SHUFFLE_LABEL[shuffle]}</span>
          </div>
          <div className="music__info">
            <div className="music__track">{item.tracks[trackIndex]}</div>
            <div className="music__source">{item.name}</div>
            <div className="music__controls">
              <Tooltip text={key('[')}>
                <button aria-label="Previous" onClick={music.prev}>⏮</button>
              </Tooltip>
              <Tooltip text={key('P')}>
                <button aria-label={playing ? 'Pause' : 'Play'} onClick={music.playPause}>
                  {playing ? '⏸' : '▶'}
                </button>
              </Tooltip>
              <Tooltip text={key(']')}>
                <button aria-label="Next" onClick={music.next}>⏭</button>
              </Tooltip>
            </div>
          </div>
        </div>
      )}
    </aside>
  );
}
