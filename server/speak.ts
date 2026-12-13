// Saathi's voice. `speakable` turns a reply written for the screen into words a voice can say;
// `speakResponse` sends them to ElevenLabs and streams the MP3 back. No key, no voice: the
// caller gets 204 and the browser falls back to its own speech.
import type { Lang } from '../shared/types.js';
import { LANGS, DEFAULT_LANG, baseLang, type BaseLang } from '../shared/types.js';
import { wordsLanguage } from './agent.js';
import { asciiDigits } from './brain.js';

/** Muskaan: a calm, warm, middle-aged Hindi voice from the ElevenLabs library. */
export const DEFAULT_VOICE_ID = 'xoV6iGVuOGYHLWjXhVC7';
/** The real-time model that covers all seven of Saathi's languages. */
export const DEFAULT_VOICE_MODEL = 'eleven_v4_turbo';

type Words = { rupees: string; rupee: string; times: string; percent: string; and: string };
const WORDS: Record<BaseLang | 'roman', Words> = {
  hi: { rupees: 'रुपये', rupee: 'रुपया', times: 'गुणा', percent: 'प्रतिशत', and: 'और' },
  en: { rupees: 'rupees', rupee: 'rupee', times: 'times', percent: 'percent', and: 'and' },
  mr: { rupees: 'रुपये', rupee: 'रुपया', times: 'गुणिले', percent: 'टक्के', and: 'आणि' },
  gu: { rupees: 'રૂપિયા', rupee: 'રૂપિયો', times: 'ગુણ્યા', percent: 'ટકા', and: 'અને' },
  pa: { rupees: 'ਰੁਪਏ', rupee: 'ਰੁਪਿਆ', times: 'ਗੁਣਾ', percent: 'ਪ੍ਰਤੀਸ਼ਤ', and: 'ਅਤੇ' },
  ta: { rupees: 'ரூபாய்', rupee: 'ரூபாய்', times: 'பெருக்கல்', percent: 'சதவீதம்', and: 'மற்றும்' },
  te: { rupees: 'రూపాయలు', rupee: 'రూపాయి', times: 'గుణించి', percent: 'శాతం', and: 'మరియు' },
  // An Indian language typed in Latin letters (Hinglish and its cousins).
  roman: { rupees: 'rupaye', rupee: 'rupaya', times: 'guna', percent: 'pratishat', and: 'aur' },
};

const INDIC = /[ऀ-ॿ઀-૿਀-੿஀-௿ఀ-౿]/g;

/** Which word list fits this text: its own script decides, the app language only breaks ties. */
function wordsFor(text: string, lang: Lang): Words {
  const latin = (text.match(/[a-z]/gi) ?? []).length;
  const indic = (text.match(INDIC) ?? []).length;
  if (latin <= indic) return WORDS[lang === 'en' ? 'hi' : baseLang(lang)];
  return wordsLanguage(text, baseLang(lang)).label === 'English' ? WORDS.en : WORDS.roman;
}

/**
 * The text as a voice should say it: "₹1,200" becomes "1200 रुपये" (or rupees, રૂપિયા, ...),
 * "×" becomes the spoken word, and markdown, symbols, emoji and stray punctuation that a
 * text-to-speech engine would read out literally are removed.
 */
export function speakable(text: string, lang: Lang = DEFAULT_LANG): string {
  const w = wordsFor(text, lang);
  const money = (n: string) => `${n} ${Number(n) === 1 ? w.rupee : w.rupees}`;
  let t = asciiDigits(String(text ?? '')).normalize('NFC');

  // Markdown and links.
  t = t
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/https?:\/\/\S+|www\.\S+/gi, ' ')
    .replace(/^\s{0,3}(?:#{1,6}|>|[-*+•·]|\d+[.)])\s+/gm, '')
    .replace(/[*_`~#]+/g, '')
    // A line break is a pause.
    .replace(/([^\s,.?!।:;])[ \t]*\n+\s*/g, '$1. ')
    .replace(/\s*\n+\s*/g, ' ');

  // Numbers: Indian thousands commas go, so "1,20,000" is one number and not three.
  t = t.replace(/(\d),(?=\d{2,3}(?!\d))/g, '$1');

  // Money: a rupee sign or "Rs" before, "/-" after.
  t = t
    .replace(/(?:₹|(?<![a-z])(?:rs|inr)\.?(?![a-z]))\s*(\d+(?:\.\d+)?)(?:\s*\/-)?/gi, (_, n: string) => money(n))
    .replace(/(\d+(?:\.\d+)?)\s*\/-/g, (_, n: string) => money(n))
    .replace(/₹/g, ` ${w.rupees} `);

  // Signs that have a spoken form.
  t = t
    .replace(/\s*×\s*/g, ` ${w.times} `)
    .replace(/(\d)\s*[x*]\s*(?=\d)/gi, `$1 ${w.times} `)
    .replace(/(\d)\s*%/g, `$1 ${w.percent}`)
    .replace(/\s*&\s*/g, ` ${w.and} `)
    .replace(/(\d)\s*\+\s*(?=\d)/g, `$1 ${w.and} `);

  // Everything else a voice would stumble on or read out letter by letter.
  t = t
    .replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '')
    .replace(/[()[\]{}<>]/g, ', ')
    .replace(/["“”„«»‘’`]|(?<![a-z])'|'(?![a-z])/gi, '')
    .replace(/(?<!\d):(?!\d)|;|\s[-–—]\s|[–—]/g, ', ')
    .replace(/(\d):(?!\d)/g, '$1, ')
    .replace(/(?<=\S)\/(?=\S)/g, ' ')
    .replace(/[|\\^=@·•…]+/g, ' ')
    .replace(/!+/g, w === WORDS.hi || w === WORDS.pa ? '।' : '.')
    .replace(/\.{2,}/g, '.')
    .replace(/\?{2,}/g, '?');

  return t
    .replace(/\s+/g, ' ')
    .replace(/\s+([,.?।])/g, '$1')
    .replace(/,(?:\s*,)+/g, ',')
    .replace(/,\s*([.?।])/g, '$1')
    .replace(/([.?।]),/g, '$1')
    .replace(/^[,.\s]+/, '')
    .replace(/,\s*$/, '')
    .trim()
    .slice(0, 800);
}

// ------------------------------------------------------------------ the request
export type SpeakRequest = { voice?: 'male'; text: string; lang: Lang };

export function parseSpeakRequest(raw: unknown): SpeakRequest | null {
  if (!raw || typeof raw !== 'object') return null;
  const { text, lang, voice } = raw as Record<string, unknown>;
  if (typeof text !== 'string' || !text.trim() || text.length > 2000) return null;
  return { ...(voice === "male" ? {voice} as const : {}), text, lang: LANGS.includes(lang as Lang) ? (lang as Lang) : DEFAULT_LANG };
}

export function hasVoiceKey(): boolean {
  return !!process.env.ELEVENLABS_API_KEY?.trim();
}

const FIRST_BYTE_TIMEOUT_MS = 8000;
const AUDIO = { 'Content-Type': 'audio/mpeg', 'Cache-Control': 'no-store' };
const silent = (why: string) => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store', 'X-Saathi-Voice': why } });

async function elevenLabs(spoken: string, lang: Lang, voice: string, model: string, withLanguage: boolean): Promise<Response> {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), FIRST_BYTE_TIMEOUT_MS);
  try {
    return await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voice)}/stream?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': process.env.ELEVENLABS_API_KEY!.trim(), 'Content-Type': 'application/json', Accept: 'audio/mpeg' },
      body: JSON.stringify({ text: spoken, model_id: model, ...(withLanguage ? { language_code: baseLang(lang) } : {}) }),
      signal: ctl.signal,
    });
  } finally {
    // Headers are in (or the call failed): the body may take as long as it needs.
    clearTimeout(timer);
  }
}

/** The MP3 for this reply, streamed as it is made. 204 when there is no key or the voice cannot be reached. */
export async function speakResponse(req: SpeakRequest): Promise<Response> {
  if (!hasVoiceKey()) return silent('no-key');
  const spoken = speakable(req.text, req.lang);
  if (!spoken) return silent('nothing-to-say');
  const voice = req.voice === 'male' ? (process.env.ELEVENLABS_MALE_VOICE_ID?.trim() || 'JBFqnCBsd6RMkjVDRZzb') : process.env.ELEVENLABS_VOICE_ID?.trim() || DEFAULT_VOICE_ID;
  const model = process.env.ELEVENLABS_MODEL?.trim() || DEFAULT_VOICE_MODEL;
  try {
    let res = await elevenLabs(spoken, req.lang, voice, model, true);
    // Older models reject a language they do not list; they can still read the script unprompted.
    if (res.status === 400 || res.status === 422) {
      await res.body?.cancel();
      console.warn('[saathi] retry voice without language', res.status);
      res = await elevenLabs(spoken, req.lang, voice, model, false);
    }
    if (!res.ok || !res.body) {
      console.error('[saathi] voice failed', res.status);
      return silent(`upstream-${res.status}`);
    }
    console.info('[saathi] speech', JSON.stringify({ model, characters: Array.from(spoken).length }));
    return new Response(res.body, { status: 200, headers: { ...AUDIO, 'X-Saathi-Voice': 'live' } });
  } catch (e) {
    console.error('[saathi] voice failed:', e instanceof Error ? e.name : 'error');
    return silent('unreachable');
  }
}
