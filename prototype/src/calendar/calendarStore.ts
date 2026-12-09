import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useAgentStore } from '../agents/agentStore';
import { getConfig } from '../config/configStore';
import { mockEvents } from '../mock/events';
import { mergeEvents, type CalendarEvent } from './events';

interface CalendarState {
  events: CalendarEvent[];
  /** Merges `incoming`, returns the events that were new, and has the planner announce each. */
  ingest(incoming: CalendarEvent[]): CalendarEvent[];
}

export const useCalendarStore = create<CalendarState>()(
  persist(
    (set, get) => ({
      // Seeded silently: the duplicate in the mock data is merged away before anything is shown.
      events: mergeEvents([], mockEvents(new Date())),
      ingest: (incoming) => {
        const before = get().events;
        const merged = mergeEvents(before, incoming);
        const added = merged.filter((e) => !before.includes(e));
        if (!added.length) return [];
        set({ events: merged });
        const planner = getConfig().workspaces.calendar.agents[0]?.id ?? 'planner';
        for (const e of added) useAgentStore.getState().postChat('calendar', planner, `Added ${e.title} on ${e.start}.`);
        return added;
      },
    }),
    { name: 'wos.calendar', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ events: s.events }) },
  ),
);
