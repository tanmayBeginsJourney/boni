// The contract between browser and server. Both sides import from here.

export type Lang = 'hl' | 'hi' | 'en' | 'mr' | 'gu' | 'pa' | 'ta' | 'te';
export const LANGS: Lang[] = ['hl', 'hi', 'en', 'mr', 'gu', 'pa', 'ta', 'te'];
/** The default. Hinglish: Hindi in Latin letters, English words welcome. 'hi' is shuddh Hindi in Devanagari. */
export const DEFAULT_LANG: Lang = 'hl';
/** A language with its own word tables. Hinglish shares Hindi's tables, shown in Latin letters on screen. */
export type BaseLang = Exclude<Lang, 'hl'>;
export const baseLang = (lang: Lang): BaseLang => (lang === 'hl' ? 'hi' : lang);
/** A table written for the seven base languages, with Hinglish reading Hindi's entry. */
export function withHl<T>(table: Record<BaseLang, T>): Record<Lang, T> {
  return { hl: table.hi, ...table };
}

export type Profile = {
  name: string;
  town: string;
  work: string;
  kind: 'goods' | 'service';
  upi?: string;
  hourlyRate?: number;
  schedule?: 'deadline' | 'slot';
  repeat?: boolean;
  started?: string;
  /** Weekday the weekly bill goes out, 0 = Sunday (the default). The week is the seven days ending that day. */
  billDay?: number;
  assistant?: string;
  voice?: 'female' | 'male';
  tone?: 'respectful' | 'casual';
};

export type CostLine = { label: string; amount: number; packing?: boolean };

export type Item = {
  id: string;
  name: string;
  unit: string;
  price: number;
  unitCost?: number;
  sheet?: { units: number; hours: number; marginPct: number; lines: CostLine[] };
};

export type Order = {
  id: number;
  customer: string;
  item: string;
  qty: number;
  due: string; // YYYY-MM-DD
  time?: string; // HH:MM, set for appointments
  hours?: number; // appointment length
  total: number;
  paid: number;
  status: 'open' | 'delivered' | 'cancelled';
  note?: string;
  fulfilled?: number;
  refundDue?: number;
  advanceKept?: boolean;
  ready?: string;
  estimate?: boolean;
  created?: string;
  opening?: boolean;
  planId?: number;
  period?: string;
  customerFields?: CustomerDetails['fields'];
};

export type Entry = {
  id: string;
  date: string; // YYYY-MM-DD
  kind: 'in' | 'out';
  amount: number;
  note: string;
  method?: 'cash' | 'upi';
  orderId?: number;
  refund?: boolean;
};

export type CustomerDetails = {
  name: string;
  updated: string;
  fields: { label: string; value: string }[];
};

export type PlanRecord = {
  id: number;
  customer: string;
  item: string;
  start: string;
  days: number[];
  fee: number;
  time?: string;
  hours?: number;
  end?: string;
  pauses: { from: string; until: string }[];
};

export type State = {
  plans?: PlanRecord[];
  festivals?: { name: string; day: string }[];
  customers?: CustomerDetails[];
  profile: Profile | null;
  items: Item[];
  orders: Order[];
  ledger: Entry[];
  nextOrderId: number;
};

export const EMPTY_STATE: State = { profile: null, items: [], orders: [], ledger: [], nextOrderId: 1 };

export type Insight =
  | { type: 'below_cost'; item: string; price: number; unitCost: number }
  | { type: 'low_hourly'; item: string; perHour: number }
  | { type: 'old_balance'; customer: string; amount: number; days: number }
  | { type: 'due_today_unpaid'; customer: string; amount: number };

export type Card =
  | { kind: 'price'; item: Item; profitPerUnit: number; batchProfit: number; perHour: number }
  | {
      kind: 'service_price';
      item: Item;
      material: number;
      travel: number;
      hours: number;
      hourlyRate: number;
      difficulty: 'simple' | 'medium' | 'heavy';
      assumedRate: boolean;
    }
  | { kind: 'order'; order: Order; balance: number }
  | { kind: 'payment'; customer: string; amount: number; balance: number }
  | {
      kind: 'today';
      date: string;
      due: Order[];
      upcoming: Order[];
      month: { in: number; out: number; pending: number };
    }
  | { kind: 'ledger'; month: string; in: number; out: number; saved: number; pending: number; entries: Entry[] }
  | { kind: 'catalog'; items: Item[] }
  | { kind: 'customers'; rows: { name: string; orders: number; paid: number; balance: number }[] }
  | {
      kind: 'poster';
      variant: 'product' | 'rate_card';
      subject?: string;
      photoMode?: 'original'|'enhance'|'generate';
      style?: 'daylight' | 'festive' | 'studio';
      title: string;
      lines: string[];
      lineEn?: string;
      price?: number;
      unit?: string;
      items?: Item[];
    }
  | { kind: 'report'; title: string; rows: { label: string; value: string }[]; image?: boolean; fee?:number; date: string }
  | { kind: 'details'; customer: CustomerDetails }
  | { kind: 'message'; to: string; text: string; amount?: number }
  | { kind: 'links'; query: string; youtube: string; images: string; results?: {title:string;url:string}[] };

export type CardOf<K extends Card['kind']> = Extract<Card, { kind: K }>;

// Tapping a chip sends `say ?? label` as her next message.
export type Chip = { label: string; say?: string };

export type TurnRequest = {
  activity?: import('./activity.js').Activity[];
  text: string;
  via: 'voice' | 'chip' | 'typed';
  history: { role: 'user' | 'assistant'; text: string }[]; // last 12, text only
  state: State;
  undoState?: State; // state before the last turn that wrote
  photo?: Photo; // a picture she attached before speaking; the model sees it this turn
  lang: Lang;
  today: string; // browser-local YYYY-MM-DD
  now: string; // browser-local HH:MM
};

// A downscaled JPEG, base64 without the data: prefix. Longest side 1536 px.
export type Photo = { mime: 'image/jpeg' | 'image/png' | 'image/webp'; data: string };

// POST /api/poster-image: returns { mime, data } for the poster's photo area, or 204 when no image key is set.
export type PosterImageRequest = { item: string; work?: string; style?: 'daylight' | 'festive' | 'studio'; photo?: Photo };

// Names of the tools. `doing` events and `did` keys use these.
export type ToolName =
  | 'save_profile'
  | 'price_batch'
  | 'price_service'
  | 'set_price'
  | 'set_rates'
  | 'add_order'
  | 'customer_details'
  | 'record_expense'
  | 'record_payment'
  | 'update_order'
  | 'show'
  | 'make_poster'
  | 'draft_message'
  | 'find_tutorial'
  | 'ask'
  | 'undo'
  | 'calculate'
  | 'manage_plan'
  | 'business_report'
  | 'import_balances'
  | 'repeat_order'
  | 'promotion';

// POST /api/turn answers with application/x-ndjson, one TurnEvent per line.
export type TurnEvent =
  | { type: 'doing'; tool: ToolName }
  | { type: 'card'; card: Card; tool: ToolName } // UI label for what was done: strings `did.<tool>`
  | { type: 'say'; text: string }
  | { type: 'memo'; text: string } // never shown: what was held back for her answer, sent back as context next turn
  | { type: 'chips'; chips: Chip[] }
  | { type: 'state'; state: State; wrote: boolean }
  | { type: 'error'; code: 'model' | 'bad_request' };

// GET /api/health
// `ears`: the server can turn a recording into words, so the mic works in any browser.
export type Health = { ok: true; brain: 'claude' | 'demo'; ears?: boolean };
