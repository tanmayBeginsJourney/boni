// Keep small handwriting legible while staying inside the turn's base64 budget.
import type { Pending } from './store';

const LONGEST = 1536;

/** Null when the file is not a picture the browser can read. */
export async function shrink(file: Blob): Promise<Pending | null> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, LONGEST / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(bmp.width * scale));
    canvas.height = Math.max(1, Math.round(bmp.height * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;
    // JPEG has no transparency; a cut-out product sits on white.
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    bmp.close?.();
    for (const quality of [0.9, 0.78, 0.62]) {
      const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
      if (!blob || blob.size > 1_875_000) continue;
      const data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onerror = () => reject(reader.error);
        reader.onload = () => resolve(String(reader.result).split(',')[1] ?? '');
        reader.readAsDataURL(blob);
      });
      if (data) return { blob, photo: { mime: 'image/jpeg', data } };
    }
    return null;
  } catch {
    return null;
  }
}

/** The first picture in a paste or a drop, if there is one. */
export function imageIn(data: DataTransfer | null): File | null {
  for (const f of Array.from(data?.files ?? [])) if (f.type.startsWith('image/')) return f;
  return null;
}
