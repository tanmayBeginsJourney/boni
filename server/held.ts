// A change held back for one missing detail (a clashing time, a missing measurement) and her short
// answer to it. The held calls travel in the previous reply's hidden memo; when her answer is just that
// detail ("रविवार सुबह 11 बजे", "7"), code completes the change. The model is not asked to remember it.
import type { TurnRequest } from '../shared/types.js';
import { asciiDigits, dayWord, extractTime, spokenNumbers } from './brain.js';
import { skeleton } from './tools.js';

export type HeldCall = { name: string; input: Record<string, unknown> };
export type Held = { kind: 'clash' | 'naap' | 'draft' | 'other'; calls: HeldCall[]; missing?: string[] };

const OPEN = '<held>', CLOSE = '</held>';

export function heldMemo(held: Held): string {
  const note = held.kind === 'draft'
    ? 'This was read back to her and is NOT saved. Her next message corrects it: call again with these inputs and her correction, keeping everything she did not change'
    : 'Not saved, waiting for her answer to the question above. When she answers, call again with these inputs plus her answer';
  return `${OPEN}${note}: ${held.calls.map(c => `${c.name} ${JSON.stringify(c.input)}`).join('; ')}\nDATA ${JSON.stringify(held)}${CLOSE}`;
}

/** The change held by the reply just before this message, if any. */
export function lastHeld(req: Pick<TurnRequest, 'history'>): Held | null {
  const last = req.history.at(-1);
  if (!last || last.role !== 'assistant') return null;
  const m = /<held>[\s\S]*?\nDATA (\{[\s\S]*\})<\/held>/.exec(last.text);
  if (!m) return null;
  try { return JSON.parse(m[1]) as Held; } catch { return null; }
}

const FILLER = /^(?:haan|han|ha|ji|theek|thik|hai|to|toh|ko|ka|ki|ke|kar|karo|do|de|dijiye|rakh|rakho|likh|lo|par|pe|tak|ok|okay|yes|at|on|am|pm|baje|bajkar|o'?clock|subah|shaam|sham|dopahar|raat|morning|evening|afternoon|night|inch|inches|cm|हाँ|हां|जी|ठीक|है|को|का|की|के|कर|करो|दो|दे|दीजिए|रख|रखो|लिख|लो|पर|तक|बजे|सुबह|सवेरे|शाम|दोपहर|रात|इंच|सेमी)$/iu;

/** True when her words are only the day, the time or the number asked for, with nothing else in them to understand. */
function bare(text: string, held: Held): boolean {
  const label = (w: string) => (held.missing ?? []).some((m) => skeleton(m) === skeleton(w));
  return text.split(/[\s,।.!?:]+/u).filter(Boolean).every((w) => /^\d+$/.test(w) || FILLER.test(w) || !!dayWord(w) || spokenNumbers(w).length > 0 || /^(?:saadhe|sadhe|sava|sawa|paune|साढ़े|सवा|पौने)$/iu.test(w) || label(w));
}

/** Her answer filled into the held calls, or null when the answer is more than the missing detail. */
export function fillHeld(held: Held, text: string): HeldCall[] | null {
  const plain = asciiDigits(text).trim();
  if (plain.split(/\s+/).length > 8 || !bare(plain, held)) return null;
  if (held.kind === 'naap' && held.missing?.length) {
    // "7" or "सात": speech-to-text writes either.
    const written = /\d/.test(plain);
    const numbers = written ? plain.match(/\d+(?:\.\d+)?/g) ?? [] : spokenNumbers(plain).map(String);
    if (numbers.length !== held.missing.length) return null;
    if (written && /[a-z]{4,}/i.test(plain.replace(/inch|inches|इंच/gi, '')) && !/^\D{0,12}\d/.test(plain)) return null;
    const extra = held.missing.map((label, i) => ({ label, value: numbers[i] }));
    let merged = false;
    const calls = held.calls.map(c => {
      if (c.name !== 'customer_details' || merged) return c;
      merged = true;
      const fields = Array.isArray(c.input.fields) ? c.input.fields as { label: string; value: string }[] : [];
      return { ...c, input: { ...c.input, fields: [...fields, ...extra] } };
    });
    if (!merged) {
      const customer = held.calls.find(c => typeof c.input.customer === 'string')?.input.customer;
      if (!customer) return null;
      calls.unshift({ name: 'customer_details', input: { customer, fields: extra } });
    }
    // Measurements first, so the order slip written after them carries them.
    return calls.sort((a, b) => Number(b.name === 'customer_details') - Number(a.name === 'customer_details'));
  }
  if (held.kind === 'clash') {
    const { time } = extractTime(text);
    const day = dayWord(text);
    if (!time && !day) return null;
    // She named a time that could not be read: the old time must not be kept for the new day.
    if (!time && /बजे|baje|o'?clock|\b(?:am|pm)\b|साढ़े|सवा|पौने|\d/iu.test(plain)) return null;
    return held.calls.map(c => c.name === 'add_order' || c.name === 'update_order'
      ? { ...c, input: { ...c.input, ...(day ? { day } : {}), ...(time ? { time } : {}) } } : c);
  }
  return null;
}
