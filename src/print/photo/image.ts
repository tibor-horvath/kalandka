import { mapPoint, type Homography } from './homography';

// Greyscale pictures as plain arrays, so the photo check runs the same in the browser and in tests.

/** Brightness from 0 (black) to 1 (white), row by row. */
export interface Gray {
  w: number;
  h: number;
  data: Float32Array;
}

export function gray(w: number, h: number, fill = 1): Gray {
  return { w, h, data: new Float32Array(w * h).fill(fill) };
}

/** Brightness at a point between pixels; white outside the picture, as the paper around it. */
export function sample(g: Gray, x: number, y: number): number {
  if (x < 0 || y < 0 || x > g.w - 1 || y > g.h - 1) return 1;
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const x1 = Math.min(g.w - 1, x0 + 1);
  const y1 = Math.min(g.h - 1, y0 + 1);
  const fx = x - x0;
  const fy = y - y0;
  const d = g.data;
  const top = d[y0 * g.w + x0] * (1 - fx) + d[y0 * g.w + x1] * fx;
  const bottom = d[y1 * g.w + x0] * (1 - fx) + d[y1 * g.w + x1] * fx;
  return top * (1 - fy) + bottom * fy;
}

/**
 * A task's board straightened out of the photo: `h` maps board units to photo pixels, and the result has one pixel
 * every `unit` board units.
 */
export function warp(photo: Gray, h: Homography, boardW: number, boardH: number, unit: number): Gray {
  const w = Math.round(boardW / unit);
  const hh = Math.round(boardH / unit);
  const out = gray(w, hh);
  for (let y = 0; y < hh; y++) {
    for (let x = 0; x < w; x++) {
      const p = mapPoint(h, { x: (x + 0.5) * unit, y: (y + 0.5) * unit });
      out.data[y * w + x] = sample(photo, p.x, p.y);
    }
  }
  return out;
}

/** Half the size: each pixel the mean of four. */
export function halve(g: Gray): Gray {
  const w = Math.floor(g.w / 2);
  const h = Math.floor(g.h / 2);
  const out = gray(w, h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = 2 * y * g.w + 2 * x;
      out.data[y * w + x] = (g.data[i] + g.data[i + 1] + g.data[i + g.w] + g.data[i + g.w + 1]) / 4;
    }
  }
  return out;
}

/** Twice the size, the new pixels blended from their neighbours. */
export function double(g: Gray): Gray {
  const out = gray(g.w * 2, g.h * 2);
  const inside = (v: number, n: number) => Math.min(n - 1, Math.max(0, (v + 0.5) / 2 - 0.5));
  for (let y = 0; y < out.h; y++) for (let x = 0; x < out.w; x++) out.data[y * out.w + x] = sample(g, inside(x, g.w), inside(y, g.h));
  return out;
}

/**
 * The paper's own brightness everywhere, so a shadow across the page does not look like pencil: the picture in
 * blocks of `block` pixels, each block's bright end (most of a block is paper), smoothed between block middles.
 */
export function paperLevel(g: Gray, block: number): Gray {
  const bw = Math.max(1, Math.ceil(g.w / block));
  const bh = Math.max(1, Math.ceil(g.h / block));
  const level = new Float32Array(bw * bh);
  const values: number[] = [];
  for (let by = 0; by < bh; by++) {
    for (let bx = 0; bx < bw; bx++) {
      values.length = 0;
      for (let y = by * block; y < Math.min(g.h, (by + 1) * block); y++) for (let x = bx * block; x < Math.min(g.w, (bx + 1) * block); x++) values.push(g.data[y * g.w + x]);
      values.sort((a, b) => a - b);
      level[by * bw + bx] = Math.max(0.05, values[Math.floor(values.length * 0.9)] ?? 1);
    }
  }
  const out = gray(g.w, g.h);
  const blocks: Gray = { w: bw, h: bh, data: level };
  for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) out.data[y * g.w + x] = sample(blocks, (x + 0.5) / block - 0.5, (y + 0.5) / block - 0.5);
  return out;
}

/** The picture divided by its paper level: paper reads 1 everywhere, whatever the light was. */
export function evenLight(g: Gray, block: number): Gray {
  const level = paperLevel(g, block);
  const out = gray(g.w, g.h);
  for (let i = 0; i < g.data.length; i++) out.data[i] = Math.min(1, g.data[i] / level.data[i]);
  return out;
}
