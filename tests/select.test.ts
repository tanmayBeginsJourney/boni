import { describe, expect, it } from 'vitest';
import type { State } from '../shared/types.js';
import { EMPTY_STATE } from '../shared/types.js';
import { pickleBook, seedShop } from '../shared/seed.js';
import { notices, weekly } from '../shared/business.js';
import { balanceOf, catalogCard, customersCard, insights, ledgerCard, monthTotals, todayCard } from '../shared/select.js';

const TODAY = '2026-11-30'; // a Monday

describe('select on the seed', () => {
  const s = pickleBook(TODAY);

  it('totals the month and what is pending', () => {
    expect(monthTotals(s, TODAY)).toEqual({ in: 320, out: 1200, pending: 400 });
  });
  it('builds the today card', () => {
    const c = todayCard(s, TODAY);
    expect(c.due.map((o) => o.customer)).toEqual(['मीना']);
    expect(c.upcoming.map((o) => o.customer)).toEqual(['गुप्ता जी', 'वर्मा जी']);
    expect(c.upcoming[1].due).toBe('2026-12-05');
    expect(c.month).toEqual({ in: 320, out: 1200, pending: 400 });
  });
  it('builds the ledger, customers and catalog cards', () => {
    const l = ledgerCard(s, TODAY);
    expect(l).toMatchObject({ month: '2026-11', in: 320, out: 1200, saved: -880, pending: 400 });
    expect(l.entries).toHaveLength(3);
    const c = customersCard(s);
    expect(c.rows).toHaveLength(3);
    expect(c.rows.find((r) => r.name === 'वर्मा जी')).toMatchObject({ orders: 1, paid: 200, balance: 200 });
    expect(c.rows.find((r) => r.name === 'मीना')?.balance).toBe(0);
    expect(catalogCard(s).items).toHaveLength(1);
  });
  it('keeps the batch cost inside the month on the 1st and 2nd', () => {
    const early = pickleBook('2026-12-02');
    expect(monthTotals(early, '2026-12-02').out).toBe(1200);
  });
  it('seeds the parlour with timed services, paid history before this month and last week\'s unpaid bridal makeup', () => {
    const r = seedShop('rita', TODAY);
    expect(r.profile?.kind).toBe('service');
    expect(r.items.map((i) => i.price)).toEqual([40, 30, 300, 2000]);
    expect(r.items.map((i) => i.sheet?.hours)).toEqual([undefined, undefined, 1, 4]);
    expect(r.orders.at(-1)).toMatchObject({ customer: 'कविता जी', due: '2026-11-23', total: 2000, paid: 0, status: 'delivered' });
    expect(r.orders.filter((o) => balanceOf(o) > 0)).toHaveLength(1);
    expect(r.ledger.every((e) => e.date < '2026-11-01')).toBe(true);
    expect(r.ledger.reduce((n, e) => n + e.amount, 0)).toBe(r.orders.reduce((n, o) => n + o.paid, 0));
    expect(insights(r, TODAY)).toEqual([]);
    expect(JSON.stringify(r)).not.toMatch(/पूजा|नेहा|मीना/);
  });
  it('seeds the tailor with a suit due in two days and a blouse due today', () => {
    const t = seedShop('rekha', TODAY);
    expect(t.orders.filter((o) => o.status === 'open').map((o) => [o.customer, o.due])).toEqual([['शर्मा जी', '2026-12-02'], ['गुप्ता जी', TODAY]]);
    expect(t.orders.filter((o) => balanceOf(o) > 0).map((o) => balanceOf(o))).toEqual([500, 200]);
    expect(t.customers?.find((c) => c.name === 'शर्मा जी')?.fields).toHaveLength(7);
    expect(JSON.stringify(t)).not.toMatch(/मीना/);
    const nudges = notices(t, TODAY, '09:00', 'hi').map((n) => n.text);
    expect(nudges).toContain('शर्मा जी का सूट 2 दिन में देना है। ₹500 लेने बाकी');
    expect(nudges).toContain('गुप्ता जी का ब्लाउज़ आज देना है। ₹200 लेने बाकी');
  });
  it('seeds the achaar shop with this week\'s paid jobs, the six days before her billing day', () => {
    const sunday = '2026-12-13';
    const s = seedShop('sunita', sunday);
    expect(s.items).toEqual([]);
    expect(s.profile?.upi).toBeTruthy();
    expect(s.orders).toHaveLength(13);
    expect(s.orders.every((o) => o.status === 'delivered' && o.paid === o.total && o.created! >= '2026-12-07' && o.created! < sunday)).toBe(true);
    expect(s.profile?.billDay).toBe(0);
    expect(s.ledger.reduce((n, e) => n + e.amount, 0)).toBe(s.orders.reduce((n, o) => n + o.total, 0));
    expect(weekly(s, sunday).jobs).toBe(13);
    const monday = seedShop('sunita', TODAY); // a Monday: her week is still the six days before
    expect(weekly(monday, TODAY).jobs).toBe(13);
    expect(monday.profile?.billDay).toBe(1);
  });
  it('groups customers by name, trimmed and case-insensitive, and ignores cancelled orders', () => {
    const st: State = {
      ...EMPTY_STATE,
      orders: [
        { id: 1, customer: 'Meena', item: 'x', qty: 1, due: TODAY, total: 100, paid: 0, status: 'open' },
        { id: 2, customer: ' meena ', item: 'x', qty: 1, due: TODAY, total: 50, paid: 50, status: 'delivered' },
        { id: 3, customer: 'MEENA', item: 'x', qty: 1, due: TODAY, total: 70, paid: 0, status: 'cancelled' },
      ],
    };
    expect(customersCard(st).rows).toEqual([{ name: 'Meena', orders: 2, paid: 50, balance: 100 }]);
    expect(balanceOf(st.orders[2])).toBe(0);
  });
});

describe('insights', () => {
  const item = (price: number, hours: number) => ({
    id: 'laddu',
    name: 'लड्डू',
    unit: 'डिब्बा',
    price,
    unitCost: 50,
    sheet: { units: 10, hours, marginPct: 30, lines: [{ label: 'सामान', amount: 500 }] },
  });
  const order = (due: string, paid: number) => ({ id: 1, customer: 'रेखा', item: 'लड्डू', qty: 2, due, total: 130, paid, status: 'open' as const });

  it('flags an item priced under its cost', () => {
    const s: State = { ...EMPTY_STATE, items: [item(45, 2)] };
    expect(insights(s, TODAY)).toEqual([{ type: 'below_cost', item: 'लड्डू', price: 45, unitCost: 50 }]);
  });
  it('flags a batch earning under 50 an hour', () => {
    const s: State = { ...EMPTY_STATE, items: [item(65, 4)] }; // 15 x 10 / 4
    expect(insights(s, TODAY)).toEqual([{ type: 'low_hourly', item: 'लड्डू', perHour: 37.5 }]);
    expect(insights({ ...EMPTY_STATE, items: [item(65, 2)] }, TODAY)).toEqual([]);
  });
  it('flags a balance on an order due more than 14 days ago', () => {
    const s: State = { ...EMPTY_STATE, orders: [order('2026-11-10', 30)] };
    expect(insights(s, TODAY)).toEqual([{ type: 'old_balance', customer: 'रेखा', amount: 100, days: 20 }]);
    expect(insights({ ...EMPTY_STATE, orders: [order('2026-11-16', 30)] }, TODAY)).toEqual([]);
  });
  it('flags an order due today with a balance', () => {
    const s: State = { ...EMPTY_STATE, orders: [order(TODAY, 30)] };
    expect(insights(s, TODAY)).toEqual([{ type: 'due_today_unpaid', customer: 'रेखा', amount: 100 }]);
  });
  it('returns at most three', () => {
    const s: State = {
      ...EMPTY_STATE,
      items: [item(45, 2)],
      orders: [order(TODAY, 0), { ...order('2026-11-01', 0), id: 2 }, { ...order('2026-11-02', 0), id: 3 }, { ...order('2026-11-03', 0), id: 4 }],
    };
    const out = insights(s, TODAY);
    expect(out).toHaveLength(3);
    expect(out.map((i) => i.type)).toEqual(['below_cost', 'due_today_unpaid', 'old_balance']);
  });
});
