import { gray, type Gray } from './image';

// The browser's side of the photo check: a photo file and a printed task, as greyscale pictures.

/** Brightness of a canvas's pixels. */
function toGray(ctx: CanvasRenderingContext2D, w: number, h: number): Gray {
  const px = ctx.getImageData(0, 0, w, h).data;
  const g = gray(w, h);
  for (let i = 0; i < w * h; i++) g.data[i] = (0.299 * px[i * 4] + 0.587 * px[i * 4 + 1] + 0.114 * px[i * 4 + 2]) / 255;
  return g;
}

function canvas(w: number, h: number): CanvasRenderingContext2D {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c.getContext('2d', { willReadFrequently: true })!;
}

/** The photo, its longer side at most `maxSide` pixels, turned the way the camera saw it. */
export async function photoGray(file: Blob, maxSide = 2400): Promise<Gray> {
  const bitmap = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * k);
  const h = Math.round(bitmap.height * k);
  const ctx = canvas(w, h);
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return toGray(ctx, w, h);
}

/** A task as printed, drawn from its on-screen SVG at `w`×`h` pixels on white paper. */
export async function svgGray(svg: SVGSVGElement, w: number, h: number): Promise<Gray> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(w));
  copy.setAttribute('height', String(h));
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const ctx = canvas(w, h);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    return toGray(ctx, w, h);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** A greyscale picture as an image address, to show the straightened photo. */
export function grayUrl(g: Gray): string {
  const ctx = canvas(g.w, g.h);
  const img = ctx.createImageData(g.w, g.h);
  for (let i = 0; i < g.w * g.h; i++) {
    const v = Math.round(Math.max(0, Math.min(1, g.data[i])) * 255);
    img.data.set([v, v, v, 255], i * 4);
  }
  ctx.putImageData(img, 0, 0);
  return ctx.canvas.toDataURL('image/jpeg', 0.8);
}
