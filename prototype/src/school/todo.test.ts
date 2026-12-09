import { dueColor, sortByDue } from './todo';

const now = new Date(2026, 11, 9, 10).getTime();
const at = (d: number, h = 12) => new Date(2026, 11, 9 + d, h).getTime();

it.each([[-1, 'dark-red'], [0, 'dark-red'], [1, 'light-red'], [3, 'light-red'], [4, 'yellow'], [7, 'yellow'], [8, 'green']])(
  'due in %i days → %s',
  (d, c) => {
    expect(dueColor(at(d as number), now)).toBe(c);
  },
);

it('due tonight is still today', () => {
  expect(dueColor(at(0, 23), now)).toBe('dark-red');
});

it('due early tomorrow is one day away even late tonight', () => {
  expect(dueColor(new Date(2026, 11, 10, 0, 30).getTime(), new Date(2026, 11, 9, 23, 50).getTime())).toBe('light-red');
});

it('sorts by due date', () => {
  expect(sortByDue([{ dueAt: 3 }, { dueAt: 1 }, { dueAt: 2 }]).map((x) => x.dueAt)).toEqual([1, 2, 3]);
});
