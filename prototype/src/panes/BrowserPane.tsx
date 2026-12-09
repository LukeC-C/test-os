import { useState } from 'react';
import type { PaneProps, TabProps } from '../workspace/registry';
import './panes.css';

interface MockTab {
  id: number;
  title: string;
  url: string;
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

/** Placeholder browser: most sites refuse iframes, so real web views arrive with Electron (spec §11). */
export function BrowserView({ label, url, strip }: { label?: string; url?: string; strip: boolean }) {
  const first = label ?? 'New tab';
  const [tabs, setTabs] = useState<MockTab[]>([{ id: 0, title: first, url: url ?? (label ? `https://${slug(label)}.example` : '') }]);
  const [active, setActive] = useState(0);
  const cur = tabs.find((t) => t.id === active) ?? tabs[0];
  const setUrl = (u: string) => setTabs(tabs.map((t) => (t.id === cur.id ? { ...t, url: u } : t)));
  return (
    <div className="browser">
      {strip && (
        <div className="browser__strip">
          {tabs.map((t) => (
            <button key={t.id} className="browser__tab" aria-pressed={t.id === active} onClick={() => setActive(t.id)}>
              {t.title}
            </button>
          ))}
          <button
            className="browser__tab"
            aria-label="New browser tab"
            onClick={() => {
              const id = Math.max(...tabs.map((t) => t.id)) + 1;
              setTabs([...tabs, { id, title: 'New tab', url: '' }]);
              setActive(id);
            }}
          >
            +
          </button>
        </div>
      )}
      <input className="browser__url" aria-label="Address" placeholder="Search or enter address" value={cur.url} onChange={(e) => setUrl(e.target.value)} />
      <div className="browser__body">
        <div className="browser__placeholder">
          <div className="browser__site">{cur.url || cur.title}</div>
          <div>Live web view arrives with the Electron shell (Phase 2)</div>
        </div>
      </div>
    </div>
  );
}

export default function BrowserPane({ label }: PaneProps) {
  return <BrowserView label={label} strip />;
}

export function BrowserTab({ tab }: TabProps) {
  return <BrowserView key={tab.id} label={tab.title} url={tab.params?.url} strip={false} />;
}
