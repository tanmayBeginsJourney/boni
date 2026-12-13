import type { CardOf } from '../../shared/types.js';

export function posterPages(card: CardOf<'poster'>) {
  const items = card.items ?? [];
  if (card.variant !== 'rate_card' || items.length <= 9) return [card];
  const count = Math.ceil(items.length / 9);
  return Array.from({ length: count }, (_, i) => ({
    ...card, items: items.slice(i * 9, i * 9 + 9),
  }));
}

export async function sharePoster(file: File, caption: string, browser: Navigator = navigator) {
  const payload = { files: [file], text: caption };
  try {
    if (!browser.share || !browser.canShare?.(payload)) return 'download';
    await browser.share(payload);
    return 'handoff';
  } catch (error) {
    return (error as Error)?.name === 'AbortError' ? 'cancelled' : 'download';
  }
}
