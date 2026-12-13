import { describe, expect, it } from 'vitest';
import type { CardOf, State } from '../shared/types.js';
import { seedShop } from '../shared/seed.js';
import { runTool, type Ctx } from '../server/tools.js';
import { posterPhoto } from '../web/src/poster.js';

const TODAY = '2026-11-30';
const ctx: Ctx = { today: TODAY, now: '10:00', lang: 'hi' };
const rita = () => seedShop('rita', TODAY);
const run = (state: State, input: unknown) => runTool('make_poster', state, input, ctx);
const BRIDAL = 'ब्राइडल हेयरस्टाइल';

// The bug: a parlour photo of a bridal hairstyle, then "हाँ, बना दे।" for a Diwali offer, gave a two-row
// rate card with no photo and a white gap instead of her offer poster with her photo.
describe('photo, then a poster on a later turn', () => {
  it('an offer on a service not in her price list makes a product poster, never the rate card', () => {
    const s = rita();
    const out = run(s, { item: BRIDAL, price: 200, discount: 50, offer: 'दिवाली सेल', lines: ['शादी के लिए खास'] });
    const card = out.card as CardOf<'poster'>;
    expect(out.result.error).toBeUndefined();
    expect(card).toMatchObject({ kind: 'poster', variant: 'product', subject: BRIDAL, price: 150 });
    expect(card.lines[0]).toContain('दिवाली सेल');
    expect(card.lines[0]).toContain('₹200');
    expect(card.lines[0]).toContain('₹50');
    expect(out.result).toMatchObject({ regular_price: 200, offer_price: 150 });
    expect(out.state).toBe(s); // nothing saved
  });

  it('rate_card passed alongside a named item or an offer still gives the item poster', () => {
    const out = run(rita(), { rate_card: true, item: BRIDAL, price: 200, discount_percent: 25 });
    expect(out.card).toMatchObject({ variant: 'product', price: 150 });
  });

  it('an unknown item with no price asks for the price instead of falling back to the rate card', () => {
    const out = run(rita(), { item: BRIDAL });
    expect(out.card).toBeUndefined();
    expect(String(out.result.error)).toMatch(/price/);
  });

  it('refuses a discount bigger than the price', () => {
    expect(run(rita(), { item: BRIDAL, price: 100, discount: 150 }).result.error).toBeTruthy();
  });

  it('the plain rate card still works', () => {
    expect(run(rita(), { rate_card: true }).card).toMatchObject({ variant: 'rate_card' });
  });

  it('the photo she sent on the previous turn goes on the poster made now', () => {
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' });
    const card = run(rita(), { item: BRIDAL, price: 200, discount: 50 }).card as CardOf<'poster'>;
    const thread = [
      { role: 'user' as const, text: 'फ़ोटो', image: photo },
      { role: 'assistant' as const, text: 'इसी फोटो से poster बना दूँ?' },
    ];
    const used = posterPhoto(card, undefined, thread);
    expect(used.photo).toBe(photo);
    expect(used.card.photoMode).toBe('enhance');
    // This turn's own attachment wins over an older one.
    const now = new Blob(['new'], { type: 'image/jpeg' });
    expect(posterPhoto(card, now, thread).photo).toBe(now);
    // A photo many turns back, a generated poster, or a rate card is left alone.
    const old = [...thread, ...Array.from({ length: 4 }, () => [{ role: 'user' as const, text: 'x' }, { role: 'assistant' as const, text: 'y' }]).flat()];
    expect(posterPhoto(card, undefined, old).photo).toBeUndefined();
    expect(posterPhoto({ ...card, photoMode: 'generate' }, undefined, thread).photo).toBeUndefined();
    const rate = run(rita(), { rate_card: true }).card as CardOf<'poster'>;
    expect(posterPhoto(rate, undefined, thread).photo).toBeUndefined();
  });

  it('keeps the photo untouched when she asks for it exactly as it is', () => {
    const photo = new Blob(['jpeg'], { type: 'image/jpeg' });
    const card = run(rita(), { item: BRIDAL, price: 200, photo_mode: 'original' }).card as CardOf<'poster'>;
    const used = posterPhoto(card, undefined, [{ role: 'user', image: photo }]);
    expect(used).toMatchObject({ photo, card: { photoMode: 'original' } });
  });
});
