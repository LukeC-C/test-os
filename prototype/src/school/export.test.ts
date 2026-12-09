import { toDocxBlob, toMarkdown } from './export';

it('exports markdown', () => {
  expect(toMarkdown('Week 1', 'Line')).toBe('# Week 1\n\nLine\n');
});

it('exports docx', async () => {
  const b = await toDocxBlob('Week 1', 'Line one\nLine two');
  expect(b.size).toBeGreaterThan(0);
  expect(b.type).toBe('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
});
