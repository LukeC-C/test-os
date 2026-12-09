import { productPages } from '../mock/productPages';
import { extractProduct, formatPrice } from './extract';
import { useProductsStore } from './productsStore';

const page = { url: 'u', title: 't', store: 'Store', productName: 'Jacket', price: 59.99, shipping: 8, tax: 7.8, currency: 'CAD' as const };

it('extracts price before shipping and tax', () => {
  const p = extractProduct(page);
  expect(p.price).toBe(59.99);
  expect(p.name).toBe('Jacket');
  expect(p.store).toBe('Store');
  expect(formatPrice(p)).toBe('$59.99');
  expect(formatPrice({ ...p, price: 120 })).toBe('$120.00');
});

it('add skips a duplicate url', () => {
  expect(useProductsStore.getState().add(extractProduct(page))).toBe(true);
  expect(useProductsStore.getState().add({ ...extractProduct(page), name: 'Other' })).toBe(false);
  expect(useProductsStore.getState().items).toHaveLength(1);
});

it('mock pages have unique urls and CAD prices', () => {
  expect(new Set(productPages.map((p) => p.url)).size).toBe(productPages.length);
  expect(productPages.every((p) => p.currency === 'CAD' && p.price > 0)).toBe(true);
});
