import { describe, expect, it } from 'vitest';
import { downloadDir, uniquePath } from './downloads';

describe('downloads', () => {
  it("puts Work's files apart from everything else", () => {
    expect(downloadDir('work', '/home/wos')).toBe('/home/wos/Downloads/Work');
    expect(downloadDir('school', '/home/wos')).toBe('/home/wos/Downloads');
  });

  it('never overwrites a file', () => {
    const taken = new Set(['/d/a.pdf', '/d/a (1).pdf']);
    expect(uniquePath('/d', 'a.pdf', (p) => taken.has(p))).toBe('/d/a (2).pdf');
    expect(uniquePath('/d', 'b.pdf', (p) => taken.has(p))).toBe('/d/b.pdf');
    expect(uniquePath('/d', 'README', () => false)).toBe('/d/README');
  });

  it('keeps a hostile file name inside the folder', () => {
    expect(uniquePath('/d', '../../etc/passwd', () => false)).toBe('/d/passwd');
    expect(uniquePath('/d', '', () => false)).toBe('/d/download');
    expect(uniquePath('/d', '..', () => false)).toBe('/d/download');
  });
});
