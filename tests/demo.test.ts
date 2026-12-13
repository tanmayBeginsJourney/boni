// The judges' flow, as typed Hinglish and as speech-to-text writes it. No model: these are the parts code answers for.
import { describe, expect, it } from 'vitest';
import type { State, TurnEvent, TurnRequest } from '../shared/types.js';
import { seedShop } from '../shared/seed.js';
import { notices } from '../shared/business.js';
import { onlyNaap } from '../shared/naap.js';
import { correctedCost, extractTime, plan } from '../server/brain.js';
import { fillHeld } from '../server/held.js';
import { runTool, type Ctx } from '../server/tools.js';
import { runTurn, splitPayments } from '../server/agent.js';
import { display } from '../web/src/boni.js';

const TODAY = '2026-12-13';
const ctx: Ctx = { today: TODAY, now: '15:00', lang: 'hl' };
async function turn(text: string, state: State) {
  const events: TurnEvent[] = [];
  const req: TurnRequest = { text, via: 'voice', history: [], state, lang: 'hl', today: TODAY, now: '15:00' };
  const t = await runTurn(req, e => events.push(e));
  return { ...t, card: events.flatMap(e => (e.type === 'card' ? [e.card] : [])).at(-1) };
}
const planned = (text: string, state: State) => plan({ text, state, history: [], lang: 'hl' }) as { tool?: string; input?: Record<string, unknown> };

describe('a booking is read in either script', () => {
  const pooja = runTool('add_order', seedShop('rita', TODAY), { customer: 'Pooja ji', item: 'dulhan mehndi', day: 'sat', time: '17:00', advance: 500 }, ctx).state;
  it.each(['Shanivaar shaam 6 baje Neha ji ka facial.', 'शनिवार शाम 6 बजे नेहा जी का फेशियल।', 'शनिवार शाम छह बजे नेहा जी का फेशियल।'])('%s clashes with the 4-hour mehndi', text => {
    const p = planned(text, pooja);
    expect(p).toMatchObject({ tool: 'add_order', input: { item: 'फेशियल', day: 'sat', time: '18:00' } });
    expect(String(p.input!.customer)).toMatch(/^(Neha|नेहा) (ji|जी)$/);
    const out = runTool('add_order', pooja, p.input, ctx);
    expect(String(out.result.error)).toMatch(/^Clash: Pooja ji/);
    expect(out.errorLine).toContain('Pooja ji की बुकिंग है');
  });
});

describe('numbers in words', () => {
  it('reads the hour', () => {
    expect(extractTime('सुबह ग्यारह बजे').time).toBe('11:00');
    expect(extractTime('shaam saadhe paanch baje').time).toBe('17:30');
    expect(extractTime('शाम पाँच बजे').time).toBe('17:00');
  });
  it('moves a held booking to the new time, and never keeps the old one when the time is unclear', () => {
    const held = { kind: 'clash' as const, calls: [{ name: 'add_order', input: { customer: 'नेहा जी', day: 'sat', time: '18:00' } }] };
    expect(fillHeld(held, 'रविवार सुबह ग्यारह बजे।')![0].input).toMatchObject({ day: 'sun', time: '11:00' });
    expect(fillHeld(held, 'रविवार सुबह xx बजे')).toBeNull();
  });
  it('takes a measurement said as a word', () => {
    const held = { kind: 'naap' as const, missing: ['गला'], calls: [{ name: 'customer_details', input: { customer: 'Meena ji', fields: [] } }] };
    for (const said of ['7', 'सात।', 'saat']) expect((fillHeld(held, said)![0].input.fields as unknown[]).at(-1)).toEqual({ label: 'गला', value: '7' });
  });
  it('splits a payment', () => {
    const both = [{ amount: 500, method: 'cash' }, { amount: 1500, method: 'upi' }];
    for (const said of ['Kavita ji ne 500 cash diye aur 1500 Paytm.', 'कविता जी ने पांच सौ कैश दिए और पंद्रह सौ पेटीएम।', 'cash 500 aur Paytm 1500']) expect(splitPayments(said)).toEqual(both);
  });
});

describe('answers read from the book', () => {
  it('says what has to go out today', async () => {
    const out = await turn('Aaj kaun se suit dene hain?', seedShop('rekha', TODAY));
    expect(out.wrote).toBe(false);
    expect(out.say).toContain('गुप्ता जी का ब्लाउज़');
    expect(out.card?.kind).toBe('today');
  });
  it('does not take an order for a question', () => expect(planned('Meena ji ka suit aaj dena hai', seedShop('rekha', TODAY)).tool).not.toBe('show'));
});

it('keeps the weekly bill back until the day’s own jobs are paid on stage, at any hour', () => {
  const shop = seedShop('sunita', TODAY);
  expect(notices(shop, TODAY, '19:00', 'hl', {}, true).some(n => n.id.startsWith('week/'))).toBe(false);
});

it('drops a note that only repeats the measurements', () => {
  expect(onlyNaap('Naap: seena 36, kamar 30')).toBe(true);
  expect(onlyNaap('lal dhaage se, kamar 30')).toBe(false);
});

it('writes Hindi lines in Hinglish the way people type it', () => {
  expect(display('शर्मा जी का सूट 2 दिन में देना है। ₹500 लेने बाकी हैं।', 'hl')).toBe('Sharma ji ka suit 2 din mein dena hai. ₹500 lene baaki hain.');
  expect(display('आम ₹400, तेल ₹180 और जार ₹470', 'hl')).toBe('Aam ₹400, tel ₹180 aur jar ₹470');
});

it('keeps a real note and drops one that repeats the sums', () => {
  const order = (note: string) => runTool('add_order', seedShop('rekha', TODAY), { customer: 'Meena ji', item: 'सूट', day: 'sat', total: 800, advance: 300, note }, ctx).state.orders.at(-1)!.note;
  expect(order('silai ₹800, advance ₹300')).toBeUndefined();
  expect(order('lal dhaage se')).toBe('lal dhaage se');
});

it('reads a new price for something on her list', () => {
  for (const said of ['Facial 350 कर दो। नया rate card बना दो।', 'Facial 350 kar do, naya rate card bana do.'])
    expect(planned(said, seedShop('rita', TODAY))).toMatchObject({ tool: 'set_price', input: { item: 'फेशियल', price: 350 } });
});

it('reads a whole cost list as speech-to-text writes it, and the book prices it', () => {
  const s = seedShop('sunita', TODAY);
  for (const said of ['40 जार आम का अचार बनाया। चार घंटे लगे। आम 400, तेल 180, मसाला 150, जार 470. कितने में बेचूं?', '40 jar aam ka achaar banaya, 4 ghante lage. Aam 400, tel 180, masala 150, jar 470. Kitne mein bechun?']) {
    const p = planned(said, s);
    expect(p.tool).toBe('price_batch');
    expect(runTool('price_batch', s, p.input, ctx).state.items[0]).toMatchObject({ unitCost: 30, price: 40, sheet: { units: 40, hours: 4 } });
  }
});

it('changes only the amount she corrects', () => {
  const state = seedShop('sunita', TODAY);
  const list = '40 जार आम का अचार बनाया। चार घंटे लगे। आम 400, तेल 140, मसाला 150, जार 470. कितने में बेचूं?';
  const fix = (text: string) => correctedCost({ text, state, lang: 'hl', history: [{ role: 'user', text: list }, { role: 'assistant', text: 'सही है?' }] });
  for (const said of ['नहीं, तेल 180 का था।', 'Nahi, tel 180 ka tha.', 'tel 180 ka tha', 'नहीं, तेल एक सौ अस्सी का था।']) {
    const input = fix(said)!;
    expect((input.lines as { amount: number }[]).map(l => l.amount)).toEqual([400, 180, 150, 470]);
    expect(runTool('price_batch', state, input, ctx).state.items[0]).toMatchObject({ unitCost: 30, price: 40 });
  }
  expect(fix('शर्मा आंटी, 10 जार, शनिवार तक, 200 एडवांस।')).toBeNull();
  expect(fix('शर्मा आंटी को 10 जार')).toBeNull();
  expect(fix('आम के 5 पोस्टर बना दो')).toBeNull();
});
