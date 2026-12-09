import type { MockPage } from '../shopping/extract';

/** Product pages the Shopping "browser" can open. Stores are made up. Prices are before shipping and tax. */
export const productPages: MockPage[] = [
  { url: 'https://northline.example/p/waxed-field-jacket', title: 'Waxed Field Jacket | Northline', store: 'Northline', productName: 'Waxed Field Jacket', price: 189.0, shipping: 12, tax: 24.57, currency: 'CAD' },
  { url: 'https://harbourgoods.example/item/merino-crew', title: 'Merino Crew Sweater - Harbour Goods', store: 'Harbour Goods', productName: 'Merino Crew Sweater', price: 79.5, shipping: 0, tax: 10.34, currency: 'CAD' },
  { url: 'https://fieldhouse.example/shop/grey-wool-trousers', title: 'Grey Wool Trousers · Fieldhouse', store: 'Fieldhouse', productName: 'Grey Wool Trousers', price: 98.0, shipping: 9.99, tax: 12.74, currency: 'CAD' },
  { url: 'https://stonepath.example/boots/chelsea-brown', title: 'Chelsea Boot, Brown | Stonepath', store: 'Stonepath', productName: 'Chelsea Boot, Brown', price: 215.0, shipping: 0, tax: 27.95, currency: 'CAD' },
  { url: 'https://northline.example/p/oxford-shirt-blue', title: 'Oxford Shirt, Blue | Northline', store: 'Northline', productName: 'Oxford Shirt, Blue', price: 59.99, shipping: 8, tax: 7.8, currency: 'CAD' },
];

export const pageByUrl = (url: string | undefined) => productPages.find((p) => p.url === url);
