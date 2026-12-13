// Ready-made shops: a parlour, a tailor and an achaar maker. Dates are relative to the day it loads. Names, items
// and units come in the app's language, so an English or Tamil screen never shows Hindi shop data; amounts are identical.
import type { Lang, Order, Entry, State } from './types.js';
import { DEFAULT_LANG, withHl } from './types.js';
import { addDays, resolveDay, weekdayOf } from './dates.js';
import { NAAP_NAMES } from './naap.js';

export type ShopKey = 'rita' | 'rekha' | 'sunita';
/** In the order they are offered: parlour, tailor, achaar. */
export const SHOPS: readonly ShopKey[] = ['rita', 'rekha', 'sunita'];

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
  /** This week's buyers and the two other pickles she sells. */
  regulars: [string, string, string, string, string, string];
  others: [lime: string, chilli: string];
};
type RitaWords = {
  name: string;
  town: string;
  work: string;
  items: [threading: string, eyebrows: string, facial: string, bridal: string];
  makeup: string;
  customer: string;
  /** Earlier clients, all paid. */
  clients: [string, string, string, string, string, string];
};
type RekhaWords = {
  name: string;
  town: string;
  work: string;
  items: [suit: string, blouse: string, kurti: string, salwar: string];
  customers: [sharma: string, gupta: string];
  /** Earlier customers, all delivered and paid. */
  past: [string, string, string, string];
};

// शर्मा आंटी / Sharma aunty is deliberately not a customer here: her order is added by voice.
const SUNITA: Record<Lang, SunitaWords> = withHl({
  hi: { name: 'सुनीता', town: 'करनाल', item: 'आम का अचार', unit: 'जार', lines: ['आम', 'तेल', 'मसाला', 'जार'], customers: ['मीना', 'गुप्ता जी', 'वर्मा जी'],
    regulars: ['रानी जी', 'सरोज जी', 'कमला जी', 'उषा जी', 'बबीता', 'जसलीन जी'], others: ['नींबू का अचार', 'हरी मिर्च का अचार'] },
  en: { name: 'Sunita', town: 'Karnal', item: 'Mango pickle', unit: 'jar', lines: ['Mango', 'Oil', 'Spices', 'Jars'], customers: ['Meena', 'Gupta ji', 'Verma ji'],
    regulars: ['Rani ji', 'Saroj ji', 'Kamla ji', 'Usha ji', 'Babita', 'Jasleen ji'], others: ['Lime pickle', 'Green chilli pickle'] },
  mr: { name: 'सुनीता', town: 'करनाल', item: 'कैरीचं लोणचं', unit: 'जार', lines: ['कैरी', 'तेल', 'मसाला', 'जार'], customers: ['मीना', 'गुप्ता जी', 'वर्मा जी'],
    regulars: ['राणी ताई', 'सरोज ताई', 'कमला ताई', 'उषा ताई', 'बबिता', 'जसलीन ताई'], others: ['लिंबाचं लोणचं', 'हिरव्या मिरचीचं लोणचं'] },
  gu: { name: 'સુનીતા', town: 'કરનાલ', item: 'કેરીનું અથાણું', unit: 'જાર', lines: ['કેરી', 'તેલ', 'મસાલો', 'જાર'], customers: ['મીના', 'ગુપ્તા જી', 'વર્મા જી'],
    regulars: ['રાણીબેન', 'સરોજબેન', 'કમળાબેન', 'ઉષાબેન', 'બબીતા', 'જસલીનબેન'], others: ['લીંબુનું અથાણું', 'લીલા મરચાંનું અથાણું'] },
  pa: { name: 'ਸੁਨੀਤਾ', town: 'ਕਰਨਾਲ', item: 'ਅੰਬ ਦਾ ਅਚਾਰ', unit: 'ਜਾਰ', lines: ['ਅੰਬ', 'ਤੇਲ', 'ਮਸਾਲਾ', 'ਜਾਰ'], customers: ['ਮੀਨਾ', 'ਗੁਪਤਾ ਜੀ', 'ਵਰਮਾ ਜੀ'],
    regulars: ['ਰਾਣੀ ਜੀ', 'ਸਰੋਜ ਜੀ', 'ਕਮਲਾ ਜੀ', 'ਊਸ਼ਾ ਜੀ', 'ਬਬੀਤਾ', 'ਜਸਲੀਨ ਜੀ'], others: ['ਨਿੰਬੂ ਦਾ ਅਚਾਰ', 'ਹਰੀ ਮਿਰਚ ਦਾ ਅਚਾਰ'] },
  ta: { name: 'சுனிதா', town: 'கர்னால்', item: 'மாங்காய் ஊறுகாய்', unit: 'ஜார்', lines: ['மாங்காய்', 'எண்ணெய்', 'மசாலா', 'ஜார்'], customers: ['மீனா', 'குப்தா ஜி', 'வர்மா ஜி'],
    regulars: ['ராணி அக்கா', 'சரோஜ் அக்கா', 'கமலா அக்கா', 'உஷா அக்கா', 'பபிதா', 'ஜஸ்லீன் அக்கா'], others: ['எலுமிச்சை ஊறுகாய்', 'பச்சை மிளகாய் ஊறுகாய்'] },
  te: { name: 'సునీత', town: 'కర్నాల్', item: 'మామిడి ఊరగాయ', unit: 'జార్', lines: ['మామిడి', 'నూనె', 'మసాలా', 'జార్లు'], customers: ['మీనా', 'గుప్తా గారు', 'వర్మా గారు'],
    regulars: ['రాణి గారు', 'సరోజ గారు', 'కమల గారు', 'ఉష గారు', 'బబిత', 'జస్లీన్ గారు'], others: ['నిమ్మకాయ ఊరగాయ', 'పచ్చిమిర్చి ఊరగాయ'] },
});

const RITA: Record<Lang, RitaWords> = withHl({
  hi: { name: 'रीता', town: 'पानीपत', work: 'ब्यूटी पार्लर', items: ['थ्रेडिंग', 'आइब्रो', 'फेशियल', 'दुल्हन मेहंदी'], makeup: 'दुल्हन मेकअप', customer: 'कविता जी',
    clients: ['सीमा जी', 'अंजलि', 'प्रिया जी', 'रजनी जी', 'नीतू', 'सपना जी'] },
  en: { name: 'Rita', town: 'Panipat', work: 'Beauty parlour', items: ['Threading', 'Eyebrows', 'Facial', 'Bridal mehndi'], makeup: 'Bridal makeup', customer: 'Kavita ji',
    clients: ['Seema ji', 'Anjali', 'Priya ji', 'Rajni ji', 'Neetu', 'Sapna ji'] },
  mr: { name: 'रीता', town: 'पानिपत', work: 'ब्युटी पार्लर', items: ['थ्रेडिंग', 'आयब्रो', 'फेशियल', 'नवरीची मेहंदी'], makeup: 'नवरीचा मेकअप', customer: 'कविता ताई',
    clients: ['सीमा ताई', 'अंजली', 'प्रिया ताई', 'रजनी ताई', 'नीतू', 'सपना ताई'] },
  gu: { name: 'રીતા', town: 'પાણીપત', work: 'બ્યુટી પાર્લર', items: ['થ્રેડિંગ', 'આઇબ્રો', 'ફેશિયલ', 'દુલ્હન મહેંદી'], makeup: 'દુલ્હન મેકઅપ', customer: 'કવિતાબેન',
    clients: ['સીમાબેન', 'અંજલિ', 'પ્રિયાબેન', 'રજનીબેન', 'નીતુ', 'સપનાબેન'] },
  pa: { name: 'ਰੀਤਾ', town: 'ਪਾਣੀਪਤ', work: 'ਬਿਊਟੀ ਪਾਰਲਰ', items: ['ਥ੍ਰੈਡਿੰਗ', 'ਆਈਬ੍ਰੋ', 'ਫੇਸ਼ੀਅਲ', 'ਦੁਲਹਨ ਮਹਿੰਦੀ'], makeup: 'ਦੁਲਹਨ ਮੇਕਅੱਪ', customer: 'ਕਵਿਤਾ ਜੀ',
    clients: ['ਸੀਮਾ ਜੀ', 'ਅੰਜਲੀ', 'ਪ੍ਰਿਆ ਜੀ', 'ਰਜਨੀ ਜੀ', 'ਨੀਤੂ', 'ਸਪਨਾ ਜੀ'] },
  ta: { name: 'ரீட்டா', town: 'பானிபட்', work: 'அழகு நிலையம்', items: ['த்ரெடிங்', 'புருவம்', 'ஃபேஷியல்', 'மணப்பெண் மெஹந்தி'], makeup: 'மணப்பெண் மேக்கப்', customer: 'கவிதா அக்கா',
    clients: ['சீமா அக்கா', 'அஞ்சலி', 'பிரியா அக்கா', 'ரஜனி அக்கா', 'நீத்து', 'சப்னா அக்கா'] },
  te: { name: 'రీటా', town: 'పానిపట్', work: 'బ్యూటీ పార్లర్', items: ['థ్రెడింగ్', 'ఐబ్రోస్', 'ఫేషియల్', 'పెళ్లికూతురు మెహందీ'], makeup: 'పెళ్లికూతురు మేకప్', customer: 'కవిత గారు',
    clients: ['సీమ గారు', 'అంజలి', 'ప్రియ గారు', 'రజని గారు', 'నీతు', 'సప్న గారు'] },
});

const REKHA: Record<Lang, RekhaWords> = withHl({
  hi: { name: 'रेखा', town: 'रोहतक', work: 'लेडीज़ सिलाई', items: ['सूट', 'ब्लाउज़', 'कुर्ती', 'सलवार'], customers: ['शर्मा जी', 'गुप्ता जी'], past: ['वर्मा आंटी', 'कोमल', 'बत्रा जी', 'सुमन जी'] },
  en: { name: 'Rekha', town: 'Rohtak', work: 'Tailoring', items: ['Suit', 'Blouse', 'Kurti', 'Salwar'], customers: ['Sharma ji', 'Gupta ji'], past: ['Verma aunty', 'Komal', 'Batra ji', 'Suman ji'] },
  mr: { name: 'रेखा', town: 'रोहतक', work: 'शिलाई काम', items: ['सूट', 'ब्लाउज', 'कुर्ती', 'सलवार'], customers: ['शर्मा जी', 'गुप्ता जी'], past: ['वर्मा काकू', 'कोमल', 'बत्रा जी', 'सुमन ताई'] },
  gu: { name: 'રેખા', town: 'રોહતક', work: 'સિલાઈ કામ', items: ['સૂટ', 'બ્લાઉઝ', 'કુર્તી', 'સલવાર'], customers: ['શર્મા જી', 'ગુપ્તા જી'], past: ['વર્મા આન્ટી', 'કોમલ', 'બત્રા જી', 'સુમનબેન'] },
  pa: { name: 'ਰੇਖਾ', town: 'ਰੋਹਤਕ', work: 'ਸਿਲਾਈ', items: ['ਸੂਟ', 'ਬਲਾਊਜ਼', 'ਕੁੜਤੀ', 'ਸਲਵਾਰ'], customers: ['ਸ਼ਰਮਾ ਜੀ', 'ਗੁਪਤਾ ਜੀ'], past: ['ਵਰਮਾ ਆਂਟੀ', 'ਕੋਮਲ', 'ਬੱਤਰਾ ਜੀ', 'ਸੁਮਨ ਜੀ'] },
  ta: { name: 'ரேகா', town: 'ரோதக்', work: 'தையல்', items: ['சூட்', 'ப்ளவுஸ்', 'குர்தி', 'சல்வார்'], customers: ['ஷர்மா ஜி', 'குப்தா ஜி'], past: ['வர்மா ஆன்ட்டி', 'கோமல்', 'பத்ரா ஜி', 'சுமன் அக்கா'] },
  te: { name: 'రేఖ', town: 'రోహ్తక్', work: 'టైలరింగ్', items: ['సూట్', 'బ్లౌజ్', 'కుర్తీ', 'సల్వార్'], customers: ['శర్మ గారు', 'గుప్తా గారు'], past: ['వర్మ ఆంటీ', 'కోమల్', 'బత్రా గారు', 'సుమన్ గారు'] },
});

type Method = 'cash' | 'upi';

/** A finished, fully paid job with its payment entries: an advance on the day it was taken, the rest on handover. */
function paidJob(id: number, customer: string, item: string, qty: number, created: string, due: string, total: number,
  advance: number, methods: [Method, Method], time?: string, hours?: number): { order: Order; entries: Entry[] } {
  const note = `${customer}, ${item}`;
  const entries: Entry[] = [];
  if (advance) entries.push({ id: `e${id}a`, date: created, kind: 'in', amount: advance, note, orderId: id, method: methods[0] });
  if (total > advance) entries.push({ id: `e${id}`, date: due, kind: 'in', amount: total - advance, note, orderId: id, method: methods[1] });
  return { order: { id, customer, item, qty, due, created, ...(time ? { time, hours: hours ?? 1 } : {}), total, paid: total, status: 'delivered' }, entries };
}

/** One of the ready-made shops. `lang` picks the script of its names, items and units; Hindi when omitted. */
export function seedShop(which: ShopKey, today: string, lang: Lang = DEFAULT_LANG): State {
  if (which === 'rita') {
    // Kavita ji's bridal makeup was last week and is still unpaid. Pooja, Neha and Meena are added by voice, never here.
    // Earlier clients are all from before this month, so this month's takings are only what happens from now on.
    const w = RITA[lang] ?? RITA.hi;
    const rate = (name: string, price: number, hours?: number) => ({
      id: itemId(name),
      name,
      unit: '',
      price,
      ...(hours ? { sheet: { units: 1, hours, marginPct: 0, lines: [] } } : {}),
    });
    const [threading, eyebrows, facial, bridal] = w.items;
    const before = (n: number) => addDays(`${today.slice(0, 7)}-01`, -n);
    const lastWeek = addDays(today, -7);
    const earlier: [days: number, client: number, item: string, time: string, total: number, method: Method, hours?: number][] = [
      [23, 0, eyebrows, '10:45', 30, 'cash'],
      [18, 1, facial, '15:00', 300, 'cash'],
      [14, 5, bridal, '09:30', 2000, 'upi', 4],
      [11, 4, threading, '18:20', 40, 'cash'],
      [8, 3, facial, '12:00', 300, 'upi'],
      [5, 2, eyebrows, '17:40', 30, 'cash'],
      [4, 1, threading, '16:15', 40, 'cash'],
      [2, 0, facial, '11:30', 300, 'upi'],
    ];
    const jobs = earlier.map(([days, client, item, time, total, method, hours], i) => {
      const day = before(days);
      // The bridal booking was taken a fortnight ahead with ₹500 down.
      return hours ? paidJob(i + 1, w.clients[client], item, 1, addDays(day, -15), day, total, 500, ['upi', method], time, hours)
        : paidJob(i + 1, w.clients[client], item, 1, day, day, total, 0, [method, method], time);
    });
    const id = jobs.length + 1;
    return {
      profile: { name: w.name, town: w.town, work: w.work, kind: 'service', schedule: 'slot', upi: 'rita.panipat@okaxis', started: addDays(today, -143) },
      items: [rate(threading, 40), rate(eyebrows, 30), rate(facial, 300, 1), rate(bridal, 2000, 4)],
      orders: [...jobs.map(j => j.order),
        { id, customer: w.customer, item: w.makeup, qty: 1, due: lastWeek, created: addDays(lastWeek, -9), time: '07:30', hours: 3, total: 2000, paid: 0, status: 'delivered' }],
      ledger: jobs.flatMap(j => j.entries).sort((a, b) => a.date.localeCompare(b.date)),
      nextOrderId: id + 1,
    };
  }

  if (which === 'rekha') {
    // Sharma ji's suit is due in two days (part paid); Gupta ji's blouse is due today. Meena ji is added by voice.
    const w = REKHA[lang] ?? REKHA.hi;
    const [suit, blouse, kurti, salwar] = w.items;
    const [sharma, gupta] = w.customers;
    const n = NAAP_NAMES[lang] ?? NAAP_NAMES.hi;
    const naap = (name: string, updated: string, v: string[]) => ({
      name, updated, fields: [n.chest, n.waist, n.hip, n.shoulder, n.length, n.sleeve, n.neck].map((label, i) => ({ label, value: v[i] })).filter(f => f.value),
    });
    const past = [
      paidJob(1, w.past[3], salwar, 1, addDays(today, -33), addDays(today, -24), 350, 100, ['cash', 'upi']),
      paidJob(2, w.past[2], blouse, 1, addDays(today, -27), addDays(today, -19), 420, 150, ['cash', 'cash']),
      paidJob(3, w.past[0], suit, 1, addDays(today, -16), addDays(today, -9), 850, 300, ['upi', 'upi']),
      paidJob(4, w.past[1], kurti, 2, addDays(today, -11), addDays(today, -6), 900, 400, ['cash', 'upi']),
    ];
    const sharmaDay = addDays(today, -5), guptaDay = addDays(today, -3);
    return {
      profile: { name: w.name, town: w.town, work: w.work, kind: 'goods', schedule: 'deadline', upi: 'rekhatailors@ybl', started: addDays(today, -212) },
      items: [
        { id: itemId(suit), name: suit, unit: '', price: 800 },
        { id: itemId(blouse), name: blouse, unit: '', price: 450 },
        { id: itemId(kurti), name: kurti, unit: '', price: 450 },
        { id: itemId(salwar), name: salwar, unit: '', price: 350 },
      ],
      customers: [
        naap(w.past[0], addDays(today, -16), ['40', '34', '42', '15', '44', '19', '7.5']),
        naap(w.past[1], addDays(today, -11), ['34', '28', '37', '13.5', '40', '17', '6.5']),
        naap(sharma, sharmaDay, ['38', '32', '40', '14.5', '42', '18', '7']),
        naap(gupta, guptaDay, ['36', '30', '', '14', '15', '6', '7']),
      ],
      orders: [
        ...past.map(j => j.order),
        { id: 5, customer: sharma, item: suit, qty: 1, due: addDays(today, 2), created: sharmaDay, total: 800, paid: 300, status: 'open' },
        { id: 6, customer: gupta, item: blouse, qty: 1, due: today, created: guptaDay, total: 450, paid: 250, status: 'open' },
      ],
      ledger: [
        ...past.flatMap(j => j.entries),
        { id: 'e5a', date: sharmaDay, kind: 'in' as const, amount: 300, note: `${sharma}, ${suit}`, orderId: 5, method: 'cash' as const },
        { id: 'e6a', date: guptaDay, kind: 'in' as const, amount: 250, note: `${gupta}, ${blouse}`, orderId: 6, method: 'upi' as const },
      ].sort((a, b) => a.date.localeCompare(b.date)),
      nextOrderId: 7,
    };
  }

  // Sunita: no rate card (the mango batch is priced live), no open orders, and thirteen finished, paid jobs over the six days before today
  // up to yesterday, so this week's count reaches fourteen with the order taken live. On a Monday there are none.
  const w = SUNITA[lang] ?? SUNITA.hi;
  const pickles = [w.item, ...w.others];
  const days: string[] = [];
  // Her bill goes out on the day the book is opened, so the week is the six days before it plus today.
  for (let d = addDays(today, -6); d < today; d = addDays(d, 1)) days.push(d);
  const sold: [buyer: number, pickle: number, qty: number, total: number, method: Method][] = [
    [0, 0, 2, 76, 'upi'], [1, 1, 3, 135, 'cash'], [2, 0, 1, 38, 'cash'], [3, 2, 4, 140, 'upi'], [4, 0, 5, 180, 'upi'],
    [5, 1, 2, 90, 'cash'], [0, 2, 1, 35, 'cash'], [2, 0, 3, 114, 'upi'], [1, 0, 6, 220, 'upi'], [3, 1, 1, 45, 'cash'],
    [4, 2, 2, 70, 'cash'], [5, 0, 2, 76, 'upi'], [0, 1, 4, 170, 'upi'],
  ];
  const jobs = days.length ? sold.map(([buyer, pickle, qty, total, method], i) => {
    const day = days[Math.floor((i * days.length) / sold.length)];
    return paidJob(i + 1, w.regulars[buyer], pickles[pickle], qty, day, day, total, 0, [method, method]);
  }) : [];
  return {
    profile: { name: w.name, town: w.town, work: w.item, kind: 'goods', upi: 'sunita.karnal@oksbi', started: addDays(today, -97), billDay: weekdayOf(today) },
    items: [],
    orders: jobs.map(j => j.order),
    ledger: jobs.flatMap(j => j.entries),
    nextOrderId: jobs.length + 1,
  };
}

/** A busier achaar book (a costed item, three open orders, a batch cost), kept as a fixture for tests and evals. */
export function pickleBook(today: string, lang: Lang = DEFAULT_LANG): State {
  const w = SUNITA[lang] ?? SUNITA.hi;
  const saturday = resolveDay('sat', today) ?? addDays(today, 5);
  // Three days ago, but never before the 1st, so this month's figures always include the batch.
  const threeAgo = addDays(today, -3);
  const batchDay = threeAgo.slice(0, 7) === today.slice(0, 7) ? threeAgo : `${today.slice(0, 7)}-01`;
  const name = w.item;
  const [meena, gupta, verma] = w.customers;
  const [mango, oil, spices, jars] = w.lines;
  return {
    profile: { name: w.name, town: w.town, work: name, kind: 'goods', upi: 'sunita@upi' },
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
      { id: `out:${itemId(name)}:${batchDay}`, date: batchDay, kind: 'out', amount: 1200, note: `${name}, 40 ${w.unit}` },
      { id: 'e2', date: today, kind: 'in', amount: 120, note: `${meena}, ${name}`, orderId: 1 },
      { id: 'e3', date: today, kind: 'in', amount: 200, note: `${verma}, ${name}`, orderId: 3 },
    ],
    nextOrderId: 4,
  };
}
