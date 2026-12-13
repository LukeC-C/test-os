import { viewKeyToken } from './viewKeys';

it('names modifiers the way the shortcut engine does', () => {
  expect(viewKeyToken('MetaRight')).toBe('Super');
  expect(viewKeyToken('MetaLeft')).toBe('Super');
  expect(viewKeyToken('ControlRight')).toBe('Control');
  expect(viewKeyToken('AltLeft')).toBe('Alt');
  expect(viewKeyToken('KeyS')).toBe('KeyS');
});
