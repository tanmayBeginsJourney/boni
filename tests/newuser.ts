// New owners talking to the real app with the real model: the browser's own store, the server's own code, no scripted
// shop. Each chat wanders, skips the "is that right?" and repeats itself, as people do. Needs ANTHROPIC_API_KEY.
//   npm run eval:newuser            every chat three times
//   npm run eval:newuser -- 5 ashish   one chat, five times (add "show" to print the talk)
// BONI_URL=https://... sends the turns to a running site instead of this copy of the server.
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { State } from '../shared/types.js';

type Check = [what: string, ok: (s: State) => boolean];
type Chat = { lang?: string; say: string[]; end: Check[]; never?: RegExp[] };
const order = (s: State, who: RegExp) => s.orders.filter((o) => who.test(o.customer)).at(-1);
const details = (s: State, who: RegExp) => (s.customers ?? []).find((c) => who.test(c.name))?.fields.map((f) => f.value).join(' ') ?? '';
const CANNED = [/slipped past|did not quite catch|could not find that name|last batch|lost track/i];

const CHATS: Record<string, Chat> = {
  // The chat that failed on 13 December, word for word, on an English screen.
  ashish: {
    lang: 'en',
    say: ['Hello, mera naam Ashish hai. Main ek tailor ka business karta hoon.', "main blouse aur men's ka blazer sil sakta hoon.", 'Main Nayi Dilli se hoon. Meri shop ka naam hai Ashish Tailor.',
      'Yahan pe mere customer ka naap lo, Sharma ji ke: chhati 40, lambai 50, aur haath 30.', 'Sharma ji ne order pesh kar diya hai, ek kurte ka.', 'mera ek customer add karo, Sharma ji. mere ko customer dekhna hai.',
      'Haan na, ₹800 ka ye kurta banana hai mere ko aur mere ko agle hafte chahiye.', 'kurta banane mein ₹1,400 lagte hain.', 'ek batch mein ek hi piece banata hai.', 'Ek kurte pe mere ko ₹500 banane hain.', 'haan sahi hai'],
    end: [['name', (s) => /ashish/i.test(s.profile?.name ?? '')], ['town', (s) => /dilli|delhi/i.test(s.profile?.town ?? '')], ['tailor', (s) => s.profile?.kind === 'service' && !!s.profile.work],
      ['measurements', (s) => ['40', '50', '30'].every((n) => details(s, /sharma/i).includes(n))], ['one ₹800 order', (s) => s.orders.length === 1 && order(s, /sharma/i)?.total === 800],
      ['due next week', (s) => (order(s, /sharma/i)?.due ?? '') >= '2026-12-14' && (order(s, /sharma/i)?.due ?? '') <= '2026-12-27'], ['kurta ₹1,900', (s) => s.items.some((i) => i.price === 1900 && i.unitCost === 1400)], ['no made-up payment', (s) => !s.ledger.some((e) => e.kind === 'in')]],
    never: [...CANNED, /\b(?:chahti|karti) hain\b/i],
  },
  // Everything at once, then a correction, then moving on.
  geeta: {
    say: ['Namaste, main Geeta, Jaipur se, tiffin banati hoon', 'ek tiffin 80 rupaye ka hai', 'Verma ji ko kal se... nahi ruko, parso 5 tiffin dene hain', 'nahi nahi, 6 tiffin', 'haan', 'aur Meera aunty ko kal 2 tiffin, 100 advance diya', 'aaj ka kaam batao', 'kitna paisa aana baaki hai?'],
    end: [['name', (s) => /geeta|गीता/i.test(s.profile?.name ?? '')], ['town', (s) => /jaipur|जयपुर/i.test(s.profile?.town ?? '')], ['price 80', (s) => s.items.some((i) => i.price === 80)],
      ['one Verma order, 6, ₹480', (s) => s.orders.filter((o) => /verma|वर्मा/i.test(o.customer)).length === 1 && order(s, /verma|वर्मा/i)?.qty === 6 && order(s, /verma|वर्मा/i)?.total === 480], ['Verma day after', (s) => order(s, /verma|वर्मा/i)?.due === '2026-12-15'],
      ['Meera 2, ₹160, 100 paid', (s) => order(s, /me+ra|मीरा/i)?.total === 160 && order(s, /me+ra|मीरा/i)?.paid === 100]],
    never: CANNED,
  },
  // Work first, name last, in Devanagari as speech-to-text writes it.
  salma: {
    say: ['मुझे एक ऑर्डर लिखवाना है', 'रुबीना बाजी की मेहंदी है, इस शनिवार शाम 4 बजे, 1500 में', 'उन्होंने 300 एडवांस दे दिया है नकद', 'मेरा नाम सलमा है, लखनऊ में मेहंदी लगाती हूँ', 'रुबीना बाजी का कितना बाकी है?'],
    end: [['name', (s) => /salma|सलमा/i.test(s.profile?.name ?? '')], ['town', (s) => /lucknow|lakhnau|लखनऊ/i.test(s.profile?.town ?? '')], ['one booking', (s) => s.orders.length === 1], ['₹1500, 300 paid', (s) => s.orders[0]?.total === 1500 && s.orders[0]?.paid === 300],
      ['Saturday 4 pm', (s) => s.orders[0]?.due === '2026-12-19' && s.orders[0]?.time === '16:00']],
    never: CANNED,
  },
  // Plain English, and chatter between the facts.
  priya: {
    lang: 'en',
    say: ['Hi', 'I am Priya from Pune and I bake cakes', 'it has been such a tiring day', 'One chocolate cake costs me 350 to make and I want to make 150 on each', 'Yes that is right', 'Neha wants 2 chocolate cakes by Friday', 'She paid 400 on UPI', 'Yes'],
    end: [['name', (s) => s.profile?.name === 'Priya'], ['town', (s) => s.profile?.town === 'Pune'], ['cake ₹500', (s) => s.items.some((i) => i.price === 500)], ['Neha ₹1000', (s) => s.orders.length === 1 && order(s, /neha/i)?.total === 1000], ['400 paid', (s) => order(s, /neha/i)?.paid === 400], ['Friday', (s) => order(s, /neha/i)?.due === '2026-12-18']],
    never: CANNED,
  },
  // A customer by name only, a moved day, a changed town.
  imran: {
    say: ['main Imran, AC repair karta hoon', 'Kapoor sahab ko customer mein add karo', 'unka AC kal subah 10 baje dekhna hai, 500 visit charge', 'arre kal nahi, somvar ke baad wale din, mangalvar', 'haan theek hai', 'main Noida mein rehta hoon', 'customer list dikhao'],
    end: [['name', (s) => /imran|इमरान/i.test(s.profile?.name ?? '')], ['town', (s) => /noida|नोएडा/i.test(s.profile?.town ?? '')], ['service', (s) => s.profile?.kind === 'service'], ['customer added', (s) => [...(s.customers ?? []).map((c) => c.name), ...s.orders.map((o) => o.customer)].some((n) => /kapoor|कपूर/i.test(n))],
      ['one visit ₹500', (s) => s.orders.filter((o) => o.status === 'open').length === 1 && s.orders.at(-1)?.total === 500], ['Tuesday 10 am', (s) => s.orders.at(-1)?.due === '2026-12-15' && s.orders.at(-1)?.time === '10:00']],
    never: [...CANNED, /\b(?:chahti|karti) hain\b/i],
  },
};

/** Every chat happens on Sunday 13 December 2026, so "Saturday" and "next week" can be checked. */
function pinDay() {
  const Real = Date;
  const shift = Real.parse('2026-12-13T15:00:00+05:30') - Real.now();
  globalThis.Date = class extends Real {
    constructor(...a: unknown[]) { super(...((a.length ? a : [Real.now() + shift]) as [number])); }
    static now() { return Real.now() + shift; }
  } as DateConstructor;
}

async function run(name: string, chat: Chat, show: boolean) {
  // One browser per process would share the store, so each run gets its own copy of the modules.
  const db = new Map<string, string>([['saathi_language', chat.lang ?? 'hl']]);
  Object.assign(globalThis, { localStorage: { getItem: (k: string) => db.get(k) ?? null, setItem: (k: string, v: string) => void db.set(k, v), removeItem: (k: string) => void db.delete(k) } });
  const { app } = await import('../server/app.js');
  const real = globalThis.fetch;
  globalThis.fetch = ((url: string | URL | Request, init?: RequestInit) => (typeof url === 'string' && url.startsWith('/api/') ? (process.env.BONI_URL ? real(process.env.BONI_URL + url, init) : app.request(url, init)) : real(url, init))) as typeof fetch;
  const { createServer } = await import('vite');
  const vite = await createServer({ cacheDir: join(tmpdir(), `boni-chat-${process.pid}`), server: { middlewareMode: true, hmr: false, ws: false, watch: null }, appType: 'custom', logLevel: 'silent', optimizeDeps: { noDiscovery: true } });
  const store = (await vite.ssrLoadModule('/src/store.ts')) as typeof import('../web/src/store.js');
  await store.refreshHealth();
  store.setSpeaker(false);
  const bad: string[] = [];
  const ms: number[] = [];
  for (const say of chat.say) {
    const t0 = Date.now();
    await store.send(say, 'voice');
    ms.push(Date.now() - t0);
    const s = store.getState();
    const heard = s.line?.text ?? '(no reply)';
    if (show) console.log(`  > ${say}\n  < ${heard.replace(/\n/g, ' / ')}${s.reviewing ? '  [read back]' : ''}  ${ms.at(-1)}ms`);
    for (const n of chat.never ?? []) if (n.test(heard)) bad.push(`said "${heard.slice(0, 120)}"`);
    if (!s.line) bad.push(`no reply to "${say}"`);
  }
  if (store.getState().reviewing) await store.send('haan', 'voice');
  const end = store.getState().data;
  for (const [what, ok] of chat.end) { let good = false; try { good = ok(end); } catch { /* counts as wrong */ } if (!good) bad.push(`wrong: ${what}`); }
  if (show) console.log('  book', JSON.stringify({ profile: end.profile, customers: end.customers, items: end.items.map((i) => [i.name, i.price, i.unitCost]), orders: end.orders.map((o) => [o.customer, o.item, o.qty, o.due, o.time, o.total, o.paid]) }));
  console.log(JSON.stringify({ name, bad, ms, checks: chat.end.length, id: createHash('md5').update(JSON.stringify(end)).digest('hex').slice(0, 6) }));
}

const args = process.argv.slice(2);
if (args[0] === '--one') {
  for (const k of ['info', 'warn'] as const) console[k] = () => {};
  pinDay();
  await run(args[1], CHATS[args[1]], args[2] === 'show');
  process.exit(0);
} else {
  const { spawn } = await import('node:child_process');
  const times = Number(args.find((a) => /^\d+$/.test(a)) ?? 3);
  const show = args.includes('show');
  const names = Object.keys(CHATS).filter((n) => !args.some((a) => a in CHATS) || args.includes(n));
  const jobs = names.flatMap((n) => Array.from({ length: times }, () => n));
  let clean = 0;
  const all: number[] = [];
  const total = jobs.length;
  await Promise.all(Array.from({ length: 5 }, async () => {
    for (let n = jobs.shift(); n; n = jobs.shift()) {
      const out = await new Promise<string>((done) => {
        let text = '';
        const p = spawn(process.execPath, ['--import', 'tsx', 'tests/newuser.ts', '--one', n!, show ? 'show' : ''], { env: { ...process.env, TZ: 'Asia/Kolkata' } });
        p.stdout.on('data', (d) => (text += d)); p.stderr.on('data', (d) => (text += d)); p.on('close', () => done(text));
      });
      const last = out.trim().split('\n').at(-1) ?? '';
      let r: { bad: string[]; ms: number[] };
      try { r = JSON.parse(last); } catch { r = { bad: ['crashed: ' + out.slice(-400)], ms: [] }; }
      all.push(...r.ms);
      if (!r.bad.length) clean++;
      if (show) console.log(out.split('\n').slice(0, -2).join('\n'));
      console.log(`${r.bad.length ? 'FAIL' : 'ok  '} ${n}${r.bad.length ? '\n       ' + r.bad.join('\n       ') : ''}`);
    }
  }));
  all.sort((a, b) => a - b);
  console.log(`\n${clean}/${total} chats clean. Reply time: median ${all[all.length >> 1]}ms, slowest tenth ${all[Math.floor(all.length * 0.9)]}ms`);
}
