// Downloads (design §7.2): ~/Downloads, except Work's, which go to ~/Downloads/Work.
import path from 'node:path';
import type { WorkspaceId } from '../../prototype/src/config/schema';

export function downloadDir(ws: WorkspaceId, home: string): string {
  return ws === 'work' ? path.join(home, 'Downloads', 'Work') : path.join(home, 'Downloads');
}

/** A free path for `name` in `dir`: `a.pdf`, then `a (1).pdf`, `a (2).pdf`… Never outside `dir`. */
export function uniquePath(dir: string, name: string, exists: (p: string) => boolean): string {
  const raw = path.basename(name.replace(/\\/g, '/'));
  const base = raw === '' || raw === '.' || raw === '..' ? 'download' : raw;
  const ext = path.extname(base);
  const stem = base.slice(0, base.length - ext.length);
  let candidate = path.join(dir, base);
  for (let n = 1; exists(candidate); n++) candidate = path.join(dir, `${stem} (${n})${ext}`);
  return candidate;
}
