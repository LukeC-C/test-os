import { library } from '../mock/library';
import { honeycombSlots, rankByUse } from './honeycomb';
import { useMusicStore } from './musicStore';

const CELL = 46; // hex radius in px

/** Honeycomb of playlists and albums, most used at the center (spec §6.5). */
export default function LibraryGrid({ onPicked }: { onPicked: () => void }) {
  const counts = useMusicStore((s) => s.playCounts);
  const ranked = rankByUse(library, counts);
  const slots = honeycombSlots(ranked.length);
  return (
    <div className="hexgrid" aria-label="Library">
      {ranked.map((item, i) => {
        const { q, r } = slots[i];
        const x = CELL * Math.sqrt(3) * (q + r / 2);
        const y = CELL * 1.5 * r;
        return (
          <button
            key={item.id}
            data-testid="grid-item"
            className="hexgrid__cell"
            aria-label={item.name}
            style={{ transform: `translate(${x}px, ${y}px)`, background: `linear-gradient(135deg, ${item.color}, #0b0c0e)` }}
            onClick={() => {
              useMusicStore.getState().select(item.id);
              onPicked();
            }}
          >
            <span>{item.name}</span>
          </button>
        );
      })}
    </div>
  );
}
