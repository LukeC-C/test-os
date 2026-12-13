import { pickSleepers, type ViewInfo } from './sleep';

const MIN = 60_000;
const NOW = 100 * MIN;
const view = (id: string, over: Partial<ViewInfo> = {}): ViewInfo => ({
  id, visible: false, lastVisibleAt: NOW - 11 * MIN, keepAwake: false, audible: false, capturing: false, asleep: false, ...over,
});

describe('pickSleepers', () => {
  it('a view hidden past the timeout sleeps', () => {
    expect(pickSleepers([view('a')], NOW, 10 * MIN, false)).toEqual(['a']);
  });

  it('a view hidden under the timeout stays awake', () => {
    expect(pickSleepers([view('a', { lastVisibleAt: NOW - 9 * MIN })], NOW, 10 * MIN, false)).toEqual([]);
  });

  it.each([['visible'], ['keepAwake'], ['audible'], ['capturing']] as const)('a %s view never sleeps, even when memory is low', (flag) => {
    expect(pickSleepers([view('a', { [flag]: true })], NOW, 10 * MIN, true)).toEqual([]);
  });

  it('low memory also sends the least recently seen hidden view to sleep', () => {
    const views = [view('newer', { lastVisibleAt: NOW - MIN }), view('older', { lastVisibleAt: NOW - 1.5 * MIN })];
    expect(pickSleepers(views, NOW, 10 * MIN, true)).toEqual(['older']);
    expect(pickSleepers(views, NOW, 10 * MIN, false)).toEqual([]);
  });

  it('low memory adds one more on top of the timed-out ones', () => {
    const views = [view('old'), view('newer', { lastVisibleAt: NOW - MIN }), view('newest', { lastVisibleAt: NOW - 0.5 * MIN })];
    expect(pickSleepers(views, NOW, 10 * MIN, true)).toEqual(['old', 'newer']);
  });

  it('views already asleep are never picked', () => {
    expect(pickSleepers([view('a', { asleep: true })], NOW, 10 * MIN, true)).toEqual([]);
  });
});
