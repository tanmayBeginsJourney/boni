// Tailoring measurements (naap): which ones a garment needs, so an order that gives all but one or two
// is held while only the missing ones are asked. Code decides what is missing, never the model.
import type { Lang, State } from './types.js';
import { withHl } from './types.js';

type Part = 'chest' | 'waist' | 'hip' | 'shoulder' | 'length' | 'sleeve' | 'neck';

/** How each measurement is written or spoken, folded to lower case. */
const ALIASES: Record<Part, string[]> = {
  chest: ['सीना', 'छाती', 'seena', 'sina', 'chest', 'bust', 'छाती', 'छाती', 'छाती', 'ਛਾਤੀ', 'ਸੀਨਾ', 'છાતી', 'மார்பு', 'ఛాతీ'],
  waist: ['कमर', 'kamar', 'waist', 'ਕਮਰ', 'કમર', 'இடுப்பு', 'నడుము'],
  hip: ['हिप', 'hip', 'hips', 'seat', 'कूल्हा', 'ਹਿਪ', 'હિપ', 'இடை', 'తుంటి'],
  shoulder: ['कंधा', 'कन्धा', 'kandha', 'kandhaa', 'kanda', 'shoulder', 'खांदा', 'ਮੋਢਾ', 'ખભો', 'தோள்', 'భుజం'],
  length: ['लंबाई', 'लम्बाई', 'lambai', 'lambaai', 'lambaee', 'length', 'लांबी', 'ਲੰਬਾਈ', 'લંબાઈ', 'நீளம்', 'పొడవు'],
  sleeve: ['बाज़ू', 'बाजू', 'baazu', 'bazu', 'baju', 'baaju', 'bajoo', 'bazoo', 'baazoo', 'bajuu', 'sleeve', 'sleeves', 'आस्तीन', 'बाही', 'ਬਾਂਹ', 'ਬਾਜ਼ੂ', 'બાંય', 'கை', 'చేయి'],
  neck: ['गला', 'gala', 'galaa', 'gale', 'neck', 'गळा', 'ਗਲਾ', 'ગળું', 'கழுத்து', 'మెడ'],
};

/** What to call a measurement when asking for it. */
export const NAAP_NAMES: Record<Lang, Record<Part, string>> = withHl({
  hi: { chest: 'सीना', waist: 'कमर', hip: 'हिप', shoulder: 'कंधा', length: 'लंबाई', sleeve: 'बाज़ू', neck: 'गला' },
  en: { chest: 'chest', waist: 'waist', hip: 'hip', shoulder: 'shoulder', length: 'length', sleeve: 'sleeve', neck: 'neck' },
  mr: { chest: 'छाती', waist: 'कंबर', hip: 'हिप', shoulder: 'खांदा', length: 'लांबी', sleeve: 'बाही', neck: 'गळा' },
  gu: { chest: 'છાતી', waist: 'કમર', hip: 'હિપ', shoulder: 'ખભો', length: 'લંબાઈ', sleeve: 'બાંય', neck: 'ગળું' },
  pa: { chest: 'ਛਾਤੀ', waist: 'ਕਮਰ', hip: 'ਹਿਪ', shoulder: 'ਮੋਢਾ', length: 'ਲੰਬਾਈ', sleeve: 'ਬਾਂਹ', neck: 'ਗਲਾ' },
  ta: { chest: 'மார்பு', waist: 'இடுப்பு', hip: 'இடை', shoulder: 'தோள்', length: 'நீளம்', sleeve: 'கை', neck: 'கழுத்து' },
  te: { chest: 'ఛాతీ', waist: 'నడుము', hip: 'తుంటి', shoulder: 'భుజం', length: 'పొడవు', sleeve: 'చేయి', neck: 'మెడ' },
});

const GARMENTS: { words: RegExp; parts: Part[] }[] = [
  { words: /suit|salwar|kurt[ai]|kameez|सूट|सलवार|कुर्त|कुरत|कमीज़?|ਸੂਟ|ਕੁੜਤ|સૂટ|કુર્ત|சூட்|சுடிதார்|సూట్|కుర్తా/iu, parts: ['chest', 'waist', 'hip', 'shoulder', 'length', 'sleeve', 'neck'] },
  { words: /blouse|ब्लाउज़?|ਬਲਾਊਜ਼?|બ્લાઉઝ|ரவிக்கை|ப்ளவுஸ்|బ్లౌజ్|జాకెట్/iu, parts: ['chest', 'waist', 'shoulder', 'length', 'sleeve', 'neck'] },
];

const fold = (s: string) => s.normalize('NFC').toLocaleLowerCase().replace(/़/g, '').trim();

function partOf(label: string): Part | null {
  const l = fold(label);
  for (const [part, words] of Object.entries(ALIASES) as [Part, string[]][]) if (words.some(w => fold(w) === l || l.startsWith(fold(w) + ' '))) return part;
  return null;
}

/** True when a note only repeats measurements ("सीना 36, कमर 30"), which have their own place on the order. */
export function onlyNaap(note: string): boolean {
  const parts = note.replace(/^\s*(?:naap|नाप|measurements?)\s*[:\-]?\s*/iu, '').split(/[,;।\n]+/).map(p => p.trim()).filter(Boolean);
  return parts.length > 0 && parts.every(p => /\d/.test(p) && partOf(p.replace(/[:=]/g, ' ').replace(/\s+/g, ' ')) !== null);
}

/** Measurements a new garment order still lacks, when she gave most of them (at least three). */
export function missingNaap(before: State, after: State, lang: Lang): { customer: string; missing: string[] } | null {
  for (const o of after.orders) {
    if (before.orders.some(p => p.id === o.id)) continue;
    const garment = GARMENTS.find(g => g.words.test(o.item));
    if (!garment) continue;
    const key = fold(o.customer).replace(/\s*(जी|ji)$/u, '');
    const known = (after.customers ?? []).find(c => fold(c.name).replace(/\s*(जी|ji)$/u, '') === key)?.fields ?? o.customerFields ?? [];
    const have = new Set(known.filter(f => /\d/.test(f.value)).map(f => partOf(f.label)).filter(Boolean));
    const given = garment.parts.filter(p => have.has(p)).length;
    const missing = garment.parts.filter(p => !have.has(p));
    if (given >= 3 && missing.length >= 1 && missing.length <= 2) return { customer: o.customer, missing: missing.map(p => NAAP_NAMES[lang][p]) };
  }
  return null;
}
