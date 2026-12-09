import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { useAgentStore } from '../agents/agentStore';
import { getConfig } from '../config/configStore';
import { pageByUrl } from '../mock/productPages';
import { extractProduct, formatPrice, type Product } from './extract';

export const READ_MS = 1200;

interface ProductsState {
  items: Product[];
  /** Urls the user removed: the agent won't add them again (the user still can). */
  dismissed: string[];
  /** Title of the tab the agent is reading, while it reads. */
  reading: string | null;
  /** False (and nothing added) when the url is already on the list. */
  add(p: Product): boolean;
  remove(id: string): void;
  /** Spec §9.5 "Send to agent": blur, read for 1.2 s, then add the product and say so in chat. */
  sendToAgent(tab: { title: string; url?: string }): void;
}

export const shoppingAgent = () => getConfig().workspaces.shopping.agents[0]?.id ?? 'stylist';

export const useProductsStore = create<ProductsState>()(
  persist(
    (set, get) => ({
      items: [],
      dismissed: [],
      reading: null,
      add: (p) => {
        const { items, dismissed } = get();
        if (items.some((i) => i.url === p.url)) return false;
        if (p.addedBy === 'agent' && dismissed.includes(p.url)) return false;
        set({ items: [...items, p], dismissed: dismissed.filter((u) => u !== p.url) });
        return true;
      },
      remove: (id) => {
        const gone = get().items.find((i) => i.id === id);
        set({
          items: get().items.filter((i) => i.id !== id),
          ...(gone && !get().dismissed.includes(gone.url) ? { dismissed: [...get().dismissed, gone.url] } : {}),
        });
      },
      sendToAgent: (tab) => {
        if (get().reading) return;
        set({ reading: tab.title });
        setTimeout(() => {
          set({ reading: null });
          const say = (text: string) => useAgentStore.getState().postChat('shopping', shoppingAgent(), text);
          const page = pageByUrl(tab.url);
          if (!page) return say(`I couldn't find a product on ${tab.title}.`);
          const p = extractProduct(page);
          if (get().add(p)) say(`Added ${p.name} at ${formatPrice(p)} to your list. That's before shipping and tax.`);
          else say(`${p.name} is already on your list.`);
        }, READ_MS);
      },
    }),
    { name: 'wos.products', storage: createJSONStorage(() => localStorage), partialize: (s) => ({ items: s.items, dismissed: s.dismissed }) },
  ),
);
