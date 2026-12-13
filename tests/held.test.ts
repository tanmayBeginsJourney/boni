import { describe, expect, it } from 'vitest';
import type { State, TurnEvent, TurnRequest } from '../shared/types.js';
import { seedShop } from '../shared/seed.js';
import { missingNaap } from '../shared/naap.js';
import { notices, weekly } from '../shared/business.js';
import { fillHeld, heldMemo, lastHeld } from '../server/held.js';
import { runTool, type Ctx } from '../server/tools.js';
import { runTurn, splitPayments } from '../server/agent.js';

const TODAY = '2026-12-13'; // a Sunday
const ctx: Ctx = { today: TODAY, now: '12:00', lang: 'hi' };

function turn(text: string, state: State, history: TurnRequest['history'] = []): Promise<{ events: TurnEvent[]; state: State; wrote: boolean }> {
  const events: TurnEvent[] = [];
  return runTurn({ text, via: 'voice', history, state, lang: 'hi', today: TODAY, now: '12:00' }, e => events.push(e), { forceDemo: false })
    .then(t => ({ events, state: t.state, wrote: t.wrote }));
}

describe('a change held for one missing detail', () => {
  it('asks for the one measurement a suit lacks and saves nothing', () => {
    const shop = seedShop('rekha', TODAY);
    let s = runTool('customer_details', shop, { customer: 'मीना जी', fields: [['सीना', '36'], ['कमर', '30'], ['हिप', '38'], ['कंधा', '14'], ['लंबाई', '42'], ['बाज़ू', '18']].map(([label, value]) => ({ label, value })) }, ctx).state;
    s = runTool('add_order', s, { customer: 'मीना जी', item: 'सूट', day: 'sat', total: 800, advance: 300 }, ctx).state;
    expect(missingNaap(shop, s, 'hi')).toEqual({ customer: 'मीना जी', missing: ['गला'] });
  });

  it('fills her short answer into the held calls', () => {
    const memo = heldMemo({ kind: 'naap', missing: ['गला'], calls: [{ name: 'customer_details', input: { customer: 'मीना जी', fields: [{ label: 'सीना', value: '36' }] } }, { name: 'add_order', input: { customer: 'मीना जी', item: 'सूट', day: 'sat' } }] });
    const held = lastHeld({ history: [{ role: 'user', text: 'x' }, { role: 'assistant', text: 'मीना जी का गला कितना है?\n' + memo }] })!;
    expect(held.kind).toBe('naap');
    const calls = fillHeld(held, '7')!;
    expect((calls[0].input.fields as { label: string; value: string }[]).at(-1)).toEqual({ label: 'गला', value: '7' });
    expect(fillHeld(held, 'मीना जी को फ़ोन करना है और कल बात करनी है, नाप बाद में')).toBeNull();
    const clash = fillHeld({ kind: 'clash', calls: [{ name: 'add_order', input: { customer: 'नेहा', item: 'फेशियल', day: 'sat', time: '18:00' } }] }, 'रविवार सुबह 11 बजे')!;
    expect(clash[0].input).toMatchObject({ day: 'sun', time: '11:00' });
  });

  it('only reads a memo from the reply just before her message', () => {
    const memo = heldMemo({ kind: 'clash', calls: [{ name: 'add_order', input: { customer: 'नेहा' } }] });
    expect(lastHeld({ history: [{ role: 'assistant', text: 'q\n' + memo }, { role: 'user', text: 'कुछ और' }] })).toBeNull();
  });

  it('completes a held booking from her answer without the model', async () => {
    const shop = seedShop('rita', TODAY);
    const memo = heldMemo({ kind: 'clash', calls: [{ name: 'add_order', input: { customer: 'नेहा', item: 'फेशियल', day: 'sat', time: '18:00' } }] });
    const out = await turn('रविवार सुबह 11 बजे', shop, [{ role: 'user', text: 'शनिवार शाम 6 बजे नेहा जी का फेशियल।' }, { role: 'assistant', text: 'उस समय बुकिंग है। कौन सा समय?\n' + memo }]);
    expect(out.wrote).toBe(true);
    // Said on a Sunday at noon: 11 has passed, so it is next Sunday.
    expect(out.state.orders.find(o => o.customer === 'नेहा')).toMatchObject({ due: '2026-12-20', time: '11:00' });
    expect(out.events.some(e => e.type === 'card')).toBe(true);
  });
});

describe('payments she says out loud', () => {
  it('reads each part of a split payment with its method', () => {
    expect(splitPayments('कविता जी ने 500 कैश दिए और 1500 पेटीएम।')).toEqual([{ amount: 500, method: 'cash' }, { amount: 1500, method: 'upi' }]);
    expect(splitPayments('शर्मा आंटी ने 200 दे दिए')).toEqual([]);
  });
});

describe('the weekly bill', () => {
  it('goes out on her billing day once every job taken that day is paid', () => {
    const shop = seedShop('sunita', TODAY);
    expect(weekly(shop, TODAY).jobs).toBe(13);
    const order = { id: 99, customer: 'शर्मा आंटी', item: 'आम का अचार', qty: 10, due: '2026-12-19', created: TODAY, total: 400, paid: 200, status: 'open' as const };
    const owing = { ...shop, orders: [...shop.orders, order] };
    expect(notices(owing, TODAY, '12:00', 'hi', {}, true).some(n => n.id.startsWith('week/'))).toBe(false);
    const paid = { ...owing, orders: owing.orders.map(o => o.id === 99 ? { ...o, paid: 400 } : o) };
    const bill = notices(paid, TODAY, '12:00', 'hi', {}, true).find(n => n.id.startsWith('week/'));
    expect(bill?.fee).toBe(40);
    expect(bill?.text).toContain('14');
  });
});

describe('day words as speech-to-text and Hinglish typing spell them', () => {
  it('reads Ravivaar and Shanivaar', async () => {
    const { dayWord } = await import('../server/brain.js');
    expect(dayWord('Ravivaar subah 11 baje')).toBe('sun');
    expect(dayWord('shanivaar shaam')).toBe('sat');
    expect(dayWord('रविवार सुबह')).toBe('sun');
  });
});

it('leaves anything beyond the bare answer to the model', () => {
  const held = { kind: 'clash' as const, calls: [{ name: 'add_order', input: { customer: 'नेहा', day: 'sat', time: '18:00' } }] };
  expect(fillHeld(held, 'kal 5 baje Meera ka facial')).toBeNull();
  expect(fillHeld(held, 'nahi, Ravivaar 11 baje Neha ko mana kar do')).toBeNull();
  expect(fillHeld(held, 'Ravivaar subah 11 baje')![0].input).toMatchObject({ day: 'sun', time: '11:00' });
  const naap = { kind: 'naap' as const, missing: ['गला'], calls: [{ name: 'customer_details', input: { customer: 'मीना जी', fields: [] } }] };
  expect(fillHeld(naap, 'gala 7 hai')).not.toBeNull();
  expect(fillHeld(naap, '7 log aa rahe hain')).toBeNull();
});
