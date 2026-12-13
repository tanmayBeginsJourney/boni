import { searchLinks } from './search.js';
// One turn: her words and her shop in, a stream of events out. With a key the Claude tool
// loop runs; without one, or if a model call fails, the rule parser answers instead.
import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod';
import type { Card, Chip, Order, State, ToolName, TurnEvent, TurnRequest } from '../shared/types.js';
import { BUSINESS, SAY, STRINGS, fill } from '../shared/strings.js';
import { DEFAULT_LANG, LANGS } from '../shared/types.js';
import { diffDays, formatDay, formatTime, isIsoDay, weekdayKey } from '../shared/dates.js';
import { balanceOf, insights, isCosted, monthTotals } from '../shared/select.js';
import { profitAt } from '../shared/pricing.js';
import { chip, fallbackLine, line, listOf } from '../shared/lines.js';
import { missingNaap } from '../shared/naap.js';
import { ENGLISH, ROMAN_INDIC, looksEnglish, looksHinglish } from '../shared/words.js';
import { fillHeld, heldMemo, lastHeld, type Held } from './held.js';
import { SYSTEM_PROMPT } from './prompt.js';
import { isToolName, runTool, skeleton, toolDefinitions, type Ctx } from './tools.js';
import { asciiDigits, asksDueToday, brainTurn, correctedCost, numbersAndWords, plan, priorHistory, spokenNumbers } from './brain.js';

export const DEFAULT_MODEL = 'claude-haiku-5-5';
const MAX_MODEL_CALLS = 7;
const MAX_CORRECTIONS = 2;
const MODEL_TIMEOUT_MS = 25_000;
// Low with thinking on is a few seconds a turn. Thinking is what makes the model save what she said instead of only
// saying so: with it off, the same model wrote down 12 of 50 facts from a real chat; with it on, 46.
const effort = () => (['low', 'medium', 'high'] as const).find((e) => e === process.env.SAATHI_EFFORT?.trim()) ?? 'low';

// ------------------------------------------------------------ request validation
const money = z.number().finite();
const itemSchema = z.object({
  id: z.string(),
  name: z.string(),
  unit: z.string(),
  price: money,
  unitCost: money.optional(),
  sheet: z
    .object({
      units: money,
      hours: money,
      marginPct: money,
      lines: z.array(z.object({ label: z.string(), amount: money, packing: z.boolean().optional() })),
    })
    .optional(),
});
const fieldSchema = z.object({ label: z.string().max(60), value: z.string().max(240) });
const orderSchema = z.object({
  id: z.number().int(),
  customer: z.string(),
  item: z.string(),
  qty: money,
  due: z.string(),
  time: z.string().optional(),
  hours: money.optional(),
  total: money,
  paid: money,
  status: z.enum(['open', 'delivered', 'cancelled']),
  note: z.string().optional(),
  fulfilled: money.optional(), refundDue: money.optional(), advanceKept: z.boolean().optional(),
  ready: z.string().optional(), estimate: z.boolean().optional(), created: z.string().optional(),
  opening: z.boolean().optional(), planId: z.number().int().optional(), period: z.string().optional(),
  customerFields: z.array(fieldSchema).optional(),
});
const entrySchema = z.object({
  id: z.string(),
  date: z.string(),
  kind: z.enum(['in', 'out']),
  amount: money,
  note: z.string(),
  method: z.enum(['cash', 'upi']).optional(),
  refund: z.boolean().optional(),
  orderId: z.number().int().optional(),
});
const iso = z.string().refine(isIsoDay);
const stateSchema = z.object({
  festivals: z.array(z.object({ name: z.string(), day: iso })).optional(),
  plans: z.array(z.object({
    id: z.number().int(), customer: z.string(), item: z.string(), start: iso, end: iso.optional(),
    fee: z.number().positive(), time: z.string().optional(), hours: z.number().positive().optional(),
    days: z.array(z.number().int().min(0).max(6)), pauses: z.array(z.object({ from: iso, until: iso })),
  })).optional(),
  customers: z.array(z.object({ name: z.string().max(100), updated: z.string().refine(isIsoDay), fields: z.array(fieldSchema) })).optional(),
  profile: z
    .object({
      name: z.string(),
      town: z.string(),
      work: z.string(),
      kind: z.enum(['goods', 'service']),
      upi: z.string().optional(),
      hourlyRate: money.optional(),
      schedule: z.enum(['deadline','slot']).optional(), repeat: z.boolean().optional(),
      started: iso.optional(), billDay: z.number().int().min(0).max(6).optional(), assistant: z.string().max(60).optional(),
      voice: z.enum(['female','male']).optional(), tone: z.enum(['respectful','casual']).optional(),
    })
    .nullable(),
  items: z.array(itemSchema),
  orders: z.array(orderSchema),
  ledger: z.array(entrySchema),
  nextOrderId: z.number().int().positive(),
});

// A picture she attached: base64 without the data: prefix, capped at about 2.5 MB of text.
export const photoSchema = z.object({
  mime: z.enum(['image/jpeg', 'image/png', 'image/webp']),
  data: z
    .string()
    .min(16)
    .max(2_500_000)
    .regex(/^[A-Za-z0-9+/]+=*$/),
});

export const turnRequestSchema = z.object({
  text: z.string().trim().min(1).max(2000),
  activity: z.array(z.object({
    id: z.number().int(), day: z.string().refine(isIsoDay), time: z.string().max(5), reverses: z.number().int().optional(), automatic:z.boolean().optional(),
    removed: z.array(entrySchema), recorded: z.array(entrySchema),
    jobs: z.array(z.object({ id: z.number(), customer: z.string(), item: z.string(), paid: money, due: money, status:z.string().optional(),refundDue:money.optional(),fulfilled:money.optional(),ready:iso.optional(),removed: z.boolean() })),
  })).max(8).optional(),
  via: z.enum(['voice', 'chip', 'typed']).catch('typed'),
  history: z
    .array(z.object({ role: z.enum(['user', 'assistant']), text: z.string() }))
    .catch([])
    .transform((h) => h.slice(-24)),
  state: stateSchema,
  undoState: stateSchema.nullish().transform((s) => s ?? undefined),
  photo: photoSchema.nullish().transform(p => p ?? undefined),
  lang: z.enum(LANGS as [string, ...string[]]).catch(DEFAULT_LANG) as unknown as z.ZodType<TurnRequest['lang']>,
  today: z.string().refine(isIsoDay),
  now: z
    .string()
    .regex(/^\d{1,2}:\d{2}$/)
    .catch('12:00'),
});

export function parseTurnRequest(raw: unknown): TurnRequest | null {
  const r = turnRequestSchema.safeParse(raw);
  return r.success ? (r.data as TurnRequest) : null;
}

export function hasKey(): boolean {
  return !!process.env.ANTHROPIC_API_KEY?.trim();
}

// -------------------------------------------------------------------- the guard
/** Every number written with digits, in any Indian script, thousands commas removed. */
export function numbersIn(text: string): number[] {
  const t = asciiDigits(text).replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1');
  return (t.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
}

/** Numbers in `say` that appear nowhere in the facts: tool results, the state block, her words. */
export function unknownNumbers(say: string, facts: string[]): number[] {
  const known = new Set<number>();
  for (const f of facts) {
    for (const n of numbersIn(f)) known.add(n);
    for (const n of spokenNumbers(f)) known.add(n);
  }
  return [...new Set(numbersIn(say))].filter((n) => !known.has(n));
}

// A number is "money" when a rupee sign or word sits next to it. Those are never let through unchecked.
const MONEY_BEFORE = /(?:₹|\brs\.?|\binr|रु\.?)\s*$/i;
const MONEY_AFTER = /^\s*(?:\/-|रुपय|रुपए|रुपये|रुपया|रु(?![ऀ-ॿ])|rupee|rupay|rupaiy|rs\b|રૂપિયા|ਰੁਪ|ரூபா|రూపా)/i;

/** The numbers in `say` written as money: "₹250", "250 रुपये", "Rs 250". */
export function moneyNumbers(say: string): number[] {
  const t = asciiDigits(say).replace(/(\d),(?=\d{2,3}(\D|$))/g, '$1');
  const out: number[] = [];
  for (const m of t.matchAll(/\d+(?:\.\d+)?/g)) {
    const at = m.index ?? 0;
    if (MONEY_BEFORE.test(t.slice(Math.max(0, at - 5), at)) || MONEY_AFTER.test(t.slice(at + m[0].length, at + m[0].length + 14))) out.push(Number(m[0]));
  }
  return out;
}

/**
 * Plain restatements she can check with her own eyes: how many orders, items and customers
 * there are, and the clock. They are true by construction, so the guard treats them as facts.
 */
export function plainFacts(state: State, ctx: Pick<Ctx, 'today' | 'now'>): string {
  const open = state.orders.filter((o) => o.status === 'open');
  const owing = new Set(state.orders.filter((o) => balanceOf(o) > 0).map((o) => o.customer));
  const counts = [
    state.orders.length,
    open.length,
    open.filter((o) => o.due === ctx.today).length,
    open.filter((o) => o.due > ctx.today).length,
    owing.size,
    new Set(state.orders.map((o) => o.customer)).size,
    state.items.length,
  ];
  return `counts ${counts.join(' ')} clock ${ctx.now.replace(':', ' ')} ${Number(ctx.now.split(':')[0]) % 12 || 12}`;
}

/**
 * The last line of defence, after the model has had one chance to say it again: sentences
 * carrying a number absent from the facts are dropped, and if nothing is left the card's
 * fallback line is used. `keepRest` false replaces the whole reply at once.
 */
export function guardSay(
  say: string,
  facts: string[],
  fallback: () => string,
  keepRest = false,
): { say: string; replaced: boolean; missing: number[] } {
  const missing = unknownNumbers(say, facts);
  if (!missing.length) return { say, replaced: false, missing };
  if (keepRest) {
    const kept = say
      .split(/(?<=[।.!?])\s+/u)
      .filter((s) => unknownNumbers(s, facts).length === 0)
      .join(' ')
      .trim();
    if (kept) return { say: kept, replaced: true, missing };
  }
  return { say: fallback(), replaced: true, missing };
}

// ------------------------------------------------------------ the reply language
export type Script = 'deva' | 'gujr' | 'guru' | 'taml' | 'telu' | 'latin';
const SCRIPTS: [Script, RegExp][] = [
  ['deva', /[ऀ-ॿ]/g],
  ['gujr', /[઀-૿]/g],
  ['guru', /[਀-੿]/g],
  ['taml', /[஀-௿]/g],
  ['telu', /[ఀ-౿]/g],
  ['latin', /[a-z]/gi],
];
// Her two Hindi choices. Hinglish is the default; Hindi means shuddh Hindi, and the pill decides, not the script of her words.
export const HINGLISH =
  'Hinglish: everyday spoken Hindi typed in Latin letters, with the English words people really use at home (order, advance, booking, payment, rate card), like "Ek jar ki laagat ₹30 hai, daam ₹40 rakhiye." Latin letters only. Never Devanagari, and never plain English, even when her words came in Devanagari or in English.';
export const SHUDDH_HINDI =
  'Shuddh Hindi in Devanagari script only. No English words and no Latin letters except saved names and ₹ amounts, even when her words came in Latin letters or in English: say आदेश or काम not ऑर्डर, अग्रिम not एडवांस, शेष or बकाया not बैलेंस, भुगतान not पेमेंट, ग्राहक not कस्टमर, मूल्य सूची not रेट कार्ड, लाभ not प्रॉफ़िट, विज्ञापन not पोस्टर, समय तय not बुकिंग, धन्यवाद not थैंक्यू. Keep it warm and spoken, never office language. This overrides any Hindi example words given earlier.';
const LANG_NAME: Record<TurnRequest['lang'], string> = {
  hl: HINGLISH,
  hi: SHUDDH_HINDI,
  en: 'English',
  mr: 'Marathi, in Devanagari script',
  gu: 'Gujarati, in Gujarati script',
  pa: 'Punjabi, in Gurmukhi script',
  ta: 'Tamil, in Tamil script',
  te: 'Telugu, in Telugu script',
};
const LANG_SCRIPT: Record<TurnRequest['lang'], Script> = { hl: 'latin', hi: 'deva', en: 'latin', mr: 'deva', gu: 'gujr', pa: 'guru', ta: 'taml', te: 'telu' };
const ROMAN_NAME: Partial<Record<TurnRequest['lang'], string>> = { mr: 'Marathi', gu: 'Gujarati', pa: 'Punjabi' };

function scriptCounts(text: string): { best: Script | null; counts: Record<Script, number>; total: number } {
  const counts = { deva: 0, gujr: 0, guru: 0, taml: 0, telu: 0, latin: 0 };
  let best: Script | null = null;
  let total = 0;
  for (const [s, re] of SCRIPTS) {
    counts[s] = (text.match(re) ?? []).length;
    total += counts[s];
    if (counts[s] > (best ? counts[best] : 0)) best = s;
  }
  return { best, counts, total };
}

/** True when under half the letters of `text` are in the script the reply should use. */
export function wrongScript(text: string, script: Script): boolean {
  const { counts, total } = scriptCounts(text);
  return total >= 4 && counts[script] < total / 2;
}

/**
 * The language and script to reply in. Hinglish and Hindi are fixed by her choice: speech-to-text may
 * hand back either script for the same words. For the other languages her latest words decide and
 * the pill only breaks ties.
 */
export function replyLanguage(text: string, lang: TurnRequest['lang']): { label: string; script: Script } {
  const { best } = scriptCounts(text);
  const otherScript = best === 'gujr' || best === 'guru' || best === 'taml' || best === 'telu';
  if ((lang === 'hl' || lang === 'hi') && !otherScript) return { label: LANG_NAME[lang], script: LANG_SCRIPT[lang] };
  return wordsLanguage(text, lang);
}

/** The language her words themselves are in; `lang` only breaks ties. Hinglish ties go to Hindi in Latin letters. */
export function wordsLanguage(text: string, lang: TurnRequest['lang']): { label: string; script: Script } {
  const { best } = scriptCounts(text);
  switch (best) {
    case 'gujr':
      return { label: LANG_NAME.gu, script: 'gujr' };
    case 'guru':
      return { label: LANG_NAME.pa, script: 'guru' };
    case 'taml':
      return { label: LANG_NAME.ta, script: 'taml' };
    case 'telu':
      return { label: LANG_NAME.te, script: 'telu' };
    case 'deva':
      return { label: lang === 'mr' ? LANG_NAME.mr : 'Hindi in Devanagari script (Marathi in Devanagari if her words are Marathi)', script: 'deva' };
    case 'latin': {
      const words = text.toLowerCase().match(/[a-z']+/g) ?? [];
      const indic = words.filter((w) => ROMAN_INDIC.has(w)).length;
      const eng = words.filter((w) => ENGLISH.has(w)).length;
      if (eng > indic && (eng >= 2 || lang === 'en')) return { label: 'English', script: 'latin' };
      if (indic === 0 && eng === 0 && lang === 'en') return { label: 'English', script: 'latin' };
      const named = ROMAN_NAME[lang];
      if (indic > eng || named) {
        const which = named
          ? `${named} typed in Latin letters (Hindi, Gujarati, Marathi or Punjabi in Latin letters if her words are that instead)`
          : 'Hinglish, that is Hindi typed in Latin letters, like "Ek jar ki laagat ₹30 hai, daam ₹40 rakhiye." (Marathi, Gujarati or Punjabi in Latin letters if her words are that instead)';
        return { label: `${which}. Latin letters only. Never English, never Devanagari.`, script: 'latin' };
      }
      return {
        label:
          'Latin letters only. If her words are English, English. If they are Hindi, Marathi, Gujarati or Punjabi typed in Latin letters, that same language in Latin letters, never English.',
        script: 'latin',
      };
    }
    default:
      return { label: LANG_NAME[lang], script: LANG_SCRIPT[lang] };
  }
}

export function replyIn(text: string, lang: TurnRequest['lang']): string {
  return replyLanguage(text, lang).label;
}

// --------------------------------------------------------------- the state block
export function stateBlock(state: State, ctx: Ctx): string {
  const month = monthTotals(state, ctx.today);
  const orders = state.orders
    .slice().sort((a,b) => Number(!!(a.refundDue || balanceOf(a) || a.status==='open')) - Number(!!(b.refundDue || balanceOf(b) || b.status==='open')))
    .slice(-30)
    .map((o) => ({
      id: o.id,
      customer: o.customer,
      item: o.item,
      qty: o.qty,
      due: o.due,
      due_label: formatDay(o.due, ctx.lang, ctx.today),
      note: o.note, advance_kept:o.advanceKept, opening:o.opening, plan_id:o.planId, fulfilled: o.fulfilled, refund_due: o.refundDue, estimate: o.estimate, period: o.period, ready: o.ready,
      ...(o.time ? { time: o.time, time_label: formatTime(o.time, ctx.lang), hours: o.hours ?? 1 } : {}),
      total: o.total,
      paid: o.paid,
      balance: balanceOf(o),
      ...(o.status !== 'open' ? { status: o.status } : {}),
    }));
  const block = {
    today: `${ctx.today} (${weekdayKey(ctx.today)})`,
    time: ctx.now,
    profile: state.profile,
    items: state.items.map((i) => {
      const p = isCosted(i) && i.sheet ? profitAt(i.unitCost ?? 0, i.price, i.sheet.units, i.sheet.hours) : null;
      return {
        name: i.name,
        unit: i.unit,
        price: i.price,
        ...(i.unitCost !== undefined ? { cost: i.unitCost } : {}),
        ...(p && i.sheet ? { saved_per_unit: p.profitPerUnit, earns_per_hour: p.perHour, batch_units: i.sheet.units, batch_hours: i.sheet.hours, materials:i.sheet.lines } : {}),
        ...(i.sheet && !i.sheet.lines.length ? { hours: i.sheet.hours } : {}),
      };
    }),
    orders,
    last_payments_oldest_first: state.ledger.filter((e) => e.kind === 'in').slice(-8).map((e) => ({ customer: state.orders.find((o) => o.id === e.orderId)?.customer ?? e.note, amount: e.amount, method: e.method, date: e.date })),
    plans: state.plans, festivals: state.festivals,
    // Which details are kept, so the model does not save them again, but never the values: those are private, and read with customer_details when she asks.
    customers_with_saved_details: state.customers?.slice(-60).map(c => ({ name: c.name, saved: c.fields.map(f => f.label) })),
    recent_changes_oldest_first: ctx.activity?.slice(-8),
    month: { came_in: month.in, spent: month.out, still_owed_to_her: month.pending },
    insights: insights(state, ctx.today),
    can_undo: !!ctx.undoState,
  };
  return JSON.stringify(block);
}

// ------------------------------------------------------------------- the model
let client: Anthropic | null = null;
function getClient(): Anthropic {
  client ??= new Anthropic({ maxRetries: 0, timeout: MODEL_TIMEOUT_MS });
  return client;
}

const TOOL_DEFS = toolDefinitions();

// With thinking off, the model now and then writes its planning into the reply. She must never hear that.
const NOTES =
  /\b(she(?:'s| is) (?:asking|saying|telling)|the user|her (?:state block|latest message)|i (?:should|need to|must|can mention|will (?:reply|answer|call))|no tools? (?:is |are )?needed|reply in (?:hinglish|hindi|english|marathi|gujarati|punjabi|tamil|telugu)|my (?:earlier |own )?(?:notes|reasoning|instructions)|i (?:won'?t|will not|am not going to|'m not going to) (?:repeat|reproduce|share|be sharing)|sorry about that|i'?ll keep to|said_before|reply_in|<\/?reminder|under \d+ words|two short sentences|tool call|state block|price_batch|price_service|set_price|add_order|record_payment|update_order|make_poster|draft_message|find_tutorial|save_profile|target_profit)\b/i;

/** Words that tell her something has just been written down. */
const CLAIM = /(?:^(?:saved|recorded|booked|updated|logged)\b|\bi(?:'ve| have)? (?:saved|recorded|added|logged|booked|updated)\b|\bsaved it\b|booking confirmed|\b(?:likh|note|save|add|darj|book|record|update)\s+(?:kar\s+)?(?:liya|li|liye|diya|di|diye|ho gaya|ho gayi|ho gaye|kar liya)\b|(?:लिख|नोट|सेव|ऐड|दर्ज|बुक)\s+(?:कर\s+)?(?:लिया|ली|लिए|दिया|दी|दिए|हो गया|हो गई)|नोंद केली|નોંધી લીધું|ਲਿਖ ਲਿਆ|சேமித்தேன்|నమోదు చేశాను)/iu;

/** True when `n` is one sum, difference, product or share of two figures in `workings`. Code checks the arithmetic; the model need not avoid it. */
export function oneSumAway(n: number, workings: string[]): boolean {
  const known = [...new Set(workings.flatMap((w) => [...numbersIn(w), ...spokenNumbers(w)]))].filter((x) => x > 0).slice(0, 40);
  const same = (x: number) => Math.abs(x - n) < 0.51;
  return known.some((a, i) => known.some((b, j) => i !== j && (same(a + b) || same(a - b) || (a !== 1 && b !== 1 && (same(a * b) || same(a / b))))));
}

/** True when the reply reads like notes to self rather than words for her. */
export function looksLikeNotes(say: string): boolean {
  return NOTES.test(say);
}

/** Typography only: a spoken reply is one paragraph with no markdown and no exclamation marks. */
export function tidy(say: string, script: Script): string {
  return say
    .replace(/\s*\n+\s*/g, ' ')
    .replace(/\*\*|__|`/g, '')
    .replace(/\s*!+/g, script === 'deva' || script === 'guru' ? '।' : '.')
    .replace(/([।.?])[।.]+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export type ToolCall = { name: string; input: unknown; result: Record<string, unknown> };
export type TurnTrace = {
  brain: 'claude' | 'demo';
  fellBack: boolean;
  guardReplaced: boolean;
  calls: ToolCall[];
  say: string;
  chips: Chip[];
  state: State;
  wrote: boolean;
  modelCalls: number;
  /** How the reply was shaped after the model wrote it: for the eval's rigidity count. */
  guardRewrites: number;
  languageRetries: number;
  serverShow: boolean;
  error?: string;
};

type Emit = (e: TurnEvent) => void;

function demoTurn(req: TurnRequest, emit: Emit, fellBack: boolean, error?: string): TurnTrace {
  if (fellBack) {
    // The model was only out of reach for a moment: the rules may show her something, but guessing at a booking or a name
    // ("36 suits, ₹28,800") is worse than asking her to say it once more.
    let p: ReturnType<typeof plan> | null = null;
    try { p = plan(req); } catch { /* said below */ }
    if (p?.kind !== 'tool' || !READ_ONLY.has(p.tool)) {
      const say = line('busy', req.lang);
      emit({ type: 'say', text: say });
      emit({ type: 'chips', chips: [] });
      emit({ type: 'state', state: req.state, wrote: false });
      return { brain: 'demo', fellBack, guardReplaced: false, calls: [], say, chips: [], state: req.state, wrote: false, modelCalls: 0, guardRewrites: 0, languageRetries: 0, serverShow: false, error };
    }
  }
  const t = brainTurn(req, emit);
  const calls: ToolCall[] = t.plan.kind === 'tool' ? [{ name: t.plan.tool, input: t.plan.input, result: {} }] : [];
  return { brain: 'demo', fellBack, guardReplaced: false, calls, say: t.say, chips: [], state: t.state, wrote: t.wrote, modelCalls: 0, guardRewrites: 0, languageRetries: 0, serverShow: false, error };
}

const READ_ONLY = new Set(['ask', 'show', 'calculate', 'find_tutorial']);

const CASH = /^(कैश|कॅश|नकद|नगद|cash|nakad|nagad)$/i;
const UPI = /^(पेटीएम|पेटिएम|यूपीआई|गूगल\s?पे|फ़ोनपे|फोनपे|ऑनलाइन|paytm|upi|gpay|phonepe|online)$/i;

/** Amounts with the way each was paid: "500 कैश और 1500 पेटीएम" is two. */
export function splitPayments(text: string): { amount: number; method: 'cash' | 'upi' }[] {
  const said = numbersAndWords(text);
  const out: { amount: number; method: 'cash' | 'upi' }[] = [];
  said.forEach((amount, i) => {
    if (typeof amount !== 'number') return;
    // The nearest way of paying within three words, after the amount first: "500 कैश", "पेटीएम से 1500".
    for (let d = 1; d <= 3; d++) {
      const near = [said[i + d], said[i - d]].find((w): w is string => typeof w === 'string' && (CASH.test(w) || UPI.test(w)));
      if (near) { out.push({ amount, method: CASH.test(near) ? 'cash' : 'upi' }); return; }
    }
  });
  return out;
}

/** "800 सिलाई, 300 एडवांस" is an ₹800 job. A total that is really the price plus the advance is put back to the price she said. */
function totalAsSaid(input: unknown, text: string): unknown {
  const o = input as { total?: unknown; advance?: unknown } | null;
  if (!o || typeof o.total !== 'number' || typeof o.advance !== 'number' || o.advance <= 0) return input;
  const said = spokenNumbers(text);
  const price = o.total - o.advance;
  return !said.includes(o.total) && said.includes(price) && said.includes(o.advance) ? { ...o, total: price } : input;
}

/** The card a short "show me" asks for: today's work, or one customer's saved details. */
function askedToSee(req: TurnRequest): { tool: ToolName; input: unknown; kind: Card['kind'] } | null {
  if (asksDueToday(req.text)) return { tool: 'show', input: { view: 'today' }, kind: 'today' };
  if (req.text.trim().split(/\s+/).length > 7) return null;
  let p: ReturnType<typeof plan>;
  try { p = plan(req); } catch { return null; }
  return p.kind === 'tool' && p.tool === 'customer_details' && !(p.input as { fields?: unknown }).fields ? { tool: 'customer_details', input: p.input, kind: 'details' } : null;
}

/** Today's jobs said one by one, then the next one coming, so she can listen without looking. */
function dueAloud(card: Extract<Card, { kind: 'today' }>, req: TurnRequest): string {
  const say = SAY[req.lang];
  const one = (o: Order) => {
    const days = diffDays(o.due, req.today);
    const when = days >= 2 && days <= 6 ? fill(say.inDays, { n: days }) : formatDay(o.due, req.lang, req.today);
    return fill(say.give, { who: o.customer, item: o.item, when: req.lang === 'en' || req.lang === 'hl' ? when.toLowerCase() : when }) + say.stop.trim();
  };
  const next = card.upcoming.slice(0, card.due.length ? 1 : 2);
  const none = card.due.length ? [] : [line('today_free', req.lang)];
  return [...none, ...card.due.slice(0, 5).map(one), ...next.map(one)].join(' ');
}

/** Two payments from one customer in one sentence show as one card with their sum. */
function joinPayments(cards: Card[]): Card | undefined {
  const last = cards.at(-1);
  if (last?.kind !== 'payment') return last;
  const same = cards.filter((c): c is Extract<Card, { kind: 'payment' }> => c.kind === 'payment' && c.customer === last.customer);
  return same.length > 1 ? { ...last, amount: same.reduce((n, c) => n + c.amount, 0) } : last;
}

/** Her short answer completes the change held by the last reply. Null when it does not, and the model takes the turn. */
function resumeHeld(req: TurnRequest, emit: Emit): TurnTrace | null {
  const held = lastHeld(req);
  const filled = held && fillHeld(held, req.text);
  if (!held || !filled) return null;
  const ctx: Ctx = { today: req.today, now: req.now, lang: req.lang, undoState: req.undoState, activity: req.activity };
  let state = req.state;
  let card: Card | undefined;
  let tool: ToolName | undefined;
  const calls: ToolCall[] = [];
  for (const c of filled) {
    if (!isToolName(c.name)) return null;
    const out = runTool(c.name, state, c.input, ctx);
    if (out.result.error !== undefined || out.ask) return null;
    state = out.state;
    calls.push({ name: c.name, input: c.input, result: out.result });
    // The order slip is what she waits for; saved measurements are already on it.
    if (out.card && !(card?.kind === 'order' && out.card.kind === 'details')) { card = out.card; tool = c.name; }
  }
  if (state === req.state || missingNaap(req.state, state, req.lang)) return null;
  const say = card ? fallbackLine(card, req.lang, { today: req.today, seed: req.text }) : line('unsure', req.lang, {}, req.text);
  if (card && tool) emit({ type: 'card', card, tool });
  emit({ type: 'say', text: say });
  emit({ type: 'chips', chips: [] });
  emit({ type: 'state', state, wrote: true });
  return { brain: hasKey() ? 'claude' : 'demo', fellBack: false, guardReplaced: false, calls, say, chips: [], state, wrote: true, modelCalls: 0, guardRewrites: 0, languageRetries: 0, serverShow: false };
}

/**
 * The turn with no model to take it: no key, or the call failed. Every fixed rule lives here and only here, so when the
 * model is there it reads her words itself and nothing answers over it.
 */
function withoutModel(req: TurnRequest, emit: Emit, error?: string): TurnTrace {
  const fellBack = error !== undefined;
  const b = BUSINESS[req.lang];
  if (req.photo || [b.kept, b.returned].some(k => req.text.replace(/ #\d+$/, '') === k)) return demoTurn(req, emit, fellBack, error);
  const resumed = resumeHeld(req, emit);
  if (resumed) return { ...resumed, fellBack, error };
  const ctx: Ctx = { today: req.today, now: req.now, lang: req.lang, undoState: req.undoState, activity: req.activity };
  const answer = (tool: ToolName, inputs: unknown[], words?: (card: Card) => string): TurnTrace | null => {
    let state = req.state;
    const made: Card[] = [];
    const calls: ToolCall[] = [];
    let chips: Chip[] = [];
    for (const input of inputs) {
      const out = runTool(tool, state, input, ctx);
      if (out.result.error !== undefined || out.ask || !out.card) return null;
      state = out.state;
      made.push(out.card);
      calls.push({ name: tool, input, result: out.result });
      chips = out.chips ?? [];
    }
    const card = joinPayments(made)!;
    const say = words?.(card) ?? fallbackLine(card, req.lang, { today: req.today, seed: req.text });
    if (!say) return null;
    const wrote = state !== req.state;
    emit({ type: 'card', card, tool });
    emit({ type: 'say', text: say });
    emit({ type: 'chips', chips });
    emit({ type: 'state', state, wrote });
    return { brain: 'demo', fellBack, guardReplaced: false, calls, say, chips, state, wrote, modelCalls: 0, guardRewrites: 0, languageRetries: 0, serverShow: !wrote, error };
  };
  let done: TurnTrace | null = null;
  if (asksDueToday(req.text)) done = answer('show', [{ view: 'today' }], card => card.kind === 'today' && card.due.length + card.upcoming.length ? dueAloud(card, req) : '');
  // "नहीं, तेल 180 का था": only that amount changes in the list she just gave.
  const corrected = done ? null : correctedCost(req);
  if (corrected) done = answer('price_batch', [corrected]);
  const parts = done ? [] : splitPayments(req.text);
  if (parts.length >= 2) {
    const p = plan(req);
    if (p.kind === 'tool' && p.tool === 'record_payment') done = answer('record_payment', parts.map(x => ({ ...p.input as object, ...x })));
  }
  return done ?? demoTurn(req, emit, fellBack, error);
}

/** Runs one validated turn. Never throws: a model failure falls back to the rule parser. */
export async function runTurn(given: TurnRequest, emit: Emit, opts: { model?: string; forceDemo?: boolean } = {}): Promise<TurnTrace> {
  // Hindi typed or heard in Latin letters on an English screen is answered, readbacks and fixed lines included, in Hinglish.
  const req: TurnRequest = given.lang === 'en' && looksHinglish(given.text) ? { ...given, lang: 'hl' } : given;
  if (opts.forceDemo || !hasKey()) return withoutModel(req, emit);
  // Asha asked one thing and her whole answer is that one thing ("रविवार सुबह 11 बजे", "7"): there is nothing left to
  // understand, so it goes straight in. Anything more than the bare answer is for the model.
  const resumed = !req.photo && resumeHeld(req, emit);
  if (resumed) return resumed;
  const ctx: Ctx = { today: req.today, now: req.now, lang: req.lang, undoState: req.undoState, activity: req.activity };
  const model = opts.model || process.env.SAATHI_MODEL?.trim() || DEFAULT_MODEL;
  const block = stateBlock(req.state, ctx);
  // Only the reply just before her message keeps its held note; older ones were answered or dropped.
  const history = priorHistory(req).map((m, k, all) => k < all.length - 1 && m.role === 'assistant' ? { ...m, text: m.text.replace(/\n?<held>[\s\S]*?<\/held>/g, '') } : m);
  while (history.length && history[0].role !== 'user') history.shift();

  const detected = replyLanguage(req.text, req.lang);
  // Under Hindi nothing is shown or said in romanized Hindi: Latin-letter Hindi (often a speech-to-text
  // transcript) is answered in Devanagari. Only a message that is itself English stays English.
  const want = req.lang==='hi' && detected.script==='latin' && detected.label!=='English'
    ? { label:'Spoken Hindi in Devanagari script. No romanized Hindi, even though her words came in Latin letters; write names in Devanagari too.',script:'deva' as const } : detected;
  // "Tell me in English": asked for outright, it wins over the screen's language for this answer.
  if (/\bin english\b|english (?:me|mein|main)\b|अंग्रेज़?ी में|इंग्लिश में/iu.test(req.text)) Object.assign(want, { label: 'English', script: 'latin' });
  const replyTag = `<reply_in>${want.label}</reply_in>`;
  const hinglish = want.label.startsWith('Hinglish');
  // Her last few replies from Saathi, so this one does not open or run the same way.
  const recent = [...new Set(history.filter((m) => m.role === 'assistant' && m.text.trim().split(/\s+/).length >= 3).map((m) => m.text.replace(/<held>[\s\S]*?<\/held>/g, '').trim()))].slice(-3);
  const saidBefore = recent.length ? `<said_before>\n${recent.map((t) => `- ${t}`).join('\n')}\n</said_before>` : '<said_before>nothing yet</said_before>';
  // Said last, where the reply is about to be written: the few habits that make her sound like a person.
  const reminder = `<reminder>If her latest message gives something to keep, save it with the right tools before you speak, along with anything she said earlier in this chat that never reached <state>. A greeting, a question or a chat needs nothing saved. Never ask for anything already in <state> or in this chat. If one detail is missing, save the rest and ask only for that. Spoken aloud: one or two short sentences, a little more when she asks for advice or an explanation. Full spoken sentences, never a comma list of fields. No preamble or dot-separated lists. For a greeting, thanks, small talk, a joke or a feeling: no rupee figures, and at most one passing mention of her work, often none.</reminder>`;
  // Her save is read back before your words reach her, so an answer to anything else she asked must be marked to come first.
  const asks = /[?？]|\b(?:kya|kaun|kaise|kitn[aei]|kab|kahan|kyun|what|how|who|when|why|can you|could you|kay|shu|su)\b|क्या|कौन|कैसे|कितन|कब|कहाँ|क्यों|काय|कसं|શું|કેટલ|કેવી|ਕੀ|ਕਿੰਨ|என்ன|எவ்வளவு|எப்படி|ఏమి|ఏం|ఎంత|ఎలా/iu.test(req.text)
    ? '\n<aside>If you save something this turn and she also asked you a separate question, write the answer to that question first, then " || ", then the sentence about the save. Otherwise never write ||.</aside>' : '';
  // Number words are worked out in code: "pachpan sau" is 5500.
  // "Uska", "unka": the customers spoken of in this chat, the latest first, so a pronoun lands on the right one.
  const names = [...new Set([...(req.state.customers ?? []).map((c) => c.name), ...req.state.orders.map((o) => o.customer)])];
  const spoken: string[] = [];
  for (const m of [...history].reverse()) {
    const said = ` ${skeleton(m.text)} `;
    const here = names.map((n) => ({ n, at: said.lastIndexOf(` ${skeleton(n)} `) })).filter((x) => x.at >= 0 && skeleton(x.n).length >= 2).sort((a, b) => b.at - a.at);
    for (const { n } of here) if (!spoken.includes(n)) spoken.push(n);
    if (spoken.length >= 3) break;
  }
  const people = spoken.length ? `\n<last_spoken_of>${spoken.slice(0, 3).join(', ')} (latest first; "uska", "unka", "wo" mean the first unless her words say otherwise)</last_spoken_of>` : '';
  const heard = spokenNumbers(req.text).filter((n) => n >= 20 && !numbersIn(req.text).includes(n));
  const numbers = heard.length ? `\n<numbers_heard>${heard.join(', ')}</numbers_heard>` : '';
  const closing = `${saidBefore}${people}${numbers}${asks}\n${reminder}\n${replyTag}`;
  const userText = req.photo && req.text === STRINGS[req.lang].photo
    ? 'Read this page. Extract legible details in the original units. For clear named measurements, a written order or a rate sheet propose the appropriate tool in one turn. Call that tool now: the app reads every change back to her and saves only on her yes, so never ask permission to save. Otherwise summarize what you see and ask one short question. Do not post screenshot payments.'
    : req.text;
  const messages: Anthropic.MessageParam[] = [
    ...history.map((m) => ({ role: m.role, content: m.text })),
    {
      role: 'user',
      content: req.photo
        ? [
            { type: 'text', text: `<state>${block}</state>\n\nShe attached this photo, then spoke:` },
            { type: 'image', source: { type: 'base64', media_type: req.photo.mime, data: req.photo.data } },
            { type: 'text', text: `${userText}\n\n${closing}` },
          ]
        : `<state>${block}</state>\n\n${req.text}\n\n${closing}`,
    },
  ];
  let languageRetries = 0;
  const deadline = Date.now() + MODEL_TIMEOUT_MS;
  let attempts = 0;
  const callModel = async () => {
    const started = Date.now();
    if (started >= deadline || attempts >= MAX_MODEL_CALLS) throw new Error('turn budget exhausted');
    attempts++;
    // A busy or dropped moment is tried again by the SDK, as long as the turn's own time lasts.
    const response = await getClient().messages.create(
      {
        model,
        max_tokens: 4000,
        thinking: { type: 'adaptive' },
        output_config: { effort: effort() },
        system: [{ type: 'text', text: SYSTEM_PROMPT, cache_control: { type: 'ephemeral' } }],
        tools: TOOL_DEFS,
        messages,
      },
      { timeout: deadline - started, maxRetries: 3, signal: AbortSignal.timeout(deadline - started) },
    );
    const u = response.usage;
    console.info('[saathi] usage', JSON.stringify({ model, attempt: attempts, ms: Date.now() - started,
      input: u.input_tokens, output: u.output_tokens, cacheWrite: u.cache_creation_input_tokens ?? 0,
      cacheRead: u.cache_read_input_tokens ?? 0 }));
    return response;
  };

  let state = req.state;
  const calls: ToolCall[] = [];
  const applied = new Map<string,Record<string,unknown>>();
  const facts: string[] = [stateBlock(req.state, { ...ctx, activity: undefined }), plainFacts(req.state, ctx), req.text, ...history.map((m) => m.text)];
  // Her latest words and what the tools gave back: a figure that is one sum away from these is right, and is hers to hear.
  const workings: string[] = [req.text, ...history.filter((m) => m.role === 'user').slice(-4).map((m) => m.text)];
  const derived = (say: string) => numbersIn(say).filter((n) => oneSumAway(n, workings));
  /** Money she would hear that is in no record, tool result or words of hers, and is not a plain sum of them. */
  const unsupported = (say: string) => unknownNumbers(say, facts).filter((n) => moneyNumbers(say).includes(n) && !oneSumAway(n, workings));
  let lastCard: Card | undefined;
  // Cards go out with the reply, so a change held back at the end of the turn shows nothing unsaved.
  const cards: TurnEvent[] = [];
  let lastChips: Chip[] = [];
  let say = '';
  let asked: { question: string; options: string[] } | undefined;
  let modelCalls = 0;
  let error: string | undefined;
  let guardRewrites = 0;
  let corrections = 0;
  let claimChecked = false;
  /** What is wrong with a finished reply, as a note to the model, or null when it can be said as it is. */
  const problem = (text: string): string | null => {
    if (!text) return calls.length ? 'That is done. Now say your reply to her, in one or two spoken sentences.' : null;
    if (looksLikeNotes(text)) {
      languageRetries++;
      return 'That contained notes to yourself, which she would hear read aloud. Write only the words you say to her about what she asked: no apology, no mention of this correction.';
    }
    // U+FFFD is a letter the model garbled; the sentence is said again rather than spoken broken.
    if (text.includes('\uFFFD') || wrongScript(text, want.script) || (hinglish && looksEnglish(text))) {
      languageRetries++;
      return 'Say exactly that again in this language and script, changing nothing else.';
    }
    // She named a figure and got words back with no tool behind them: an amount may have been heard and not kept,
    // however it was worded. One look settles it.
    const onlyAsks = text.split(/(?<=[।.!?？])\s+/u).every((x) => /[?？]$/u.test(x.trim()));
    const unkept = !calls.length && !onlyAsks && [...numbersIn(req.text), ...spokenNumbers(req.text)].some((n) => n >= 10);
    if (state === req.state && !claimChecked && (CLAIM.test(text) || unkept)) {
      claimChecked = true;
      guardRewrites++;
      return 'No tool saved anything in this turn, and she may think it was. If her message gave you something to keep (money received, a job, a price, a detail), call the tool for it now, then reply. If not, reply without saying it was saved. If you need a detail from her first, or only told her what is already in her book, repeat your reply.';
    }
    const missing = unsupported(text);
    if (missing.length) {
      guardRewrites++;
      return `The figures ${missing.join(', ')} are not in her records, a tool result or her own words. If one is a sum you worked out yourself, call calculate (or price_batch) and then say it. If it is only general knowledge, repeat your reply. Otherwise say it without that figure.`;
    }
    return null;
  };

  try {
    for (; modelCalls < MAX_MODEL_CALLS; ) {
      modelCalls++;
      const res = await callModel();
      const text = res.content
        .filter((b): b is Anthropic.TextBlock => b.type === 'text')
        .map((b) => b.text)
        .join(' ')
        .trim();

      if (res.stop_reason === 'refusal') throw new Error('refusal');
      if (res.stop_reason !== 'tool_use') {
        // end_turn, or a reply cut at max_tokens: either way the text is the reply.
        say = text;
        // What is off about the reply goes back to the model, tools still in hand, so it can put it right itself.
        const fix = res.stop_reason === 'end_turn' && corrections < MAX_CORRECTIONS && modelCalls < MAX_MODEL_CALLS ? problem(text) : null;
        if (fix) {
          corrections++;
          messages.push({ role: 'assistant', content: res.content });
          messages.push({ role: 'user', content: `${fix} ${replyTag}` });
          continue;
        }
        break;
      }
      const uses = res.content.filter((b): b is Anthropic.ToolUseBlock => b.type === 'tool_use');
      if (!uses.length) {
        say = text;
        break;
      }
      messages.push({ role: 'assistant', content: res.content });
      const results: Anthropic.ToolResultBlockParam[] = [];
      for (const use of uses) {
        if (use.name === 'undo' && (uses.length > 1 || calls.length > 0)) {
          results.push({ type: 'tool_result', tool_use_id: use.id, content: 'Use undo alone in a separate turn.', is_error: true });
          continue;
        }
        if (isToolName(use.name)) emit({ type: 'doing', tool: use.name });
        const signature = JSON.stringify([use.name,use.input],(_,v)=>v && typeof v==='object' && !Array.isArray(v)
          ? Object.fromEntries(Object.entries(v).sort(([a],[b])=>a.localeCompare(b))) : v);
        const prior=applied.get(signature);
        if(prior){
          results.push({type:'tool_result',tool_use_id:use.id,content:JSON.stringify({...prior,already_applied_this_turn:true})});
          continue;
        }
        if (use.name === 'add_order') use.input = totalAsSaid(use.input, req.text);
        let out = runTool(use.name, state, use.input, ctx);
        // Money on a slip she photographed as an order is part of the order, and is read back to her. A payment on its own (a screenshot) is not proof.
        if (req.photo && use.name!=='add_order' && (use.name==='record_payment' || out.state.ledger.some(e=>(e.kind==='in'||e.refund) && !state.ledger.includes(e)))) {
          out={state,result:{error:'Image evidence cannot verify money received. Ask her to state the payment separately without the image.'}};
        }
        // Her own product photo goes on her poster cleaned up by the image model; the app shows the photo itself until that is ready, or if it fails.
        if (out.card?.kind==='poster' && req.photo && out.card.variant==='product' && !out.card.photoMode) out.card.photoMode='enhance';
        if (out.card?.kind==='links' && !calls.some(c=>c.name==='find_tutorial')) {
          await searchLinks(out.card,deadline-Date.now());
          out.result = {query:out.card.query, source_links:out.card.results?.map(r=>new URL(r.url).hostname) ?? [], search_links_available:true};
        }
        if (out.ask && !out.result.error && use.name === 'ask') {
          // The question and its options must be in her language too. Saved names stay as saved.
          const saved = new Set([...state.orders.map((o) => o.customer.trim()), ...state.items.flatMap((i) => [i.name, i.unit])]);
          const off = (o: string) => !saved.has(o.trim()) && wrongScript(o, want.script);
          // "Nida ka cake likh liya hai, daam kitna?": nothing but her name is in the book yet, so the first half is not true.
          const kept = state.orders !== req.state.orders || state.ledger !== req.state.ledger || state.items !== req.state.items;
          if (!kept && !claimChecked && CLAIM.test(out.ask.question)) {
            claimChecked = true;
            out = { state, result: { error: 'Your question says something is already written down, but the job is not saved yet. Call ask again with only the question, without saying it was saved.' } };
          } else if (wrongScript(out.ask.question, want.script) || out.ask.options.some(off)) {
            if (languageRetries < 1) {
              // Hand it back once instead of showing it.
              languageRetries++;
              out = { state, result: { error: `The question or an option is in the wrong language. Call ask again with the question and every option written in: ${want.label}` } };
            } else {
              out.ask.options = out.ask.options.filter((o) => !off(o));
            }
          }
        }
        if (use.name === 'undo' && out.state !== state) {
          out.result = { restored: true, current: JSON.parse(stateBlock(out.state, { ...ctx, activity: undefined, undoState: undefined })) };
        }
        if (out.state!==state) applied.set(signature,out.result);
        state = out.state;
        calls.push({ name: use.name, input: use.input, result: out.result });
        const json = JSON.stringify(out.result);
        facts.push(json);
        if (json.length < 1500) workings.push(json);
        if (out.card && isToolName(use.name)) {
          lastCard = out.card;
          lastChips = out.chips ?? [];
          cards.push({ type: 'card', card: out.card, tool: use.name });
        }
        if (out.ask) asked = out.ask;
        results.push({ type: 'tool_result', tool_use_id: use.id, content: json, ...(out.result.error !== undefined ? { is_error: true } : {}) });
      }
      if (calls.some(c => c.name === 'undo' && c.result.restored)) { say = line('undone', req.lang); break; }
      if (asked) break;
      // The reminder rides with the tool results, where the reply is about to be written.
      messages.push({ role: 'user', content: [...results, { type: 'text', text: closing }] });
    }
  } catch (e) {
    error = e instanceof Anthropic.APIError ? `api ${e.status ?? ''} ${e.name}` : e instanceof Error ? e.message : 'unknown';
    console.error('[saathi] model call failed', e instanceof Anthropic.APIError ? e.status : 'unavailable');
    // Nothing has run yet: let the rule parser take the whole turn.
    if (!calls.length) return withoutModel(req, emit, error);
    say = '';
  }

  // She asked to see today's work or someone's measurements and the model told her from the book without opening the
  // card: it goes on screen beside the model's own words, which are never touched.
  if (!asked && !error && state === req.state && !req.photo) {
    const view = askedToSee(req);
    if (view && !cards.some(c => c.type === 'card' && c.card.kind === view.kind)) {
      const out = runTool(view.tool, state, view.input, ctx);
      if (out.card && out.result.error === undefined) { lastCard = out.card; cards.splice(0, cards.length, { type: 'card', card: out.card, tool: view.tool }); }
    }
  }

  const fallback = () =>
    lastCard ? fallbackLine(lastCard, req.lang, { today: req.today, seed: req.text }) : line(error ? 'retry' : 'unsure', req.lang, {}, req.text);

  let guardReplaced = false;
  let chips: Chip[];
  if (asked) {
    say = asked.question || fallback();
    chips = asked.options.map((label) => ({ label }));
  } else {
    if (!say) say = fallback();
    else {
      // She was shown the reply's figures were off and the model kept one: only a sentence with unbacked money in it goes.
      const missing = unsupported(say);
      if (missing.length) {
        const g = guardSay(say, [...facts, missing.filter((n) => !moneyNumbers(say).includes(n)).join(' '), derived(say).join(' ')], fallback, true);
        if (g.replaced) console.warn('[saathi] guard removed unsupported numbers');
        guardReplaced = g.replaced;
        say = g.say;
      }
    }
    chips = lastChips;
    // A reply with no card still gets something to tap: the fix for whatever her numbers flag.
    if (!chips.length && state.profile) {
      chips = insights(state, req.today)
        .map((i) => ('item' in i ? chip('raise_price', req.lang, i.item) : chip('reminder', req.lang, i.customer)))
        .filter((c, k, list) => list.findIndex((x) => x.say === c.say) === k);
      if (!chips.length) chips = [chip('today', req.lang), chip('month_account', req.lang)];
    }
  }
  chips = chips.slice(0, asked ? 4 : 3);

  // Notes that survived the second try are never spoken.
  if (!asked && looksLikeNotes(say)) {
    console.warn('[saathi] replaced planning text');
    guardReplaced = true;
    say = fallback();
  }
  // "500 कैश और 1500 पेटीएम" is two entries in the book and one ₹2,000 on the card and in the reply.
  const paidCards = cards.flatMap(c => c.type === 'card' && c.card.kind === 'payment' ? [c.card] : []);
  if (state !== req.state && paidCards.length > 1 && paidCards.length === cards.length) {
    const sum = joinPayments(paidCards);
    if (sum?.kind === 'payment' && paidCards.every(c => c.customer === sum.customer)) {
      cards.splice(0, cards.length, { type: 'card', card: sum, tool: 'record_payment' });
      say = fallbackLine(sum, req.lang, { today: req.today, seed: req.text });
    }
  }
  // New prices with "रेट कार्ड बना दो", or read from a photo of her list, come back as the rate card picture, ready to forward.
  const repriced = state !== req.state && state.profile?.kind === 'service' && calls.some(c => (c.name === 'set_price' || c.name === 'set_rates') && c.result.error === undefined)
    && calls.every(c => READ_ONLY.has(c.name) || ['set_price', 'set_rates', 'make_poster'].includes(c.name));
  const madeCard = () => cards.some(c => c.type === 'card' && c.card.kind === 'poster' && c.card.variant === 'rate_card');
  if (repriced && !madeCard() && (req.photo || /rate\s*card|रेट\s*कार्ड|rate\s*list|रेट\s*लिस्ट/iu.test(req.text))) {
    const out = runTool('make_poster', state, { rate_card: true }, ctx);
    if (out.card) cards.splice(0, cards.length, { type: 'card', card: out.card, tool: 'make_poster' });
  }
  // A garment order with all but one or two measurements is held, and only those are asked for.
  const gap = state !== req.state && lastHeld(req)?.kind !== 'naap' ? missingNaap(req.state, state, req.lang) : null;
  let held: Held | undefined;
  if (gap) {
    say = line('ask_naap', req.lang, { customer: gap.customer, parts: listOf(gap.missing, req.lang) });
    held = { kind: 'naap', missing: gap.missing, calls: calls.filter(c => !READ_ONLY.has(c.name)).map(c => ({ name: c.name, input: c.input as Record<string, unknown> })) };
    state = req.state;
    chips = [];
    cards.length = 0;
  }
  say = tidy(say, want.script);
  const wrote = state !== req.state;
  if (!wrote || say.split('||').length !== 2) say = say.replace(/\s*\|\|\s*/g, ' ').trim();
  if (!wrote && !asked && CLAIM.test(say)) {
    guardReplaced = true;
    say = fallback();
  }
  // A change refused for a missing or clashing detail is held, not lost: the next turn gets the exact
  // call back, so her answer ("रविवार सुबह 11 बजे", "7") completes it instead of starting over.
  const refused = calls.filter(c => !READ_ONLY.has(c.name) && (c.result as { error?: unknown } | undefined)?.error);
  if (!held && !wrote && refused.length) held = {
    kind: refused.some(c => /clash/i.test(JSON.stringify(c.result))) ? 'clash' : 'other',
    calls: refused.map(c => ({ name: c.name, input: c.input as Record<string, unknown> })),
  };
  // What is about to be read back to her travels too: if she corrects it, the next turn has every detail to call again with.
  if (!held && wrote) held = { kind: 'draft', calls: calls.filter(c => !READ_ONLY.has(c.name) && c.result.error === undefined).map(c => ({ name: c.name, input: c.input as Record<string, unknown> })) };
  if (held) emit({ type: 'memo', text: heldMemo(held) });
  for (const c of cards) emit(c);
  emit({ type: 'say', text: say });
  emit({ type: 'chips', chips });
  emit({ type: 'state', state, wrote });
  return { brain: 'claude', fellBack: false, guardReplaced, calls, say, chips, state, wrote, modelCalls, guardRewrites, languageRetries, serverShow: false, error };
}

export type { ToolName };
