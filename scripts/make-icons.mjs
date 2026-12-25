// Draws the home-screen icons from flat shapes and writes them as PNGs (and
// an SVG for the browser tab), with no image library: `npm run icons`.
//
// The ship at sunset (Cody's choice, option 4 of the title-and-icon study),
// cut as the title's print is (`src/art/title/poster.ts`): a black ship in the
// sun's disc, the sky in flat rings of ink round it, and the light broken on
// the water. One drawing for every size, in a 36 by 36 field; the maskable
// icon stands the same drawing smaller in a field run out to 48, so a
// launcher's mask never cuts the ship.
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

const SEA = 24.5;
const SUN = [18, 21.5];
const KEY = '#12132a';
const PAPER = '#fbf1d8';

/** A leaf-shaped stroke of ink across the water, as the title's glints are. */
const glint = (y, half, fill, x = SUN[0], thick = 0.5) => ({
  fill,
  points: [
    [x - half, y],
    [x - half * 0.4, y - thick],
    [x + half * 0.5, y - thick * 0.8],
    [x + half, y],
    [x + half * 0.3, y + thick],
    [x - half * 0.5, y + thick * 0.8],
  ],
});

/** Back to front: discs (`r`, about the sun) and polygons (`points`). */
const SHAPES = [
  { fill: '#462e60', r: 60 },
  { fill: '#6f2f55', r: 20.5 },
  { fill: '#a93b46', r: 16.6 },
  { fill: '#e2602e', r: 13.2 },
  { fill: '#ffb257', r: 10.6 },
  { fill: PAPER, r: 9 },
  // The sea, over the sun's lower part.
  {
    fill: '#25597a',
    points: [
      [-20, SEA],
      [56, SEA],
      [56, 60],
      [-20, 60],
    ],
  },
  {
    fill: '#1b3259',
    points: [
      [-20, 29],
      [4, 28.4],
      [18, 29.4],
      [33, 28.6],
      [56, 29.2],
      [56, 60],
      [-20, 60],
    ],
  },
  {
    fill: '#141d3f',
    points: [
      [-20, 33.4],
      [8, 33],
      [24, 33.8],
      [56, 33.2],
      [56, 60],
      [-20, 60],
    ],
  },
  glint(26.6, 9.5, '#ffd79a'),
  glint(28.6, 7.4, '#f59a4c', 18.6),
  glint(30.5, 7.8, '#f59a4c', 17.3),
  glint(32.4, 5.2, '#e2602e', 18.8),
  glint(34.3, 5.6, '#e2602e', 17.6),
  // The ship: a hull, a mast and her sails, all in the key ink.
  {
    fill: KEY,
    points: [
      [8.2, 21.4],
      [12.5, 22.2],
      [23.5, 22.2],
      [29.2, 20.6],
      [27.2, 24.4],
      [25.2, 25.9],
      [11.2, 25.9],
      [9.4, 24.2],
    ],
  },
  {
    fill: KEY,
    points: [
      [17.3, 4.6],
      [18.1, 4.6],
      [18.3, 22.6],
      [17.1, 22.6],
    ],
  },
  {
    fill: KEY,
    points: [
      [18.9, 7],
      [23.2, 11],
      [25.8, 15.6],
      [26.6, 19.9],
      [22.6, 20.3],
      [18.9, 20.4],
    ],
  },
  {
    fill: KEY,
    points: [
      [16.5, 8.8],
      [16.5, 20.5],
      [9, 20.3],
      [12.4, 15.8],
    ],
  },
  // Her pennant, in the one hot ink.
  {
    fill: '#e2602e',
    points: [
      [18, 4.4],
      [22.6, 5.5],
      [18, 6.6],
    ],
  },
];

const rgb = (hex) => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));

function crc32(bytes) {
  let crc = ~0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
  }
  return ~crc >>> 0;
}

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

/** Whether a shape covers a point. */
function covers(shape, x, y) {
  if (shape.r) {
    return (x - SUN[0]) ** 2 + (y - SUN[1]) ** 2 < shape.r ** 2;
  }
  let inside = false;
  const p = shape.points;
  for (let i = 0, j = p.length - 1; i < p.length; j = i, i += 1) {
    const [ax, ay] = p[i];
    const [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
  }
  return inside;
}

/** How many samples each way a pixel is worked out from, so every edge is smooth. */
const FINE = 4;

/** A `size`-pixel PNG of the drawing, in a field `field` units wide about the middle of its 36. */
function png(size, field = 36) {
  const inks = SHAPES.map((s) => rgb(s.fill));
  const from = 18 - field / 2;
  const step = field / size / FINE;
  const raw = Buffer.alloc(size * (size * 3 + 1));
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const sum = [0, 0, 0];
      for (let v = 0; v < FINE; v += 1) {
        for (let u = 0; u < FINE; u += 1) {
          const px = from + (x * FINE + u + 0.5) * step;
          const py = from + (y * FINE + v + 0.5) * step;
          let top = SHAPES.length - 1;
          while (top > 0 && !covers(SHAPES[top], px, py)) top -= 1;
          inks[top].forEach((c, i) => (sum[i] += c));
        }
      }
      raw.set(
        sum.map((c) => Math.round(c / FINE ** 2)),
        y * (size * 3 + 1) + 1 + x * 3,
      );
    }
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

/** The same shapes as an SVG: sharp at any size in a tab. */
function svg() {
  const n = (v) => String(Math.round(v * 100) / 100);
  const parts = SHAPES.map((s) => {
    if (!s.r)
      return `<path fill="${s.fill}" d="M${s.points.map((p) => p.map(n).join(' ')).join('L')}Z"/>`;
    return `<circle cx="${SUN[0]}" cy="${SUN[1]}" r="${n(s.r)}" fill="${s.fill}"/>`;
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">${parts.join('')}</svg>\n`;
}

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/apple-touch-icon.png', png(180));
writeFileSync('public/icons/icon-192.png', png(192));
writeFileSync('public/icons/icon-512.png', png(512));
writeFileSync('public/icons/icon-maskable-192.png', png(192, 48));
writeFileSync('public/icons/icon-maskable-512.png', png(512, 48));
writeFileSync('public/icons/favicon-32.png', png(32));
writeFileSync('public/icons/favicon.svg', svg());
console.log('icons written');
