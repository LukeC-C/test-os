import '@testing-library/jest-dom/vitest';
import { useAgentStore } from '../agents/agentStore';
import { useAuthStore } from '../auth/authStore';
import { useCalendarStore } from '../calendar/calendarStore';
import { useConfigStore } from '../config/configStore';
import { useFreezeStore } from '../host/freeze';
import { useWebStore } from '../host/webStore';
import { useIdeasStore } from '../ideas/ideasStore';
import { useLockStore } from '../locks/lockStore';
import { useMusicStore } from '../music/musicStore';
import { useAppTagStore } from '../personal/appTagStore';
import { useNotesStore } from '../school/notesStore';
import { useTodoStore } from '../school/todoStore';
import { useShellStore } from '../shell/store';
import { useProductsStore } from '../shopping/productsStore';
import { useWardrobeStore } from '../shopping/wardrobeStore';
import { useToastStore } from '../ui/toastStore';

class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;

// zustand stores are module singletons: put every one back to its initial state per test.
interface Resettable {
  getInitialState(): unknown;
  setState(state: never, replace: true): void;
}
const stores: Resettable[] = [useAgentStore, useAppTagStore, useAuthStore, useCalendarStore, useConfigStore, useIdeasStore, useLockStore, useMusicStore, useNotesStore, useProductsStore, useShellStore, useTodoStore, useToastStore, useWardrobeStore, useWebStore, useFreezeStore] as unknown as Resettable[];

beforeEach(() => {
  localStorage.clear();
  for (const s of stores) s.setState(s.getInitialState() as never, true);
  localStorage.clear();
});
