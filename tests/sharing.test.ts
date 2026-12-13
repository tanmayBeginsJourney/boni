import { expect, it, vi } from 'vitest';
import { posterPages, sharePoster } from '../web/src/sharing.js';

const file = new File(['preview'], 'poster.png', { type: 'image/png' });

it('hands the same file and caption to the system picker', async () => {
  const share = vi.fn();
  const browser = { share, canShare: () => true } as unknown as Navigator;
  expect(await sharePoster(file, 'Rita', browser)).toBe('handoff');
  expect(share).toHaveBeenCalledWith({ files: [file], text: 'Rita' });
});

it('does not trigger a download after cancelling the picker', async () => {
  const browser = { share: async () => { throw new DOMException('', 'AbortError'); }, canShare: () => true } as unknown as Navigator;
  expect(await sharePoster(file, 'Rita', browser)).toBe('cancelled');
});

it('uses the download fallback when file sharing is unavailable', async () => {
  expect(await sharePoster(file, 'Rita', {} as Navigator)).toBe('download');
});

it('keeps every rate in order even when more than nine services are shared', () => {
  const items = Array.from({ length: 20 }, (_, id) => ({ id: String(id), price: 100 + id, unit: '', name: String(id) }));
  const pages = posterPages({ kind: 'poster', variant: 'rate_card', title: 'Rita', items, lines: [] });
  expect(pages.map(p => p.items?.length)).toEqual([9, 9, 2]);
  expect(pages.flatMap(p => p.items)).toEqual(items);
});
