import QRCode from 'qrcode';
import type { CardOf, Item, Lang, Profile } from '../../shared/types.js';
import {display} from './boni';
import { UI } from '../../shared/strings.js';

const W = 1080;
const H = 1350;
const PAD = 72;
const RADIUS = 44;

const token=(name:string)=>typeof document==='undefined'?'':getComputedStyle(document.documentElement).getPropertyValue('--'+name).trim();
const BG=token('surface'), TEXT=token('text'), MUTED=token('text-muted'), LINE=token('line');
const SCRIPT: Record<Lang, string> = {
  hl: 'Anek Devanagari',
  hi: 'Anek Devanagari',
  mr: 'Anek Devanagari',
  en: 'Anek Latin',
  gu: 'Noto Sans Gujarati',
  pa: 'Noto Sans Gurmukhi',
  ta: 'Noto Sans Tamil',
  te: 'Noto Sans Telugu',
};
const stack = (lang: Lang) =>
  `'Anek Latin', '${SCRIPT[lang]}', 'Anek Devanagari', 'Nirmala UI', system-ui, sans-serif`;

type Ctx = CanvasRenderingContext2D;

const rupees = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;
const font = (lang: Lang, size: number, weight: 400 | 500) => `${weight} ${size}px ${stack(lang)}`;

export function upiUrl(profile: Profile, amount?:number): string | null {
  if (!profile.upi) return null;
  return `upi://pay?pa=${encodeURIComponent(profile.upi)}&pn=${encodeURIComponent(profile.name)}&cu=INR${amount && Number.isSafeInteger(amount) && amount>0 ? '&am='+amount : ''}`;
}

/** The UPI QR as an image address, black on white. Null when she has no UPI ID. */
export async function qrDataUrl(profile: Profile): Promise<string | null> {
  const url = upiUrl(profile);
  if (!url) return null;
  try {
    return await QRCode.toDataURL(url, {
      errorCorrectionLevel: 'M',
      margin: 1,
      scale: 8,
    });
  } catch {
    return null;
  }
}

async function loadFonts(lang: Lang, sample: string): Promise<void> {
  if (typeof document === 'undefined' || !document.fonts) return;
  const text = `${sample} ₹0123456789 UPI`;
  const wants: Promise<unknown>[] = [];
  for (const fam of new Set(['Anek Latin', SCRIPT[lang], 'Anek Devanagari'])) {
    for (const weight of [400, 500]) wants.push(document.fonts.load(`${weight} 48px '${fam}'`, text).catch(() => undefined));
  }
  // Offline or blocked fonts must not hold the poster back: draw with the fallback after 3 s.
  await Promise.race([Promise.all(wants), new Promise((r) => setTimeout(r, 3000))]);
}

function wrap(ctx: Ctx, text: string, maxW: number, maxLines: number): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let cur = '';
  for (const w of words) {
    const next = cur ? `${cur} ${w}` : w;
    if (cur && ctx.measureText(next).width > maxW) {
      lines.push(cur);
      cur = w;
    } else cur = next;
  }
  if (cur) lines.push(cur);
  if (lines.length > maxLines) {
    const kept = lines.slice(0, maxLines);
    let last = kept[maxLines - 1];
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxW) last = last.slice(0, -1);
    kept[maxLines - 1] = `${last}…`;
    return kept;
  }
  return lines;
}

/** Largest size from `max` down to `min` at which `text` fits in `maxLines` lines of `maxW`. */
function fit(ctx: Ctx, lang: Lang, text: string, weight: 400 | 500, maxW: number, max: number, min: number, maxLines = 1) {
  let size = max;
  for (; size > min; size -= 4) {
    ctx.font = font(lang, size, weight);
    const lines = wrap(ctx, text, maxW, 99);
    if (lines.length <= maxLines && lines.every((l) => ctx.measureText(l).width <= maxW)) break;
  }
  size = Math.max(size, min);
  ctx.font = font(lang, size, weight);
  return { size, lines: wrap(ctx, text, maxW, maxLines) };
}

function roundRect(ctx: Ctx, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image failed'));
    img.src = src;
  });
}

async function drawFrame(ctx: Ctx, x: number, y: number, w: number, h: number, photo?: Blob | null) {
  let source: CanvasImageSource | null = null;
  let sw = 0;
  let sh = 0;
  if (photo) {
    try {
      const bmp = await createImageBitmap(photo);
      source = bmp;
      sw = bmp.width;
      sh = bmp.height;
    } catch { source=null; }
  }
  ctx.save();
  roundRect(ctx, x, y, w, h, RADIUS);
  ctx.clip();
  if (source && sw && sh) {
    const cover = Math.max(w / sw, h / sh);
    // A tall phone photo would lose its lid and base to a wide frame: show at least four fifths of it, over a soft copy of itself.
    const scale = Math.min(cover, Math.min(w / sw, h / sh) * 1.25);
    if (scale < cover) {
      ctx.filter = 'blur(28px)';
      ctx.drawImage(source, x + (w - sw * cover * 1.1) / 2, y + (h - sh * cover * 1.1) / 2, sw * cover * 1.1, sh * cover * 1.1);
      ctx.filter = 'none';
    }
    ctx.drawImage(source, x + (w - sw * scale) / 2, y + (h - sh * scale) / 2, sw * scale, sh * scale);
  } else {
    // No photo, or one that will not decode: a filled panel, never an empty white slot.
    ctx.fillStyle = token('yellow-300') || '#f6d64a';
    ctx.fillRect(x, y, w, h);
    try {
      const avatar=await loadImage('/assets/logos/boni-avatar.svg');
      const side=Math.min(w,h)*0.56;
      ctx.drawImage(avatar,x+(w-side)/2,y+(h-side)/2,side,side);
    } catch { /* the filled panel stands on its own */ }
  }
  ctx.restore();
}

function priceText(ctx:Ctx,text:string,x:number,baseline:number,size:number) {
  const w=ctx.measureText(text).width;
  ctx.fillStyle=token('yellow-300');
  ctx.fillRect(x,baseline-size*.82,w,size);
  ctx.fillStyle=TEXT;
  ctx.fillText(text,x,baseline);
  return w;
}

const QR = 210;
const MARK = 52;
const BOTTOM = H - PAD;

/** QR tile with its caption, top-left at (x, y). Draws nothing when she has no UPI ID. */
function drawQr(ctx: Ctx, lang: Lang, profile: Profile, x: number, y: number, amount?:number): boolean {
  const url = upiUrl(profile,amount);
  if (!url) return false;
  try {
    const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
    const count = qr.modules.size;
    const quiet = 14;
    const cell = (QR - quiet * 2) / count;
    ctx.fillStyle = BG;
    roundRect(ctx, x, y, QR, QR, 20);
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = TEXT;
    ctx.stroke();
    ctx.fillStyle = TEXT;
    for (let r = 0; r < count; r++) {
      for (let c = 0; c < count; c++) {
        if (qr.modules.get(r, c)) ctx.fillRect(x + quiet + c * cell, y + quiet + r * cell, cell + 0.4, cell + 0.4);
      }
    }
    ctx.fillStyle = MUTED;
    ctx.textAlign = 'center';
    ctx.font = font(lang, 26, 400);
    wrap(ctx, display(UI[lang].scanPay,lang), QR + 40, 2).forEach((l, i) => ctx.fillText(l, x + QR / 2, y + QR + 38 + i * 34));
    ctx.textAlign = 'left';
    return true;
  } catch {
    return false; // a poster without a QR is still a poster
  }
}

/** Her name and area bottom left, the mono mark bottom right. */
async function drawSignature(ctx: Ctx, lang: Lang, profile: Profile, extra = '') {
  const who = display([profile.name, profile.town, extra].filter(Boolean).join(', '), lang);
  ctx.textAlign = 'left';
  ctx.fillStyle = MUTED;
  const line = fit(ctx, lang, who, 400, W - PAD * 2 - MARK - 40, 38, 28);
  ctx.fillText(line.lines[0] ?? '', PAD, BOTTOM - 8);
  try {
    const mark=await loadImage('/assets/logos/boni-mark-ink.svg');
    const width=MARK*mark.naturalWidth/mark.naturalHeight;
    ctx.drawImage(mark,W-PAD-width,BOTTOM-MARK,width,MARK);
  } catch { /* a poster without the mark is still a poster */ }
}

async function drawProduct(ctx: Ctx, card: CardOf<'poster'>, profile: Profile, lang: Lang, photo?: Blob | null) {
  const hasQr = !!profile.upi;
  const textW = hasQr ? W - PAD * 2 - QR - 48 : W - PAD * 2;

  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  const title = fit(ctx, lang, card.title, 500, W - PAD * 2, 112, 72, 2);
  const titleStep = title.size * 1.08;

  ctx.font = font(lang, 38, 400);
  const body: string[] = [];
  for (const l of card.lines.slice(0, 2)) body.push(...wrap(ctx, l, textW, 1));
  const hasPrice = typeof card.price === 'number';

  // Everything under the photo is measured first, so the frame takes what is left.
  const under =
    44 + title.lines.length * titleStep + body.length * 52 + (card.lineEn ? 48 : 0) + (hasPrice ? 150 : 0) + 110;
  const frameH = Math.max(380, BOTTOM - under - PAD);
  await drawFrame(ctx, PAD, PAD, W - PAD * 2, frameH, photo);

  let y = PAD + frameH + 44 + title.size * 0.86;
  ctx.fillStyle = TEXT;
  ctx.font = font(lang, title.size, 500);
  for (const l of title.lines) {
    ctx.fillText(l, PAD - 2, y);
    y += titleStep;
  }
  y -= titleStep - 14;
  const qrTop = y + 30;

  ctx.fillStyle = MUTED;
  ctx.font = font(lang, 38, 400);
  for (const l of body) {
    y += 52;
    ctx.fillText(l, PAD, y);
  }
  if (card.lineEn) {
    y += 48;
    const en = fit(ctx, 'en', card.lineEn, 400, textW, 34, 26);
    ctx.fillText(en.lines[0] ?? '', PAD, y);
  }
  if (hasPrice) {
    y += 142;
    ctx.font = font(lang, 136, 500);
    const w = priceText(ctx, rupees(card.price as number), PAD - 4, y, 136);
    if (card.unit) {
      ctx.fillStyle = MUTED;
      ctx.font = font(lang, 40, 400);
      ctx.fillText(` / ${display(card.unit,lang)}`, PAD + w, y);
    }
  }

  if (hasQr) drawQr(ctx, lang, profile, W - PAD - QR, Math.min(qrTop, BOTTOM - MARK - 28 - 72 - QR));
  await drawSignature(ctx, lang, profile);
}

async function drawRateCard(ctx: Ctx, card: CardOf<'poster'>, profile: Profile, lang: Lang) {
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';

  // Her name is the header, in display size.
  ctx.fillStyle = TEXT;
  const name = fit(ctx, lang, display(profile.name || card.title,lang), 500, W - PAD * 2, 124, 76);
  ctx.fillText(name.lines[0] ?? '', PAD - 2, PAD + name.size * 0.9);
  let y = PAD + name.size * 0.9 + 62;
  ctx.fillStyle = MUTED;
  const sub = fit(ctx, lang, display([profile.town, card.title || profile.work].filter(Boolean).join(', '),lang), 400, W - PAD * 2, 40, 28);
  ctx.fillText(sub.lines[0] ?? '', PAD, y);
  y += 44;
  ctx.fillStyle = LINE;
  ctx.fillRect(PAD, y, W - PAD * 2, 2);

  const hasQr = !!profile.upi;
  const items: Item[] = (card.items ?? []).slice(0, 9);
  const listTop = y + 28;
  const listBottom = BOTTOM - MARK - 40 - (hasQr ? QR + 84 : 0) - (card.lines.length ? 60 : 0);
  // A short list gets bigger rows and sits in the middle of the space, so the card never ends in a white gap.
  const rowH = Math.min(150, (listBottom - listTop) / Math.max(items.length, 1));
  const size = Math.max(30, Math.min(60, rowH * 0.46));
  const lead = Math.max(0, (listBottom - listTop - rowH * items.length) / 2);
  items.forEach((it, i) => {
    const base = listTop + lead + rowH * i + rowH * 0.66;
    ctx.textAlign = 'right';
    ctx.font = font(lang, size, 500);
    const price = rupees(it.price);
    const priceW = ctx.measureText(price).width;
    if (i === 0) {
      ctx.textAlign='left';
      priceText(ctx, price, W - PAD - priceW, base, size);
    }
    else {
      ctx.fillStyle = TEXT;
      ctx.fillText(price, W - PAD, base);
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = TEXT;
    const label = it.unit ? `${it.name}, ${it.unit}` : it.name;
    const nm = fit(ctx, lang, display(label,lang), 400, W - PAD * 2 - priceW - 48, size, 26);
    ctx.fillText(nm.lines[0] ?? '', PAD, base);
  });

  if (card.lines.length) {
    ctx.textAlign = 'left';
    ctx.fillStyle = MUTED;
    const note = fit(ctx, lang, card.lines[0], 400, W - PAD * 2, 36, 26);
    ctx.fillText(note.lines[0] ?? '', PAD, listBottom + 44);
  }

  if (hasQr) drawQr(ctx, lang, profile, W - PAD - QR, BOTTOM - MARK - 28 - 72 - QR);
  await drawSignature(ctx, lang, profile, card.lineEn ?? '');
}

type Said = { role: 'user' | 'assistant'; image?: Blob };

/**
 * The photo for a product poster made this turn: the one attached to this turn, else the latest one she
 * attached in her last `turns` messages, so "photo" then "make a poster" puts her photo on it.
 * Returns the card with photoMode set to enhance when her photo is used and nothing else was asked.
 */
export function posterPhoto<C extends CardOf<'poster'>>(card: C, attachment: Blob | undefined, thread: readonly Said[], turns = 4): { card: C; photo?: Blob } {
  if (card.variant !== 'product' || card.photoMode === 'generate') return { card };
  let photo = attachment;
  for (let i = thread.length - 1, seen = 0; !photo && i >= 0 && seen < turns; i--) {
    if (thread[i].role !== 'user') continue;
    seen++;
    photo = thread[i].image;
  }
  if (!photo) return { card };
  return { card: card.photoMode ? card : { ...card, photoMode: 'enhance' }, photo };
}

/** Draws the 1080x1350 poster and resolves with a PNG blob. */
export async function drawPoster(card: CardOf<'poster'>, profile: Profile, lang: Lang, photo?: Blob | null): Promise<Blob> {
  const sample = [card.title, ...card.lines, card.lineEn ?? '', card.unit ?? '', profile.name, profile.town, profile.work,
    UI[lang].scanPay, ...(card.items ?? []).flatMap((i) => [i.name, i.unit])].join(' ');
  await loadFonts(lang, sample);

  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, H);

  if (card.variant === 'rate_card') await drawRateCard(ctx, card, profile, lang);
  else await drawProduct(ctx, card, profile, lang, photo);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('poster export failed'))), 'image/png');
  });
}

export async function drawDetails(customer: CardOf<'details'>['customer'], lang: Lang, payment?:{profile:Profile;amount:number}): Promise<Blob> {
  await loadFonts(lang, [customer.name, ...customer.fields.flatMap(f => [f.label, f.value])].join(' '));
  const canvas = document.createElement('canvas');
  canvas.width = W;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas unavailable');
  ctx.font = font(lang, 46, 500);
  const rows = customer.fields.map(f => {
    const lines: string[] = [];
    let current = '';
    for (const char of f.value) {
      if (char === '\n' || ctx.measureText(current + char).width > W - PAD * 2) {
        lines.push(current);
        current = '';
      }
      if (char !== '\n') current += char;
    }
    lines.push(current);
    return { label: f.label, lines };
  });
  canvas.height = 300 + (payment ? QR + 120 : 0) + rows.reduce((n, row) => n + 104 + 66 * row.lines.length, 0);
  ctx.fillStyle = BG;
  ctx.fillRect(0, 0, W, canvas.height);
  ctx.fillStyle = TEXT;
  ctx.font = font(lang, 62, 500);
  ctx.fillText(customer.name, PAD, 116, W - 2 * PAD);
  ctx.fillStyle = MUTED;
  ctx.font = font(lang, 34, 400);
  ctx.fillText(customer.updated, PAD, 182);
  let y = 230;
  for (const row of rows) {
    ctx.fillStyle = LINE;
    ctx.fillRect(PAD, y, W - 2 * PAD, 2);
    ctx.fillStyle = MUTED;
    ctx.font = font(lang, 36, 400);
    ctx.fillText(row.label, PAD, y + 60, W - 2 * PAD);
    ctx.font = font(lang, 46, 500);
    ctx.fillStyle = TEXT;
    for (const line of row.lines) {
      y += 66;
      ctx.fillText(line, PAD, y + 60, W - 2 * PAD);
    }
    y += 104;
  }
  if (payment) drawQr(ctx,lang,payment.profile,(W-QR)/2,y+16,payment.amount);
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(Error()), 'image/png'));
}
