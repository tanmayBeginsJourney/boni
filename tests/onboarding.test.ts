// What went wrong for a new owner on 13 December, one test per cause. The whole chat with the real model is in tests/newuser.ts.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../server/app.js';
import { oneSumAway } from '../server/agent.js';
import { plan, spokenNumbers } from '../server/brain.js';
import { runTool } from '../server/tools.js';
import { resolveDay } from '../shared/dates.js';
import { corrects, decision, needsNoCheck, readback } from '../shared/review.js';
import { looksEnglish, looksHinglish } from '../shared/words.js';
import { EMPTY_STATE, type State } from '../shared/types.js';

const ctx = { today: '2026-12-13', now: '16:44', lang: 'hl' as const };
const shop: State = { ...EMPTY_STATE, nextOrderId: 2, orders: [{ id: 1, customer: 'Pooja', due: ctx.today, qty: 1, item: 'Mehndi', total: 2000, paid: 500, status: 'open' }] };

describe('in the browser', () => {
  const db = new Map<string, string>();
  const fetcher = vi.fn((url: string, init: RequestInit) => app.request(url, init));
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('ANTHROPIC_API_KEY', '');
    vi.stubGlobal('navigator', { onLine: true });
    db.clear();
    db.set('saathi_lang', 'en');
    db.set('saathi_speaker', 'off');
    db.set('saathi_state', JSON.stringify(shop));
    vi.stubGlobal('localStorage', { getItem: (k: string) => db.get(k) ?? null, setItem: (k: string, v: string) => db.set(k, v) });
    vi.stubGlobal('fetch', fetcher.mockClear());
  });
  afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

  it('keeps what was read back when she moves on without saying yes', async () => {
    const { send, getState } = await import('../web/src/store.js');
    await send('Pooja paid 1000 UPI', 'voice');
    expect(getState().reviewing).toBe(true);
    await send('Who owes me money?', 'voice');
    expect(getState().data.orders[0].paid).toBe(1500);
    expect(JSON.parse(db.get('saathi_state')!).orders[0].paid).toBe(1500);
    await send('galat', 'voice');
    expect(getState().data.orders[0].paid).toBe(500);
  });

  it('saves nothing when she corrects it, and sends what she said along', async () => {
    const { send, getState } = await import('../web/src/store.js');
    await send('Pooja paid 1000 UPI', 'voice');
    await send('no, it was for Neha', 'voice');
    expect(getState().data.orders[0].paid).toBe(500);
    expect(JSON.parse(String(fetcher.mock.calls.at(-1)![1].body)).history.map((h: { text: string }) => h.text).join()).toContain('Pooja paid 1000 UPI');
  });

  it('keeps the question open over "ruko" and over a reload', async () => {
    let store = await import('../web/src/store.js');
    await store.send('Pooja paid 1000 UPI', 'voice');
    await store.send('ruko ek minute', 'voice');
    expect(store.getState()).toMatchObject({ reviewing: true, data: { orders: [{ paid: 500 }] } });
    vi.resetModules();
    vi.stubGlobal('window', { addEventListener() {} });
    vi.stubGlobal('document', { hidden: false, addEventListener() {}, documentElement: { dataset: {} }, querySelector: () => null });
    vi.stubGlobal('getComputedStyle', () => ({ getPropertyValue: () => '' }));
    store = await import('../web/src/store.js');
    expect(store.getState().reviewing).toBe(true);
    await store.send('haan', 'voice');
    expect(store.getState().data.orders[0].paid).toBe(1500);
    expect(db.get('saathi_draft')).toBe('');
  });

  it('saves who she is as she says it, and answers Hinglish on an English screen in Hinglish', async () => {
    db.delete('saathi_state');
    const { send, getState } = await import('../web/src/store.js');
    await send('Mera naam Ashish hai aur main Chandigarh se hoon', 'voice');
    expect(getState()).toMatchObject({ reviewing: false, lang: 'hl', data: { profile: { name: 'Ashish', town: 'Chandigarh' } } });
  });
});

describe('the tools', () => {
  const run = (name: string, input: unknown, state: State = EMPTY_STATE) => runTool(name, state, input, ctx);
  it('adds a customer by name alone, once', () => {
    const one = run('customer_details', { customer: 'Sharma ji', create: true });
    expect(one.state.customers).toMatchObject([{ name: 'Sharma ji', fields: [] }]);
    expect(one.card).toMatchObject({ kind: 'customers', rows: [{ name: 'Sharma ji' }] });
    expect(needsNoCheck(EMPTY_STATE, one.state)).toBe(true);
    expect(run('customer_details', { customer: 'Sharma ji', create: true }, one.state).state).toBe(one.state);
  });
  it('keeps each measurement under its own name', () =>
    expect(run('customer_details', { customer: 'Meena ji', fields: [{ label: 'naap', value: 'seena 36, kamar 30' }] }).state.customers?.[0].fields).toEqual([{ label: 'seena', value: '36' }, { label: 'kamar', value: '30' }]));
  it('knows a tailor sells a service, whenever the work is told', () => {
    const named = run('save_profile', { name: 'Ashish' }).state;
    expect(run('save_profile', { work: 'tailor' }, named).state.profile).toMatchObject({ name: 'Ashish', kind: 'service' });
  });
  it('prices for a profit on each piece', () => {
    const price = (units: number, amount: number) => run('price_batch', { item: 'kurta', unit: 'piece', units, lines: [{ label: 'kharcha', amount }], target_profit_each: 500 }).state.items[0].price;
    expect(price(1, 1400)).toBe(1900);
    expect(price(2, 2800)).toBe(1900);
  });
  it('reads next week and days from now', () => {
    expect(['next_week', 'next week', 'next_fri', 'next_mon', 'next_sun', '+10'].map((d) => resolveDay(d, ctx.today))).toEqual(['2026-12-20', '2026-12-20', '2026-12-18', '2026-12-14', '2026-12-20', '2026-12-23']);
    expect(resolveDay('someday', ctx.today)).toBeNull();
  });
});

describe('the checks', () => {
  it('does not hear a ₹1 payment in "ek kurte ka order kar diya"', () =>
    expect(plan({ text: 'Sharma ji ne order pesh kar diya hai, ek kurte ka.', state: EMPTY_STATE, history: [], lang: 'hl' })).not.toMatchObject({ tool: 'record_payment' }));
  it('tells a correction from moving on', () => {
    for (const t of ['नहीं, तेल 180 का था।', 'Nahi, tel 180 ka tha', 'tel 180 ka tha', 'हाँ पर 600 एडवांस था', 'galat hai, 6 the', 'arre kal nahi, mangalvar']) expect(corrects(t), t).toBe(true);
    for (const t of ['Yahan mere customer ka naap lo, chhati 40', 'Haan na, ₹800 ka ye kurta banana hai', 'aaj ka kaam batao', 'mujhe customer nahi dikh raha', 'Neha wants 2 cakes by Friday']) expect(corrects(t), t).toBe(false);
  });
  it('puts right the payment she means, and says so plainly', () => {
    const two: State = { ...EMPTY_STATE, nextOrderId: 3, orders: [{ id: 1, customer: 'Gupta ji', item: 'blouse', qty: 1, due: ctx.today, total: 450, paid: 450, status: 'open' }, { id: 2, customer: 'Sharma ji', item: 'suit', qty: 1, due: ctx.today, total: 800, paid: 500, status: 'open' }],
      ledger: [{ id: 'e1', date: ctx.today, kind: 'in', amount: 200, method: 'cash', note: '', orderId: 1 }, { id: 'e2', date: ctx.today, kind: 'in', amount: 300, method: 'upi', note: '', orderId: 2 }, { id: 'e3', date: ctx.today, kind: 'in', amount: 200, method: 'cash', note: '', orderId: 2 }] };
    const fixed = runTool('record_payment', two, { customer: 'Sharma ji', amount: 150, was: 200, correct_last: true }, ctx).state;
    expect(fixed.orders.map((o) => o.paid)).toEqual([450, 450]);
    expect(readback(two, fixed, 'hl')).toMatch(/^Sharma ji ke ₹200 ki jagah ₹150\. Sharma ji ke ₹350 abhi baaki\./);
    expect(runTool('record_payment', two, { customer: 'Sharma ji', amount: 150, was: 999, correct_last: true }, ctx).state).toBe(two);
    const given = runTool('update_order', two, { customer: 'Gupta ji', status: 'delivered' }, ctx).state;
    expect(readback(two, given, 'hl')).toMatch(/^Gupta ji ko blouse de diya\. Gupta ji ka hisaab barabar\./);
  });
  it('takes only a bare yes as yes, so a request in the same breath is never swallowed', () => {
    for (const t of ['haan', 'haan ji likh do', 'theek hai kar do', 'yes go ahead', 'हाँ, ठीक है।', 'acha']) expect(decision(t), t).toBe('yes');
    for (const t of ['Anita wali cancel kar do', 'haan aur Meera ka facial bhi likh do', 'haan, tum kya kar sakti ho', 'poster bana kar do']) expect(decision(t), t).toBeNull();
  });
  it('hears a name put right', () => {
    expect(corrects('kavita nahi kamla and make it dedh hazaar', 'do blouse Kavita ke liye')).toBe(true);
    expect(corrects('Meera not Meena', 'Meena ka facial')).toBe(true);
    expect(corrects('customer nahi dikh raha', 'Meena ka facial')).toBe(false);
    const shopped = runTool('update_order', shop, { customer: 'Pooja', new_customer: 'Puja Verma' }, ctx).state;
    expect(shopped.orders).toMatchObject([{ customer: 'Puja Verma', paid: 500 }]);
  });
  it('reads fifty-five hundred', () => expect(spokenNumbers('pachpan sau ka suit')).toEqual([5500]));
  it('knows the same customer in the other script, and no one else', () => {
    const old: State = { ...EMPTY_STATE, nextOrderId: 3, orders: [{ id: 1, customer: 'प्रिया जी', item: 'आम का अचार', qty: 2, due: ctx.today, total: 72, paid: 72, status: 'delivered' }, { id: 2, customer: 'मोना', item: 'Suit', qty: 1, due: ctx.today, total: 800, paid: 0, status: 'open' }] };
    const add = (customer: string, item: string) => runTool('add_order', old, { customer, item, qty: 3, day: 'tomorrow' }, ctx).state.orders.at(-1);
    expect(add('Priya ji', 'aam ka achaar')).toMatchObject({ customer: 'प्रिया जी', item: 'आम का अचार', total: 108 });
    expect(add('Meena', 'Suit')).toMatchObject({ customer: 'Meena' });
  });
  it('always checks money with her', () => expect(needsNoCheck(shop, runTool('record_payment', shop, { customer: 'Pooja', amount: 100 }, ctx).state)).toBe(false));
  it('lets a figure through when it is one right sum away', () => {
    const said = ['kurta banane mein ₹1,400 lagte hain', 'Ek kurte pe ₹500 banane hain'];
    expect(oneSumAway(1900, said)).toBe(true);
    expect(oneSumAway(900, said)).toBe(true);
    expect(oneSumAway(1800, said)).toBe(false);
  });
  it('tells Hinglish from English', () => {
    expect(looksHinglish('Mera naam Ashish hai aur main Chandigarh se hoon')).toBe(true);
    expect(looksHinglish('Neha wants 2 chocolate cakes by Friday')).toBe(false);
    expect(looksEnglish("I'm sorry, I've lost track of the cost figure. Could you tell me that once more?")).toBe(true);
    expect(looksEnglish('Sharma ji ka order likh liya, ₹800 baaki hain.')).toBe(false);
  });
});
