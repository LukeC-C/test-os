import { useIdeasStore } from './ideasStore';
import { nextStatus, statusColor } from './ideas';

it('maps status colours and cycles', () => {
  expect(statusColor('not-started')).toBe('red');
  expect(statusColor('in-progress')).toBe('yellow');
  expect(statusColor('stuck')).toBe('orange');
  expect(statusColor('completed')).toBe('green');
  expect(nextStatus('not-started')).toBe('in-progress');
  expect(nextStatus('completed')).toBe('not-started');
});

it('queues agent proposals unless standing permission is on', () => {
  const s = useIdeasStore.getState();
  s.propose({ agentId: 'designer', op: 'add', text: 'Dark dial' });
  expect(useIdeasStore.getState().ideas.some((i) => i.text === 'Dark dial')).toBe(false);
  useIdeasStore.getState().approve(useIdeasStore.getState().proposals[0].id);
  expect(useIdeasStore.getState().ideas.some((i) => i.text === 'Dark dial')).toBe(true);
  expect(useIdeasStore.getState().proposals).toEqual([]);
  useIdeasStore.getState().setStanding(true);
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'Glow' });
  expect(useIdeasStore.getState().ideas.some((i) => i.text === 'Glow')).toBe(true);
});

it('a rejected proposal changes nothing; an approved removal removes', () => {
  const target = useIdeasStore.getState().ideas[0];
  useIdeasStore.getState().propose({ agentId: 'coder', op: 'remove', ideaId: target.id });
  useIdeasStore.getState().reject(useIdeasStore.getState().proposals[0].id);
  expect(useIdeasStore.getState().ideas.some((i) => i.id === target.id)).toBe(true);
  useIdeasStore.getState().propose({ agentId: 'coder', op: 'remove', ideaId: target.id });
  useIdeasStore.getState().approve(useIdeasStore.getState().proposals[0].id);
  expect(useIdeasStore.getState().ideas.some((i) => i.id === target.id)).toBe(false);
});

it('ignores an add that repeats an existing idea or a pending proposal', () => {
  const existing = useIdeasStore.getState().ideas[0].text;
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: existing });
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'Glow' });
  useIdeasStore.getState().propose({ agentId: 'designer', op: 'add', text: 'glow ' });
  expect(useIdeasStore.getState().proposals.map((p) => p.text)).toEqual(['Glow']);
});
