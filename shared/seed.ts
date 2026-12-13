// Demo shops. Dates are relative to the day it loads. Names, items and units come in the
// app's language, so an English or Tamil screen never shows Hindi shop data; amounts are identical.
import type { Lang, State } from './types.js';
import { addDays, resolveDay } from './dates.js';
import { DEFAULT_LANG, withHl } from './types.js';

export function itemId(name: string): string {
  return name.trim().toLocaleLowerCase().replace(/\s+/g, '-');
}

type SunitaWords = {
  name: string;
  town: string;
  item: string;
  unit: string;
  lines: [mango: string, oil: string, spices: string, jars: string];
  customers: [meena: string, gupta: string, verma: string];
};
type RitaWords = {
  name: string;
  town: string;
  work: string;
  items: [threading: string, eyebrows: string, facial: string, bridal: string];
  customer: string;
  makeup: string;
};
type RekhaWords = { name: string; town: string; work: string; item: string; customer: string };
export type Shop = 'sunita' | 'rita' | 'rekha';
export const SHOPS: Shop[] = ['rita', 'rekha', 'sunita'];

// शर्मा आंटी / Sharma aunty is deliberately not a seeded customer: the demo script adds her order by voice.
const SUNITA: Record<Lang, SunitaWords> = withHl({
  hi: { name: 'सुनीता', town: 'करनाल', item: 'आम का अचार', unit: 'जार', lines: ['आम', 'तेल', 'मसाला', 'जार'], customers: ['मीना', 'गुप्ता जी', 'वर्मा जी'] },
  en: { name: 'Sunita', town: 'Karnal', item: 'Mango pickle', unit: 'jar', lines: ['Mango', 'Oil', 'Spices', 'Jars'], customers: ['Meena', 'Gupta ji', 'Verma ji'] },
  mr: { name: 'सुनीता', town: 'करनाल', item: 'कैरीचं लोणचं', unit: 'जार', lines: ['कैरी', 'तेल', 'मसाला', 'जार'], customers: ['मीना', 'गुप्ता जी', 'वर्मा जी'] },
  gu: { name: 'સુનીતા', town: 'કરનાલ', item: 'કેરીનું અથાણું', unit: 'જાર', lines: ['કેરી', 'તેલ', 'મસાલો', 'જાર'], customers: ['મીના', 'ગુપ્તા જી', 'વર્મા જી'] },
  pa: { name: 'ਸੁਨੀਤਾ', town: 'ਕਰਨਾਲ', item: 'ਅੰਬ ਦਾ ਅਚਾਰ', unit: 'ਜਾਰ', lines: ['ਅੰਬ', 'ਤੇਲ', 'ਮਸਾਲਾ', 'ਜਾਰ'], customers: ['ਮੀਨਾ', 'ਗੁਪਤਾ ਜੀ', 'ਵਰਮਾ ਜੀ'] },
  ta: { name: 'சுனிதா', town: 'கர்னால்', item: 'மாங்காய் ஊறுகாய்', unit: 'ஜார்', lines: ['மாங்காய்', 'எண்ணெய்', 'மசாலா', 'ஜார்'], customers: ['மீனா', 'குப்தா ஜி', 'வர்மா ஜி'] },
  te: { name: 'సునీత', town: 'కర్నాల్', item: 'మామిడి ఊరగాయ', unit: 'జార్', lines: ['మామిడి', 'నూనె', 'మసాలా', 'జార్లు'], customers: ['మీనా', 'గుప్తా గారు', 'వర్మా గారు'] },
});

const RITA: Record<Lang, RitaWords> = withHl({
  hi: { name: 'रीता', town: 'पानीपत', work: 'मेहंदी और पार्लर', items: ['थ्रेडिंग', 'आइब्रो', 'फेशियल', 'दुल्हन मेहंदी'], customer: 'कविता', makeup: 'दुल्हन मेकअप' },
  en: { name: 'Rita', town: 'Panipat', work: 'Mehndi and parlour', items: ['Threading', 'Eyebrows', 'Facial', 'Bridal mehndi'], customer: 'Kavita', makeup: 'Bridal makeup' },
  mr: { name: 'रीता', town: 'पानिपत', work: 'मेहंदी आणि पार्लर', items: ['थ्रेडिंग', 'आयब्रो', 'फेशियल', 'नवरीची मेहंदी'], customer: 'कविता', makeup: 'नवरीचा मेकअप' },
  gu: { name: 'રીતા', town: 'પાણીપત', work: 'મહેંદી અને પાર્લર', items: ['થ્રેડિંગ', 'આઇબ્રો', 'ફેશિયલ', 'દુલ્હન મહેંદી'], customer: 'કવિતા', makeup: 'દુલ્હન મેકઅપ' },
  pa: { name: 'ਰੀਤਾ', town: 'ਪਾਣੀਪਤ', work: 'ਮਹਿੰਦੀ ਅਤੇ ਪਾਰਲਰ', items: ['ਥ੍ਰੈਡਿੰਗ', 'ਆਈਬ੍ਰੋ', 'ਫੇਸ਼ੀਅਲ', 'ਦੁਲਹਨ ਮਹਿੰਦੀ'], customer: 'ਕਵਿਤਾ', makeup: 'ਦੁਲਹਨ ਮੇਕਅੱਪ' },
  ta: { name: 'ரீட்டா', town: 'பானிபட்', work: 'மெஹந்தி மற்றும் பார்லர்', items: ['த்ரெடிங்', 'புருவம்', 'ஃபேஷியல்', 'மணப்பெண் மெஹந்தி'], customer: 'கவிதா', makeup: 'மணப்பெண் மேக்கப்' },
  te: { name: 'రీటా', town: 'పానిపట్', work: 'మెహందీ మరియు పార్లర్', items: ['థ్రెడింగ్', 'ఐబ్రోస్', 'ఫేషియల్', 'పెళ్లికూతురు మెహందీ'], customer: 'కవిత', makeup: 'పెళ్లికూతురు మేకప్' },
});

// Rekha Tailors. Sharma ji's suit is due in two days, so the nudge waits for her when she opens the app.
const REKHA: Record<Lang, RekhaWords> = withHl({
  hi: { name: 'रेखा', town: 'रोहतक', work: 'सिलाई', item: 'सूट', customer: 'शर्मा जी' },
  en: { name: 'Rekha', town: 'Rohtak', work: 'Tailoring', item: 'Suit', customer: 'Sharma ji' },
  mr: { name: 'रेखा', town: 'रोहतक', work: 'शिवणकाम', item: 'सूट', customer: 'शर्मा जी' },
  gu: { name: 'રેખા', town: 'રોહતક', work: 'સિલાઈ', item: 'સૂટ', customer: 'શર્મા જી' },
  pa: { name: 'ਰੇਖਾ', town: 'ਰੋਹਤਕ', work: 'ਸਿਲਾਈ', item: 'ਸੂਟ', customer: 'ਸ਼ਰਮਾ ਜੀ' },
  ta: { name: 'ரேகா', town: 'ரோஹ்தக்', work: 'தையல்', item: 'சூட்', customer: 'ஷர்மா ஜி' },
  te: { name: 'రేఖ', town: 'రోహ్‌తక్', work: 'కుట్టుపని', item: 'సూట్', customer: 'శర్మ గారు' },
});

/** A filled demo shop. `lang` picks the script of its names, items and units; Hindi when omitted. */
export function seedShop(which: Shop, today: string, lang: Lang = DEFAULT_LANG): State {
  // Five weeks in, so the weekly fee is worked out rather than waived for a new shop.
  const started = addDays(today, -35);
  if (which === 'rekha') {
    const w = REKHA[lang] ?? REKHA.hi;
    return {
      profile: { name: w.name, town: w.town, work: w.work, kind: 'service', schedule: 'deadline', upi: 'rekha@upi', started },
      items: [{ id: itemId(w.item), name: w.item, unit: '', price: 800 }],
      orders: [{ id: 1, customer: w.customer, item: w.item, qty: 1, due: addDays(today, 2), created: addDays(today, -3), total: 800, paid: 300, status: 'open' }],
      ledger: [{ id: 'e1', date: addDays(today, -3), kind: 'in', amount: 300, note: `${w.customer} · ${w.item}`, orderId: 1 }],
      nextOrderId: 2,
    };
  }
  if (which === 'rita') {
    const w = RITA[lang] ?? RITA.hi;
    const rate = (name: string, price: number, hours?: number) => ({
      id: itemId(name),
      name,
      unit: '',
      price,
      ...(hours ? { sheet: { units: 1, hours, marginPct: 0, lines: [] } } : {}),
    });
    const [threading, eyebrows, facial, bridal] = w.items;
    return {
      profile: { name: w.name, town: w.town, work: w.work, kind: 'service', upi: 'rita@upi', started },
      // Dulhan mehndi takes 4 hours, so a booking at 6 clashes with one at 5.
      items: [rate(threading, 30), rate(eyebrows, 30), rate(facial, 300), rate(bridal, 2000, 4)],
      // Kavita ji's bridal makeup was last week and nothing is paid yet: ₹2,000 to settle in the demo.
      orders: [{ id: 1, customer: w.customer, item: w.makeup, qty: 1, due: addDays(today, -7), created: addDays(today, -7), time: '16:00', hours: 3, total: 2000, paid: 0, status: 'delivered' }],
      ledger: [],
      nextOrderId: 2,
    };
  }

  const w = SUNITA[lang] ?? SUNITA.hi;
  const saturday = resolveDay('sat', today) ?? addDays(today, 5);
  // Three days ago, but never before the 1st, so this month's figures always include the batch.
  const threeAgo = addDays(today, -3);
  const batchDay = threeAgo.slice(0, 7) === today.slice(0, 7) ? threeAgo : `${today.slice(0, 7)}-01`;
  const name = w.item;
  const [meena, gupta, verma] = w.customers;
  const [mango, oil, spices, jars] = w.lines;
  return {
    profile: { name: w.name, town: w.town, work: name, kind: 'goods', upi: 'sunita@upi', started },
    items: [
      {
        id: itemId(name),
        name,
        unit: w.unit,
        price: 40,
        unitCost: 30,
        sheet: {
          units: 40,
          hours: 4,
          marginPct: 30,
          lines: [
            { label: mango, amount: 400 },
            { label: oil, amount: 180 },
            { label: spices, amount: 150 },
            { label: jars, amount: 470, packing: true },
          ],
        },
      },
    ],
    orders: [
      { id: 1, customer: meena, item: name, qty: 3, due: today, total: 120, paid: 120, status: 'open' },
      { id: 2, customer: gupta, item: name, qty: 5, due: addDays(today, 1), total: 200, paid: 0, status: 'open' },
      { id: 3, customer: verma, item: name, qty: 10, due: saturday, total: 400, paid: 200, status: 'open' },
    ],
    ledger: [
      { id: `out:${itemId(name)}:${batchDay}`, date: batchDay, kind: 'out', amount: 1200, note: `${name} · 40 ${w.unit}` },
      { id: 'e2', date: today, kind: 'in', amount: 120, note: `${meena} · ${name}`, orderId: 1 },
      { id: 'e3', date: today, kind: 'in', amount: 200, note: `${verma} · ${name}`, orderId: 3 },
    ],
    nextOrderId: 4,
  };
}
