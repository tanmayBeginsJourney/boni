// The no-key rule parser. It understands the demo path in Hindi (Devanagari or Latin)
// and English, calls the same tools as the agent, and replies with the card's line in her
// language. Lines have variants picked by a hash of her words, so it does not repeat itself.
import type { Chip, State, ToolName, TurnEvent, TurnRequest } from '../shared/types.js';
import { chip, chipKeyOf, fallbackLine, isLine, line, type ChipKey, type LineKey } from '../shared/lines.js';
import { PERSONAL, fill, BUSINESS, ACTIVITY } from '../shared/strings.js';
import { customersCard } from '../shared/select.js';
import { findItem, lastPricedItem, runTool, skeleton, type Ctx } from './tools.js';

export type Plan =
  | { kind: 'tool'; tool: ToolName; input: Record<string, unknown> }
  | { kind: 'say'; line: LineKey; vars?: Record<string, string | number>; chips: ChipKey[] };

// ------------------------------------------------------------------ normalising
const INDIC_ZEROS = [0x0966, 0x0ae6, 0x0a66, 0x0be6, 0x0c66];

/** Devanagari, Gujarati, Gurmukhi, Tamil and Telugu digits to 0-9. */
export function asciiDigits(s: string): string {
  return s.replace(/[०-९૦-૯੦-੯௦-௯౦-౯]/g, (ch) => {
    const c = ch.charCodeAt(0);
    for (const z of INDIC_ZEROS) if (c >= z && c <= z + 9) return String(c - z);
    return ch;
  });
}

/** Matching form: lower case, no nukta, chandrabindu as anusvara. */
function norm(s: string): string {
  return s.normalize('NFC').toLocaleLowerCase().replace(/़/g, '').replace(/ँ/g, 'ं');
}

const set = (words: string) => new Set(words.split(/\s+/).filter(Boolean).map(norm));

const ONES: Record<string, number> = Object.fromEntries(
  Object.entries({
    एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, छह: 6, 'छः': 6, छे: 6, सात: 7, आठ: 8, नौ: 9, दस: 10,
    बीस: 20, तीस: 30, चालीस: 40, पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90,
    ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, chah: 6, saat: 7, aath: 8, nau: 9, das: 10, dus: 10,
    bees: 20, bis: 20, tees: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, ikyavan: 51, bawan: 52, baavan: 52, tirpan: 53, chauvan: 54, pachpan: 55, pachpann: 55, chhappan: 56, chappan: 56, sattavan: 57, athavan: 58, atthavan: 58, unsath: 59, painsath: 65, pachhattar: 75, pichhattar: 75, pachasi: 85, pachanve: 95, pichanve: 95, ikkis: 21, baais: 22, teis: 23, chaubis: 24, sattais: 27, paintees: 35, chaalees: 40, pentalis: 45, sattar: 70, assi: 80, nabbe: 90,
    one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, fifteen: 15,
    ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15, सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, इक्कीस: 21, बाईस: 22, तेईस: 23, चौबीस: 24,
    पच्चीस: 25, छब्बीस: 26, सत्ताईस: 27, अट्ठाईस: 28, उनतीस: 29, इकतीस: 31, बत्तीस: 32, तैंतीस: 33, चौंतीस: 34, पैंतीस: 35, छत्तीस: 36, सैंतीस: 37, अड़तीस: 38,
    उनतालीस: 39, इकतालीस: 41, बयालीस: 42, तैंतालीस: 43, चवालीस: 44, पैंतालीस: 45, छियालीस: 46, सैंतालीस: 47, अड़तालीस: 48, उनचास: 49, इक्यावन: 51, बावन: 52,
    तिरपन: 53, चौवन: 54, पचपन: 55, छप्पन: 56, सत्तावन: 57, अट्ठावन: 58, उनसठ: 59, इकसठ: 61, बासठ: 62, तिरसठ: 63, चौंसठ: 64, पैंसठ: 65, छियासठ: 66,
    सड़सठ: 67, अड़सठ: 68, उनहत्तर: 69, इकहत्तर: 71, बहत्तर: 72, तिहत्तर: 73, चौहत्तर: 74, पचहत्तर: 75, छिहत्तर: 76, सतहत्तर: 77, अठहत्तर: 78, उनासी: 79,
    इक्यासी: 81, बयासी: 82, तिरासी: 83, चौरासी: 84, पचासी: 85, छियासी: 86, सत्तासी: 87, अट्ठासी: 88, नवासी: 89, इक्यानवे: 91, बानवे: 92, तिरानवे: 93, चौरानवे: 94,
    पचानवे: 95, छियानवे: 96, सत्तानवे: 97, अट्ठानवे: 98, निन्यानवे: 99, 'पन्द्रह': 15, 'पंद्रा': 15, 'अट्ठारह': 18, 'छ': 6, 'छै': 6, 'उन्तीस': 29, 'अठाईस': 28, 'सत्ताइस': 27,
    'बाइस': 22, 'तेइस': 23, 'ब्यालीस': 42, gyarah: 11, gyaarah: 11, barah: 12, baarah: 12, terah: 13, chaudah: 14, pandrah: 15, pandra: 15, solah: 16, satrah: 17, atharah: 18,
    athaarah: 18, unnis: 19, unnees: 19, pachis: 25, pachchis: 25, pachees: 25, chhabbis: 26, attais: 28, tis: 30, battis: 32, paintis: 35, chhattis: 36, chattis: 36, adtis: 38,
    artis: 38, bayalis: 42, paintalis: 45, thirteen: 13, fourteen: 14, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19,
    twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  }).map(([k, v]) => [norm(k), v]),
);
const MULT: Record<string, number> = Object.fromEntries(
  Object.entries({ सौ: 100, हजार: 1000, sau: 100, hazar: 1000, hazaar: 1000, hajar: 1000, hundred: 100, thousand: 1000 }).map(([k, v]) => [norm(k), v]),
);
const FRAC: Record<string, number> = Object.fromEntries(Object.entries({ डेढ़: 1.5, ढाई: 2.5, dedh: 1.5, dhai: 2.5, dhaai: 2.5 }).map(([k, v]) => [norm(k), v]));
const OFFSET: Record<string, number> = Object.fromEntries(
  Object.entries({ सवा: 0.25, sava: 0.25, sawa: 0.25, साढ़े: 0.5, sadhe: 0.5, saadhe: 0.5, पौने: -0.25, paune: -0.25, pone: -0.25 }).map(([k, v]) => [norm(k), v]),
);
// "दो" and "do" are also verbs ("दे दो", "kar do").
const VERB_BEFORE_DO = set('दे कर बता बना दिखा भेज लिख बढ़ा घटा रख हटा de kar bata bana dikha bhej likh badha ghata rakh hata can to you i we');
const AFTER_LATIN_DO = set('sau hazar hazaar hundred jar jars dabba dabbe packet kilo ghante ghanta piece pieces din');

type Tok = { raw: string; n: string; seg: number };
type El = { seg: number } & ({ num: number } | { w: string; raw: string });
const isNum = (e: El | undefined): e is { seg: number; num: number } => !!e && 'num' in e;
const isWord = (e: El | undefined): e is { seg: number; w: string; raw: string } => !!e && 'w' in e;

function tokenize(text: string): Tok[] {
  const clean = asciiDigits(text)
    .normalize('NFC')
    .replace(/₹|\/-|(?<![a-z])rs\.?(?=\s|\d)/gi, ' ')
    .replace(/(\d),(?=\d{3}(\D|$))/g, '$1')
    .replace(/(\d)([^\d\s.,:;])/g, '$1 $2')
    .replace(/([^\d\s.,:;])(\d)/g, '$1 $2');
  const toks: Tok[] = [];
  clean.split(/[,;।\n!?]+|\.(?=\s|$)|\s+-\s+/).forEach((part, seg) => {
    for (const raw of part.trim().split(/\s+/)) {
      const r = raw.replace(/^[("'“”:]+|[)"'“”:.]+$/g, '');
      if (r) toks.push({ raw: r, n: norm(r), seg });
    }
  });
  return toks;
}

function basic(t: Tok | undefined): number | null {
  if (!t) return null;
  if (/^\d+(\.\d+)?$/.test(t.n)) return Number(t.n);
  return ONES[t.n] ?? null;
}

function numAt(toks: Tok[], i: number): { v: number; len: number } | null {
  const t = toks[i];
  const same = (j: number) => (toks[j] && toks[j].seg === t.seg ? toks[j] : undefined);
  if (/^\d+(\.\d+)?$/.test(t.n)) {
    const v = Number(t.n);
    const m = same(i + 1) && MULT[toks[i + 1].n];
    return m && v < 100 ? { v: v * m, len: 2 } : { v, len: 1 };
  }
  if (FRAC[t.n] !== undefined) {
    const m = same(i + 1) && MULT[toks[i + 1].n];
    return m ? { v: FRAC[t.n] * m, len: 2 } : { v: FRAC[t.n], len: 1 };
  }
  if (OFFSET[t.n] !== undefined) {
    const off = OFFSET[t.n];
    const m1 = same(i + 1) && MULT[toks[i + 1].n];
    if (m1) return { v: (1 + off) * m1, len: 2 };
    const b = basic(same(i + 1));
    if (b === null) return null;
    const m = same(i + 2) && MULT[toks[i + 2].n];
    return m ? { v: (b + off) * m, len: 3 } : { v: b + off, len: 2 };
  }
  if (ONES[t.n] !== undefined) {
    if (t.n === 'दो' && i > 0 && VERB_BEFORE_DO.has(toks[i - 1].n)) return null;
    if (t.n === 'do' && !(same(i + 1) && AFTER_LATIN_DO.has(toks[i + 1].n))) return null;
    let total = 0;
    let cur = ONES[t.n];
    let len = 1;
    for (;;) {
      const nx = same(i + len);
      if (!nx) break;
      const m = MULT[nx.n];
      const o = ONES[nx.n];
      if (m && cur > 0 && cur < m) {
        cur *= m;
        if (m === 1000) {
          total += cur;
          cur = 0;
        }
      } else if (o !== undefined && ((cur === 0 && total > 0) || (cur >= 100 && cur % 100 === 0 && o < 100) || (cur >= 20 && cur < 100 && cur % 10 === 0 && o < 10))) {
        cur += o;
      } else break;
      len++;
    }
    return { v: total + cur, len };
  }
  if (MULT[t.n] !== undefined) return { v: MULT[t.n], len: 1 };
  return null;
}

function elements(toks: Tok[]): El[] {
  const els: El[] = [];
  for (let i = 0; i < toks.length; ) {
    const n = numAt(toks, i);
    if (n) {
      els.push({ seg: toks[i].seg, num: n.v });
      i += n.len;
    } else {
      els.push({ seg: toks[i].seg, w: toks[i].n, raw: toks[i].raw });
      i++;
    }
  }
  return els;
}

/** Her words in order with each number, spoken or written, as one entry: "पंद्रह सौ पेटीएम" is 1500, पेटीएम. */
export function numbersAndWords(text: string): (number | string)[] {
  return elements(tokenize(text)).map((e) => (isNum(e) ? e.num : e.w));
}

/** Every number in the text, spoken or written: "ढाई सौ का तेल" -> [250]. Also used by the guard. */
export function spokenNumbers(text: string): number[] {
  return elements(tokenize(text)).filter(isNum).map((e) => e.num);
}

// ---------------------------------------------------------------------- lexicon
const MADE = set('बने बनी बना बनाया बनाए बनाये बनाई बनते तैयार निकले bane bani banaye banae banaya made makes yields');
const HOURS = set('घंटे घंटा घंटों घण्टे ghante ghanta ghanton hours hour hrs hr');
const ADVANCE = set('एडवांस अडवांस एडवान्स पेशगी बयाना advance adv peshgi bayana');
const TOTALW = set('कुल टोटल total kul');
const GAVE = set('दिए दिये दिया दी मिले मिला मिली चुकाए चुकाया जमा diye diya di mile mila chukaye paid gave received got pay');
const FULL = set('पूरे पूरा पूरी सारे सारा सब pure poore pura poora saare sara sab full all everything');
const NE = set('ने ne');
const SE = set('से se from');
const KO = set('को ko');
const STOP = set(
  'का के की को में पर है हैं था थे और तक तो भी लगे लगा लगी रुपये रुपए रुपया रु ka ke ki ko mein me par hai tha aur tak bhi lage laga lagi rupees rupaye rupay rs and the of on for took by at a an it was is in spent kharch खर्च',
);
const LEAD = set('ऑर्डर आर्डर order नया new लिखो likho add for का के लिए liye booking बुकिंग appointment');
const DAYS: Record<string, string> = Object.fromEntries(
  Object.entries({
    today: 'आज aaj aj today',
    tomorrow: 'कल kal tomorrow',
    day_after: 'परसों parso parson',
    mon: 'सोमवार सोम somvar somwar somvaar somwaar monday mon',
    tue: 'मंगलवार मंगल mangalvar mangalwar mangalvaar mangalwaar tuesday tue',
    wed: 'बुधवार बुध budhvar budhwar budhvaar budhwaar wednesday wed',
    thu: 'गुरुवार गुरूवार बृहस्पतिवार वीरवार guruvar guruwar guruvaar guruwaar veervar veervaar thursday thu',
    fri: 'शुक्रवार शुक्र shukravar shukrawar shukrvar shukravaar shukrawaar friday fri',
    sat: 'शनिवार शनि shanivar shaniwar shanivaar shaniwaar saturday sat',
    sun: 'रविवार इतवार ravivar raviwar ravivaar raviwaar itwar itvar itwaar sunday sun',
  }).flatMap(([key, words]) => words.split(' ').map((w) => [norm(w), key])),
);
const YES = set('हां हाँ जी ठीक है सही हा yes haan han ha ji ok okay theek thik sahi yep hai');
const NO = set('नहीं नही ना मत no nahi nahin na nope mat');
const UNDO = set('वापस undo galat गलत ghalat');
const POSTER = set('पोस्टर poster');
const REMIND = set('याद reminder remind yaad तकाजा');
const PRICEW = set('दाम रेट भाव कीमत daam dam price rate kimat keemat bhav');
const UP = set('बढ़ाओ बढ़ा बढ़ाइए बढ़ाना बढ़ाएं ज्यादा badhao badha badhaiye badhana badhaao raise increase higher up zyada');
const DOWN = set('घटाओ घटा घटाइए घटाना कम ghatao ghata ghataiye ghatana kam lower reduce decrease down less');
const LEDGER = set('हिसाब हिसाब-किताब खाता hisab hisaab khata account accounts ledger');
const CUSTOMERS = set('ग्राहक ग्राहकों grahak grahakon customers customer');
const WHO = set('कौन किस किसका किसके किसकी kaun kiska kiske kis who');
const OWED = set('बाकी बकाया उधार baki baaki bakaya udhar udhaar owes owe owed pending');
const LISTW = set('सूची लिस्ट कार्ड list card suchi');
const WEEK = set('हफ्ता हफ्ते सप्ताह hafta hafte week');
/** "आज कौन से सूट देने हैं?": which jobs go out today. Answered from her orders, never from the model's memory. */
export const asksDueToday = (text: string) =>
  text.trim().split(/\s+/).length <= 9 && !/\d|[०-९]/.test(text) && /(?:^|\s)(?:आज|aaj|aj|today)(?=$|[\s,])/iu.test(text) &&
  /(?:कौन|क्या|किस|कितने|kaun|kon|kya|kis|kitne|which|what)/iu.test(text) && /(?:देने|देना|देनी|डिलीवर|dene|dena|deni|deliver|due)/iu.test(text);
const WORKW = set('काम kaam work ऑर्डर आर्डर order orders');
// Small talk the parser can answer without a model: a greeting, thanks, who are you, a tired remark.
const HELLO = set('नमस्ते नमस्कार हेलो हैलो हाय प्रणाम राम जी साथी hello hi hey namaste namaskar namaskaar pranam ram ji saathi sathi good morning evening வணக்கம் నమస్తే નમસ્તે ਸਤ ਸ੍ਰੀ ਅਕਾਲ ਨਮਸਤੇ sat sri akal');
const THANKS = /धन्यवाद|शुक्रिया|थैंक|आभार|thank|dhanyavad|dhanyawad|shukriya|நன்றி|ధన్యవాద|థాంక్స్|આભાર|ਧੰਨਵਾਦ|ਸ਼ੁਕਰੀਆ/i;
const WHO_ARE_YOU = /(तुम|आप|तू)\s+(कौन|क्या)\s+(हो|है|हैं)|तुम्हारा नाम|आपका नाम क्या|(tum|aap|tu)\s+kaun\s+(ho|hai|hain)|who\s+are\s+you|what\s+are\s+you|your\s+name|(तू|तुम्ही)\s+कोण|તમે કોણ|ਤੁਸੀਂ ਕੌਣ|நீங்கள் யார்|நீ யார்|మీరు ఎవరు|నువ్వు ఎవరు/i;
const TIRED = /थक|थकान|बहुत काम|thak|bahut kaam|bohot kaam|tired|exhausted|worn out|long day|दमले|दमली|થાકી|થાક|ਥੱਕ|களைப்ப|சோர்வ|అలసి/i;
const PACK = /जार|डिब्ब|डब्ब|पैकेट|पैकिंग|थैली|बॉक्स|बाक्स|बोतल|शीशी|लेबल|jar|box|packet|packing|dabba|dabbe|thaili|bottle|pouch|label/;
const SERVICE = /मेहंदी|मेंहदी|पार्लर|सिलाई|सिलती|टेलर|दर्जी|ब्यूटी|mehndi|mehendi|parlour|parlor|tailor|stitch|silai|salon|beauty|henna|repair|plumb|electric|मरम्मत|बिजली|tuition|ट्यूशन|योग|yoga|photo|dance/;
const UNIT_ALIAS: Record<string, string> = { jar: 'जार', jars: 'जार', dabba: 'डिब्बा', dabbe: 'डिब्बा', packet: 'पैकेट', packets: 'पैकेट', box: 'बॉक्स', boxes: 'बॉक्स', piece: 'पीस', pieces: 'पीस' };

const singular = (w: string) => (/^[a-z]+$/.test(w) ? w.replace(/(x|ch|sh)es$/, '$1').replace(/([^s])s$/, '$1') : w);

// ----------------------------------------------------------------------- parsers
function unitItem(state: State, word: string | undefined) {
  if (!word) return null;
  return findItem(state, word) ?? findItem(state, singular(norm(word))) ?? findItem(state, UNIT_ALIAS[norm(word)]);
}

// "I have 10 jars", "mere paas 12 dabbe hain": a count she holds, not a cost.
const HAVE = set('have has got hain hai हैं है पास');

function parseCost(text: string, state: State, over: { units?: number; unit?: string; hours?: number }, lang: Ctx['lang']): Plan | null {
  const els = elements(tokenize(text));
  const lines: { label: string; amount: number; packing?: boolean }[] = [];
  let units = over.units;
  let unit = over.unit;
  let hours = over.hours;
  const segHasMade = (seg: number) => els.some((e) => e.seg === seg && isWord(e) && MADE.has(e.w));
  let lastNum = -1;
  for (let k = 0; k < els.length; k++) {
    const e = els[k];
    if (!isNum(e)) continue;
    const at = (j: number) => (els[j] && els[j].seg === e.seg ? els[j] : undefined);
    const prev = at(k - 1);
    const nx = at(k + 1);
    const nx2 = at(k + 2);
    const before = lastNum;
    lastNum = k;
    if (isWord(nx) && HOURS.has(nx.w)) {
      hours = hours ?? e.num;
      continue;
    }
    const unitWord = isWord(nx) && !STOP.has(nx.w) && !MADE.has(nx.w) ? nx : undefined;
    const madeAfter = unitWord && isWord(nx2) && MADE.has(nx2.w);
    const madeBefore = unitWord && isWord(prev) && MADE.has(prev.w);
    const madeAlone = isWord(nx) && MADE.has(nx.w);
    const held = unitWord && ((isWord(prev) && HAVE.has(prev.w)) || (isWord(nx2) && HAVE.has(nx2.w) && !(isWord(prev) && !STOP.has(prev.w) && !HAVE.has(prev.w))));
    const packLabelBefore = isWord(prev) && !STOP.has(prev.w) && !MADE.has(prev.w);
    if (held || madeAfter || madeBefore || madeAlone || (unitWord && segHasMade(e.seg) && !packLabelBefore)) {
      units = units ?? e.num;
      if (unitWord) unit = unit ?? unitWord.raw;
      continue;
    }
    let label = '';
    if (isWord(nx) && /^(का|के|की|ka|ke|ki|of|for|वाला)$/.test(nx.w) && isWord(nx2) && !isWord(prev)) {
      label = nx2.raw;
    } else {
      const words: string[] = [];
      for (let j = k - 1; j > before; j--) {
        const p = els[j];
        if (!isWord(p) || p.seg !== e.seg) break;
        if (!STOP.has(p.w) && !MADE.has(p.w) && !HOURS.has(p.w)) words.unshift(p.raw);
      }
      label = words.join(' ');
      if (!label && isWord(nx) && /^(का|के|की|ka|ke|ki|of|for)$/.test(nx.w) && isWord(nx2)) label = nx2.raw;
      if (!label && unitWord) label = unitWord.raw;
    }
    if (!label) label = lang === 'en' ? 'cost' : 'खर्च';
    lines.push({ label, amount: e.num, ...(PACK.test(norm(label)) ? { packing: true } : {}) });
  }
  if (!lines.length) return null;
  if (units === undefined) return { kind: 'say', line: 'ask_units', chips: [] };
  if (hours === undefined) return { kind: 'say', line: 'ask_hours', chips: [] };
  const known =
    unitItem(state, unit) ??
    (state.profile?.work ? findItem(state, state.profile.work) : null) ??
    (state.items.length === 1 && state.items[0].sheet?.lines.length ? state.items[0] : null);
  const item = known?.name ?? state.profile?.work ?? lines.find((l) => !l.packing)?.label ?? lines[0].label;
  const u = known?.unit || (unit ? singular(unit) : lang === 'en' ? 'piece' : 'नग');
  return { kind: 'tool', tool: 'price_batch', input: { item, unit: u, units, lines, hours } };
}

/** "सुबह ग्यारह बजे", "साढ़े पाँच बजे": the hour in words, as speech-to-text often writes it, in digits. */
function hourInDigits(text: string): string {
  return text.replace(/(?:(\S+)\s+)?(\S+)\s+(बजे|बजकर|baje|o'?clock)/giu, (all: string, before: string | undefined, hour: string, mark: string) => {
    const w = norm(hour);
    const half = FRAC[w];
    if (half !== undefined) return `${before ? before + ' ' : ''}${Math.floor(half)}:30 ${mark}`;
    const h = /^\d{1,2}$/.test(w) ? Number(w) : ONES[w];
    if (h === undefined || h > 12) return all;
    const off = before === undefined ? undefined : OFFSET[norm(before)];
    if (off === undefined) return `${before ? before + ' ' : ''}${h} ${mark}`;
    const mins = h * 60 + off * 60;
    return `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')} ${mark}`;
  });
}

/**
 * "नहीं, तेल 180 का था": one amount put right in the cost list she gave just before. The whole list with only that
 * amount changed, or null when the words are anything else.
 */
export function correctedCost(req: Pick<TurnRequest, 'text' | 'state' | 'history' | 'lang'>): Record<string, unknown> | null {
  const els = elements(tokenize(req.text));
  const nums = els.filter(isNum);
  if (nums.length !== 1 || els.length > 9) return null;
  const before = req.history.filter((m) => m.role === 'user').at(-1);
  if (!before) return null;
  const p = plan({ text: before.text, state: req.state, history: [], lang: req.lang });
  if (p.kind !== 'tool' || p.tool !== 'price_batch' || !p.input.hours || !p.input.units) return null;
  const lines = p.input.lines as { label: string; amount: number }[];
  const words = els.filter(isWord).map((e) => skeleton(e.w));
  const hit = lines.filter((l) => words.includes(skeleton(l.label)));
  const rest = els.filter((e) => isWord(e) && !STOP.has(e.w) && !NO.has(e.w) && skeleton(e.w) !== (hit[0] && skeleton(hit[0].label)) && !/^(?:tha|thi|the|था|थी|थे|hai|है|nahi|nahin|नहीं|galat|गलत|sahi|सही|karo|kar|do|कर|दो|करो|hoga|होगा|wala|arre|अरे|sorry|matlab|मतलब|ji|जी)$/iu.test(e.w));
  if (hit.length !== 1 || rest.length) return null;
  return { ...p.input, lines: lines.map((l) => (l === hit[0] ? { ...l, amount: nums[0].num } : l)) };
}

export function extractTime(text: string): { time?: string; rest: string } {
  const t = hourInDigits(asciiDigits(text));
  const m =
    /(\d{1,2})(?::(\d{2}))?\s*(बजे|baje|बजकर|o'?clock|pm|am|p\.m\.|a\.m\.)/i.exec(t) ?? /(?:^|\s)(\d{1,2}):(\d{2})(?=\s|,|$)()/.exec(t);
  if (!m) return { rest: text };
  let h = Number(m[1]);
  const min = m[2] ?? '00';
  const mark = (m[3] ?? '').toLowerCase().replace(/\./g, '');
  const low = norm(t);
  if (mark === 'pm' && h < 12) h += 12;
  else if (mark === 'am' && h === 12) h = 0;
  else if (mark !== 'am' && mark !== 'pm' && mark !== '') {
    const morning = /सुबह|सवेरे|subah|morning/.test(low);
    const later = /दोपहर|शाम|रात|dopahar|dopahr|shaam|sham|raat|afternoon|evening|night/.test(low);
    if (!morning && h < 12 && (later || h <= 7)) h += 12;
  }
  if (h > 23) return { rest: text };
  const rest = (t.slice(0, m.index) + ' ' + t.slice(m.index + m[0].length)).replace(/सुबह|सवेरे|दोपहर|शाम|रात/g, ' ');
  return { time: `${String(h).padStart(2, '0')}:${min}`, rest };
}

/** A day word in her answer ("रविवार", "kal"), as the key add_order takes, or undefined. */
export function dayWord(text: string): string | undefined {
  for (const w of norm(text).split(/[\s,।.?!]+/)) if (DAYS[w]) return DAYS[w];
  return undefined;
}

function cleanName(words: { w: string; raw: string }[]): string {
  const kept = words.filter((x) => !DAYS[x.w] && !ADVANCE.has(x.w));
  while (kept.length && (LEAD.has(kept[0].w) || STOP.has(kept[0].w))) kept.shift();
  while (kept.length && (STOP.has(kept[kept.length - 1].w) || NE.has(kept[kept.length - 1].w) || /^(wants|needs|ordered|चाहिए|chahiye|has|have)$/.test(kept[kept.length - 1].w))) kept.pop();
  return kept.map((x) => x.raw).join(' ');
}

/** The item she named, in whichever script she said it, and her words without it. */
function itemIn(text: string, state: State): { item: State['items'][number]; rest: string } | null {
  const words = text.trim().split(/\s+/);
  const bare = words.map((w) => w.replace(/[,.!?।]+$/u, ''));
  for (const item of state.items.slice().sort((a, b) => b.name.length - a.name.length)) {
    const n = item.name.trim().split(/\s+/).length;
    const sk = skeleton(item.name);
    for (let i = 0; i + n <= words.length; i++) {
      const said = bare.slice(i, i + n).join(' ');
      if (norm(said) === norm(item.name) || (sk.length >= 2 && skeleton(said) === sk)) return { item, rest: [...words.slice(0, i), ...words.slice(i + n)].join(' ') };
    }
  }
  return null;
}

function parseOrder(text: string, state: State): Plan | null {
  const duration = state.profile?.kind === 'service' && /(\d+(?:\.\d+)?|one|two|ek|do|एक|दो)\s*(?:hours?|hrs?|ghante|ghanta|घंटे|घंटा)/iu.exec(asciiDigits(text));
  const { time, rest } = extractTime(duration ? asciiDigits(text).replace(duration[0], ' ') : text);
  const els = elements(tokenize(rest));
  const firstNum = els.findIndex(isNum);
  const firstSeg = els.length ? els[0].seg : 0;
  const head = els.filter((e, i) => (firstNum < 0 || i < firstNum) && e.seg === firstSeg && isWord(e)) as { w: string; raw: string; seg: number }[];
  const found = state.profile?.kind === 'service' ? itemIn(rest, state) : null;
  const service = time ? found : null;
  const customer = service
    ? cleanName(elements(tokenize(service.rest)).filter(isWord)
      .filter(e => !/^(shaam|sham|subah|dopahar|raat|morning|evening|cash|upi|nakad|नकद|यूपीआई|mila|mile|diya|diye|मिला|मिले|दिया|दिए)$/i.test(e.w)))
    : cleanName(head);
  if (!customer) return null;
  let qty: number | undefined;
  let unitWord: string | undefined;
  let advance: number | undefined;
  let total: number | undefined;
  for (let k = 0; k < els.length; k++) {
    const e = els[k];
    if (!isNum(e)) continue;
    const at = (j: number) => (els[j] && els[j].seg === e.seg ? els[j] : undefined);
    const prev = at(k - 1);
    const nx = at(k + 1);
    const nx2 = at(k + 2);
    const near = [prev, nx, nx2].filter(isWord).map((x) => x.w);
    if (near.some((w) => ADVANCE.has(w)) || (isWord(nx) && (/^(दे|de)$/.test(nx.w) || GAVE.has(nx.w)))) advance = advance ?? e.num;
    else if (near.slice(0, 2).some((w) => TOTALW.has(w))) total = total ?? e.num;
    else if (qty === undefined) {
      qty = e.num;
      if (isWord(nx) && !STOP.has(nx.w) && !DAYS[nx.w]) unitWord = nx.raw;
    } else if (advance === undefined && k === els.length - 1) advance = e.num;
  }
  const dayEl = els.find((e) => isWord(e) && DAYS[e.w]) as { w: string } | undefined;
  const low = norm(rest);
  const named = found?.item ?? state.items.filter((i) => low.includes(norm(i.name))).sort((a, b) => b.name.length - a.name.length)[0];
  const tail = els.filter((e) => isWord(e) && e.seg !== firstSeg && !STOP.has(e.w) && !DAYS[e.w] && !ADVANCE.has(e.w)) as { raw: string }[];
  const item = named ?? unitItem(state, unitWord) ?? tail.map((t) => findItem(state, t.raw)).find(Boolean) ?? (state.items.length === 1 ? state.items[0] : null);
  return {
    kind: 'tool',
    tool: 'add_order',
    input: {
      customer,
      item: item?.name ?? unitWord ?? tail[0]?.raw ?? '',
      ...(qty !== undefined ? { qty } : {}),
      day: dayEl ? DAYS[dayEl.w] : 'today',
      ...(time ? { time } : {}),
      ...(time && duration ? { hours: Number(duration[1]) || (/^(one|ek|एक)$/iu.test(duration[1]) ? 1 : 2) } : {}),
      ...(methodOf(text) ? { method: methodOf(text) } : {}),
      ...(total !== undefined ? { total } : {}),
      ...(advance !== undefined ? { advance } : {}),
    },
  };
}

function methodOf(text: string) {
  if (/\bupi\b|यूपीआई/i.test(text)) return 'upi';
  if (/\b(cash|nakad)\b|नकद/i.test(text)) return 'cash';
  return undefined;
}

function parsePayment(text: string, state: State): Plan | null {
  const els = elements(tokenize(text));
  const words = els.filter(isWord);
  const amount = els.find(isNum)?.num;
  const full = amount === undefined && words.some((x) => FULL.has(x.w));
  if (amount === undefined && !full) return null;
  // "ek kurte ka order kar diya" holds a one and a "diya", and is no payment of ₹1.
  if (amount !== undefined && amount < 10 && !/₹|\brs\b|rupa?[iy]|rupee|रुप|रु\./iu.test(text)) return null;
  const idx = (pred: (w: string) => boolean) => els.findIndex((e) => isWord(e) && pred(e.w));
  let nameEls: El[] = [];
  const ne = idx((w) => NE.has(w));
  const paid = idx((w) => /^(paid|gave|pays|has)$/.test(w));
  const from = idx((w) => w === 'from');
  const se = idx((w) => w === 'से' || w === 'se');
  if (ne > 0) nameEls = els.slice(0, ne);
  else if (paid > 0) nameEls = els.slice(0, paid);
  else if (from >= 0) nameEls = els.slice(from + 1);
  else if (se > 0) nameEls = els.slice(0, se);
  let customer = cleanName(nameEls.filter(isWord).filter((x) => !GAVE.has(x.w) && !FULL.has(x.w)));
  if (!customer) {
    const owing = customersCard(state).rows.filter((r) => r.balance > 0);
    if (owing.length !== 1) return { kind: 'say', line: 'hint_payment', chips: ['who_owes'] };
    customer = owing[0].name;
  }
  return { kind: 'tool', tool: 'record_payment', input: { customer, method: methodOf(text), ...(full ? { full: true } : { amount }) } };
}

function parseProfile(text: string): Plan | null {
  const t = text.normalize('NFC').replace(/[।.!]+\s*$/u, '').trim();
  const nameM = /(?:मेरा नाम|मैं|मै|mera naam|my name is|i am|i'm|this is|main|mai)\s+([^\s,]+)/iu.exec(t);
  if (!nameM) return null;
  const name = nameM[1];
  const townM = /([^\s,]+)\s+(?:से|se)(?=[\s,]|$)/iu.exec(t) ?? /from\s+([^\s,.]+)/i.exec(t) ?? /([^\s,]+)\s+(?:में|mein|me)\s+(?:रहती|rehti|rahti)/iu.exec(t);
  const town = townM && townM[1] !== name ? townM[1] : '';
  const cut = Math.max(nameM.index + nameM[0].length, townM ? townM.index + townM[0].length : 0);
  let work = t.slice(cut);
  work = work
    .replace(/^[\s,]*(?:हूँ|हूं|hoon|hun|hu)?[\s,]*(?:और|aur|and)?\s*/iu, '')
    .replace(/^(?:मैं|main|i)\s+/iu, '')
    .replace(/^(?:make|sell|do|bake|stitch)s?\s+/i, '')
    .replace(/\s*(?:बनाती|बनाता|बेचती|करती|लगाती|सिलती|banati|banata|bechti|karti|lagati|silti)\s*(?:हूँ|हूं|hoon|hun|hu)?\s*$/iu, '')
    .replace(/\s*(?:का काम|ka kaam)\s*$/iu, '')
    .replace(/\s*(?:हूँ|हूं|hoon|hun|hu)\s*$/iu, '')
    .replace(/^[\s,]+|[\s,]+$/g, '');
  const kind = SERVICE.test(norm(work)) ? 'service' : 'goods';
  return { kind: 'tool', tool: 'save_profile', input: { name, ...(town ? { town } : {}), ...(work ? { work } : {}), kind } };
}

/** Her earlier sentence plus the bare answers to the brain's own questions. */
function pendingCost(req: TurnRequest): Plan | null {
  const h = priorHistory(req);
  const over: { units?: number; unit?: string; hours?: number } = {};
  let cur = req.text;
  let k = h.length - 1;
  let found = false;
  while (k >= 1 && h[k].role === 'assistant' && h[k - 1].role === 'user') {
    const slot = isLine('ask_units', h[k].text) ? 'units' : isLine('ask_hours', h[k].text) ? 'hours' : null;
    if (!slot) break;
    const els = elements(tokenize(cur));
    const i = els.findIndex(isNum);
    if (i < 0) return null;
    const n = (els[i] as { num: number }).num;
    if (slot === 'hours') over.hours = n;
    else {
      over.units = n;
      const nx = els[i + 1];
      if (isWord(nx) && !STOP.has(nx.w) && !MADE.has(nx.w)) over.unit = nx.raw;
    }
    found = true;
    cur = h[k - 1].text;
    k -= 2;
  }
  return found ? parseCost(cur, req.state, over, req.lang) : null;
}

/** History without the current message, in case the browser already appended it. */
export function priorHistory(req: Pick<TurnRequest, 'history' | 'text'>): TurnRequest['history'] {
  const h = req.history.filter((m) => m.text.trim());
  const last = h[h.length - 1];
  return last && last.role === 'user' && last.text.trim() === req.text.trim() ? h.slice(0, -1) : h;
}

const HELP_CHIPS: ChipKey[] = ['work_price', 'new_order', 'month_account'];

// -------------------------------------------------------------------------- plan
/** What the rule parser would do with this sentence. Pure, so tests can check the tool and arguments. */
export function plan(req: Pick<TurnRequest, 'text' | 'state' | 'history' | 'lang'> & Partial<TurnRequest>): Plan {
  const state = req.state;
  const text = req.text.trim();
  const say = (l: LineKey, chips: ChipKey[] = HELP_CHIPS): Plan => ({ kind: 'say', line: l, chips });
  const tool = (t: ToolName, input: Record<string, unknown>): Plan => ({ kind: 'tool', tool: t, input });
  if (!text) return say(state.profile ? 'unsure' : 'first', state.profile ? HELP_CHIPS : []);

  const detail = asciiDigits(text).match(/^(?:ye\s+|ये\s+)?(.+?)\s+(?:ka|ki|का|की)\s+(.+)$/iu);
  if (detail && !req.photo) {
    const [, customer, body] = detail;
    const fields = [...body.matchAll(/(?:^|[\s,:])(seena|kamar|lambai|baazu|chest|waist|length|sleeve|सीना|कमर|लंबाई|बाज़ू)\s*[:=]?\s*(\d+(?:\.\d+)?)(?:\s*(cm|inches|inch|इंच))?(?=$|[\s,।!?]|\.(?!\d))/giu)]
      .map(m => ({ label: m[1], value: [m[2], m[3]].filter(Boolean).join(' ') }));
    if (fields.length && /naap|नाप|kar do|कर दो|save/i.test(body)) return tool('customer_details', { customer, fields });
    if (/^(?:naap|नाप|details)(?:\s+(?:dena|do|dikhao|देना|दिखाओ|दो))?[.!।]?$/iu.test(body.trim())) return tool('customer_details', { customer });
  }
  const b = BUSINESS[req.lang];
  const phrase = asciiDigits(text).replace(/[.!।?]+$/,'').trim();
  const settlement = phrase.match(/^(.+?)(?: #(\d+))?$/);
  if (settlement && [b.kept,b.returned].some(k=>k.toLowerCase()===settlement[1].toLowerCase())) {
    const pending = state.orders.filter(o=>o.status==='cancelled' && o.refundDue && (!settlement[2] || o.id===Number(settlement[2])));
    if (pending.length!==1) return say('unsure');
    return tool('update_order',{id:pending[0].id,action:settlement[1].toLowerCase()===b.kept.toLowerCase()?'keep':'refund'});
  }
  const rate = phrase.match(/^(.{1,60}?)\s+(?:ka rate|ki keemat|का रेट|की कीमत|rate|price)\s+₹?\s*(\d+)$/i);
  if(rate) return tool('set_price',{item:rate[1],price:Number(rate[2])});
  // "Facial 350 kar do": a new price for something on her list.
  const reprice = phrase.match(/^(.{2,40}?)\s+(?:(?:ka|ki|का|की)\s+(?:rate|daam|price|रेट|दाम)\s+)?₹?\s*(\d{1,6})\s*(?:rupaye|rupees|रुपये|रुपए)?\s*(?:kar\s*do|kar\s*dijiye|kar\s*dena|karo|rakho|rakh\s*do|कर\s*दो|कर\s*दीजिए|कर\s*देना|करो|रखो|रख\s*दो)(?=$|[\s,.।])/iu);
  const onList = reprice && !req.photo ? itemIn(reprice[1], state) : null;
  if (reprice && onList && !onList.rest.trim()) return tool('set_price', { item: onList.item.name, price: Number(reprice[2]) });
  if (state.profile && /^(talk normally,? yaar|casual|tum se baat karo|तुम से बात करो)$/i.test(phrase)) return tool('save_profile',{tone:'casual'});
  if (state.profile && /^(aap se baat karo|आप से बात करो|respectful)$/i.test(phrase)) return tool('save_profile',{tone:'respectful'});
  if (state.profile && /^[a-z0-9._-]+@[a-z]{2,}$/i.test(phrase)) return tool('save_profile',{upi:phrase});
  const account = phrase.match(/^(.+?) (?:ka khata|का खाता|का हिसाब)(?: dikhao| दिखाओ)?$/i);
  if (account && state.orders.some(o=>o.customer.toLowerCase().includes(account[1].toLowerCase()))) return tool('business_report',{view:'statement',customer:account[1]});
  const cancel=phrase.match(/^(.+?) (?:ki|ka|की|का) (?:booking|order|बुकिंग|ऑर्डर) (?:cancel|कैंसिल|रद्द)(?: kar do| कर दो)?$/iu);
  if(cancel) return tool('update_order',{customer:cancel[1],status:'cancelled'});
  const ready=phrase.match(/^(.+?) (?:ka|ki|का|की) .+? (?:taiyaar|taiyar|ready|तैयार) (?:hai|है)$/iu);
  if(ready) return tool('update_order',{customer:ready[1],action:'ready'});
  const repeat=phrase.match(/^(.+?) (?:ka |का )?(?:pichhli baar jaisa|पिछली बार जैसा|repeat) (kal|aaj|कल|आज|tomorrow|today)$/iu);
  if(repeat) return tool('repeat_order',{customer:repeat[1],day:/^(kal|कल|tomorrow)$/iu.test(repeat[2])?'tomorrow':'today'});
  const receipt=phrase.match(/^(.+?) (?:ki|की) (?:raseed|receipt|रसीद)(?: bana do| बना दो)?$/iu);
  if(receipt) return tool('business_report',{view:'receipt',customer:receipt[1]});
  const returns=phrase.match(/^(.+?) (?:ne|ने) (\d+) .+? (?:wapas kiye|वापस किए|वापस किये)$/iu);
  if(returns) return tool('update_order',{customer:returns[1],action:'return',quantity:Number(returns[2])});
  const supplied=phrase.match(/^(?:(.+?) (?:ko|को) )?(\d+) (?:mein se|में से) (\d+) .+? (?:de diye|दे दिए)$/iu);
  if(supplied) {
    const candidates=state.orders.filter(o=>o.status==='open'&&o.qty===Number(supplied[2])&&(!supplied[1]||o.customer.toLowerCase()===supplied[1].toLowerCase()));
    if(candidates.length!==1)return say('unsure');
    return tool('update_order',{id:candidates[0].id,action:'partial',quantity:Number(supplied[3])});
  }
  const monthlyStart=phrase.match(/^(.+?) (?:ka|का) (.+?) (kal|aaj|कल|आज) (?:se|से),? (?:mahine ka|महीने का) (\d+)$/iu);
  if(monthlyStart)return tool('manage_plan',{customer:monthlyStart[1],item:monthlyStart[2],day:/^(kal|कल)$/iu.test(monthlyStart[3])?'tomorrow':'today',fee:Number(monthlyStart[4]),action:'start'});
  if(/^(?:kisne is mahine nahin diya|किसने इस महीने नहीं दिया|unpaid monthly bills)$/iu.test(phrase))return tool('business_report',{view:'unpaid'});
  if(/^(?:kal ke order ke liye kya laana hai|कल के ऑर्डर के लिए क्या लाना है)$/iu.test(phrase))return tool('business_report',{view:'shopping'});
  const monthly=phrase.match(/^(.+?) (?:ko|को) (?:roz|रोज|रोज़) (.+?)[, ]+\s*(\d+) (?:mahina|महीना|per month)$/iu);
  if(monthly) return tool('manage_plan',{customer:monthly[1],action:'start',item:monthly[2],day:'today',fee:Number(monthly[3])});
  const report = phrase.match(/^(receipt|statement|रसीद)(?: for)?\s+(.+)$/i);
  if (report) return tool('business_report',{view:report[1].toLowerCase()==='statement'?'statement':'receipt',customer:report[2]});
  if (/^(shopping list|खरीदारी की सूची|kal ki shopping list)$/i.test(phrase)) return tool('business_report',{view:'shopping'});
  if (/^(weekly summary|this week|इस हफ़्ते)$/i.test(phrase)) return tool('business_report',{view:'weekly'});
  if (/^(cash and upi|cash upi|cash aur upi)$/i.test(phrase)) return tool('business_report',{view:'methods'});
  const job = phrase.match(/^(cancel|ready|deliver|refund|return|partial)(?: order)?(?: for)?\s+(.+?)(?:\s+(\d+))?$/i);
  if (job && state.orders.some(o=>o.customer.toLowerCase()===job[2].toLowerCase())) {
    const action=job[1].toLowerCase();
    const n=job[3]?Number(job[3]):undefined;
    if (action==='cancel' && !n) return tool('update_order',{customer:job[2],status:'cancelled'});
    if (action==='deliver' && !n) return tool('update_order',{customer:job[2],status:'delivered'});
    if (action==='ready' || action==='partial' || action==='return') return tool('update_order',{customer:job[2],action,quantity:n});
  }
  const expense = asciiDigits(text).match(/^(?:paid\s+)?(rent|electricity bill|travel expense|bijli ka bill|kiraya|बिजली का बिल|किराया|आने-जाने में)\s+₹?\s*(\d+)(?:\s+(?:cash|upi|nakad|नकद|यूपीआई)(?: se| से)?)?[।.!]?$/i);
  if (expense) return tool('record_expense', { note: expense[1], amount: Number(expense[2]), method: methodOf(text) });

  if (state.profile?.kind === 'service') {
    const rows = asciiDigits(text).replace(/(\d),(?=\d{3}\b)/g, '$1').replace(/[.!।]+$/u, '').split(/[,،\n]+/).map(part => {
      const match = part.trim().match(/^(threading|facial|mehndi|mehendi|waxing|haircut|थ्रेडिंग|फेशियल|मेहंदी|वैक्सिंग)\s+(?:₹\s*)?(.+)$/iu);
      if (!match) return null;
      const price = elements(tokenize(match[2]));
      return price.length === 1 && isNum(price[0]) ? { name: match[1], price: price[0].num } : null;
    });
    if (rows.every(Boolean)) return tool('set_rates', { rates: rows });
  }
  const priced = () => lastPricedItem(state);
  const step = (dir: 'up' | 'down', arg?: string): Plan => {
    const it = (arg && findItem(state, arg)) || priced();
    return it ? tool('set_price', { item: it.name, step: dir }) : say('hint_price', ['work_price']);
  };
  const poster = (arg?: string, rateCard = false): Plan => {
    if (rateCard || (!arg && state.profile?.kind === 'service')) return tool('make_poster', { rate_card: true });
    const it = (arg && findItem(state, arg)) || priced();
    return it ? tool('make_poster', { item: it.name }) : say('hint_price', ['work_price']);
  };
  const reminder = (arg?: string): Plan => {
    const due=customersCard(state).rows.filter(r=>r.balance>0);
    if (!arg && due.length>1) return tool('show',{view:'customers'});
    const to = arg || due[0]?.name;
    return to ? tool('draft_message', { customer: to, purpose: 'payment_reminder' }) : say('customers_none', ['new_order']);
  };

  // 1. A tapped chip, in any language.
  const tapped = chipKeyOf(text);
  if (tapped) {
    switch (tapped.key) {
      case 'raise_price': return step('up', tapped.arg);
      case 'lower_price': return step('down', tapped.arg);
      case 'make_poster': return poster(tapped.arg);
      case 'rate_card': return poster(undefined, true);
      case 'reminder': return reminder(tapped.arg);
      case 'payment_received': return say('hint_payment', ['who_owes']);
      case 'new_order': return say('hint_order', []);
      case 'work_price': return say('hint_price', []);
      case 'month_account': return tool('show', { view: 'ledger' });
      case 'who_owes': return tool('show', { view: 'customers' });
      case 'today': return tool('show', { view: 'today' });
      case 'price_list': return tool('show', { view: 'catalog' });
      case 'yes': return say('ok');
      case 'no': return say('no_change');
    }
  }

  const toks = tokenize(text);
  const els = elements(toks);
  const words = new Set(els.filter(isWord).map((e) => e.w));
  const nums = els.filter(isNum).map((e) => e.num);
  const has = (s: Set<string>) => [...words].some((w) => s.has(w));
  const hasDay = [...words].some((w) => DAYS[w] && DAYS[w] !== 'today');
  const hasAnyDay = [...words].some((w) => DAYS[w]);

  // 2. A bare answer to the brain's own question.
  if (nums.length && toks.length <= 4) {
    const p = pendingCost(req as TurnRequest);
    if (p) return p;
  }
  // 2b. Small talk: answered kindly, never with "I did not understand".
  if (!nums.length) {
    if (WHO_ARE_YOU.test(text)) return say('whoami');
    if (THANKS.test(text) && toks.length <= 6) return say('thanks', ['today', 'month_account']);
    if (TIRED.test(norm(text)) && toks.length <= 10) return say('tired', ['today', 'who_owes']);
    if (state.profile && toks.length <= 4 && toks.every((t) => HELLO.has(t.n)) && toks.some((t) => !/^(जी|ji|साथी|saathi|sathi)$/.test(t.n))) return say('hello');
  }
  // 3. Yes and no.
  if (toks.length <= 3 && toks.every((t) => YES.has(t.n))) return say('ok');
  if (toks.length <= 3 && toks.every((t) => NO.has(t.n) || YES.has(t.n)) && toks.some((t) => NO.has(t.n))) return say('no_change');
  // 4. She introduces herself.
  if (!state.profile) {
    const p = parseProfile(text);
    if (p) return p;
  }
  // 5. Undo.
  if (has(UNDO) && toks.length <= 4) return tool('undo', {});
  // 6. Price up or down, posters, reminders.
  if (has(PRICEW) && (has(UP) || has(DOWN)) && nums.length === 0) {
    const named = state.items.find((i) => norm(text).includes(norm(i.name)));
    return step(has(UP) ? 'up' : 'down', named?.name);
  }
  if (has(POSTER)) {
    const named = state.items.find((i) => norm(text).includes(norm(i.name)));
    return poster(named?.name, has(PRICEW) && has(LISTW));
  }
  if (has(LISTW) && has(PRICEW) && [...words].some((w) => /^(बनाओ|बना|banao|make)$/.test(w))) return poster(undefined, true);
  if (has(REMIND)) {
    const named = customersCard(state).rows.find((r) => norm(text).includes(norm(r.name)));
    return reminder(named?.name);
  }
  if (state.profile?.kind === 'service' && hasAnyDay && extractTime(text).time) {
    return parseOrder(text, state) ?? say('hint_order');
  }
  // 7. A cost list that says how many were made or how long it took.
  if (nums.length && (has(MADE) || has(HOURS)) && !has(ADVANCE)) {
    const p = parseCost(text, state, {}, req.lang);
    if (p) return p;
  }
  // 8. A payment.
  const gave = has(GAVE) || [...words].some((w) => /^(दे|de)$/.test(w));
  const payment = ((has(NE) && gave) || [...words].some((w) => /^(paid|gave)$/.test(w)) || (has(SE) && has(GAVE)) || (has(FULL) && [...words].some((w) => /^(पैसे|पैसा|paise|paisa|payment|भुगतान)$/.test(w)))) && !has(ADVANCE) && !hasDay && !has(KO);
  if (payment) {
    const p = parsePayment(text, state);
    if (p) return p;
  }
  // 9. An order.
  if ((hasAnyDay || has(ADVANCE)) && (nums.length || toks.some((t) => t.seg > 0))) {
    const p = parseOrder(text, state);
    if (p) return p;
  }
  // 10. Views.
  if (has(LEDGER)) return tool('show', { view: 'ledger' });
  if (has(CUSTOMERS) || (has(WHO) && has(OWED))) return tool('show', { view: 'customers' });
  if ((has(PRICEW) && (has(LISTW) || toks.length <= 2)) || (has(LISTW) && toks.length <= 2)) return tool('show', { view: 'catalog' });
  if (has(WEEK)) return tool('show', { view: 'week' });
  if (hasAnyDay && !nums.length && (toks.length <= 2 || (toks.length <= 6 && has(WORKW)))) return tool('show', { view: 'today' });
  // 11. A bare cost list: ask for what is missing.
  if (nums.length >= 2) {
    const p = parseCost(text, state, {}, req.lang);
    if (p) return p;
  }
  if (state.profile) {
    const p = /(?:मेरा नाम|mera naam|my name is)/iu.test(text) ? parseProfile(text) : null;
    if (p) return p;
  }
  return say(state.profile ? 'unsure' : 'first', state.profile ? HELP_CHIPS : []);
}

// -------------------------------------------------------------------------- turn
export type BrainTrace = { plan: Plan; say: string; state: State; wrote: boolean };

/** Runs one turn through the rule parser, emitting the same events as the agent. */
export function brainTurn(req: TurnRequest, emit: (e: TurnEvent) => void): BrainTrace {
  const ctx: Ctx = { today: req.today, now: req.now, lang: req.lang, undoState: req.undoState, activity: req.activity };
  let p: Plan;
  try {
    p = plan(req);
  } catch (e) {
    console.error('[saathi] brain could not parse');
    p = { kind: 'say', line: 'retry', chips: [] };
  }
  if (req.photo && !(p.kind === 'tool' && p.tool === 'make_poster')) {
    const say = ACTIVITY[req.lang].vision;
    emit({ type: 'say', text: say });
    emit({ type: 'chips', chips: [] });
    emit({ type: 'state', state: req.state, wrote: false });
    return { plan: { kind: 'say', line: 'retry', chips: [] }, say, state: req.state, wrote: false };
  }
  const chipsOf = (keys: ChipKey[]): Chip[] => keys.slice(0, 3).map((k) => chip(k, req.lang));
  // Her words pick the wording; the turn number shifts it, so saying the same thing twice is not answered twice the same.
  const seed = `${req.text.trim()}|${req.history.length}`;
  if (p.kind === 'say') {
    const say = p.line==='whoami' && req.state.profile?.assistant
      ? fill(PERSONAL[req.lang].intro,{name:req.state.profile.assistant}).split(/[.।]/)[0]
      : line(p.line, req.lang, p.vars, seed);
    emit({ type: 'say', text: say });
    emit({ type: 'chips', chips: chipsOf(p.chips) });
    emit({ type: 'state', state: req.state, wrote: false });
    return { plan: p, say, state: req.state, wrote: false };
  }
  emit({ type: 'doing', tool: p.tool });
  const out = runTool(p.tool, req.state, p.input, ctx);
  let say: string;
  let chips: Chip[];
  if (out.result.error !== undefined || !out.card) {
    say = out.ask?.question ?? out.errorLine ?? line('unsure', req.lang, {}, seed);
    chips = out.ask?.options.map(label=>({label})) ?? chipsOf(HELP_CHIPS);
  } else {
    emit({ type: 'card', card: out.card, tool: p.tool });
    say =
      p.tool === 'save_profile'
        ? line('welcome', req.lang, { name: out.state.profile?.name ?? '' }, seed)
        : p.tool === 'undo'
          ? line('undone', req.lang, {}, seed)
          : fallbackLine(out.card, req.lang, { today: req.today, seed });
    chips = (out.chips ?? []).slice(0, 3);
  }
  const wrote = out.state !== req.state;
  emit({ type: 'say', text: say });
  emit({ type: 'chips', chips });
  emit({ type: 'state', state: out.state, wrote });
  return { plan: p, say, state: out.state, wrote };
}
