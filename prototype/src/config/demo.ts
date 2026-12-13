import { useCalendarStore } from '../calendar/calendarStore';
import { useIdeasStore } from '../ideas/ideasStore';
import { useNotesStore } from '../school/notesStore';
import { useTodoStore } from '../school/todoStore';
import { useProductsStore } from '../shopping/productsStore';
import { getConfig, useConfigStore } from './configStore';

/** Set once the sample seeds are gone, so what the owner adds afterwards is never wiped. */
export const SEEDS_CLEARED_KEY = 'wos.seeds.cleared';

/** true: mock agents and sample data (the browser prototype). false: real data only (the shell). */
export const useDemo = (): boolean => useConfigStore((s) => s.config.system.demo);

/** With demo off, empties the stores that start with sample seeds, once per machine. */
export function clearSeedsOnce(): void {
  if (getConfig().system.demo) return;
  try {
    if (localStorage.getItem(SEEDS_CLEARED_KEY)) return;
  } catch {
    return; // no storage: clearing every boot would wipe real data, so leave the seeds
  }
  useTodoStore.setState({ items: [] });
  useIdeasStore.setState({ ideas: [] });
  useProductsStore.setState({ items: [] });
  useNotesStore.setState({ byClass: {} });
  useCalendarStore.setState({ events: [] });
  localStorage.setItem(SEEDS_CLEARED_KEY, '1');
}
