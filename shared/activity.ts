import type { Entry, State, Lang } from './types.js';
import { balanceOf } from './select.js';
import { BUSINESS, STRINGS, SAY, fill, methodLabel, ACTIVITY } from './strings.js';

export type Activity = {
  id: number;
  day: string;
  time: string;
  reverses?: number;
  automatic?: boolean;
  removed: Entry[];
  recorded: Entry[];
  jobs: { id: number; customer: string; item: string; paid: number; due: number; removed: boolean; status?: string; refundDue?:number; fulfilled?:number; ready?:string }[];
};

export function changes(before: State, after: State, day: string, time: string, id: number, reverses?: number): Activity {
  const previous = new Map(before.orders.map(o => [o.id, o]));
  const current = new Map(after.orders.map(o => [o.id, o]));
  const jobs: Activity['jobs'] = [];
  for (const key of new Set([...previous.keys(), ...current.keys()])) {
    const a = previous.get(key), b = current.get(key);
    if (a && b && a.paid === b.paid && a.total === b.total && a.status === b.status && a.customer === b.customer && a.due === b.due && a.time === b.time && a.fulfilled === b.fulfilled && a.refundDue === b.refundDue && a.ready === b.ready && a.estimate === b.estimate) continue;
    const o = b ?? a!;
    jobs.push({ id: key, customer: o.customer, item: o.item, status:b?.status,refundDue:b?.refundDue,fulfilled:b?.fulfilled,ready:b?.ready,paid: b?.paid ?? 0, due: b ? balanceOf(b) : 0, removed: !b });
  }
  const diff = (from: Entry[], to: Entry[]) => {
    const index = new Map(to.map(e => [e.id, e]));
    return from.filter(e => {
      const other = index.get(e.id);
      return !other || e.amount !== other.amount || e.kind !== other.kind || e.date !== other.date ||
        e.method !== other.method || e.note !== other.note || e.orderId !== other.orderId;
    });
  };
  return { id, day, time, reverses, removed: diff(before.ledger, after.ledger), recorded: diff(after.ledger, before.ledger), jobs };
}

export function describeActivity(event: Activity, lang: Lang) {
  const s = STRINGS[lang];
  const describe = (e: Entry, removed: boolean) => [
    removed && ACTIVITY[lang].reversed, e.note, e.kind === 'in' ? s.received : s.spent, '₹' + e.amount, methodLabel(e.method, lang),
  ].filter(Boolean).join(' ');
  return [
    ...event.removed.map(e => describe(e, true)),
    ...event.recorded.map(e => describe(e, false)),
    ...event.jobs.map(j => j.removed ? fill(SAY[lang].removed, { who: j.customer, item: j.item }) :
      [j.customer,j.item,j.status==='cancelled' && s.status.cancelled,j.ready && BUSINESS[lang].ready,
        j.fulfilled && BUSINESS[lang].progress+' '+j.fulfilled,j.refundDue && BUSINESS[lang].refund+' ₹'+j.refundDue,
        j.due ? fill(SAY[lang].left, { amt: '₹' + j.due }) : s.paidUp].filter(Boolean).join(', ')),
  ].join('. ');
}
