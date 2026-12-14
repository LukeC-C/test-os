import { fakeBridge } from '../test/fakeBridge';
import { exportPdf, toDocxBlob, toMarkdown } from './export';

it('exports markdown', () => {
  expect(toMarkdown('Week 1', 'Line')).toBe('# Week 1\n\nLine\n');
});

it('exports docx', async () => {
  const b = await toDocxBlob('Week 1', 'Line one\nLine two');
  expect(b.size).toBeGreaterThan(0);
  expect(b.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});

it('in the shell, saves a PDF through the host instead of a print window', () => {
  const host = fakeBridge();
  const open = vi.spyOn(window, 'open');
  exportPdf('week-1.pdf', 'Week <1>', 'Line & more', host);
  expect(open).not.toHaveBeenCalled();
  const [[name, html]] = host.calls['downloads.savePdf'] as [string, string][];
  expect(name).toBe('week-1.pdf');
  expect(html).toContain('<h1>Week &#60;1&#62;</h1>');
  expect(html).toContain('Line &#38; more');
  open.mockRestore();
});
