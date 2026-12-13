import { formatDay, formatTime } from './dates.js';
import { baseLang } from './types.js';
import { PERSONAL, BUSINESS, READBACK, SAY, SPOKEN, fill, methodLabel, money, REVIEW, STRINGS } from './strings.js';
import { listOf, profileSentence } from './lines.js';
import type { Lang, State } from './types.js';

// Spoken confirmations are rarely one word: "हाँ, लिख दे", "हाँ ठीक है, ये ठीक है", "yes go ahead". A reply that
// starts as a yes (or is a plain agreement) and carries no number and no change is a yes. A bare no is a no;
// a no with a correction in it ("नहीं, तेल 180 का था") is neither, and goes to the assistant as a new message.
const YES_WORDS = /^(?:हाँ|हां|हा|हाँजी|जी|जी हाँ|जी हां|हाँ जी|हां जी|ठीक|सही|बिल्कुल|बिलकुल|ओके|अच्छा|चलो|लिख|सेव|कर दो|हो|होय|acc?hh?a+|બરાબર|હા|ਹਾਂ|ਜੀ|ਠੀਕ|ਸਹੀ|ஆம்|ஆமா|சரி|అవును|సరే|haan|han|haa|ha|ji|haanji|theek|thik|sahi|bilkul|ok|okay|yes|yeah|yep|yup|sure|right|correct|done|go ahead|save|likh|kar do|perfect)(?=$|[\s,.!।?])/iu;
const AGREE = /(?:ठीक है|सही है|लिख दो|लिख दे|लिख लो|लिख लीजिए|सेव कर|कर दो|कर दीजिए|that'?s right|looks good|all good|save it|go ahead|theek hai|sahi hai|likh do|likh de|kar do)/iu;
const NO_WORDS = /^(?:नहीं|नही|ना|मत|रहने दो|गलत|ग़लत|रद्द|નહીં|ના|ਨਹੀਂ|ਨਾ|இல்லை|వద్దు|కాదు|no|nope|nah|nahi|nahin|nai|cancel|galat|wrong|mat|rehne do|don'?t)(?=$|[\s,.!।?])/iu;
const CHANGE = /\d|नहीं|नही|मत|गलत|ग़लत|बदल|लेकिन|मगर|पर\s|बल्कि|सिर्फ|\bnot?\b|\bnahi|\bbut\b|\bchange|instead|galat|badal|lekin/iu;

const AGREEING = /^(?:haa*n*|haanji|hanji|ji|jee|theek|thik|thek|hai|hain|h|sahi|sahee|bilkul|ok|okay|yes|yeah|yep|yup|sure|right|correct|done|go|ahead|save|likh|likho|do|de|lo|kar|karo|dijiye|dena|lijiye|perfect|accha*|acha*|chalo|bas|ye|yeh|yahi|wahi|sab|it|that'?s|that|is|this|looks|all|good|please|thanks|thank|you|hona|chahiye|pakka|ekdum|aap|fine|great|हाँ|हां|हा|हाँजी|जी|ठीक|है|हैं|सही|बिल्कुल|बिलकुल|ओके|अच्छा|चलो|लिख|लिखो|सेव|कर|करो|दो|दे|लो|दीजिए|दीजिये|लीजिए|देना|हो|होय|ये|यह|यही|वही|सब|बस|पक्का|एकदम|शुक्रिया|धन्यवाद|आप|बरोबर|आहे|करा|चालेल)$/iu;

export function decision(text: string) {
  const said = text.trim().toLowerCase().replace(/\s+/g, ' ');
  const word = said.replace(/[.!।,?]+$/u, '').trim();
  if (Object.values(REVIEW).some(r => r.yes.toLowerCase() === word)) return 'yes';
  if (Object.values(REVIEW).some(r => r.no.toLowerCase() === word)) return 'no';
  // A bare spoken "हाँ" often comes back from speech-to-text as "Huh" or "Hmm".
  if (/^(?:huh|hun+|hm+|hmm+|haa+n*|हं|हूं|हूँ|हम्म|हम)$/iu.test(word)) return 'yes';
  const words = word.split(/[\s,.!।?]+/u).filter(Boolean);
  // Only a yes and nothing else: "Anita wali cancel kar do" and "haan, aur Meera ka bhi likh do" hold a new request too.
  const more = /[a-z\u0900-\u097f]/i.test(word) && words.some(w => /[a-z\u0900-\u097f]/i.test(w) && !AGREEING.test(w));
  if (!more && words.length <= 10 && !CHANGE.test(word) && (YES_WORDS.test(word) || AGREE.test(word))) return 'yes';
  if (words.length <= 4 && NO_WORDS.test(word) && !/\d/.test(word)) {
    // "नहीं" alone, or with only filler after it ("नहीं जी", "no thanks"), cancels.
    const rest = word.replace(NO_WORDS, '').replace(/[\s,.!।?]+/g, ' ').trim();
    if (!rest || /^(?:जी|ji|thanks|thank you|रहने दो|अभी नहीं|abhi nahi|please)$/iu.test(rest)) return 'no';
  }
  return null;
}

/**
 * True when her next words change what was just read back ("नहीं, तेल 180 का था", "हाँ पर 600 एडवांस था") rather
 * than move on. Moving on to the next thing is how people agree, so that keeps the change.
 */
export function corrects(text: string, pending = ''): boolean {
  const said = text.trim();
  // "Kavita nahi Kamla", "Meera not Meena": a no beside a word from what was just read back.
  const about = new Set(pending.toLowerCase().match(/[\p{L}\p{M}\d]{2,}/gu) ?? []);
  for (const m of said.toLowerCase().matchAll(/([\p{L}\p{M}\d]{2,})\s+(?:ji\s+|जी\s+)?(?:nahi|nahin|not|नहीं|नही|नाही|નહીં|ਨਹੀਂ)[\s,]+([\p{L}\p{M}\d]{2,})/gu)) if (about.has(m[1]) || about.has(m[2])) return true;
  return NO_WORDS.test(said) || FIX.test(said) || (YES_WORDS.test(said) && BUT.test(said));
}
const FIX = /(?:\S\s+(?:nahi|nahin|नहीं|नही)\s*[,;]|\b(?:galat|wrong|instead|actually|(?:make|move|keep) it|badal (?:do|dijiye|dena)|change (?:it|that|karo|kar do))\b|गलत|ग़लत|बदल (?:दो|दीजिए|देना)|\d[\d,]*\s*(?:ka|ki|ke|rupaye|rupees|का|की|के|रुपये|रुपए)?\s*(?:tha|thi|the|था|थी|थे)(?=$|[\s,.!।]))/iu;
const BUT = /\b(?:but|lekin|magar|balki|par|except)\b|लेकिन|मगर|बल्कि|पर\s/iu;

/** "Ruko, ek minute": she wants a moment, and has neither agreed nor moved on. */
export function waits(text: string): boolean {
  const said = text.trim().replace(/[.!।,?]+/gu, ' ').trim();
  return said.split(/\s+/).length <= 5 && /^(?:(?:arre|are|haan|ji|accha|acha|zara|अरे|हाँ|जी|अच्छा|ज़रा|जरा)\s+)*(?:ruko|rukiye|ruk jao|ek min(?:ute?|at)|ek second|wait|hold on|one (?:minute|second|sec)|just a (?:minute|second)|रुको|रुकिए|रुक जाओ|एक मिनट|एक सेकंड|थांबा|ઊભા રહો|ਰੁਕੋ|காத்திருங்கள்|ஒரு நிமிடம்|ఒక్క నిమిషం|ఆగండి)(?:\s+(?:ruko|rukiye|ek|minute|minat|please|na|ji|zara|रुको|रुकिए|एक|मिनट|ज़रा|जरा|जी|ना))*$/iu.test(said);
}

/** What may be saved without reading it back: who she is, and a name added to her list. Easy to see, easy to change, no money in it. */
export function needsNoCheck(before: State, after: State): boolean {
  const { profile: was, customers: had = [], ...restBefore } = before;
  const { profile: now, customers: has = [], ...restAfter } = after;
  if (canonical(restBefore) !== canonical(restAfter)) return false;
  if (was?.upi !== now?.upi || was?.hourlyRate !== now?.hourlyRate) return false;
  return had.every(c => has.some(x => canonical(x) === canonical(c))) && has.every(c => !c.fields.length || had.some(x => canonical(x) === canonical(c)));
}

function canonical(value: unknown): string {
  return JSON.stringify(value, (_, v) => v && typeof v === 'object' && !Array.isArray(v)
    ? Object.fromEntries(Object.keys(v).sort().map(k => [k, v[k]])) : v);
}

export function readback(before: State, after: State, lang: Lang): string {
  const s = STRINGS[lang], r = REVIEW[lang];
  const rows: string[] = [];
  const b = BUSINESS[lang], say = READBACK[lang], sp = SPOKEN[lang], stop = SAY[lang].stop.trim();
  const indian = (n: number) => money(n).replace(/^₹/, '');
  const told = new Set<string>(); // ledger entries already said inside another sentence
  for (const plan of after.plans ?? []) {
    if (canonical(plan) === canonical(before.plans?.find(p => p.id === plan.id))) continue;
    const days = plan.days.map(d => new Intl.DateTimeFormat(baseLang(lang), { weekday:'short',timeZone:'UTC' }).format(new Date(Date.UTC(2026,0,4+d))));
    rows.push([fill(say.plan, { who: plan.customer, item: plan.item, fee: '₹' + plan.fee, day: formatDay(plan.start,lang) }), days.join(' '), plan.time,
      plan.time && fill(s.hours,{n:plan.hours ?? 1}), ...plan.pauses.map(p => b.pause+' '+p.from+' '+b.until+' '+p.until), plan.end && s.status.cancelled+' '+plan.end].filter(Boolean).join(', '));
  }
  for (const f of after.festivals ?? []) if (!before.festivals?.some(x => x.name===f.name && x.day===f.day))
    rows.push(f.name+' '+formatDay(f.day,lang));
  for (const c of after.customers ?? []) {
    const old = before.customers?.find(row => row.name === c.name);
    if (canonical(c) === canonical(old)) continue;
    const fields = c.fields.filter(f => !old?.fields.some(o => o.label === f.label && o.value === f.value));
    rows.push(fields.length ? fill(say.customer, { who: c.name, fields: fields.map(f => f.label + ' ' + f.value).join(', ') }) : c.name);
  }
  const p = after.profile;
  if (p && canonical(before.profile) !== canonical(p)) {
    // Only what is new is read back: a fresh profile's defaults (her hours, how Asha speaks) are nothing she said.
    const was = before.profile;
    const new_ = <K extends keyof typeof p>(k: K) => !!was && was[k] !== p[k] && p[k];
    rows.push([was && was.name === p.name && was.town === p.town && was.work === p.work && was.assistant === p.assistant ? '' : profileSentence({ ...p, assistant: new_('assistant') ? p.assistant : undefined }, lang),
      p.upi && p.upi !== was?.upi && 'UPI ' + p.upi + stop, new_('schedule') && p.schedule && say[p.schedule], new_('repeat') && say.repeat,
      new_('voice') && p.voice && !p.assistant && fill(say.voice, { name: PERSONAL[lang][p.voice] }), new_('tone') && p.tone && say[p.tone],
      p.hourlyRate && p.hourlyRate !== was?.hourlyRate && fill(say.rate, { amt: '₹' + p.hourlyRate })].filter(Boolean).join(' '));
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
        if (was && (l.amount>=10*was || l.amount*10<=was)) rows.push(b.priceCheck+stop+' '+l.label+' ₹'+was+' → ₹'+l.amount);
      }
      // What she said, read back in a sentence; the price it gives is told after she says it is right.
      rows.push(fill(sp.batch, { units: sheet.units, unit: item.unit, item: item.name }) + (sheet.hours ? ', ' + fill(s.hours, { n: sheet.hours }) : '') + stop
        + ' ' + fill(sp.costs, { lines: listOf(sheet.lines.map(l => l.label + ' ' + money(l.amount)), lang) }));
      for (const e of after.ledger) if (e.kind === 'out' && e.id.startsWith('out:' + item.id + ':')) told.add(e.id);
      continue;
    }
    if (old?.price && (item.price >= old.price*10 || item.price*10 <= old.price)) rows.push(b.priceCheck);
    rows.push(old && old.price !== item.price
      ? fill(sp.price, { item: item.name, old: indian(old.price), new: indian(item.price) })
      : fill(sp.priceNew, { item: item.name, new: indian(item.price) }));
  }
  for (const i of items.values()) rows.push(r.remove + ' ' + i.name + ' ₹' + i.price);
  const orders = new Map(before.orders.map(o => [o.id, o]));
  const entries = new Map(before.ledger.map(e => [e.id, e]));
  const retained = new Set(after.ledger.map(e => e.id));
  const fresh = after.ledger.filter(e => canonical(entries.get(e.id)) !== canonical(e));
  const when = (o: State['orders'][number]) => o.time
    ? fill(sp.at, { day: formatDay(o.due, lang), time: spokenTime(o.time, lang) })
    : fill(sp.by, { day: formatDay(o.due, lang) });
  for (const o of after.orders) {
    const old = orders.get(o.id);
    if (canonical(old) === canonical(o)) continue;
    const left = Math.max(0, o.total - o.paid);
    const plain = o.status === 'open' && !o.estimate && !o.ready && !o.fulfilled && !o.advanceKept && !o.refundDue && !o.note;
    if (!old && plain) {
      // A new job: who, what and when, then the money in one sentence. Its advance is not read twice.
      const unit = after.items.find(i => i.name === o.item)?.unit;
      const what = o.qty > 1 ? [o.qty, unit, o.item].filter(Boolean).join(' ') : o.item;
      const sums = o.paid === 0 ? sp.nothing : left === 0 ? sp.full : sp.sums;
      rows.push(fill(sp.job, { when: when(o), who: o.customer, item: what }) + ' ' + fill(sums, { total: indian(o.total), paid: indian(o.paid), left: indian(left) }));
      for (const e of fresh) if (e.orderId === o.id && e.kind === 'in') told.add(e.id);
      continue;
    }
    const paidNow = fresh.filter(e => e.orderId === o.id && e.kind === 'in' && !entries.has(e.id));
    const replaced = before.ledger.some(e => e.orderId === o.id && e.kind === 'in' && !after.ledger.some(x => canonical(x) === canonical(e)));
    if (old && paidNow.length && !replaced && plain === (old.status === 'open' && !old.estimate && !old.ready && !old.fulfilled && !old.advanceKept && !old.refundDue && !old.note)
      && old.total === o.total && old.due === o.due && old.status === o.status) {
      // Money in against a job she already had: each part with how it came, the sum, and where that leaves her.
      const sum = paidNow.reduce((n, e) => n + e.amount, 0);
      const parts = listOf(paidNow.map(e => [money(e.amount), methodLabel(e.method, lang)].filter(Boolean).join(' ')), lang);
      rows.push((paidNow.length > 1 ? fill(sp.pay, { parts, sum: indian(sum) }) : fill(sp.got, { parts })) + ' ' + (left ? fill(sp.due, { who: o.customer, left: indian(left) }) : fill(sp.clear, { who: o.customer })));
      for (const e of paidNow) told.add(e.id);
      continue;
    }
    const same = old && old.total === o.total && old.due === o.due && old.time === o.time && old.qty === o.qty && old.note === o.note;
    const settle = left ? fill(sp.due, { who: o.customer, left: indian(left) }) : fill(sp.clear, { who: o.customer });
    // One payment put right: the old sum, the new one, and where that leaves them.
    const wrong = before.ledger.filter(e => e.orderId === o.id && e.kind === 'in' && !after.ledger.some(x => canonical(x) === canonical(e)));
    const right = fresh.filter(e => e.orderId === o.id && e.kind === 'in');
    if (same && old.status === o.status && wrong.length === 1 && right.length === 1) {
      const way = wrong[0].amount === right[0].amount || wrong[0].method !== right[0].method ? ' ' + (methodLabel(right[0].method, lang) ?? '') : '';
      rows.push(fill(sp.fixed, { who: o.customer, old: indian(wrong[0].amount), new: indian(right[0].amount) + way.trimEnd() }) + ' ' + settle);
      told.add(wrong[0].id); told.add(right[0].id);
      continue;
    }
    if (same && old.status === 'open' && o.status === 'delivered' && old.paid === o.paid && !o.estimate && !o.refundDue) {
      rows.push(fill(sp.given, { who: o.customer, item: o.item }) + ' ' + settle);
      continue;
    }
    if (old && old.status === 'open' && o.status === 'cancelled' && old.paid === o.paid && old.total === o.total && old.due === o.due) {
      rows.push(fill(sp.dropped, { who: o.customer, item: o.item, day: formatDay(o.due, lang) }) + (o.refundDue ? ' ' + b.refund + ' ₹' + o.refundDue + stop : o.advanceKept ? ' ' + s.advance + ' ₹' + o.paid + ' ' + b.kept + stop : ''));
      continue;
    }
    if (old && plain && old.status === 'open' && old.paid === o.paid && !old.estimate && !old.ready) {
      // A day, time, quantity, price or name put right: the whole job again, the way it was first read.
      const unit = after.items.find(i => i.name === o.item)?.unit;
      rows.push(fill(sp.job, { when: when(o), who: o.customer, item: o.qty > 1 ? [o.qty, unit, o.item].filter(Boolean).join(' ') : o.item }) + ' '
        + fill(o.paid === 0 ? sp.nothing : left === 0 ? sp.full : sp.sums, { total: indian(o.total), paid: indian(o.paid), left: indian(left) }));
      continue;
    }
    const head = fill(say.order, { who: o.customer, qty: o.qty, item: o.item, day: formatDay(o.due, lang) });
    const extra = [o.time && formatTime(o.time, lang), o.hours && fill(s.hours, { n: o.hours }), o.note, o.status !== 'open' && s.status[o.status],
      o.estimate && b.estimate, o.ready && b.ready, o.fulfilled && b.progress+' '+o.fulfilled,
      o.advanceKept && b.kept, o.refundDue && b.refund+' ₹'+o.refundDue].filter(Boolean).join(', ');
    const sums = [r.total + ' ₹' + o.total, (old ? s.received : s.advance) + ' ₹' + o.paid,
      !o.estimate && o.status !== 'cancelled' && (left ? fill(SAY[lang].left, { amt: '₹' + left }) : s.paidUp)].filter(Boolean).join(', ');
    rows.push(head + (extra ? ', ' + extra : '') + stop + ' ' + sums);
    // Its advance is already in the sums above.
    if (!old) for (const e of fresh) if (e.orderId === o.id && e.kind === 'in' && e.amount === o.paid) told.add(e.id);
  }
  for (const e of before.ledger) {
    if (!retained.has(e.id) && !told.has(e.id)) rows.push([r.remove, e.note, '₹' + e.amount].join(' '));
  }
  for (const e of fresh) {
    if (told.has(e.id)) continue;
    const old = entries.get(e.id);
    rows.push([e.note, old ? '₹' + old.amount + ' →' : '', methodLabel(e.method, lang), e.kind === 'in' ? s.cameIn : s.spent, '₹' + e.amount].join(' '));
  }
  const close = (row: string) => /[.।?!]$/u.test(row.trim()) ? row.trim() : row.trim() + stop;
  return rows.length ? rows.map(close).join('\n') + '\n' + (p?.tone==='casual' ? PERSONAL[lang].check + stop + ' ' + r.ask : r.ask) : '';
}

/** "शाम 5 बजे" rather than "शाम 5:00" when it is on the hour, in Hindi; the usual clock otherwise. */
function spokenTime(time: string, lang: Lang): string {
  const t = formatTime(time, lang);
  return (lang === 'hi' || lang === 'hl') && time.endsWith(':00') ? t.replace(/(\d{1,2}):00/, '$1 बजे') : t;
}
