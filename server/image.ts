// Poster photo from an image model. Optional: needs OPENROUTER_API_KEY or GEMINI_API_KEY.
// With her photo it cleans it up as a product shot; without one it makes a plain product photo from the item's name.

const MODEL = () => process.env.SAATHI_IMAGE_MODEL?.trim() || 'gemini-nano-banana-3';
const GEMINI = (model: string) => `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent`;
const OPENROUTER = 'https://openrouter.ai/api/v1/chat/completions';

export const hasImageKey = () => Boolean(process.env.OPENROUTER_API_KEY?.trim() || process.env.GEMINI_API_KEY?.trim());

import { skeleton } from './tools.js';
import type { PosterImageRequest } from '../shared/types.js';
export type { PosterImageRequest };
export type PosterImage = { mime: string; data: string };

// The prompt alone would be identical for the same item, and image models can hand back near-identical pictures for
// identical prompts. Each call picks a different angle and setting and carries a one-off nonce, so asking again makes a new photo.
const ANGLES = ['three-quarter view from slightly above', 'straight-on eye-level view', 'top-down flat lay', 'low close-up view', 'side view with shallow depth of field'];
const SETTINGS = ['on a wooden table', 'on a woven cloth', 'on a steel plate', 'on a clay surface', 'on a marble counter', 'beside a window sill'];
const pick = <T>(list: T[]) => list[Math.floor(Math.random() * list.length)];
export const variation = () => `Composition: ${pick(ANGLES)}, ${pick(SETTINGS)}. Variation ${Math.random().toString(36).slice(2, 8)}.`;

/** Status and the first part of the error body, for the server log. */
async function failure(service: string, res: Response): Promise<void> {
  let detail = '';
  try { detail = (await res.text()).replace(/\s+/g, ' ').slice(0, 300); } catch { detail = ''; }
  console.error(`[saathi] poster image FAILED via ${service} (model ${MODEL()}): HTTP ${res.status}${res.status === 429 ? ' quota or rate limit' : ''} ${detail}`);
}

function prompt(req: PosterImageRequest): string {
  const subject = `"${req.item}"${req.work ? ` (a home business in India: ${req.work})` : ''}`;
  const look =
    (req.style === 'festive' ? 'Indian festive product photograph, warm amber light, deep red backdrop, subtle gold bokeh, ' :
      req.style === 'studio' ? 'Premium product photograph, soft studio side light, charcoal backdrop, ' :
      'Square-on product photograph, natural daylight from a window, clean warm off-white backdrop, ') +
    'soft real shadow, appetising and honest, no text, no labels, no logos, no hands, no props that are not part of the product. ' +
    'Landscape 3:2 framing, the whole product visible from top to base, centred, with a little space around it. ';
  return req.photo
    ? `This is a phone photo of ${subject}. Keep the exact same product, its real colours, shape and container. ` +
        `Do not redraw it, change the camera angle, or add or remove items. Replace the cluttered background and relight it as a clean product photo. ${look}`
    : `A photo of homemade ${subject} as it is really sold in India. ${look}${variation()}`;
}

async function viaOpenRouter(key: string, req: PosterImageRequest): Promise<PosterImage | null> {
  const content: unknown[] = [{ type: 'text', text: prompt(req) }];
  if (req.photo) content.push({ type: 'image_url', image_url: { url: `data:${req.photo.mime};base64,${req.photo.data}` } });
  const res = await fetch(OPENROUTER, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify({ model: `google/${MODEL()}`, modalities: ['image', 'text'], messages: [{ role: 'user', content }] }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!res.ok) {
    await failure('openrouter', res);
    return null;
  }
  const body = (await res.json()) as { choices?: { message?: { images?: { image_url?: { url?: string } }[] } }[] };
  const url = body.choices?.[0]?.message?.images?.[0]?.image_url?.url ?? '';
  const m = /^data:([^;]+);base64,(.+)$/s.exec(url);
  if (!m) console.error(`[saathi] poster image FAILED via openrouter (model ${MODEL()}): reply had no image`);
  return m ? { mime: m[1], data: m[2] } : null;
}

async function viaGemini(key: string, req: PosterImageRequest): Promise<PosterImage | null> {
  const parts: unknown[] = [{ text: prompt(req) }];
  if (req.photo) parts.push({ inline_data: { mime_type: req.photo.mime, data: req.photo.data } });
  const res = await fetch(GEMINI(MODEL()), {
    method: 'POST',
    headers: { 'x-goog-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'] } }),
    signal: AbortSignal.timeout(50_000),
  });
  if (!res.ok) {
    await failure('gemini', res);
    return null;
  }
  const body = (await res.json()) as {
    candidates?: { content?: { parts?: { inlineData?: { mimeType: string; data: string } }[] } }[];
  };
  for (const part of body.candidates?.[0]?.content?.parts ?? []) {
    if (part.inlineData?.data) return { mime: part.inlineData.mimeType, data: part.inlineData.data };
  }
  console.error(`[saathi] poster image FAILED via gemini (model ${MODEL()}): reply had no image`);
  return null;
}

/** Returns the image, or null when there is no key, the model declines, or the call fails. Never throws. */
async function generate(req: PosterImageRequest): Promise<PosterImage | null> {
  if (!req.item?.trim()) return null;
  const openrouter = process.env.OPENROUTER_API_KEY?.trim();
  const gemini = process.env.GEMINI_API_KEY?.trim();
  try {
    if (openrouter) {
      const result = await viaOpenRouter(openrouter, req).catch((err) => {
        console.error(`[saathi] poster image FAILED via openrouter: ${err instanceof Error ? err.message : 'network error'}`);
        return null;
      });
      if (result || !gemini) return result;
    }
    if (gemini) return await viaGemini(gemini, req);
    return null;
  } catch (err) {
    console.error(`[saathi] poster image FAILED via gemini: ${err instanceof Error ? err.message : 'network error'}`);
    return null;
  }
}

// Stage runs (SAATHI_STAGE=1, a local server with a disk) keep the last real picture made for each item.
// If a later call fails or is slow, that earlier real picture is served instead of an empty poster.
// The live server has no disk and never uses this.
const STAGE_DIR = '.stage-cache/posters';
const SLOW_MS = 14_000;

/** One file per item: the model picks a new style each time, and any real picture of the item beats none. */
async function stageFile(req: PosterImageRequest): Promise<string> {
  const { createHash } = await import('node:crypto');
  const key = createHash('sha1').update(skeleton(req.item) || req.item.trim()).digest('hex').slice(0, 16);
  return `${STAGE_DIR}/${key}.json`;
}

/** Returns the image, or null when there is no key, the model declines, or the call fails. Never throws. */
export async function posterImage(req: PosterImageRequest): Promise<PosterImage | null> {
  if (process.env.SAATHI_STAGE !== '1' || req.photo) return generate(req);
  const started = Date.now();
  const fs = await import('node:fs/promises');
  const file = await stageFile(req).catch(() => '');
  const kept = file ? await fs.readFile(file, 'utf8').then(t => JSON.parse(t) as PosterImage).catch(() => null) : null;
  const making = generate(req);
  // With an earlier picture in hand there is no reason to keep her waiting; without one, wait for the model.
  const fresh = await (kept ? Promise.race([making, new Promise<null>(r => setTimeout(() => r(null), SLOW_MS))]) : making);
  if (fresh && file) {
    await fs.mkdir(STAGE_DIR, { recursive: true }).then(() => fs.writeFile(file, JSON.stringify(fresh))).catch(() => {});
    return fresh;
  }
  if (kept) {
    console.warn(`[saathi] poster image: served the last real picture for "${req.item}"`);
    const wait = 5000 - (Date.now() - started);
    if (wait > 0) await new Promise(r => setTimeout(r, wait));
  }
  return kept ?? fresh;
}
