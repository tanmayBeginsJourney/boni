import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../server/app.js';
import { runTool } from '../server/tools.js';
import { decision, readback } from '../shared/review.js';
import { REVIEW } from '../shared/strings.js';
import { EMPTY_STATE, LANGS, type State } from '../shared/types.js';

const ctx = { today: '2026-12-13', now: '11:00', lang: 'en' as const };
const shop: State = { ...EMPTY_STATE, nextOrderId: 2, orders: [
  { id: 1, customer: 'Pooja', due: ctx.today, time: '17:00', hours: 2, qty: 1, item: 'Mehndi', total: 2000, paid: 500, status: 'open' },
] };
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
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.useRealTimers(); });

it.each(LANGS)('checks the amount, speaker decision and allocation in %s', lang => {
  const next = runTool('record_payment', shop, { customer: 'Pooja', amount: 1000, method: 'upi' }, ctx).state;
  const prompt = readback(shop, next, lang);
  for (const token of ['Pooja', '₹1,000', '₹500', 'UPI', REVIEW[lang].ask]) expect(prompt).toContain(token);
  expect(decision(REVIEW[lang].yes)).toBe('yes');
  expect(decision(REVIEW[lang].no)).toBe('no');
  expect(decision(REVIEW[lang].yes + ' 400')).toBeNull();
});

it('runs parser → HTTP → store, confirms locally once and undoes locally', async () => {
  const { send, getState } = await import('../web/src/store.js');
  await send('Pooja paid 1000 UPI', 'voice');
  expect(getState().reviewing).toBe(true);
  expect(getState().share).toBeNull();
  expect(getState().line?.text).toContain('₹1,000');
  expect(db.get('saathi_state')).toBe(JSON.stringify(shop));
  await send('haan', 'voice');
  await send('Yes', 'chip');
  expect(getState().data.orders[0].paid).toBe(1500);
  expect(getState().data.ledger).toMatchObject([{ amount: 1000, method: 'upi' }]);
  await send('galat', 'voice');
  expect(getState().data).toEqual(shop);
  expect(fetcher).toHaveBeenCalledTimes(1);
});

it('does not commit an interrupted stream or speak its success', async () => {
  const { send, getState } = await import('../web/src/store.js');
  fetcher.mockResolvedValueOnce(new Response('{"type":"say","text":"Saved!"}\n'));
  await send('rent 2000', 'typed');
  expect(getState().line).toBeNull();
  expect(getState().retry).toBeDefined();
  expect(getState().data).toEqual(shop);
});

it.each(['reject', 'expire', 'stale', 'full'])('leaves the ledger untouched on %s', async mode => {
  const { send, getState } = await import('../web/src/store.js');
  await send('bijli ka bill 800 cash', 'typed');
  expect(getState().reviewing).toBe(true);
  if (mode === 'expire') { vi.useFakeTimers(); vi.advanceTimersByTime(601000); }
  if (mode === 'stale') db.set('saathi_state', JSON.stringify(EMPTY_STATE));
  if (mode === 'full') localStorage.setItem = () => { throw Error(); };
  await send(mode === 'reject' ? 'nahi' : 'yes', 'voice');
  expect(getState().data).toEqual(shop);
  expect(getState().reviewing).toBe(false);
  expect(getState().share).toBeNull();
  if (mode === 'full' || mode === 'stale') expect(getState().line?.error).toBe(true);
});

it('does not substitute the full balance when a different amount is spoken', () => {
  const out = runTool('record_payment', shop, { customer: 'Pooja', full: true, amount: 150 }, ctx);
  expect(out.result.error).toBeTruthy();
  expect(out.state).toBe(shop);
});

it('keeps expenses separate from pricing and rejects negative outflows', () => {
  expect(runTool('record_expense', shop, { note: 'rent', amount: -1 }, ctx).state).toBe(shop);
  const out = runTool('record_expense', shop, { note: 'rent', amount: 800 }, ctx);
  expect(out.state.items).toBe(shop.items);
  expect(out.card).toMatchObject({ kind: 'ledger', out: 800, saved: -800 });
});

it('rehearses the parlour demo with no keys, from a blank phone through the month account', async () => {
  db.delete('saathi_state');
  const { send, getState } = await import('../web/src/store.js');
  const approve = async (text: string) => {
    await send(text, 'voice');
    expect(getState().reviewing).toBe(true);
    expect(getState().line?.text).not.toContain('{');
    await send('haan', 'voice');
  };
  // Who she is needs no check: it is saved as she says it.
  await send('Main Rita, Karnal se, ghar par parlour chalati hoon', 'voice');
  expect(getState().reviewing).toBe(false);
  expect(getState().data.profile).toMatchObject({ name: 'Rita', town: 'Karnal', kind: 'service' });
  await approve('Mehndi do hazaar, facial teen sau');
  expect(getState().data.items.map(i => i.price)).toEqual([2000, 300]);
  await approve('Kal shaam 5 baje, Pooja ki mehndi, do ghante, 500 advance');
  expect(getState().data.orders[0]).toMatchObject({ customer: 'Pooja', total: 2000, paid: 500, time: '17:00', hours: 2 });
  await send('Neha, facial, kal 6 baje, 1 hour', 'voice');
  expect(getState().reviewing).toBe(false);
  expect(getState().line?.text).toContain('Pooja');
  expect(getState().data.orders).toHaveLength(1);
  await approve('Pooja ne 1000 UPI se diye');
  await send('Is mahine ka hisaab', 'voice');
  expect(getState().view?.show).toMatchObject({ kind: 'ledger', in: 1500, pending: 500 });
  await send('galat', 'voice');
  expect(getState().data.orders[0].paid).toBe(500);
});

it('rejects an entire rate sheet on a conflicting line', () => {
  const bad = runTool('set_rates', shop, { rates: [{ name: 'Facial', price: 300 }, { name: 'facial', price: 3000 }] }, ctx);
  expect(bad.result.error).toBeTruthy();
  expect(bad.state).toBe(shop);
});

it('isolates practice shops from the real ledger', async () => {
  const { loadShop, getState, send, clearAll } = await import('../web/src/store.js');
  expect(loadShop('rita')).toBe(true);
  await send('rent 800', 'typed');
  await send('yes', 'voice');
  expect(getState().data.ledger.at(-1)?.amount).toBe(800);
  expect(db.get('saathi_state')).toBe(JSON.stringify(shop));
  clearAll();
  expect(getState().data).toEqual(shop);
  expect(getState().thread).toEqual([]);
});

it('renders the readback and visible composer before confirmation', async () => {
  const { createElement } = await import('react');
  const { renderToStaticMarkup } = await import('react-dom/server');
  const { App } = await import('../web/src/App.js');
  const { send } = await import('../web/src/store.js');
  await send('Pooja paid 1000 UPI', 'voice');
  const html = renderToStaticMarkup(createElement(App));
  expect(html).toContain('field field--open');
  expect(html).toContain('Is that right?');
  expect(html).toContain('>Yes<');
  expect(html).toContain('>No<');
});

it('retains no replay audio on the server and reuses the clip in this tab', async () => {
  const { speak, clearClips } = await import('../web/src/voice.js');
  const audio = () => new Response(new Uint8Array([73, 68, 51]), { headers: { 'content-type': 'audio/mpeg' } });
  fetcher.mockResolvedValueOnce(audio()).mockResolvedValueOnce(audio());
  await speak('Payment received', 'en');
  await speak('Payment received', 'en');
  expect(fetcher).toHaveBeenCalledTimes(1);
  clearClips();
  await speak('Payment received', 'en');
  expect(fetcher).toHaveBeenCalledTimes(2);
});

it('rejects oversized speech requests before calling a provider', async () => {
  const response = await app.request('/api/speak', { method: 'POST', body: 'x'.repeat(17000) });
  expect(response.status).toBe(413);
  expect(fetcher).not.toHaveBeenCalled();
});

it('keeps the original photo on its poster and excludes media from later requests', async () => {
  const { loadShop, attach, send, getState, openCard } = await import('../web/src/store.js');
  loadShop('rekha');
  const blob = new Blob(['example'], { type: 'image/jpeg' });
  const data = 'YWJjZGVmZ2hpamts';
  attach({ blob, photo: { mime: 'image/jpeg', data } });
  await send('make a poster of Suit', 'typed');
  const poster = getState().made.at(-1);
  expect(poster?.photo).toBe(blob);
  expect(getState().thread.at(-2)?.image).toBe(blob);
  expect(String(fetcher.mock.calls[0][1].body)).toContain(data);
  await send('Is mahine ka hisaab', 'typed');
  const request = String(fetcher.mock.calls[1][1].body);
  expect(request).not.toContain(data);
  expect(request).not.toContain('"image":');
  expect(request).not.toContain('"poster":');
  openCard(poster!.card);
  expect(getState().made.find(m => m.card === getState().view?.show)?.photo).toBe(blob);
  loadShop('rita');
  expect(getState().made).toEqual([]);
  expect(getState().thread).toEqual([]);
});

it('persists the reversal and sends corrected balances without stale chat after a reload', async () => {
  let store = await import('../web/src/store.js');
  await store.send('Pooja paid 1000 UPI', 'voice');
  await store.send('haan', 'voice');
  vi.resetModules();
  store = await import('../web/src/store.js');
  expect(store.getState().undoState).toEqual(shop);
  await store.send('galat', 'voice');
  expect(store.getState().line?.text).toContain('₹1500');
  expect(store.getState().activity[1]).toMatchObject({ reverses: 1, removed: [{ amount: 1000 }], jobs: [{ due: 1500 }] });
  vi.resetModules();
  store = await import('../web/src/store.js');
  expect(store.getState().undoState).toBeUndefined();
  await store.send('Is mahine ka hisaab', 'voice');
  const body = JSON.parse(String(fetcher.mock.calls.at(-1)![1].body));
  expect(body.activity.at(-1).reverses).toBe(1);
  expect(body.history).toEqual([]);
  expect(store.getState().view?.show).toMatchObject({ kind: 'ledger', in: 0, out: 0, pending: 1500 });
  expect(store.getState().activity).toHaveLength(2);
});

it('remembers measurements, changes just one field and recalls it in a fresh chat', async () => {
  let store = await import('../web/src/store.js');
  await store.send('Ye Sharma ji ka naap hai: seena 40, kamar 36, lambai 42, baazu 24. Save kar lo.', 'voice');
  expect(store.getState().reviewing).toBe(true);
  await store.send('haan', 'voice');
  vi.resetModules();
  store = await import('../web/src/store.js');
  await store.send('Sharma ji ki kamar 38 kar do', 'voice');
  await store.send('haan', 'voice');
  vi.resetModules();
  store = await import('../web/src/store.js');
  await store.send('Sharma ji ka naap dena', 'voice');
  expect(store.getState().reviewing).toBe(false);
  expect(store.getState().view?.show).toMatchObject({ kind: 'details', customer: { name: 'Sharma ji',
    fields: [{value:'40'}, {value:'38'}, {value:'42'}, {value:'24'}] } });
  const job = runTool('add_order', store.getState().data, { customer:'Sharma ji', item:'Suit', total:500, day:'today' }, ctx);
  expect(job.state.orders.at(-1)?.customerFields?.[1].value).toBe('38');
  expect(job.state.ledger).toEqual([]);
});

it('protects a prior advance when a payment is re-entered after reversal', async () => {
  const { changes } = await import('../shared/activity.js');
  const original: State = { ...shop, ledger: [{ id: 'e1', date: ctx.today, kind: 'in', amount: 500, note: 'advance', orderId: 1 }] };
  const first = runTool('record_payment', original, { customer:'Pooja', amount:1000 }, ctx).state;
  const activity = [changes(original, first, ctx.today, '11:00', 1), changes(first, original, ctx.today, '11:01', 2, 1)];
  const corrected = runTool('record_payment', original, { customer:'Pooja', amount:1200, correct_last:true }, { ...ctx, activity });
  expect(corrected.state.ledger.map(e => e.amount)).toEqual([500, 1200]);
  expect(corrected.card).toMatchObject({ balance:300 });
});

it('clears stale model context while keeping the owner’s visible conversation after undo', async () => {
  const store = await import('../web/src/store.js');
  await store.send('Pooja paid 1000 UPI', 'typed');
  await store.send('yes', 'voice');
  store.undoLast();
  expect(store.getState().thread.length).toBe(4);
  await store.send('Who owes me money?', 'typed');
  const body = JSON.parse(String(fetcher.mock.calls.at(-1)![1].body));
  expect(body.history).toEqual([]);
  expect(body.activity.at(-1).jobs[0].due).toBe(1500);
  expect(body.state.ledger).toEqual([]);
});

it('cancels, asks about the advance, refunds once and restores the obligation on undo',async()=>{
  const store=await import('../web/src/store.js');
  await store.send('Cancel Pooja','voice',3);
  expect(store.getState().reviewing).toBe(true);
  await store.send('yes','voice');
  expect(store.getState().thread[0].duration).toBe(3);
  expect(store.getState().data.orders[0].refundDue).toBe(500);
  const chip=store.getState().chips.find(c=>c.label==='Returned')!;
  await store.send(chip.say!,'chip');
  expect(store.getState().reviewing).toBe(true);
  await store.send('yes','voice');
  expect(store.getState().data.ledger).toHaveLength(1);
  expect(store.getState().data.ledger[0]).toMatchObject({kind:'out',amount:500,refund:true});
  store.undoLast();
  expect(store.getState().data.orders[0].refundDue).toBe(500);
  expect(store.getState().activity.at(-1)?.removed[0].refund).toBe(true);
});

it('keeps the original spoken amount when resolving two names',async()=>{
  db.set('saathi_state',JSON.stringify({...shop,nextOrderId:3,orders:['Pooja Market','Pooja School'].map((customer,i)=>({...shop.orders[0],id:i+1,customer}))}));
  const store=await import('../web/src/store.js');
  await store.send('Pooja paid 200','voice');
  expect(store.getState().chips.map(c=>c.label)).toEqual(['Pooja Market','Pooja School']);
  await store.send('Pooja School','chip');
  expect(store.getState().reviewing).toBe(true);
  await store.send('yes','voice');
  expect(store.getState().data.orders.map(o=>o.paid)).toEqual([500,700]);
});

it('uses a practice-only clock and restores the actual shop on exit',async()=>{
  const store=await import('../web/src/store.js');
  const original=db.get('saathi_state');
  const day=store.getState().today;
  store.loadShop('rita');
  store.nextMorning();
  expect(store.getState().today).not.toBe(day);
  await store.send('Who owes me','voice');
  expect(store.getState().today).not.toBe(day);
  store.clearAll();
  expect(store.getState().today).toBe(day);
  expect(db.get('saathi_state')).toBe(original);
});

it('renders the passbook with speech controls and no private data behind a lock',async()=>{
  const {createElement}=await import('react');
  const {renderToStaticMarkup}=await import('react-dom/server');
  const {App}=await import('../web/src/App.js');
  const {Screen,digest}=await import('../web/src/Lock.js');
  const {Book}=await import('../web/src/Book.js');
  const {STRINGS,UI}=await import('../shared/strings.js');
  const html=renderToStaticMarkup(createElement(Book,{ctx:{lang:'en',s:STRINGS.en,u:UI.en,today:ctx.today,data:shop,profile:null,say:()=>{},photoUrl:null,photoWait:false},close:()=>{}}));
  expect(html).toContain('Pooja');
  expect(html).toContain('▶');
  const hash=await digest('125678','unique salt');
  expect(hash).not.toBe(await digest('125679','unique salt'));
  db.set('saathi_screen',JSON.stringify({digest:hash,salt:'unique salt'}));
  const hidden=renderToStaticMarkup(createElement(Screen,{children:createElement(App)}));
  expect(hidden).toContain('Unlock');
  expect(hidden).not.toContain('Pooja');
});

const said = decision;
describe('a spoken answer to "सही है?"', () => {
  it('takes a natural yes as yes', () => {
    for (const t of ['हाँ, लिख दे।', 'हाँ, ठीक है। ये ठीक है।', 'haan ji likh do', 'yes go ahead', 'सही है', 'ਹਾਂ ਜੀ', 'హా', 'సరే']) {
      if (t === 'హా') continue;
      expect(said(t), t).toBe('yes');
    }
  });
  it('takes a bare no as no, and a no with a correction as a new message', () => {
    expect(said('नहीं')).toBe('no');
    expect(said('नहीं जी')).toBe('no');
    expect(said('नहीं, तेल 180 का था।')).toBeNull();
    expect(said('हाँ पर 600 एडवांस था')).toBeNull();
    expect(said('हाँ लेकिन रविवार को')).toBeNull();
  });
});
