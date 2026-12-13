import { formatDay, formatTime } from './dates.js';
import { PERSONAL, BUSINESS, fill, methodLabel, REVIEW, STRINGS } from './strings.js';
import type { Lang, State } from './types.js';
import { baseLang } from './types.js';

export function decision(text: string) {
  const word = text.trim().toLowerCase().replace(/[.!।,]+$/u, '').trim();
  if (Object.values(REVIEW).some(r => r.yes === word) || /^(yes|haan|han|haan ji|हाँ जी|हां|जी हाँ|जी हां|save it)$/.test(word)) return 'yes';
  if (Object.values(REVIEW).some(r => r.no === word) || /^(no|nahin|nahi|cancel|galat|गलत|ग़लत|नही|undo)$/.test(word)) return 'no';
  return null;
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}

export function readback(before: State, after: State, lang: Lang): string {
  const s = STRINGS[lang], r = REVIEW[lang];
  const rows: string[] = [];
  const b = BUSINESS[lang];
  for (const plan of after.plans ?? []) {
    if (canonical(plan) === canonical(before.plans?.find(p => p.id === plan.id))) continue;
    const days = plan.days.map(d => new Intl.DateTimeFormat(baseLang(lang), { weekday:'short',timeZone:'UTC' }).format(new Date(Date.UTC(2026,0,4+d))));
    rows.push([plan.customer, plan.item, b.repeat + ' ₹' + plan.fee, formatDay(plan.start,lang), days.join(' '), plan.time,
      plan.time && fill(s.hours,{n:plan.hours ?? 1}), ...plan.pauses.map(p => b.pause+' '+p.from+' '+b.until+' '+p.until), plan.end && s.status.cancelled+' '+plan.end].filter(Boolean).join(', '));
  }
  for (const f of after.festivals ?? []) if (!before.festivals?.some(x => x.name===f.name && x.day===f.day))
    rows.push(f.name+' '+formatDay(f.day,lang));
  for (const c of after.customers ?? []) {
    const old = before.customers?.find(row => row.name === c.name);
    if (canonical(c) === canonical(old)) continue;
    const fields = c.fields.filter(f => !old?.fields.some(o => o.label === f.label && o.value === f.value));
    rows.push([c.name, ...fields.map(f => f.label + ' ' + f.value)].join(', '));
  }
  const p = after.profile;
  if (p && canonical(before.profile) !== canonical(p)) {
    rows.push([p.name, p.work, p.town, p.upi, p.assistant, p.schedule && b[p.schedule], p.repeat && b.repeat, p.voice && PERSONAL[lang][p.voice], p.tone && PERSONAL[lang][p.tone], p.hourlyRate && fill(s.perHour, { amt: '₹' + p.hourlyRate })].filter(Boolean).join(', '));
  }
  const items = new Map(before.items.map(i => [i.id, i]));
  for (const item of after.items) {
    const old = items.get(item.id);
    items.delete(item.id);
    if (canonical(old) === canonical(item)) continue;
    const sheet = item.sheet;
    if (sheet && canonical(old?.sheet) !== canonical(sheet)) {
      for (const l of sheet.lines) {
        const was=old?.sheet?.lines.find(o=>o.label===l.label)?.amount;
        if (was && (l.amount>=10*was || l.amount*10<=was)) rows.push(b.priceCheck+' · '+l.label+' ₹'+was+' → ₹'+l.amount);
      }
      rows.push(sheet.lines.map(l => l.label + ' ₹' + l.amount).join(', '), sheet.units + ' ' + item.unit);
    }
    if (old?.price && (item.price >= old.price*10 || item.price*10 <= old.price)) rows.push(b.priceCheck);
    rows.push([item.name, item.unitCost != null && fill(s.costPer, { unit: item.unit || s.piece }) + ' ₹' + item.unitCost,
      old && old.price !== item.price && '₹' + old.price + ' →', s.price + ' ₹' + item.price].filter(Boolean).join(' '));
  }
  for (const i of items.values()) rows.push(r.remove + ' ' + i.name + ' ₹' + i.price);
  const orders = new Map(before.orders.map(o => [o.id, o]));
  for (const o of after.orders) {
    const old = orders.get(o.id);
    if (canonical(old) === canonical(o)) continue;
    rows.push([o.customer, o.qty + ' × ' + o.item, formatDay(o.due, lang), o.time && formatTime(o.time, lang),
      o.hours && fill(s.hours, { n: o.hours }), o.note, o.status !== 'open' && s.status[o.status],
      r.total + ' ₹' + o.total, (old ? s.received : s.advance) + ' ₹' + o.paid,
      o.estimate && b.estimate, o.ready && b.ready, o.fulfilled && b.progress+' '+o.fulfilled,
      o.advanceKept && b.kept, o.refundDue && b.refund+' ₹'+o.refundDue,
      !o.estimate && o.status !== 'cancelled' && s.balance + ' ₹' + Math.max(0,o.total - o.paid)].filter(Boolean).join(', '));
  }
  const entries = new Map(before.ledger.map(e => [e.id, e]));
  const retained = new Set(after.ledger.map(e => e.id));
  for (const e of before.ledger) {
    if (!retained.has(e.id)) rows.push([r.remove, e.note, '₹' + e.amount].join(' '));
  }
  for (const e of after.ledger) {
    const old = entries.get(e.id);
    if (canonical(old) !== canonical(e)) rows.push([e.note, old ? '₹' + old.amount + ' →' : '', methodLabel(e.method, lang), e.kind === 'in' ? s.cameIn : s.spent, '₹' + e.amount].join(' '));
  }
  return rows.length ? rows.join('.\n') + '.\n' + (p?.tone==='casual' ? PERSONAL[lang].check+' · '+r.ask : r.ask) : '';
}
