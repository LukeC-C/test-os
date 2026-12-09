import { act, fireEvent, render, screen, within } from '@testing-library/react';
import App from '../App';
import { useAgentStore } from '../agents/agentStore';
import { productPages } from '../mock/productPages';
import { useProductsStore } from '../shopping/productsStore';
import { useShellStore } from '../shell/store';

vi.mock('../shopping/thumbnail', () => ({
  // Like Chromium with an iPhone HEIC photo: some files can't be decoded.
  makeThumbnail: async (f: File) => {
    if (f.name.endsWith('.heic')) throw new Error('decode failed');
    return 'data:image/jpeg;base64,AAA';
  },
  fitWithin: () => ({ w: 1, h: 1 }),
}));

const pane = (kind: string) => document.querySelector(`[data-pane-kind="${kind}"]`) as HTMLElement;
const openShopping = () => {
  useShellStore.setState({ prereqPassed: ['shopping'] });
  useShellStore.getState().openWorkspace('shopping');
  render(<App />);
};
const send = () => {
  fireEvent.contextMenu(screen.getAllByRole('tab')[1]);
  fireEvent.click(screen.getByRole('menuitem', { name: 'Send to agent' }));
};

afterEach(() => vi.useRealTimers());

it('+ opens mock product pages in turn', () => {
  openShopping();
  fireEvent.click(screen.getByRole('button', { name: 'New tab' }));
  fireEvent.click(screen.getByRole('button', { name: 'New tab' }));
  const titles = screen.getAllByRole('tab').slice(1).map((t) => t.textContent);
  expect(titles).toEqual([productPages[0].title, productPages[1].title]);
});

it('sending a tab to the agent adds the product once', () => {
  vi.useFakeTimers();
  openShopping();
  fireEvent.click(screen.getByRole('button', { name: 'New tab' }));
  send();
  expect(screen.getByRole('status')).toHaveTextContent(/Shopping agent is reading/);
  act(() => vi.advanceTimersByTime(1200));
  expect(screen.queryByText(/Shopping agent is reading/)).toBeNull();
  expect(useProductsStore.getState().items).toHaveLength(1);
  expect(useAgentStore.getState().chats.shopping?.at(-1)?.from).toBe('stylist');
  send();
  act(() => vi.advanceTimersByTime(1200));
  expect(useProductsStore.getState().items).toHaveLength(1);
  act(() => useShellStore.getState().setActiveTab('shopping', 'home'));
  const products = within(pane('products'));
  expect(products.getByText(productPages[0].productName)).toBeInTheDocument();
  expect(products.getByText(/^\$\d+\.\d{2}$/)).toBeInTheDocument();
});

it('agent finds are tagged in the list', () => {
  useProductsStore.getState().add({ id: 'a', url: 'x', name: 'Wool coat', store: 'S', price: 10, currency: 'CAD', addedBy: 'agent' });
  openShopping();
  const row = within(pane('products')).getByText('Wool coat').closest('li')!;
  expect(within(row).getByText('found by agent')).toBeInTheDocument();
  fireEvent.click(within(row).getByRole('button', { name: 'Remove Wool coat' }));
  expect(useProductsStore.getState().items).toEqual([]);
});

it('wardrobe adds photos from files and removes them', async () => {
  openShopping();
  const input = within(pane('wardrobe')).getByLabelText('Add photos');
  const file = new File(['x'], 'shirt.jpg', { type: 'image/jpeg' });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
  });
  const img = await within(pane('wardrobe')).findByRole('img', { name: 'Wardrobe photo 1' });
  expect(img).toHaveAttribute('src', 'data:image/jpeg;base64,AAA');
  fireEvent.click(within(pane('wardrobe')).getByRole('button', { name: 'Remove photo 1' }));
  expect(within(pane('wardrobe')).queryByRole('img')).toBeNull();
});

it('a photo that cannot be read is named in an alert, and the other photos are still added', async () => {
  openShopping();
  const input = within(pane('wardrobe')).getByLabelText('Add photos');
  const bad = new File(['x'], 'IMG_0001.heic', { type: 'image/heic' });
  const good = new File(['x'], 'shirt.jpg', { type: 'image/jpeg' });
  await act(async () => {
    fireEvent.change(input, { target: { files: [bad, good] } });
  });
  expect(await within(pane('wardrobe')).findByRole('img', { name: 'Wardrobe photo 1' })).toBeInTheDocument();
  expect(within(pane('wardrobe')).getByRole('alert')).toHaveTextContent("Couldn't read IMG_0001.heic. Try a JPEG or PNG.");
});
