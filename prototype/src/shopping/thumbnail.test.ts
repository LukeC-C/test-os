import { fitWithin } from './thumbnail';

it('fits images within 256 without upscaling', () => {
  expect(fitWithin(1024, 768, 256)).toEqual({ w: 256, h: 192 });
  expect(fitWithin(768, 1024, 256)).toEqual({ w: 192, h: 256 });
  expect(fitWithin(100, 50, 256)).toEqual({ w: 100, h: 50 });
});
