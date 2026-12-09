import { parseMentions } from './mentions';

it('parses known mentions only', () => {
  expect(parseMentions('hey @Calculus and @nobody, @email', ['calculus', 'email'])).toEqual(['calculus', 'email']);
});

it('dedupes and keeps first-seen order', () => {
  expect(parseMentions('@email @calculus @EMAIL', ['calculus', 'email'])).toEqual(['email', 'calculus']);
});

it('ignores emails and partial ids', () => {
  expect(parseMentions('me@email.com @calc', ['calculus', 'email'])).toEqual([]);
});
