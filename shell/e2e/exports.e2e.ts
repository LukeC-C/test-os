// Exports from the shell UI itself (notes as PDF, Markdown, Word) land in ~/Downloads with the download toast.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { launchShell, until, type Shell } from './launch';

let s: Shell;
beforeAll(async () => {
  s = await launchShell();
});
afterAll(async () => {
  await s?.close();
});

it('saves a PDF made from HTML into ~/Downloads', async () => {
  await s.ui.evaluate(() => window.wos!.downloads.savePdf('week-1.pdf', '<h1>Week 1</h1><pre>Line</pre>'));
  const file = path.join(s.home, 'Downloads', 'week-1.pdf');
  await until(async () => existsSync(file), Boolean, 'week-1.pdf');
  expect(readFileSync(file).subarray(0, 5).toString()).toBe('%PDF-');
});

it('saves a download started by the shell UI into ~/Downloads', async () => {
  await s.ui.evaluate(() => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob(['# Week 1\n'], { type: 'text/markdown' }));
    a.download = 'week-1.md';
    document.body.appendChild(a);
    a.click();
    a.remove();
  });
  const file = path.join(s.home, 'Downloads', 'week-1.md');
  await until(async () => existsSync(file), Boolean, 'week-1.md');
  expect(readFileSync(file, 'utf8')).toBe('# Week 1\n');
});
