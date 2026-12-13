// A change held back for one missing detail (a clashing time, a missing measurement) and her short
// answer to it. The held calls travel in the previous reply's hidden memo; when her answer is just that
// detail ("रविवार सुबह 11 बजे", "7"), code completes the change. The model is not asked to remember it.
import type { TurnRequest } from '../shared/types.js';
import { asciiDigits, dayWord, extractTime } from './brain.js';

export type HeldCall = { name: string; input: Record<string, unknown> };
export type Held = { kind: 'clash' | 'naap' | 'other'; calls: HeldCall[]; missing?: string[] };

const OPEN = '<held>', CLOSE = '</held>';

export function heldMemo(held: Held): string {
  return `${OPEN}Not saved, waiting for her answer to the question above. When she answers, call again with these inputs plus her answer: ${held.calls.map(c => `${c.name} ${JSON.stringify(c.input)}`).join('; ')}\nDATA ${JSON.stringify(held)}${CLOSE}`;
}

/** The change held by the reply just before this message, if any. */
export function lastHeld(req: Pick<TurnRequest, 'history'>): Held | null {
  const last = req.history.at(-1);
  if (!last || last.role !== 'assistant') return null;
  const m = /<held>[\s\S]*?\nDATA (\{[\s\S]*\})<\/held>/.exec(last.text);
  if (!m) return null;
  try { return JSON.parse(m[1]) as Held; } catch { return null; }
}

/** Her answer filled into the held calls, or null when the answer is more than the missing detail. */
export function fillHeld(held: Held, text: string): HeldCall[] | null {
  const plain = asciiDigits(text).trim();
  if (plain.split(/\s+/).length > 8) return null;
  if (held.kind === 'naap' && held.missing?.length) {
    const numbers = plain.match(/\d+(?:\.\d+)?/g) ?? [];
    if (numbers.length !== held.missing.length) return null;
    if (/[a-z]{4,}/i.test(plain.replace(/inch|inches|इंच/gi, '')) && !/^\D{0,12}\d/.test(plain)) return null;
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
    return calls;
  }
  if (held.kind === 'clash') {
    const { time } = extractTime(text);
    const day = dayWord(text);
    if (!time && !day) return null;
    return held.calls.map(c => c.name === 'add_order' || c.name === 'update_order'
      ? { ...c, input: { ...c.input, ...(day ? { day } : {}), ...(time ? { time } : {}) } } : c);
  }
  return null;
}
