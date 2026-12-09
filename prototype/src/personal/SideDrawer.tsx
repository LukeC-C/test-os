import { useState } from 'react';

/** Personal's side drawer, opened by an arrow at the edge. Contents are TBD (spec §9.3). */
export default function SideDrawer() {
  const [open, setOpen] = useState(false);
  return (
    <div className="drawer" data-open={String(open)}>
      <button className="drawer__handle" aria-label={open ? 'Close drawer' : 'Open drawer'} onClick={() => setOpen(!open)}>
        {open ? '›' : '‹'}
      </button>
      {open && (
        <aside className="drawer__panel">
          <h3>Drawer</h3>
          <p>TBD</p>
        </aside>
      )}
    </div>
  );
}
