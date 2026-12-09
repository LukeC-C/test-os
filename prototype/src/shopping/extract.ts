/** A page open in a Shopping browser tab (mocked until Phase 2's real browser). */
export interface MockPage {
  url: string;
  title: string;
  store: string;
  productName: string;
  price: number;
  shipping: number;
  tax: number;
  currency: 'CAD';
}

/** A product on the interested list. `price` is before shipping and tax (spec §9.5). */
export interface Product {
  id: string;
  url: string;
  name: string;
  store: string;
  price: number;
  currency: 'CAD';
  addedBy: 'user' | 'agent';
}

/** What the Shopping agent "reads" off a page: the listed price only, never shipping or tax. */
export function extractProduct(page: MockPage, addedBy: Product['addedBy'] = 'user'): Product {
  return { id: page.url, url: page.url, name: page.productName, store: page.store, price: page.price, currency: page.currency, addedBy };
}

export const formatPrice = (p: Pick<Product, 'price'>) => `$${p.price.toFixed(2)}`;
