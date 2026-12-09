// Scripted behaviour for Design and Calendar, started and stopped with the mock runtime.
import { useCalendarStore } from '../calendar/calendarStore';
import { getConfig } from '../config/configStore';
import { useIdeasStore } from '../ideas/ideasStore';
import { dateFacts } from '../mock/events';
import { nextOf, registerRuntimeHook } from './runtime';

// Every 45 s each agent with idea lines proposes its next one for the Design board.
registerRuntimeHook(() => {
  const t = setInterval(() => {
    for (const w of Object.values(getConfig().workspaces))
      for (const a of w.agents) {
        const list = a.mock.ideaProposals;
        if (list?.length) useIdeasStore.getState().propose({ agentId: a.id, op: 'add', text: nextOf(`idea:${a.id}`, list) });
      }
  }, 45_000);
  return () => clearInterval(t);
});

// Every 55 s the planner ingests the next date fact; repeats are merged away silently.
registerRuntimeHook(() => {
  const facts = dateFacts(new Date());
  const t = setInterval(() => useCalendarStore.getState().ingest([nextOf('calendarFact', facts)]), 55_000);
  return () => clearInterval(t);
});
