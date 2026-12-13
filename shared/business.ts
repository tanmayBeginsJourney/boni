import { addDays, diffDays, formatDay, formatTime, weekdayOf } from './dates.js';
import { balanceOf, customerKey, monthTotals } from './select.js';
import { PERSONAL, BUSINESS, STRINGS, money, methodLabel } from './strings.js';
import type { State, Order, Lang, CardOf } from './types.js';

import { occurs } from './dates.js';
export { occurs };

export function monthlyJobs(state: State, today: string): State {
  if (!state.plans?.length) return state;
  const existing = new Set(state.orders.map(o => o.planId + '/' + o.period));
  const additions: Order[] = [];
  for (const p of state.plans) {
    if (!p.days.length) continue;
    let day = p.start;
    const last = p.end && p.end < today ? p.end : today;
    for (let i = 0; day <= last && i < 1200; i++) {
      const period = day.slice(0, 7);
      if (!existing.has(p.id + '/' + period)) {
        let due = day;
        while (due <= last && due.startsWith(period) && !occurs(p, due)) due = addDays(due, 1);
        if (due <= last && due.startsWith(period) && occurs(p, due)) {
          additions.push({ id: state.nextOrderId + additions.length, planId: p.id, period,
            customer: p.customer, item: p.item, qty: 1, due, created: due, total: p.fee, paid: 0, status: 'delivered' });
        }
      }
      day = addDays(period + '-01', 32).slice(0, 7) + '-01';
    }
  }
  return additions.length ? { ...state, orders: [...state.orders, ...additions], nextOrderId: state.nextOrderId + additions.length } : state;
}

export function overlaps(a: string, hours: number, b: string, length: number) {
  const mins = (s: string) => Number(s.slice(0,2)) * 60 + Number(s.slice(3));
  return mins(a) < mins(b) + length * 60 && mins(b) < mins(a) + hours * 60;
}

export function weekly(state: State, today: string) {
  const monday = addDays(today, -((weekdayOf(today) + 6) % 7));
  const jobs = state.orders.filter(o => !o.opening && o.status !== 'cancelled' && (o.created ?? o.due) >= monday && (o.created ?? o.due) <= today).length;
  const entries = state.ledger.filter(e => e.date >= monday && e.date <= today);
  const income = entries.reduce((n,e) => n + (e.kind === 'in' ? e.amount : 0), 0);
  const out = entries.reduce((n,e) => n + (e.kind === 'out' ? e.amount : 0), 0);
  const fee = !jobs || !state.profile?.started || diffDays(today, state.profile.started) < 28 ? 0 : jobs <= 5 ? 10 : jobs <= 20 ? 30 : 50;
  return { monday, jobs, income, out, net: income - out, fee };
}

export function paymentTotals(state: State, today: string) {
  const totals = { cash: 0, upi: 0, unspecified: 0 };
  for (const e of state.ledger) if (e.date.startsWith(today.slice(0,7))) totals[e.method ?? 'unspecified'] += e.kind === 'in' ? e.amount : -e.amount;
  return totals;
}

export function shopping(state: State, day: string) {
  const needed = new Map<string, number>();
  for (const o of state.orders) {
    if (o.status !== 'open' || o.due !== day) continue;
    const sheet = state.items.find(i => customerKey(i.name) === customerKey(o.item))?.sheet;
    if (!sheet || !sheet.units) continue;
    for (const l of sheet.lines) needed.set(l.label, (needed.get(l.label) ?? 0) + l.amount * (o.qty - (o.fulfilled ?? 0)) / sheet.units);
  }
  return [...needed].map(([label, cost]) => ({ label, value: '≈ ' + money(Math.ceil(cost)) }));
}

export type Notice = { id: string; text: string; customer?: string; day: string; subject?: string; ready?: boolean; fee?:number; orderId?:number };
export type NoticeLog = Record<string, string>;

export function notices(state: State, day: string, time: string, lang: Lang, log: NoticeLog = {}): Notice[] {
  const b = BUSINESS[lang], s = STRINGS[lang];
  const all: (Notice & { rank: number })[] = [];
  const push = (rank: number, id: string, text: string, extra: Partial<Notice> = {}) => {
    if (!log[id] || diffDays(day, log[id]) >= 3) all.push({ rank, id, text, day, ...extra });
  };
  const monthly=state.orders.filter(o=>o.period===day.slice(0,7)&&balanceOf(o)>0);
  if(day.endsWith('-05') && monthly.length) push(1,'invoices/'+day+'/'+monthly.map(o=>balanceOf(o)).join('/'),b.repeat+' · '+s.stillOwed+' · '+monthly.length+' '+s.customers+' · '+money(monthly.reduce((n,o)=>n+balanceOf(o),0)));
  const due = new Map<string, number>();
  for (const o of [...state.orders].sort((a,b) => (a.due + (a.time ?? '')).localeCompare(b.due + (b.time ?? '')))) {
    const days = diffDays(o.due, day);
    const amount = balanceOf(o);
    const base = [o.customer, o.item, o.time && formatTime(o.time, lang)].filter(Boolean).join(' · ');
    if (o.refundDue) push(1, 'refund/' + o.id + '/' + o.refundDue, base + ' · ' + b.refund + ' ' + money(o.refundDue));
    if (o.status === 'open' && !o.ready && (days === 0 || (days === 1 && (!o.time || time>='17:00')) || (days === 2 && !o.time))) {
      push(days === 0 ? 0 : 2, ['job',o.id,o.due,o.time,o.qty,amount].join('/'),
        formatDay(o.due, lang, day) + ' · ' + base + (amount ? ' · ' + s.balance + ' ' + money(amount) : ''),o.time ? {orderId:o.id}:{});
    }
    if (o.ready && o.status === 'open' && diffDays(day,o.ready) >= 3)
      push(1,'ready/' + o.id + '/' + o.ready, base + ' · ' + b.ready, { customer:o.customer, ready:true,orderId:o.id });
    if (amount && (days <= -7 || (o.time && days < 0) || (o.planId && Number(day.slice(-2)) >= 5)))
      due.set(o.customer, (due.get(o.customer) ?? 0) + amount);
  }
  for (const p of state.plans ?? []) if (occurs(p, day)) push(0, 'plan/' + p.id + '/' + day,
    [s.today, p.customer, p.item, p.time && formatTime(p.time, lang)].filter(Boolean).join(' · '));
  for (const [customer, amount] of due) push(1, 'due/' + customer + '/' + amount, customer + ' · ' + s.balance + ' ' + money(amount), { customer });
  for (const i of state.items) if (i.unitCost && i.price < i.unitCost) push(3, 'cost/' + i.id + '/' + i.price + '/' + i.unitCost,
    i.name + ' · ' + s.price + ' ' + money(i.price) + ' · ' + s.material + ' ' + money(i.unitCost) + '. ' + b.setup, { subject:i.name });
  for (const f of state.festivals ?? []) if (diffDays(f.day,day) === 10) push(3, 'festival/' + f.day, f.name + ' · ' + formatDay(f.day, lang) + ' · ' + b.setup);
  const m = monthTotals(state,day);
  if (m.in > 0 && m.out > m.in * .8) push(4, 'costs/' + day.slice(0,7), s.spent + ' ' + money(m.out) + ' · ' + b.setup);
  if (weekdayOf(day) === 0 && time >= '17:00') {
    const w = weekly(state, day);
    push(3, 'week/' + day, b.weekly + ' · ' + w.jobs + ' × ' + s.book + ' · ' + s.received + ' ' + money(w.income) + ' · ' + s.saved + ' ' + money(w.net) + ' · ' + b.fee + ' ' + money(w.fee),{fee:w.fee});
  }
  return all.sort((a,b) => a.rank-b.rank).slice(0,2).map(n=>state.profile?.tone==='casual'?{...n,text:PERSONAL[lang].check+' · '+n.text}:n);
}

export function statement(state: State, name: string, day: string, lang: Lang): CardOf<'report'> {
  const s = STRINGS[lang];
  const orders = state.orders.filter(o => customerKey(o.customer) === customerKey(name));
  const ids = new Set(orders.map(o => o.id));
  const rows = orders.map(o => ({ label: '#' + o.id + ' ' + o.item + ' · ' + o.due, value: o.status === 'cancelled' ? s.status.cancelled : money(o.total) }));
  for (const e of state.ledger) if (e.orderId && ids.has(e.orderId))
    rows.push({ label: [e.date, methodLabel(e.method,lang), e.kind === 'in' ? s.received : s.spent].filter(Boolean).join(' · '), value:money(e.amount) });
  rows.push({ label:s.balance, value:money(orders.reduce((n,o) => n + balanceOf(o),0)) });
  return { kind:'report', title:name, date:day, rows };
}
