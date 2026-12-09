import { cycleShuffle } from './shuffle';

it('cycles shuffle both ways', () => {
  expect(cycleShuffle('off', 1)).toBe('shuffle');
  expect(cycleShuffle('shuffle', 1)).toBe('repeat-context');
  expect(cycleShuffle('repeat-context', 1)).toBe('repeat-track');
  expect(cycleShuffle('repeat-track', 1)).toBe('off');
  expect(cycleShuffle('off', -1)).toBe('repeat-track');
});
