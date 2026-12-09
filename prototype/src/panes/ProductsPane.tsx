import { formatPrice } from '../shopping/extract';
import { useProductsStore } from '../shopping/productsStore';
import { useShellStore } from '../shell/store';
import type { PaneProps } from '../workspace/registry';
import './shopping.css';

/** Shopping "interested" list (spec §9.5). Prices are before shipping and tax. */
export default function ProductsPane({ workspaceId }: PaneProps) {
  const items = useProductsStore((s) => s.items);
  const remove = useProductsStore((s) => s.remove);
  return (
    <div className="pane-body">
      <h3 className="pane-title">
        Interested <span className="badge">before shipping and tax</span>
      </h3>
      {items.length === 0 && <p className="products__empty">Right-click a tab and choose Send to agent to add a product.</p>}
      <ul className="products">
        {items.map((p) => (
          <li key={p.id} className="products__row" data-added-by={p.addedBy}>
            <span className="products__thumb" aria-hidden="true">
              {p.name.charAt(0)}
            </span>
            <span className="products__main">
              <span className="products__name">{p.name}</span>
              <span className="products__meta">
                {p.store}
                {p.addedBy === 'agent' && <span className="badge products__found">found by agent</span>}
              </span>
            </span>
            <span className="products__price">{formatPrice(p)}</span>
            <button
              className="products__open"
              aria-label={`Open ${p.name}`}
              onClick={() => useShellStore.getState().openTab(workspaceId, { kind: 'browser', title: p.name, params: { url: p.url } })}
            >
              Open
            </button>
            <button className="products__remove" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}>
              ×
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
