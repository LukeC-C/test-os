import { runCommand } from './terminal';

const ctx = () => ({ services: ['lms', 'github'], agents: ['admin', 'calculus'], signIn: vi.fn(), signOut: vi.fn() });

it('signs out and in a known service', () => {
  const c = ctx();
  expect(runCommand('signout lms', c).output).toEqual(['signed out: lms']);
  expect(c.signOut).toHaveBeenCalledWith('lms');
  expect(runCommand('  signin   github ', c).output).toEqual(['signed in: github']);
  expect(c.signIn).toHaveBeenCalledWith('github');
});

it('rejects unknown services and commands', () => {
  const c = ctx();
  expect(runCommand('signin foo', c).output).toEqual(['unknown service: foo']);
  expect(runCommand('rm -rf /', c).output).toEqual(['command not found: rm']);
  expect(c.signIn).not.toHaveBeenCalled();
});

it('clears, lists agents, and helps', () => {
  expect(runCommand('clear', ctx()).clear).toBe(true);
  expect(runCommand('agents', ctx()).output).toEqual(['admin', 'calculus']);
  const help = runCommand('help', ctx()).output.join('\n');
  for (const cmd of ['help', 'clear', 'agents', 'signin', 'signout']) expect(help).toContain(cmd);
  expect(help).toContain('lms, github');
  expect(runCommand('signout', ctx()).output).toEqual(['usage: signout <service>']);
  expect(runCommand('   ', ctx()).output).toEqual([]);
});
