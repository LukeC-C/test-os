import { CHAT_CAP, POPUP_CAP, useAgentStore } from './agentStore';

afterEach(() => vi.restoreAllMocks());

const popup = (i: number, workspaceId: 'school' | 'work' = 'school') => ({
  id: `p${i}`,
  workspaceId,
  agentId: 'email',
  text: `popup ${i}`,
  at: i,
});

it('a Workspace keeps only its newest few popups, so a closed one never piles them up', () => {
  const { pushPopup } = useAgentStore.getState();
  pushPopup(popup(0, 'work'));
  for (let i = 1; i <= 10; i++) pushPopup(popup(i));
  const school = useAgentStore.getState().popups.filter((p) => p.workspaceId === 'school');
  expect(school.map((p) => p.id)).toEqual(['p8', 'p9', 'p10'].slice(-POPUP_CAP));
  expect(useAgentStore.getState().popups.some((p) => p.id === 'p0')).toBe(true);
});

it('chat history keeps the newest messages per Workspace', () => {
  const { postChat } = useAgentStore.getState();
  for (let i = 0; i < CHAT_CAP + 50; i++) postChat('school', 'user', `m${i}`);
  const chat = useAgentStore.getState().chats.school!;
  expect(chat).toHaveLength(CHAT_CAP);
  expect(chat[0].text).toBe('m50');
  expect(chat.at(-1)!.text).toBe(`m${CHAT_CAP + 49}`);
});

it('typing and other unsaved changes do not rewrite the saved chats', () => {
  useAgentStore.getState().postChat('school', 'user', 'hello');
  const set = vi.spyOn(Storage.prototype, 'setItem');
  const s = useAgentStore.getState();
  s.setDraft('school', 'h');
  s.setDraft('school', 'hi');
  s.log({ at: 1, agentId: 'calculus', workspaceId: 'school', text: 'scan' });
  s.setBubble('calculus', 'school', 'Problem set 4 posted');
  expect(set.mock.calls.filter(([k]) => k === 'wos.agents')).toHaveLength(0);
  s.postChat('school', 'user', 'again');
  expect(set.mock.calls.filter(([k]) => k === 'wos.agents')).toHaveLength(1);
});

it('a full browser storage does not break the chat', () => {
  vi.spyOn(Storage.prototype, 'setItem').mockImplementation((k) => {
    if (k === 'wos.agents') throw new DOMException('full', 'QuotaExceededError');
  });
  const s = useAgentStore.getState();
  expect(() => s.setDraft('school', 'hi')).not.toThrow();
  expect(() => s.postChat('school', 'user', 'hi')).not.toThrow();
  expect(useAgentStore.getState().chats.school!.at(-1)!.text).toBe('hi');
});
