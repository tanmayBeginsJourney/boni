// One small store for the whole app: her shop, what Saathi last said, the card on screen, and what the app is doing.
import {assistant,display} from './boni';
import { useSyncExternalStore } from 'react';
import { DEFAULT_LANG, EMPTY_STATE, LANGS } from '../../shared/types.js';
import type { Card, CardOf, Chip, Lang, Photo, PosterImageRequest, Profile, State, ToolName, TurnRequest } from '../../shared/types.js';
import { SHOPS, seedShop, type Shop } from '../../shared/seed.js';
import { line, fallbackLine } from '../../shared/lines.js';
import { changes, describeActivity, type Activity } from '../../shared/activity.js';
import { decision, readback } from '../../shared/review.js';
import { addDays } from '../../shared/dates.js';
import { monthlyJobs, notices, type Notice, type NoticeLog } from '../../shared/business.js';
import { OPTIONS, PERSONAL, BUSINESS, REVIEW, STRINGS } from '../../shared/strings.js';
import { getHealth, postTurn } from './api';
import { clearClips, followLang, hush, replyLang, setEars, speak } from './voice';

export type Via = TurnRequest['via'];
/** What the content card can show: a card from the server, or the list of what Saathi can do. */
export type Show = Card | { kind: 'help' };
export type View = { key: number; show: Show };
export type Made = { key: number; card: CardOf<'poster'>; day: string; photo?: Blob; photoId: number };
export type Line = { text: string; error?: boolean };
export type NoteKey = 'micDenied' | 'noSpeech' | 'micFailed' | 'turn' | 'posterSaved' | 'nothingToSend' | 'photoFailed';
export type Theme = 'light' | 'dark';
/** A picture she attached and has not yet spoken about. */
export type Pending = { blob: Blob; photo: Photo };
/** A poster photo from the image model: being made, made, or not available. */
export type Art = Blob | 'wait' | 'none';

export type Store = {
  /** The opening screen is done: shown until she sets herself up, loads a demo shop or skips. */
  setup: boolean;
  contact: {assistant?:string;voice?:'male'|'female'};
  notices: Notice[];
  thread: (TurnRequest['history'][number] & { day?:string; time?:string; eventId?:number; image?: Blob; poster?: CardOf<'poster'>; card?: Card; via?:Via; duration?:number })[];
  currentImage?: Blob;
  reviewing: boolean;
  practice: boolean;
  data: State;
  activity: Activity[];
  modelHistory: TurnRequest['history'];
  undoState?: State;
  undoKey?: number; // key of the card that carries "वापस लें"; 0 when the turn that wrote showed no card
  lang: Lang;
  speaker: boolean;
  theme: Theme;
  line: Line | null; // Saathi's line; null shows the greeting
  me: string | null; // her last words
  view: View | null;
  share: Card | null; // the newest card that can go to WhatsApp
  made: Made[]; // posters made this session
  photoId: number; // changes with every new photo
  pending: Pending | null; // goes out with her next turn
  art: Record<string, Art>; // poster photos by item and photo, for this session
  seen: Record<string, string>; // the day each order and item first appeared
  chips: Chip[];
  retry?: { text: string; via: Via };
  busy: boolean;
  doing: ToolName | 'wait' | null;
  speaking: boolean;
  playing?:string;
  brain: 'claude' | 'demo' | null;
  online: boolean;
  today: string;
  note: NoteKey | null;
};

const STATE_KEY = 'saathi_state';
// A new key: the old one held 'hi' for what was really Hinglish, now its own choice ('hl').
const LANG_KEY = 'saathi_language';
const OLD_LANG_KEY = 'saathi_lang';
const SPEAKER_KEY = 'saathi_speaker';
const THEME_KEY = 'saathi_theme';
const SEEN_KEY = 'saathi_seen';
const SETUP_KEY = 'saathi_setup';

const pad = (n: number) => String(n).padStart(2, '0');
export const localDay = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localTime = (d = new Date()) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}
function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage full or blocked: the session still works */
  }
}

function loadState(): { data: State; activity: Activity[]; undoState?: State } {
  try {
    const v = JSON.parse(read(STATE_KEY) ?? 'null') as (Partial<State> & { activity?: Activity[]; previous?: State }) | null;
    if (v && Array.isArray(v.items) && Array.isArray(v.orders) && Array.isArray(v.ledger)) {
      const { activity, previous, ...data } = v;
      return { data: { ...EMPTY_STATE, ...data, profile: v.profile ?? null },
        activity: Array.isArray(activity) ? activity : [], undoState: previous };
    }
  } catch {
    /* unreadable: start clean */
  }
  return { data: EMPTY_STATE, activity: [] };
}

function loadLang(): Lang {
  const saved = read(LANG_KEY) as Lang | null;
  if (saved && LANGS.includes(saved)) return saved;
  const old = read(OLD_LANG_KEY) as Lang | null;
  return old && old !== 'hi' && LANGS.includes(old) ? old : DEFAULT_LANG;
}

function loadSeen(): Record<string, string> {
  try {
    const v = JSON.parse(read(SEEN_KEY) ?? '{}') as Record<string, string>;
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
}

/** Orders and items carry no "made on" date, so the day each first appears here is kept beside the state. */
function stamp(data: State, seen: Record<string, string>, today: string): Record<string, string> {
  const next: Record<string, string> = {};
  for (const o of data.orders) next[`o:${o.id}`] = seen[`o:${o.id}`] ?? today;
  for (const i of data.items) next[`i:${i.id}`] = seen[`i:${i.id}`] ?? today;
  return next;
}

function applyTheme(theme: Theme): void {
  if (typeof document !== 'undefined') document.documentElement.dataset.theme = theme;
}

const firstData = loadState();
const firstTheme: Theme = read(THEME_KEY) === 'dark' ? 'dark' : 'light';
applyTheme(firstTheme);

let S: Store = {
  setup: read(SETUP_KEY) === '1' || !!firstData.data.profile,
  contact: loadContact(),
  notices: [],
  thread: [],
  reviewing: false,
  practice: false,
  ...firstData,
  undoKey: firstData.undoState ? 0 : undefined,
  modelHistory: [],
  lang: loadLang(),
  speaker: read(SPEAKER_KEY) !== 'off',
  theme: firstTheme,
  line: null,
  me: null,
  view: null,
  share: null,
  made: [],
  photoId: 0,
  pending: null,
  art: {},
  seen: stamp(firstData.data, loadSeen(), localDay()),
  chips: [],
  busy: false,
  doing: null,
  speaking: false,
  brain: null,
  online: typeof navigator === 'undefined' ? true : navigator.onLine,
  today: localDay(),
  note: null,
};

const listeners = new Set<() => void>();
function set(patch: Partial<Store>): void {
  S = { ...S, ...patch };
  listeners.forEach((fn) => fn());
}
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
export const getState = (): Store => S;
export const useStore = (): Store => useSyncExternalStore(subscribe, getState, getState);

let seq = 0;
export const recordings=new WeakMap<object,Blob>();
type Draft = { clip?:Blob; via:Via;duration?:number; attachment?: Blob; base: State; data: State; text: string; answer: string; card?: Card; chips: Chip[]; expires: number; day: string };
let draft: Draft | undefined;
let persisted = read(STATE_KEY);

type Chat = Pick<Store,'thread'|'made'|'art'|'photoId'>;
let db: Promise<IDBDatabase> | undefined;
function chatDB() {
  return db ??= new Promise<IDBDatabase>((resolve,reject) => {
    const open = indexedDB.open('saathi-chat',1);
    open.onupgradeneeded = () => open.result.createObjectStore('recent');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });
}
let generation = read('saathi_chat_epoch') ?? 'initial';
function saveChat(clear = false) {
  if (S.practice || typeof indexedDB === 'undefined') return;
  const {thread,made,photoId,art} = S;
  const epoch = generation;
  void chatDB().then(database => {
    if ((read('saathi_chat_epoch') ?? 'initial') !== epoch) return;
    const table = database.transaction('recent','readwrite').objectStore('recent');
    if (clear) table.clear();
    else table.put({thread,made,photoId,art:Object.fromEntries(Object.entries(art).filter(([,v])=>v instanceof Blob))},epoch);
  }).catch(()=>{});
}
function restoreChat() {
  if (typeof indexedDB === 'undefined') return;
  const thread = S.thread, epoch = generation;
  void chatDB().then(database => {
    const query = database.transaction('recent').objectStore('recent').get(epoch);
    query.onsuccess = () => {
      const data = query.result as Chat | undefined;
      if (!data || S.practice || thread !== S.thread || epoch !== generation || S.pending || S.busy) return;
      seq = Math.max(seq,...data.made.map(m => m.key));
      set({thread:data.thread.map(m=>m.poster&&!m.card?{...m,card:m.poster}:m),made:data.made,art:data.art,photoId:data.photoId});
    };
  }).catch(()=>{});
}

function remember(text: string, answer: string, image?: Blob, poster?: CardOf<'poster'>, turn?:Draft) {
  const stamp={day:S.today,time:localTime()};
  const thread: Store['thread'] = [...S.thread.slice(-22), { ...stamp,role: 'user', text, image, via:turn?.via,duration:turn?.duration }, { ...stamp,role: 'assistant', text: answer, eventId:turn && turn.base!==S.data?S.activity.at(-1)?.id:undefined,poster, card:turn?.card }];
  const modelHistory: TurnRequest['history'] = [...S.modelHistory.slice(-10), { role: 'user', text }, { role: 'assistant', text: answer }];
  if(turn?.clip) recordings.set(thread[thread.length-2],turn.clip);
  set({ thread, modelHistory, currentImage: image });
  saveChat();
}

function commit(data: State, undo = false) {
  const last = S.activity.at(-1);
  const event = changes(S.data,data,S.practice ? S.today : localDay(),localTime(),(last?.id ?? 0)+1,
    undo ? [...S.activity].reverse().find(a=>!a.automatic)?.id : undefined);
  const activity = [...S.activity, event];
  if (!persist(data, activity, undo ? undefined : S.data)) return false;
  S = { ...S, activity };
  return true;
}

function persist(data: State, activity: Activity[] = [], previous?: State) {
  if (S.practice) return true;
  try {
    if (localStorage.getItem(STATE_KEY) !== persisted) return false;
    const value = JSON.stringify({ ...data, activity, previous });
    localStorage.setItem(STATE_KEY, value);
    persisted = value;
    return true;
  } catch {
    return false;
  }
}

function discard() {
  if (!draft) return;
  draft = undefined;
  set({ currentImage: undefined, reviewing: false, chips: [], line: null, me: null });
}

export function replay(text: string, source=text, clip?:Blob) {
  quiet();
  set({ speaking: true, playing:source });
  const speech=display(text,S.lang,assistant(S.data.profile,S.contact),false);
  void speak(speech, replyLang(text, S.lang), {
    onStart: () => set({ speaking: true }),
    onEnd: () => set({ speaking: false, playing:undefined }),
  }, S.data.profile?.voice ?? S.contact.voice,clip);
}

function reply(text: string, error = false) {
  set({ line: { text, error }, busy: false, doing: null, note: null });
  if (S.speaker && (typeof document === 'undefined' || !document.hidden)) replay(text);
}

function storageError() {
  reply(REVIEW[S.lang].failed, true);
  return false;
}
let lastChipKey = '';

// ---- small setters ----

export function setLang(lang: Lang): void {
  if (lang === S.lang || S.busy) return;
  discard();
  write(LANG_KEY, lang);
  // An untouched demo shop follows the language, so its names and items are never left in the old script.
  const today = localDay();
  // The voice and name she chose are hers, not the shop's: they do not make a demo shop "touched".
  const plain = (d: State) => JSON.stringify({ ...d, profile: d.profile && { ...d.profile, voice: undefined, assistant: undefined } });
  const same = (a: State, b: State) => plain(a) === plain(b);
  const which = SHOPS.find((w) => {
    try { return same(S.data, seedShop(w, today, S.lang)); } catch { return false; }
  });
  if (S.practice && which) {
    const seeded = seedShop(which, today, lang);
    const p = S.data.profile;
    const data = { ...seeded, profile: seeded.profile && { ...seeded.profile, ...(p?.voice ? { voice: p.voice } : {}), ...(p?.assistant ? { assistant: p.assistant } : {}) } };
    if (!persist(data)) { storageError(); return; }
    const seen = saveData(data);
    set({ lang, data, seen, thread: [], modelHistory: [], activity: [], currentImage: undefined, undoState: undefined, share: null, view: null, line: null, me: null, chips: [] });
    return;
  }
  set({ lang });
}

/** Stops Saathi's voice at once. */
export function quiet(): void {
  hush();
  if (S.speaking) set({ speaking: false, playing:undefined });
}

export function setSpeaker(on: boolean): void {
  if (!on) quiet();
  write(SPEAKER_KEY, on ? 'on' : 'off');
  set({ speaker: on });
}

export function setTheme(theme: Theme): void {
  write(THEME_KEY, theme);
  applyTheme(theme);
  set({ theme });
}

let noteTimer = 0;
export function setNote(note: NoteKey | null): void {
  clearTimeout(noteTimer);
  if (note) noteTimer = window.setTimeout(() => set({ note: null }), 9000);
  if (note !== S.note) set({ note });
}

function saveData(data: State): Record<string, string> {

  const seen = stamp(data, S.seen, localDay());
  if (!S.practice) write(SEEN_KEY, JSON.stringify(seen));
  return seen;
}

const SHAREABLE: Card['kind'][] = ['poster', 'details', 'order', 'payment', 'catalog', 'message'];
const canShare = (card: Show): card is Card => card.kind === 'report' ? !!card.image : SHAREABLE.includes(card.kind as Card['kind']);

// ---- the shop ----

function resetThread(data: State, practice = false, restore?: ReturnType<typeof loadState>) {
  if (!practice && !restore && !persist(data)) return storageError();
  quiet();
  discard();
  clearClips();
  lastChipKey = '';
  S = { ...S, notices: [], practice, seen: restore ? loadSeen() : {}, thread: [], currentImage: undefined };
  const seen = saveData(data);
  set({
    data,
    seen,
    activity: restore?.activity ?? [],
    modelHistory: [],
    undoState: restore?.undoState,
    undoKey: restore?.undoState ? 0 : undefined,
    line: null,
    me: null,
    view: null,
    share: null,
    made: [],
    photoId: S.photoId + 1,
    pending: null,
    art: {},
    chips: [],
    retry: undefined,
    doing: null,
    note: null,
    today: localDay(),
  });
  if (restore) restoreChat();
  else if (!practice) {
    generation = Date.now().toString();
    write('saathi_chat_epoch',generation);
    saveChat(true);
    write('saathi_notices','{}');
    write('saathi_contact','{}');
    write('saathi_upi_prompt','');
    set({contact:{}});
  }
  refreshToday();
  return true;
}

/** Loads a demo shop in the browser. False when it could not be built. */
export function loadShop(which: Shop): boolean {
  if (S.busy) return false;
  try {
    // The third argument (the language of the seed data) is optional on the shared side.
    const seed = seedShop as (which: Shop, today: string, lang?: Lang) => State;
    const data = seed(which, localDay(), S.lang);
    // The voice and name chosen on the opening screen carry into the demo shop.
    const { voice, assistant } = S.contact;
    if (data.profile && (voice || assistant)) data.profile = { ...data.profile, ...(voice ? { voice } : {}), ...(assistant ? { assistant } : {}) };
    return resetThread(data, true);
  } catch {
    setNote('turn');
    return false;
  }
}

// ---- the opening screen ----

/** The opening screen is finished: from now on the app opens straight into the chat. */
export function finishSetup(): void {
  write(SETUP_KEY, '1');
  set({ setup: true });
}

/** Her own book, started from the opening screen with who she is and how her assistant sounds. */
export function startShop(profile: Profile): boolean {
  if (S.busy) return false;
  const { voice, assistant } = S.contact;
  const own: Profile = { ...(voice ? { voice } : {}), ...(assistant ? { assistant } : {}), ...profile, started: localDay() };
  if (!resetThread({ ...EMPTY_STATE, profile: own })) return false;
  finishSetup();
  return true;
}

/** A demo shop straight from the opening screen. */
export function startDemo(which: Shop): boolean {
  if (!loadShop(which)) return false;
  finishSetup();
  return true;
}

/**
 * For testing: forget everything this browser holds for Saathi (book, chat, language, assistant,
 * PIN, settings) and reload to the opening screen, like logging out.
 */
export async function resetEverything(): Promise<void> {
  quiet();
  discard();
  try {
    for (const key of Object.keys(localStorage)) if (key.startsWith('saathi')) localStorage.removeItem(key);
  } catch { /* blocked storage: nothing to clear */ }
  try { sessionStorage.clear(); } catch { /* same */ }
  try { (await db)?.close(); } catch { /* never opened */ }
  db = undefined;
  if (typeof indexedDB !== 'undefined') {
    await new Promise<void>((done) => {
      try {
        const q = indexedDB.deleteDatabase('saathi-chat');
        q.onsuccess = q.onerror = q.onblocked = () => done();
      } catch { done(); }
      setTimeout(done, 1500);
    });
  }
  location.reload();
}

export function clearAll(): void {
  if (S.busy) return;
  if (S.practice) {
    persisted = read(STATE_KEY);
    const saved = loadState();
    resetThread(saved.data, false, saved);
  } else resetThread(EMPTY_STATE);
}

function loadContact():Store['contact'] {
  try {return JSON.parse(read('saathi_contact') ?? '{}') ?? {}} catch {return {}}
}

export function setContact(patch:Store['contact']) {
  if(S.busy || draft) return;
  if(!S.data.profile) {
    const contact={...S.contact,...patch};
    if(!S.practice) write('saathi_contact',JSON.stringify(contact));
    set({contact});
    return;
  }
  const data={...S.data,profile:{...S.data.profile,...patch}};
  if (!commit(data)) {storageError();return}
  set({data,undoState:S.data,undoKey:0});
}

export function setUpi(value: string): void {
  if (!S.data.profile || S.busy) return;
  discard();
  const upi = value.replace(/\s/g, '');
  const data: State = { ...S.data, profile: { ...S.data.profile, upi: upi || undefined } };
  if (!commit(data)) { storageError(); return; }
  const seen = saveData(data);
  set({ data, seen, undoState: S.data, undoKey: 0 });
}

/** Restores the state from before the last turn that wrote. No server call. */
export function undoLast(): void {
  const back = S.undoState;
  if (!back || S.busy) return;
  quiet();
  const s = STRINGS[S.lang];
  discard();
  if (!commit(back, true)) { storageError(); return; }
  const summary = describeActivity(S.activity.at(-1)!, S.lang);
  const response = [s.undone, summary].filter(Boolean).join(' ');
  remember(s.undo, response);
  const seen = saveData(back);
  set({
    data: back,
    seen,
    undoState: undefined,
    undoKey: undefined,
    chips: [],
    retry: undefined,
    view: null,
    share: null,
    me: null,
    line: { text: response },
    modelHistory: [],
  });
}

/** Puts a card on screen without a turn: from the history panel, or after she picks a photo. */
export function openCard(show: Show): void {
  if (draft) return;
  if (S.busy) return;
  quiet();
  let text = '';
  if (show.kind === 'help') text = STRINGS[S.lang].whatCan;
  else {
    try {
      text = fallbackLine(show, S.lang, { today: S.today });
    } catch {
      text = '';
    }
  }
  set({
    view: { key: ++seq, show },
    line: text ? { text } : null,
    me: null,
    chips: [],
    retry: undefined,
    note: null,
    share: canShare(show) ? show : null,
  });
}

/** Back to the greeting. */
export function goHome(): void {
  discard();
  if (S.busy) return;
  quiet();
  set({ view: null, share: null, line: null, me: null, chips: [], retry: undefined, note: null });
}

/** Holds a picture for her next turn and remembers it as the latest product photo. */
export function attach(pending: Pending): void {
  discard();
  quiet();
  set({ pending, view: null, share: null, currentImage: undefined, photoId: S.photoId + 1, note: null });
}

/** Takes the pending picture away again. */
export function detach(): void {
  if (S.pending) set({ pending: null, photoId: S.photoId + 1 });
}

export const artKey = (card: CardOf<'poster'>, photoId: number) => JSON.stringify([card.subject ?? card.title, card.style, card.photoMode, photoId]);

/** Asks the image model for the poster's photo, once per item and photo. Never throws; the poster stays as it is on failure. */
export function wantArt(card: CardOf<'poster'>): void {
  const original = S.made.find(m => m.card === card);
  if (card.variant !== 'product' || !original || (original.photo && card.photoMode!=='enhance')) return;
  const key = artKey(card, original.photoId);
  if (S.art[key]) return;
  set({ art: { ...S.art, [key]: 'wait' } });
  const settle = (value: Art) => {
    if (S.art[key] === 'wait' && S.made.includes(original)) { set({ art: { ...S.art, [key]: value } }); saveChat(); }
  };
  // A failed call is not remembered, so opening the poster again tries once more.
  const forget = () => {
    if (!S.made.includes(original)) return;
    const { [key]: _gone, ...rest } = S.art;
    set({ art: rest });
  };
  void (async () => {
    try {
      const req: PosterImageRequest = { item: card.subject ?? card.title, work: S.data.profile?.work, style: card.style };
      if(original.photo && card.photoMode==='enhance') {
        const data=await new Promise<string>((resolve,reject)=>{
          const reader=new FileReader();
          reader.onerror=()=>reject(reader.error);
          reader.onload=()=>resolve(String(reader.result).split(',')[1]);
          reader.readAsDataURL(original.photo!);
        });
        req.photo={mime:'image/jpeg',data};
      }
      const res = await fetch('/api/poster-image', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(req),
        signal: AbortSignal.timeout(60000),
      });
      if (res.status === 204) return settle('none'); // no image key on this server
      if (res.status !== 200) return forget();
      const body = (await res.json()) as { mime?: string; data?: string };
      if (!body.data) return settle('none');
      const made = await (await fetch(`data:${body.mime || 'image/png'};base64,${body.data}`)).blob();
      settle(made.size > 0 ? made : 'none');
    } catch {
      forget();
    }
  })();
}

export function refreshToday(): void {
  const today = S.practice ? S.today : localDay();
  if (S.busy || draft) return;
  const data = monthlyJobs(S.data,today);
  if (data !== S.data) {
    const undoState = S.undoState && monthlyJobs(S.undoState,today);
    const automatic=changes(S.data,data,today,localTime(),(S.activity.at(-1)?.id ?? 0)+1);
    automatic.automatic=true;
    const activity=[...S.activity,automatic];
    if (!persist(data,activity,undoState)) { storageError(); return; }
    set({data,activity,undoState,seen:saveData(data)});
  }
  let log: NoticeLog = {};
  if (!S.practice) try { log = JSON.parse(read('saathi_notices') || '{}') || {}; } catch {}
  const list = notices(data,today,S.practice ? '08:00' : localTime(),S.lang,log);
  set({today,notices:list});
}

export function shownNotices() {
  if (S.practice || !S.notices.length) return;
  let log: NoticeLog = {};
  try { log = JSON.parse(read('saathi_notices') || '{}') || {}; } catch {}
  for (const n of S.notices) log[n.id] = S.today;
  write('saathi_notices',JSON.stringify(Object.fromEntries(Object.entries(log).slice(-200))));
}

export function nextMorning() {
  if (!S.practice || S.busy || draft) return;
  goHome();
  set({today:addDays(S.today,1)});
  refreshToday();
}

export function dismissNotice(id:string) {
  set({notices:S.notices.filter(n=>n.id!==id)});
}

// ---- the server ----

/** Asks the server which brain is answering, and whether it can be reached at all when the browser says offline. */
export async function refreshHealth(): Promise<void> {
  const health = await getHealth();
  if (health) setEars(!!health.ears);
  set({ brain: health?.brain ?? S.brain, online: navigator.onLine || health !== null });
}

function publish(turn: Draft, wrote: boolean) {
  const {data,text}=turn;
  let card=turn.card;
  const orderId=card?.kind==='order'?card.order.id:undefined;
  let { answer, chips } = turn;
  if (wrote && card?.kind === 'order' && card.order.status === 'cancelled' && card.order.refundDue && !turn.base.orders.find(o=>o.id===orderId)?.refundDue) {
    const b = BUSINESS[S.lang];
    answer += ' ' + b.settle;
    chips = [b.kept,b.returned].map(label => ({label,say:label+' #'+orderId}));
  }
  if (wrote && card?.kind==='order' && card.order.ready && card.order.status==='open' && !turn.base.orders.find(o=>o.id===orderId)?.ready) {
    const to=card.order.customer;
    const message=line('msg_order_ready',S.lang,{to,balance:card.balance,me:data.profile?.name ?? ''})+(card.balance?' '+STRINGS[S.lang].balance+' ₹'+card.balance:'');
    card={kind:'message',to,text:message};
    answer=message;
  }
  const oldJob=turn.base.orders.find(o=>o.id===orderId);
  if (wrote && oldJob && card?.kind==='order' && card.order.note && oldJob.note!==card.order.note &&
      oldJob.total===card.order.total && oldJob.due===card.order.due && oldJob.status===card.order.status) {
    answer+=' '+OPTIONS[S.lang].total;
  }
  if (wrote && !commit(data)) return storageError();
  const p = PERSONAL[S.lang];
  if (!turn.base.profile && data.profile && wrote && !data.items.length && !data.orders.length) {
    const profile=data.profile;
    const question=profile.repeat?p.monthly:/repair|electric|plumb|मरम्मत/i.test(profile.work)?p.visit:profile.kind==='service'||profile.schedule==='slot'?p.rate:p.batch;
    answer = profile.name+' · '+profile.work+'. '+question;
  }
  if (card?.kind==='poster' && data.profile && !data.profile.upi && !S.practice && !read('saathi_upi_prompt')) {
    answer += ' '+p.upi;
    write('saathi_upi_prompt','1');
  }
  const key = ++seq;
  const labels = chips.map(c => c.label).join('|');
  const made = card?.kind === 'poster'
    ? [...S.made.slice(-23), { key, card, day: turn.day, photoId: S.photoId, photo: card.variant === 'product' && card.photoMode!=='generate' ? turn.attachment : undefined }]
    : S.made;
  const retained = new Set(made.map(m => artKey(m.card, m.photoId)));
  set({
    ...(wrote ? { notices: [], data, seen: saveData(data), undoState: turn.base, undoKey: card ? key : 0 } : {}),
    view: card ? { key, show: card } : null,
    share: card && canShare(card) ? card : null,
    made,
    art: Object.fromEntries(Object.entries(S.art).filter(([key]) => retained.has(key))),
    chips: labels && labels === lastChipKey && answer!==p.choose ? [] : chips,
    me: text,
  });
  lastChipKey = labels;
  remember(text, answer, turn.attachment, card?.kind === 'poster' ? card : undefined,{...turn,card});
  reply(answer);
  return true;
}

export async function send(raw: string, via: Via, duration?:number,clip?:Blob): Promise<boolean> {
  let text = raw.trim();
  if (S.line?.text===PERSONAL[S.lang].choose && S.me && S.chips.some(c=>c.label===text)) {
    const original=S.me;
    const words=text.split(' ');
    for(let i=words.length-1;i>0;i--){
      const base=words.slice(0,i).join(' ');
      const start=original.toLowerCase().indexOf(base.toLowerCase());
      if(start>=0){text=original.slice(0,start)+text+original.slice(start+base.length);break}
    }
  }
  if (!text || S.busy) return false;
  quiet();
  if (!S.practice && S.today !== localDay() && !draft) refreshToday();
  const today = S.practice ? S.today : localDay();
  const choice = draft && /^(haan,? sahi hai|haanji|bilkul sahi)[.!।]?$/i.test(text)?'yes':decision(text);
  const pending = draft;
  if (pending) {
    discard();
    if (choice) {
      if (choice === 'yes' && pending.base === S.data && today === pending.day && Date.now() < pending.expires) {
        return publish(pending, true);
      }
      reply(REVIEW[S.lang].cancelled);
      return true;
    }
    remember(pending.text, readback(pending.base, pending.data, S.lang) + ' ' + REVIEW[S.lang].cancelled);
  } else if (choice && via === 'chip' && !S.chips.some(c => c.label === text)) {
    return false;
  }
  if (!S.pending && /^(galat|गलत|ग़लत|undo)[.!।]?$/i.test(text) && S.undoState) {
    undoLast();
    if (S.speaker && S.line) replay(S.line.text);
    return true;
  }
  if (!S.online) return false;
  const lang = followLang(text, S.lang);
  setLang(lang);
  const req: TurnRequest = {
    text, via, history: S.modelHistory, activity: S.activity.filter(a => a.jobs.length || a.recorded.length || a.removed.length).slice(-8), state: S.data, undoState: S.undoState,
    lang, today, now: localTime(), photo: S.pending?.photo,
  };
  const attachment = S.pending;
  set({ me: text, currentImage: attachment?.blob, pending: null, line: null, view: null, share: null, undoKey: undefined,
    chips: [], retry: undefined, busy: true, doing: 'wait', note: null, today });
  let answer = '';
  let card: Card | undefined;
  let chips: Chip[] = [];
  let failed = false;
  let result: { state: State; wrote: boolean } | undefined;
  let undo = false;
  try {
    await postTurn(req, ev => {
      if (result || ev.type === 'error') { failed = true; return; }
      if (ev.type === 'doing') set({ doing: ev.tool });
      if (ev.type === 'card') {
        if (ev.tool === 'undo') undo = true;
        if (ev.tool !== 'save_profile' || ev.card.kind !== 'today' || ev.card.due.length || ev.card.upcoming.length) card = ev.card;
      }
      if (ev.type === 'say') answer = ev.text;
      if (ev.type === 'chips') chips = ev.chips.slice(0, 4);
      if (ev.type === 'state') result = ev;
    });
    if (!result || failed || !answer || req.state !== S.data || lang !== S.lang) throw Error();
    if (undo && result.wrote && S.undoState) {
      set({ busy: false, doing: null });
      undoLast();
      if (S.speaker && S.line) replay(S.line.text);
      return true;
    }
    if (!req.state.profile && result.wrote && result.state.profile && !S.practice) {
      const profile=result.state.profile;
      result.state={...result.state,profile:{...profile,voice:profile.voice ?? S.contact.voice,assistant:profile.assistant ?? S.contact.assistant}};
    }
    const turn = { via,duration,clip,attachment: attachment?.blob, base: req.state, data: result.state, text, answer, chips, card, expires: Date.now() + 120000, day: today };
    if (!result.wrote) return publish(turn, false);
    const created=result.state.orders.filter(o=>!req.state.orders.some(prev=>prev.id===o.id));
    if(created.length===1 && /make\s*up|मेकअप/i.test(text) && !/meh[ae]?ndi|henna|मेहं?दी/i.test(text)
      && /meh[ae]?ndi|henna|मेहं?दी/i.test(created[0].item) && !/make\s*up|मेकअप/i.test(created[0].item)){
      const explain=lang==='hl'?'Aapne makeup bola tha. Mehndi save nahi ki. Makeup ka daam aur waqt phir se boliye.':lang==='hi'?'आपने श्रृंगार कहा था। मेहंदी नहीं लिखी। श्रृंगार का दाम और समय फिर से बोलिए।':'You said makeup. I didn’t save the mehndi booking. Please repeat the makeup price and time.';
      remember(text,explain,attachment?.blob);
      set({pending:attachment});
      reply(explain);
      return true;
    }
    const prompt = readback(req.state, result.state, lang);
    if (!prompt) {
      if (JSON.stringify(req.state) !== JSON.stringify(result.state)) throw Error();
      return publish({ ...turn, data: req.state }, false);
    }
    draft = turn;
    const r = REVIEW[lang];
    set({ reviewing: true, chips: [{ label: r.yes }, { label: r.no }] });
    reply(prompt);
  } catch {
    set({ busy: false, doing: null, note: 'turn', retry: { text, via }, pending: attachment });
    if (typeof navigator !== 'undefined') void refreshHealth();
  }
  return true;
}

/** Sends the failed text again. */
export function retryLast(): void {
  const r = S.retry;
  if (r) void send(r.text, r.via);
}


// ---- wiring ----

if (typeof window !== 'undefined') {
  restoreChat();
  refreshToday();
  window.addEventListener('online', () => void refreshHealth());
  window.addEventListener('offline', () => void refreshHealth());
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (draft && Date.now()>=draft.expires) discard();
      refreshToday();
    }
    else quiet();
  });
  void refreshHealth();
}
