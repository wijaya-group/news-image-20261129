// PRISM — THE WORLD IN ONE DAY · SUNDAY 29 NOVEMBER 2026
// News-image entry for make.fun competition news-image-20261129.
// Draws the whole image by code: no photos, no network, stdlib only.
// Deterministic: fixed strings only, no clock reads, no cwd reliance.

import { writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- PNG encode
const CRC_TABLE: number[] = [];
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type: string, data: Buffer): Buffer {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  out.writeUInt32BE(crc32(Buffer.concat([Buffer.from(type, "ascii"), data])), 8 + data.length);
  return out;
}
function encodePng(rgba: Uint8Array, w: number, h: number): Buffer {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const raw = Buffer.alloc(h * (1 + w * 4));
  for (let y = 0; y < h; y++) {
    raw[y * (1 + w * 4)] = 0;
    Buffer.from(rgba.buffer, y * w * 4, w * 4).copy(raw, y * (1 + w * 4) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------- 5x7 font
// Each glyph: 7 rows, 5 bits (bit 4 = leftmost pixel).
type Glyph = number[];
const FONT: Record<string, Glyph> = {
  A: [14, 17, 17, 31, 17, 17, 17], B: [30, 17, 17, 30, 17, 17, 30],
  C: [14, 17, 16, 16, 16, 17, 14], D: [30, 17, 17, 17, 17, 17, 30],
  E: [31, 16, 16, 30, 16, 16, 31], F: [31, 16, 16, 30, 16, 16, 16],
  G: [14, 17, 16, 23, 17, 17, 15], H: [17, 17, 17, 31, 17, 17, 17],
  I: [14, 4, 4, 4, 4, 4, 14], J: [7, 2, 2, 2, 2, 18, 12],
  K: [17, 18, 20, 24, 20, 18, 17], L: [16, 16, 16, 16, 16, 16, 31],
  M: [17, 27, 21, 21, 17, 17, 17], N: [17, 25, 21, 19, 17, 17, 17],
  O: [14, 17, 17, 17, 17, 17, 14], P: [30, 17, 17, 30, 16, 16, 16],
  Q: [14, 17, 17, 17, 21, 18, 13], R: [30, 17, 17, 30, 20, 18, 17],
  S: [15, 16, 16, 14, 1, 1, 30], T: [31, 4, 4, 4, 4, 4, 4],
  U: [17, 17, 17, 17, 17, 17, 14], V: [17, 17, 17, 17, 17, 10, 4],
  W: [17, 17, 17, 21, 21, 27, 17], X: [17, 17, 10, 4, 10, 17, 17],
  Y: [17, 17, 10, 4, 4, 4, 4], Z: [31, 1, 2, 4, 8, 16, 31],
  "0": [14, 17, 19, 21, 25, 17, 14], "1": [4, 12, 4, 4, 4, 4, 14],
  "2": [14, 17, 1, 6, 8, 16, 31], "3": [31, 2, 4, 2, 1, 17, 14],
  "4": [2, 6, 10, 18, 31, 2, 2], "5": [31, 16, 30, 1, 1, 17, 14],
  "6": [14, 16, 16, 30, 17, 17, 14], "7": [31, 1, 2, 4, 8, 8, 8],
  "8": [14, 17, 17, 14, 17, 17, 14], "9": [14, 17, 17, 15, 1, 1, 14],
  " ": [0, 0, 0, 0, 0, 0, 0], "!": [4, 4, 4, 4, 4, 0, 4],
  '"': [10, 10, 10, 0, 0, 0, 0], "'": [4, 4, 8, 0, 0, 0, 0],
  "(": [2, 4, 8, 8, 8, 4, 2], ")": [8, 4, 2, 2, 2, 4, 8],
  ",": [0, 0, 0, 0, 4, 4, 8], "-": [0, 0, 0, 14, 0, 0, 0],
  ".": [0, 0, 0, 0, 0, 12, 12], "/": [1, 2, 2, 4, 8, 8, 16],
  ":": [0, 12, 0, 0, 0, 12, 0], ";": [0, 12, 0, 0, 0, 12, 8],
  "?": [14, 17, 1, 6, 4, 0, 4], "+": [0, 4, 4, 31, 4, 4, 0],
  "%": [25, 26, 2, 4, 8, 22, 19], "$": [4, 15, 20, 14, 5, 30, 4],
  "&": [12, 18, 20, 8, 21, 18, 13], "=": [0, 0, 31, 0, 31, 0, 0],
  "#": [10, 10, 31, 10, 31, 10, 10], "@": [14, 17, 23, 21, 22, 16, 14],
  "*": [0, 21, 14, 31, 14, 21, 0], "[": [14, 8, 8, 8, 8, 8, 14],
  "]": [14, 2, 2, 2, 2, 2, 14], "_": [0, 0, 0, 0, 0, 0, 31],
  "<": [2, 4, 8, 16, 8, 4, 2], ">": [8, 4, 2, 1, 2, 4, 8],
  "~": [0, 0, 9, 22, 0, 0, 0], "^": [4, 10, 17, 0, 0, 0, 0],
  "·": [0, 0, 0, 12, 12, 0, 0], "•": [0, 0, 0, 12, 12, 0, 0],
  "×": [0, 17, 10, 4, 10, 17, 0],
};
const NORMALIZE: Record<string, string> = {
  "’": "'", "‘": "'", "“": '"', "”": '"', "–": "-", "—": "-",
  "é": "E", "è": "E", "ê": "E", "á": "A", "à": "A", "â": "A",
  "í": "I", "ó": "O", "ú": "U", "ñ": "N", "ü": "U", "ç": "C",
  "É": "E", "À": "A", "Í": "I", "Ó": "O", "Ú": "U", "Ñ": "N",
};
function normChar(ch: string): string {
  if (FONT[ch]) return ch;
  if (NORMALIZE[ch]) return NORMALIZE[ch];
  const up = ch.toUpperCase();
  if (FONT[up]) return up;
  return "?";
}

// ---------------------------------------------------------------- canvas
type RGB = [number, number, number];
const INK: RGB = [16, 24, 32];
const PAPER: RGB = [247, 249, 250];
const WHITE: RGB = [255, 255, 255];
const SPECTRUM: RGB[] = [
  [124, 58, 237], [37, 99, 235], [13, 148, 136], [22, 163, 74],
  [217, 119, 6], [234, 88, 12], [220, 38, 38],
];
const REGION_COLORS: RGB[] = [
  [220, 38, 38], [234, 88, 12], [217, 119, 6], [22, 163, 74],
  [13, 148, 136], [37, 99, 235], [124, 58, 237], [190, 24, 93],
  [2, 132, 199], [101, 163, 13], [100, 116, 139], [16, 24, 32],
];

class Canvas {
  buf: Uint8Array;
  w: number;
  h: number;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.buf = new Uint8Array(w * h * 4);
  }
  px(x: number, y: number, c: RGB, a = 255): void {
    const ix = Math.floor(x), iy = Math.floor(y);
    if (ix < 0 || iy < 0 || ix >= this.w || iy >= this.h) return;
    const o = (iy * this.w + ix) * 4;
    this.buf[o] = c[0]; this.buf[o + 1] = c[1]; this.buf[o + 2] = c[2]; this.buf[o + 3] = a;
  }
  rect(x: number, y: number, w: number, h: number, c: RGB): void {
    const x0 = Math.max(0, Math.floor(x)), y0 = Math.max(0, Math.floor(y));
    const x1 = Math.min(this.w, Math.ceil(x + w)), y1 = Math.min(this.h, Math.ceil(y + h));
    for (let yy = y0; yy < y1; yy++) {
      let o = (yy * this.w + x0) * 4;
      for (let xx = x0; xx < x1; xx++) {
        this.buf[o] = c[0]; this.buf[o + 1] = c[1]; this.buf[o + 2] = c[2]; this.buf[o + 3] = 255;
        o += 4;
      }
    }
  }
  frame(x: number, y: number, w: number, h: number, c: RGB, t = 1): void {
    this.rect(x, y, w, t, c); this.rect(x, y + h - t, w, t, c);
    this.rect(x, y, t, h, c); this.rect(x + w - t, y, t, h, c);
  }
  // vertical gradient between two colours
  gradV(x: number, y: number, w: number, h: number, top: RGB, bot: RGB): void {
    for (let yy = 0; yy < h; yy++) {
      const f = h <= 1 ? 0 : yy / (h - 1);
      const c: RGB = [
        Math.round(top[0] + (bot[0] - top[0]) * f),
        Math.round(top[1] + (bot[1] - top[1]) * f),
        Math.round(top[2] + (bot[2] - top[2]) * f),
      ];
      this.rect(x, y + yy, w, 1, c);
    }
  }
  // horizontal gradient
  gradH(x: number, y: number, w: number, h: number, left: RGB, right: RGB): void {
    for (let xx = 0; xx < w; xx++) {
      const f = w <= 1 ? 0 : xx / (w - 1);
      const c: RGB = [
        Math.round(left[0] + (right[0] - left[0]) * f),
        Math.round(left[1] + (right[1] - left[1]) * f),
        Math.round(left[2] + (right[2] - left[2]) * f),
      ];
      this.rect(x + xx, y, 1, h, c);
    }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, t = 1): void {
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy, x = Math.round(x0), y = Math.round(y0);
    const half = Math.floor(t / 2);
    for (let guard = 0; guard < 4096; guard++) {
      for (let a = -half; a <= half; a++) for (let b = -half; b <= half; b++) this.px(x + a, y + b, c);
      if (x === Math.round(x1) && y === Math.round(y1)) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x += sx; }
      if (e2 <= dx) { err += dx; y += sy; }
    }
  }
  circle(cx: number, cy: number, r: number, c: RGB): void {
    const rr = Math.round(r);
    for (let yy = -rr; yy <= rr; yy++) {
      const half = Math.floor(Math.sqrt(Math.max(0, rr * rr - yy * yy)));
      for (let xx = -half; xx <= half; xx++) this.px(cx + xx, cy + yy, c);
    }
  }
  ring(cx: number, cy: number, r: number, c: RGB, t = 2): void {
    const rr = Math.round(r);
    for (let a = 0; a < 360; a += 1) {
      const rad = (a * Math.PI) / 180;
      for (let k = -Math.floor(t / 2); k <= Math.floor(t / 2); k++)
        this.px(cx + Math.round((rr + k) * Math.cos(rad)), cy + Math.round((rr + k) * Math.sin(rad)), c);
    }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: RGB): void {
    for (let yy = -Math.round(ry); yy <= Math.round(ry); yy++) {
      const half = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry))));
      for (let xx = -half; xx <= half; xx++) this.px(cx + xx, cy + yy, c);
    }
  }
  poly(pts: [number, number][], c: RGB): void {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of pts) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.ceil(minY); y <= Math.floor(maxY); y++) {
      const xs: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const [x1, y1] = pts[i], [x2, y2] = pts[(i + 1) % pts.length];
        if ((y1 <= y && y2 > y) || (y2 <= y && y1 > y)) {
          xs.push(x1 + ((y - y1) / (y2 - y1)) * (x2 - x1));
        }
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        for (let x = Math.ceil(xs[i]); x <= Math.floor(xs[i + 1]); x++) this.px(x, y, c);
      }
    }
  }
  // text ---------------------------------------------------------------
  textWidth(s: string, scale: number): number {
    let n = 0;
    for (const ch of s) { void normChar(ch); n++; }
    return n === 0 ? 0 : n * 6 * scale - scale;
  }
  text(s: string, x: number, y: number, scale: number, c: RGB): void {
    let cx = Math.round(x);
    const cy = Math.round(y);
    for (const raw of s) {
      const g = FONT[normChar(raw)];
      for (let r = 0; r < 7; r++) {
        const row = g[r];
        for (let col = 0; col < 5; col++) {
          if (row & (1 << (4 - col))) {
            this.rect(cx + col * scale, cy + r * scale, scale, scale, c);
          }
        }
      }
      cx += 6 * scale;
    }
  }
  textCenter(s: string, cx: number, y: number, scale: number, c: RGB): void {
    this.text(s, cx - this.textWidth(s, scale) / 2, y, scale, c);
  }
  wrap(s: string, maxW: number, scale: number): string[] {
    const words = s.split(/\s+/).filter(Boolean);
    const lines: string[] = [];
    let cur = "";
    for (const word of words) {
      const trial = cur ? cur + " " + word : word;
      if (this.textWidth(trial, scale) <= maxW || !cur) cur = trial;
      else { lines.push(cur); cur = word; }
    }
    if (cur) lines.push(cur);
    return lines;
  }
}

// ---------------------------------------------------------------- scenes
// Every scene: sky gradient + sun/light + ground + one BIG bright subject
// + mid-ground props + atmospheric backdrop. PRISM palette throughout.

function sky(g: Canvas, x: number, y: number, w: number, h: number, top: RGB, bot: RGB): void {
  g.gradV(x, y, w, h, top, bot);
}
function sun(g: Canvas, cx: number, cy: number, r: number): void {
  g.circle(cx, cy, r + 4, [255, 214, 90]);
  g.circle(cx, cy, r, [255, 236, 150]);
}
function ground(g: Canvas, x: number, y: number, w: number, h: number, c: RGB): void {
  g.rect(x, y, w, h, c);
}
function person(g: Canvas, cx: number, baseY: number, hgt: number, shirt: RGB, skin: RGB = [232, 180, 140]): void {
  const u = hgt / 22;
  g.circle(cx, baseY - 19 * u, 3.2 * u, skin); // head
  g.rect(cx - 2.6 * u, baseY - 15.5 * u, 5.2 * u, 8 * u, shirt); // torso
  g.rect(cx - 2.6 * u, baseY - 7.5 * u, 2.2 * u, 7.5 * u, INK); // legs
  g.rect(cx + 0.4 * u, baseY - 7.5 * u, 2.2 * u, 7.5 * u, INK);
  g.rect(cx - 4.5 * u, baseY - 15 * u, 1.8 * u, 7 * u, shirt); // arms
  g.rect(cx + 2.7 * u, baseY - 15 * u, 1.8 * u, 7 * u, shirt);
}
function ballotBox(g: Canvas, cx: number, baseY: number, w: number, h: number, box: RGB, slot: RGB): void {
  g.rect(cx - w / 2, baseY - h, w, h, box);
  g.rect(cx - w / 2, baseY - h, w, h * 0.22, [255, 255, 255]);
  g.rect(cx - w * 0.22, baseY - h + h * 0.07, w * 0.44, h * 0.08, slot);
  g.frame(cx - w / 2, baseY - h, w, h, INK, 1);
  // ballot paper sliding in
  g.poly([[cx + w * 0.05, baseY - h - h * 0.42], [cx + w * 0.28, baseY - h - h * 0.42],
    [cx + w * 0.22, baseY - h - h * 0.05], [cx - w * 0.01, baseY - h - h * 0.05]], WHITE);
  g.line(cx + w * 0.08, baseY - h - h * 0.3, cx + w * 0.2, baseY - h - h * 0.3, [37, 99, 235], 2);
  g.line(cx + w * 0.08, baseY - h - h * 0.22, cx + w * 0.2, baseY - h - h * 0.22, [37, 99, 235], 2);
}
function flagPole(g: Canvas, x: number, baseY: number, hgt: number, stripes: RGB[]): void {
  g.rect(x, baseY - hgt, 2, hgt, [90, 90, 90]);
  const fw = 26, fh = Math.round(hgt * 0.28);
  const fy = baseY - hgt;
  const sh = fh / stripes.length;
  for (let i = 0; i < stripes.length; i++) g.rect(x + 2, fy + i * sh, fw, sh + 1, stripes[i]);
  g.frame(x + 2, fy, fw, fh, INK, 1);
}

// 1 — SPAIN: ballot box in Madrid (lead scene)
function sceneSpain(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [255, 236, 170], [255, 214, 130]);
  sun(g, x + w - 34, y + 16, 9);
  // Madrid rooftops, mid-ground
  g.rect(x + 8, y + h - 26, 60, 26, [190, 120, 80]);
  g.rect(x + 74, y + h - 32, 44, 32, [170, 100, 70]);
  g.rect(x + w - 70, y + h - 24, 62, 24, [190, 120, 80]);
  g.rect(x + 8, y + h - 30, 60, 4, [120, 60, 40]);
  ground(g, x, y + h - 12, w, 12, [120, 84, 52]);
  // big ballot box, Spanish red-gold
  const bx = x + w / 2 - 6, by = y + h - 12;
  ballotBox(g, bx, by, 92, 40, [220, 38, 38], INK);
  g.rect(bx - 46, by - 40, 92, 9, [255, 205, 0]); // gold band
  g.rect(bx - 46, by - 31, 92, 4, [255, 255, 255]);
  person(g, x + 52, by, 30, [37, 99, 235]);
  person(g, x + w - 52, by, 30, [22, 163, 74]);
}

// 2 — HORMUZ: tanker + mine in the strait (lead scene)
function sceneHormuz(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [255, 190, 120], [255, 140, 80]);
  sun(g, x + 30, y + 14, 10);
  // strait cliffs
  g.poly([[x, y + h - 22], [x + 46, y + h - 40], [x + 90, y + h - 22]], [150, 110, 80]);
  g.poly([[x + w - 90, y + h - 22], [x + w - 46, y + h - 42], [x + w, y + h - 22]], [150, 110, 80]);
  // sea
  g.gradV(x, y + h - 24, w, 24, [30, 120, 180], [16, 80, 140]);
  g.rect(x, y + h - 24, w, 2, [190, 230, 250]);
  // big tanker
  const tx = x + w / 2 - 10, ty = y + h - 24;
  g.rect(tx - 78, ty - 16, 156, 16, [180, 40, 40]);
  g.rect(tx - 78, ty - 16, 156, 4, [120, 25, 25]);
  g.rect(tx + 52, ty - 34, 22, 18, [240, 240, 240]);
  g.rect(tx + 56, ty - 30, 6, 5, [37, 99, 235]);
  g.rect(tx + 66, ty - 30, 6, 5, [37, 99, 235]);
  g.rect(tx + 30, ty - 28, 8, 12, [220, 38, 38]); // funnel
  // fire + smoke from the hit tank
  g.poly([[tx - 60, ty - 16], [tx - 48, ty - 38], [tx - 36, ty - 16]], [255, 150, 30]);
  g.poly([[tx - 54, ty - 16], [tx - 48, ty - 30], [tx - 42, ty - 16]], [255, 220, 60]);
  g.circle(tx - 48, ty - 42, 7, [90, 90, 90]);
  g.circle(tx - 42, ty - 50, 9, [70, 70, 70]);
  g.circle(tx - 54, ty - 56, 6, [110, 110, 110]);
  // naval mine, spiky, foreground
  const mx = x + w - 36, my = y + h - 8;
  g.circle(mx, my, 8, [40, 40, 40]);
  for (let a = 0; a < 8; a++) {
    const rad = (a * Math.PI) / 4;
    g.line(mx, my, mx + Math.round(11 * Math.cos(rad)), my + Math.round(11 * Math.sin(rad)), [40, 40, 40], 2);
  }
  g.circle(mx, my, 5, [70, 70, 70]);
}

// 3 — MYANMAR: wedding venue under attack (lead scene)
function sceneMyanmar(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [255, 200, 150], [255, 170, 110]);
  // mountains
  g.poly([[x, y + h - 26], [x + 60, y + h - 52], [x + 120, y + h - 26]], [120, 140, 120]);
  g.poly([[x + w - 130, y + h - 26], [x + w - 70, y + h - 50], [x + w, y + h - 26]], [110, 130, 110]);
  ground(g, x, y + h - 14, w, 14, [110, 150, 90]);
  // wedding hall, big, white with gold arch
  const hx = x + w / 2, hy = y + h - 14;
  g.rect(hx - 62, hy - 38, 124, 38, [250, 244, 230]);
  g.poly([[hx - 70, hy - 38], [hx, hy - 56], [hx + 70, hy - 38]], [200, 60, 60]);
  g.rect(hx - 62, hy - 38, 124, 4, [217, 119, 6]);
  // wedding arch + flowers
  g.rect(hx - 20, hy - 30, 4, 30, [217, 119, 6]);
  g.rect(hx + 16, hy - 30, 4, 30, [217, 119, 6]);
  g.rect(hx - 22, hy - 34, 44, 5, [217, 119, 6]);
  g.circle(hx - 20, hy - 34, 4, [255, 120, 160]);
  g.circle(hx + 20, hy - 34, 4, [255, 120, 160]);
  g.circle(hx, hy - 36, 4, [255, 200, 60]);
  // smoke column from the strike
  g.circle(hx + 52, hy - 44, 8, [90, 90, 90]);
  g.circle(hx + 58, hy - 54, 10, [70, 70, 70]);
  g.circle(hx + 50, hy - 62, 7, [110, 110, 110]);
  g.poly([[hx + 44, hy - 38], [hx + 52, hy - 52], [hx + 60, hy - 38]], [255, 150, 30]);
  person(g, hx - 84, hy, 24, [220, 38, 38]);
  person(g, hx + 84, hy, 24, [37, 99, 235]);
}

// 4 — TAIPEI: ballot + Taipei 101
function sceneTaipei(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [180, 220, 250], [230, 240, 250]);
  sun(g, x + w - 22, y + 12, 7);
  // Taipei 101 silhouette
  const tx = x + w - 40;
  for (let i = 0; i < 5; i++) {
    const bw = 26 - i * 3;
    g.rect(tx - bw / 2, y + h - 14 - (i + 1) * 7, bw, 7, [90, 110, 140]);
  }
  g.rect(tx - 2, y + h - 14 - 38, 4, 6, [90, 110, 140]);
  ground(g, x, y + h - 12, w, 12, [120, 130, 110]);
  ballotBox(g, x + w / 2 - 22, y + h - 12, 64, 30, [37, 99, 235], INK);
  g.rect(x + w / 2 - 54, y + h - 42, 64, 7, [220, 38, 38]);
  person(g, x + 24, y + h - 12, 22, [22, 163, 74]);
}

// 5 — DUTERTE: ICC courtroom, The Hague
function sceneDuterte(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [200, 205, 220], [235, 235, 240]);
  // courtroom wall panels
  g.rect(x, y + h - 34, w, 34, [120, 90, 60]);
  g.rect(x, y + h - 34, w, 3, [90, 65, 40]);
  // judge bench, big
  g.rect(x + w / 2 - 52, y + h - 34, 104, 22, [90, 60, 35]);
  g.rect(x + w / 2 - 52, y + h - 34, 104, 4, [140, 100, 60]);
  // scales of justice above bench
  const sx = x + w / 2, sy = y + 8;
  g.rect(sx - 1, sy, 2, 16, [217, 119, 6]);
  g.line(sx - 14, sy + 2, sx + 14, sy + 2, [217, 119, 6], 2);
  g.line(sx - 14, sy + 2, sx - 18, sy + 12, [217, 119, 6], 1);
  g.line(sx + 14, sy + 2, sx + 18, sy + 12, [217, 119, 6], 1);
  g.poly([[sx - 23, sy + 12], [sx - 13, sy + 12], [sx - 18, sy + 18]], [217, 119, 6]);
  g.poly([[sx + 13, sy + 12], [sx + 23, sy + 12], [sx + 18, sy + 18]], [217, 119, 6]);
  g.circle(sx, sy - 2, 3, [217, 119, 6]);
  // gavel on bench
  g.rect(sx - 30, y + h - 38, 14, 4, [60, 40, 20]);
  g.rect(sx - 25, y + h - 38, 3, 9, [60, 40, 20]);
  // defendant figure, small, seated
  person(g, x + w / 2 + 66, y + h - 12, 20, [100, 100, 110]);
  flagPole(g, x + 10, y + h - 12, 44, [[0, 51, 153], [255, 255, 255], [0, 51, 153]]);
}

// 6 — GAZA: clinic with red cross
function sceneGaza(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [250, 220, 180], [235, 200, 160]);
  sun(g, x + 22, y + 12, 7);
  ground(g, x, y + h - 12, w, 12, [190, 170, 130]);
  // clinic, big white block
  const cx = x + w / 2, cy = y + h - 12;
  g.rect(cx - 58, cy - 36, 116, 36, [250, 250, 248]);
  g.frame(cx - 58, cy - 36, 116, 36, INK, 1);
  g.rect(cx - 58, cy - 36, 116, 6, [220, 38, 38]);
  // red cross sign
  g.rect(cx - 6, cy - 30, 12, 12, [220, 38, 38]);
  g.rect(cx - 10, cy - 26, 20, 4, WHITE);
  g.rect(cx - 2, cy - 34, 4, 20, WHITE);
  // door + windows
  g.rect(cx - 8, cy - 16, 16, 16, [60, 90, 120]);
  g.rect(cx - 46, cy - 26, 16, 10, [150, 200, 230]);
  g.rect(cx + 30, cy - 26, 16, 10, [150, 200, 230]);
  // smoke behind
  g.circle(cx + 52, cy - 42, 7, [100, 100, 100]);
  g.circle(cx + 58, cy - 50, 8, [80, 80, 80]);
  // ambulance, small
  g.rect(x + 8, cy - 12, 26, 12, WHITE);
  g.frame(x + 8, cy - 12, 26, 12, INK, 1);
  g.rect(x + 14, cy - 10, 5, 5, [220, 38, 38]);
  g.circle(x + 14, cy, 3, INK); g.circle(x + 28, cy, 3, INK);
  person(g, cx - 76, cy, 20, [22, 163, 74]);
}

// 7 — PAKISTAN: troops send-off
function scenePakistan(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [190, 220, 250], [240, 235, 210]);
  sun(g, x + w - 24, y + 12, 7);
  // transport plane silhouette
  const px = x + w / 2, py = y + 12;
  g.ellipse(px, py, 34, 6, [90, 100, 120]);
  g.poly([[px + 30, py - 2], [px + 44, py - 8], [px + 44, py + 2]], [90, 100, 120]);
  g.poly([[px - 8, py], [px - 2, py - 10], [px + 4, py]], [90, 100, 120]);
  ground(g, x, y + h - 12, w, 12, [140, 120, 80]);
  // marching soldiers, big row
  const by = y + h - 12;
  for (let i = 0; i < 5; i++) {
    const sx = x + 34 + i * 30;
    person(g, sx, by, 30, i % 2 ? [22, 100, 60] : [20, 80, 50]);
    g.rect(sx - 3, by - 24, 6, 3, [20, 80, 50]); // cap
  }
  flagPole(g, x + w - 34, by, 46, [[20, 120, 60], [255, 255, 255], [20, 120, 60]]);
}

// 8 — SWITZERLAND: referendum ballot + Alps
function sceneSwiss(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [170, 210, 245], [225, 235, 245]);
  // Alps
  g.poly([[x, y + h - 20], [x + 40, y + h - 48], [x + 80, y + h - 20]], [200, 210, 225]);
  g.poly([[x + 60, y + h - 20], [x + 110, y + h - 52], [x + 160, y + h - 20]], [220, 228, 238]);
  g.poly([[x + 96, y + h - 52], [x + 104, y + h - 44], [x + 118, y + h - 52]], WHITE);
  ground(g, x, y + h - 12, w, 12, [110, 150, 100]);
  // Swiss cross flag on pole + ballot box
  flagPole(g, x + w - 30, y + h - 12, 44, [[220, 38, 38]]);
  g.rect(x + w - 28, y + h - 56, 10, 4, WHITE);
  g.rect(x + w - 25, y + h - 59, 4, 10, WHITE);
  ballotBox(g, x + w / 2 - 14, y + h - 12, 62, 30, [220, 38, 38], INK);
  person(g, x + 22, y + h - 12, 22, [37, 99, 235]);
}

// 9 — GEORGIA: rally in Tbilisi, EU flags
function sceneGeorgia(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [150, 180, 235], [220, 225, 240]);
  sun(g, x + 24, y + 12, 7);
  // Tbilisi rooftops
  g.rect(x + 8, y + h - 30, 40, 18, [170, 120, 90]);
  g.rect(x + w - 52, y + h - 28, 44, 16, [170, 120, 90]);
  ground(g, x, y + h - 12, w, 12, [130, 110, 90]);
  // crowd, big silhouettes with EU flags
  const by = y + h - 12;
  const shirts: RGB[] = [[37, 99, 235], [220, 38, 38], [22, 163, 74], [217, 119, 6], [124, 58, 237]];
  for (let i = 0; i < 7; i++) person(g, x + 22 + i * 26, by, 26, shirts[i % 5]);
  // EU flag held high
  g.rect(x + w / 2 - 4, by - 46, 2, 34, [90, 90, 90]);
  g.rect(x + w / 2 - 2, by - 46, 34, 20, [0, 51, 153]);
  for (let a = 0; a < 12; a++) {
    const rad = (a * Math.PI) / 6;
    g.circle(x + w / 2 + 15 + Math.round(6 * Math.cos(rad)), by - 36 + Math.round(6 * Math.sin(rad)), 1, [255, 220, 0]);
  }
}

// 10 — UGANDA: Ebola vaccine trial
function sceneUganda(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [190, 230, 200], [240, 245, 235]);
  sun(g, x + 22, y + 12, 7);
  // clinic tent
  g.poly([[x + 10, y + h - 14], [x + 34, y + h - 40], [x + 58, y + h - 14]], [240, 240, 235]);
  g.rect(x + 28, y + h - 22, 12, 8, [220, 38, 38]);
  ground(g, x, y + h - 12, w, 12, [150, 130, 90]);
  // big vial + syringe, foreground
  const cx = x + w / 2 + 16, by = y + h - 12;
  g.rect(cx - 12, by - 34, 24, 34, [200, 230, 245]);
  g.frame(cx - 12, by - 34, 24, 34, INK, 1);
  g.rect(cx - 12, by - 34, 24, 8, [37, 99, 235]);
  g.rect(cx - 4, by - 42, 8, 8, [150, 150, 150]);
  g.rect(cx + 22, by - 40, 3, 26, [180, 180, 180]);
  g.poly([[cx + 23, by - 14], [cx + 26, by - 14], [cx + 24, by - 4]], [180, 180, 180]);
  g.rect(cx + 20, by - 44, 7, 4, [220, 38, 38]);
  // scientist + patient
  person(g, cx - 44, by, 26, [255, 255, 255]);
  person(g, cx + 56, by, 24, [22, 163, 74]);
}

// 11 — VICTORIA: ballot + Melbourne skyline
function sceneVictoria(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [255, 200, 120], [255, 230, 170]);
  sun(g, x + w - 24, y + 12, 8);
  // Melbourne towers
  g.rect(x + 10, y + h - 34, 16, 22, [120, 130, 150]);
  g.rect(x + 30, y + h - 44, 12, 32, [100, 115, 140]);
  g.rect(x + w - 46, y + h - 38, 18, 26, [120, 130, 150]);
  g.rect(x + w - 24, y + h - 30, 14, 18, [100, 115, 140]);
  ground(g, x, y + h - 12, w, 12, [130, 110, 80]);
  ballotBox(g, x + w / 2, y + h - 12, 66, 30, [2, 132, 199], INK);
  g.rect(x + w / 2 - 33, y + h - 42, 66, 5, [220, 38, 38]);
  person(g, x + w - 62, y + h - 12, 22, [217, 119, 6]);
}

// 12 — INDONESIA: borehole rescue
function sceneBorehole(g: Canvas, x: number, y: number, w: number, h: number): void {
  sky(g, x, y, w, h, [180, 225, 200], [235, 245, 230]);
  sun(g, x + w - 22, y + 12, 7);
  // palm trees
  const px = x + 16;
  g.rect(px, y + h - 40, 4, 28, [120, 90, 50]);
  for (let a = 0; a < 5; a++) {
    const rad = (-Math.PI / 2) + (a - 2) * 0.5;
    g.line(px + 2, y + h - 40, px + 2 + Math.round(14 * Math.cos(rad)), y + h - 40 + Math.round(10 * Math.sin(rad)), [22, 140, 70], 2);
  }
  ground(g, x, y + h - 12, w, 12, [150, 120, 80]);
  // borehole: dark pit, big, with rope + rescuer
  const hx = x + w / 2 + 10, hy = y + h - 12;
  g.ellipse(hx, hy - 2, 30, 8, [30, 25, 20]);
  g.ellipse(hx, hy - 2, 20, 5, [10, 8, 6]);
  // rope down into the hole
  g.line(hx + 14, hy - 34, hx + 8, hy - 4, [220, 180, 120], 2);
  // rescuer leaning over the edge
  person(g, hx + 26, hy, 26, [234, 88, 12]);
  // boy's hand reaching up from the hole
  g.rect(hx - 6, hy - 12, 4, 10, [232, 180, 140]);
  // crowd watching
  person(g, hx - 48, hy, 22, [37, 99, 235]);
  person(g, hx + 52, hy, 22, [22, 163, 74]);
}

// ---------------------------------------------------------------- world map
type LonLat = [number, number];
const CONTINENTS: LonLat[][] = [
  // North America
  [[-168, 66], [-140, 70], [-125, 72], [-110, 73], [-95, 80], [-80, 73], [-65, 60],
   [-55, 52], [-60, 45], [-70, 42], [-75, 35], [-80, 26], [-85, 20], [-90, 15],
   [-95, 16], [-100, 20], [-105, 20], [-115, 28], [-125, 40], [-125, 48],
   [-135, 58], [-155, 60], [-165, 60]],
  // South America
  [[-80, 10], [-75, 5], [-80, -3], [-78, -10], [-72, -18], [-70, -25], [-65, -35],
   [-60, -45], [-65, -55], [-68, -52], [-60, -40], [-50, -30], [-40, -20],
   [-35, -8], [-40, -3], [-50, 0], [-55, 5], [-60, 8], [-70, 12]],
  // Africa
  [[-17, 15], [-10, 30], [0, 36], [10, 37], [20, 32], [30, 31], [35, 28],
   [40, 15], [43, 12], [48, 11], [51, 10], [45, 0], [40, -10], [35, -20],
   [32, -28], [25, -34], [18, -32], [12, -18], [9, -5], [9, 4], [-8, 5], [-15, 10]],
  // Eurasia
  [[-10, 36], [-9, 43], [-2, 48], [0, 50], [5, 53], [8, 57], [10, 59], [18, 56],
   [21, 55], [24, 58], [28, 60], [30, 62], [35, 66], [45, 68], [60, 69], [70, 72],
   [80, 73], [100, 76], [120, 73], [140, 72], [160, 70], [178, 66], [178, 62],
   [162, 60], [158, 52], [142, 50], [135, 43], [127, 40], [122, 38], [120, 32],
   [110, 20], [105, 10], [100, 8], [95, 15], [90, 22], [85, 20], [80, 13],
   [77, 8], [73, 16], [66, 25], [60, 25], [57, 26], [52, 26], [50, 29],
   [48, 30], [44, 29], [40, 36], [36, 36], [30, 36], [26, 38], [22, 37],
   [19, 40], [15, 44], [12, 44], [8, 44], [3, 43], [-2, 37], [-6, 36]],
  // Australia
  [[113, -22], [114, -30], [115, -35], [124, -33], [130, -32], [137, -35],
   [140, -38], [145, -38], [150, -37], [153, -32], [153, -27], [150, -22],
   [146, -19], [142, -11], [136, -12], [132, -12], [126, -14], [122, -17], [118, -20]],
  // United Kingdom
  [[-5, 50], [-3, 53], [-5, 56], [-3, 58], [-1, 57], [0, 53], [1, 51]],
  // Japan
  [[130, 31], [132, 33], [135, 34], [137, 35], [139, 36], [140, 38], [141, 40],
   [142, 42], [144, 44], [142, 45], [140, 43], [139, 39], [137, 37], [135, 35],
   [133, 34], [131, 32]],
  // Madagascar
  [[44, -16], [47, -15], [50, -16], [49, -20], [46, -25], [44, -22], [43, -18]],
  // New Zealand
  [[167, -45], [170, -43], [174, -41], [176, -38], [178, -38], [174, -40], [170, -44]],
];
const LAND: RGB = [183, 222, 178];
const SEA: RGB = [206, 230, 245];

interface Pin { lon: number; lat: number; n: string; lead?: boolean; dx: number; dy: number }
const PINS: Pin[] = [
  { lon: -3, lat: 40, n: "1", lead: true, dx: -22, dy: -5 },   // Spain
  { lon: 56, lat: 26, n: "2", lead: true, dx: 7, dy: -15 },   // Hormuz
  { lon: 96, lat: 21, n: "3", lead: true, dx: 7, dy: 5 },     // Myanmar
  { lon: 121, lat: 24, n: "4", dx: 7, dy: -13 },               // Taiwan
  { lon: 4, lat: 52, n: "5", dx: -15, dy: -13 },               // The Hague
  { lon: 34, lat: 31, n: "6", dx: -19, dy: 6 },                // Gaza
  { lon: 45, lat: 24, n: "7", dx: 8, dy: 8 },                  // Saudi Arabia
  { lon: 8, lat: 47, n: "8", dx: -7, dy: 13 },                 // Switzerland
  { lon: 44, lat: 42, n: "9", dx: 8, dy: -15 },                // Georgia
  { lon: 32, lat: 1, n: "10", dx: 7, dy: -13 },                // Uganda
  { lon: 145, lat: -37, n: "11", dx: -18, dy: -5 },            // Victoria
  { lon: 107, lat: -7, n: "12", dx: 7, dy: 7 },                // Indonesia borehole
];

function drawMap(g: Canvas, x: number, y: number, w: number, h: number): void {
  g.rect(x, y, w, h, SEA);
  // graticule
  for (let lon = -150; lon <= 150; lon += 30) {
    const gx = x + ((lon + 170) / 360) * w;
    for (let yy = y; yy < y + h; yy += 3) g.px(gx, yy, [180, 210, 230]);
  }
  for (let lat = -40; lat <= 60; lat += 20) {
    const gy = y + ((75 - lat) / 130) * h;
    for (let xx = x; xx < x + w; xx += 3) g.px(xx, gy, [180, 210, 230]);
  }
  const proj = (lon: number, lat: number): [number, number] => [
    x + ((lon + 170) / 360) * w,
    y + ((75 - lat) / 130) * h,
  ];
  for (const polyPts of CONTINENTS) g.poly(polyPts.map(([lo, la]) => proj(lo, la)), LAND);
  for (const p of PINS) {
    const [px, py] = proj(p.lon, p.lat);
    // small dot on the map
    g.circle(px, py, 4, p.lead ? [220, 38, 38] : [37, 99, 235]);
    g.ring(px, py, 4, WHITE, 1);
    // numbered label box on a leader, so crowded pins stay readable
    const bw = p.n.length > 1 ? 15 : 12;
    const bx = px + p.dx, by = py + p.dy;
    g.line(px, py, bx + bw / 2, by + 5, [90, 100, 110], 1);
    g.rect(bx, by, bw, 11, WHITE);
    g.frame(bx, by, bw, 11, INK, 1);
    g.textCenter(p.n, bx + bw / 2, by + 2, 1, INK);
  }
  g.frame(x, y, w, h, INK, 1);
}

// ---------------------------------------------------------------- timeline
interface TEvent { h: number; label: string; top: boolean }
const TIMELINE: TEvent[] = [
  { h: 0, label: "MACY'S 100TH", top: true },
  { h: 3, label: "TAIWAN POLLS", top: false },
  { h: 6, label: "SPAIN POLLS OPEN", top: true },
  { h: 9, label: "HORMUZ HIT", top: false },
  { h: 12, label: "MYANMAR STRIKES", top: true },
  { h: 15, label: "DUTERTE TRIAL", top: false },
  { h: 18, label: "VICTORIA CALLED", top: true },
  { h: 21, label: "SPAIN POLLS CLOSE", top: false },
];
function drawTimeline(g: Canvas, x: number, y: number, w: number, h: number): void {
  const midY = y + h / 2;
  const clampX = (cx: number, tw: number): number =>
    Math.max(x + 1, Math.min(x + w - 1 - tw, cx - tw / 2));
  g.rect(x, midY, w, 2, INK);
  for (let hh = 0; hh <= 24; hh += 6) {
    const tx = x + (hh / 24) * w;
    g.line(tx, midY - 4, tx, midY + 4, INK, 1);
    const label = String(hh).padStart(2, "0") + ":00";
    g.text(label, clampX(tx, g.textWidth(label, 1)), midY + 6, 1, [90, 100, 110]);
  }
  for (const ev of TIMELINE) {
    const tx = x + (ev.h / 24) * w;
    g.circle(tx, midY, 4, [220, 38, 38]);
    g.ring(tx, midY, 4, WHITE, 1);
    const labelY = ev.top ? y + 2 : midY + 15;
    g.text(ev.label, clampX(tx, g.textWidth(ev.label, 1)), labelY, 1, INK);
  }
}

// ---------------------------------------------------------------- bars
interface BarRow { name: string; n: number; color: RGB }
const REGION_BARS: BarRow[] = [
  { name: "EAST ASIA", n: 5, color: REGION_COLORS[0] },
  { name: "SOUTH ASIA", n: 2, color: REGION_COLORS[1] },
  { name: "SOUTHEAST ASIA", n: 4, color: REGION_COLORS[2] },
  { name: "WESTERN EUROPE", n: 7, color: REGION_COLORS[3] },
  { name: "EASTERN EUROPE", n: 4, color: REGION_COLORS[4] },
  { name: "MIDDLE EAST", n: 5, color: REGION_COLORS[5] },
  { name: "GULF", n: 2, color: REGION_COLORS[6] },
  { name: "AFRICA", n: 4, color: REGION_COLORS[7] },
  { name: "NORTH AMERICA", n: 4, color: REGION_COLORS[8] },
  { name: "SOUTH AMERICA", n: 3, color: REGION_COLORS[9] },
  { name: "OCEANIA", n: 3, color: REGION_COLORS[10] },
  { name: "WORLD", n: 3, color: [16, 24, 32] },
];
const FIELD_BARS: BarRow[] = [
  { name: "POLITICS", n: 15, color: [220, 38, 38] },
  { name: "SOCIETY", n: 7, color: [22, 163, 74] },
  { name: "CONFLICT", n: 6, color: [234, 88, 12] },
  { name: "ECONOMY", n: 6, color: [217, 119, 6] },
  { name: "TECHNOLOGY", n: 6, color: [37, 99, 235] },
  { name: "CULTURE", n: 6, color: [124, 58, 237] },
];
function drawBarRows(g: Canvas, x: number, y: number, colW: number, rows: BarRow[], rowH: number, maxN: number, labelW: number): void {
  let cy = y;
  for (const r of rows) {
    g.text(r.name, x, cy, 1, INK);
    const bw = Math.max(4, Math.round(((colW - labelW - 18) * r.n) / maxN));
    g.rect(x + labelW, cy + 1, bw, 5, r.color);
    g.text(String(r.n), x + labelW + bw + 3, cy, 1, INK);
    cy += rowH;
  }
}

// ---------------------------------------------------------------- content
interface Lead {
  tag: string; tagColor: RGB; headline: string[]; body: string; why: string;
  key: string; sources: string; scene: (g: Canvas, x: number, y: number, w: number, h: number) => void;
}
const LEADS: Lead[] = [
  {
    tag: "SPAIN · LEAD 1", tagColor: [220, 38, 38],
    headline: ["SPAIN VOTES:", "FAR RIGHT AT", "THE GATE"],
    body: "Snap election for 350 deputies + 209 senators. Polls put the People's Party first; leader Feijoo may need far-right Vox to govern.",
    why: "WHY IT MATTERS: Vox in government would shift EU migration and economic policy.",
    key: "HOUSING + IMMIGRATION DOMINATED THE CAMPAIGN",
    sources: "SOURCES: GUARDIAN, BBC, CNBC · VERIFIED 29 NOV",
    scene: sceneSpain,
  },
  {
    tag: "HORMUZ · LEAD 2", tagColor: [234, 88, 12],
    headline: ["TWO TANKERS", "HIT MINES"],
    body: "Iran says two oil tankers struck naval mines in the strait; one caught fire. The US disabled a ship breaching its blockade of Iranian ports.",
    why: "WHY IT MATTERS: Hormuz carries a large share of world oil. Attacks there lift prices worldwide.",
    key: "DOLLAR PASSES 3M RIALS — A RECORD",
    sources: "SOURCES: MIDDLE EAST EYE, CBS · VERIFIED 29 NOV",
    scene: sceneHormuz,
  },
  {
    tag: "MYANMAR · LEAD 3", tagColor: [190, 24, 93],
    headline: ["MYANMAR STRIKES", "KILL 60+"],
    body: "Four airstrikes in three days hit a wedding venue in Mobye and a market in Mrauk-U. Many of the dead and injured were children.",
    why: "WHY IT MATTERS: civilians bear the toll of the civil war. The military seized power in 2021.",
    key: "WITNESSES + OPPOSITION GAVE THE FIGURES",
    sources: "SOURCES: GUARDIAN, BBC, AFP · VERIFIED 29 NOV",
    scene: sceneMyanmar,
  },
];

interface Story { n: number; region: number; text: string }
const STORIES: Story[] = [
  { n: 1, region: 3, text: "SPAIN VOTES: PP FIRST, VOX KINGMAKER — GUARDIAN" },
  { n: 2, region: 6, text: "HORMUZ: TWO TANKERS HIT MINES — M. EAST EYE" },
  { n: 3, region: 2, text: "MYANMAR STRIKES KILL 60+ — GUARDIAN" },
  { n: 4, region: 0, text: "TAIWAN DPP DOUBLES CONSTITUENCIES — BBC" },
  { n: 5, region: 0, text: "CHINA: REUNIFICATION CANNOT BE STOPPED — AJ" },
  { n: 6, region: 0, text: "SAMSUNG TO SHOW HUMANOID ROBOT AT CES — YONHAP" },
  { n: 7, region: 0, text: "HONG KONG CHECKS AFTER TUEN MUN FIRE — SCMP" },
  { n: 8, region: 0, text: "KIM MAY VISIT CHINA IN EARLY DEC — YONHAP" },
  { n: 9, region: 1, text: "PAKISTAN ASTRONAUT FLIES ON CHINA MISSION — BBC" },
  { n: 10, region: 1, text: "HASINA TO RETURN DEC 16; CLASHES — INSHORTS" },
  { n: 11, region: 2, text: "DUTERTE ICC TRIAL BEGINS AT THE HAGUE — GUARDIAN" },
  { n: 12, region: 2, text: "LAOS LEAVES UN LEAST DEVELOPED LIST — SCMP" },
  { n: 13, region: 2, text: "BOY RESCUED FROM 30M BOREHOLE — AL JAZEERA" },
  { n: 14, region: 3, text: "SWISS VOTE ON EASING WEAPONS EXPORTS — S. TIMES" },
  { n: 15, region: 3, text: "S&P KEEPS FRANCE A+, OUTLOOK NEGATIVE — FRANCE 24" },
  { n: 16, region: 3, text: "UK WELFARE SYSTEMS OFFLINE AFTER HACK — GUARDIAN" },
  { n: 17, region: 3, text: "EU TO VOTE ON $10BN ASTRONAUT PLAN — GUARDIAN" },
  { n: 18, region: 3, text: "REAL MADRID LOSE 2-1 TO ALAVES — APEX" },
  { n: 19, region: 3, text: "MAN UTD THRASHED 4-0 BY BRENTFORD — JAPAN TIMES" },
  { n: 20, region: 4, text: "GEORGIA RALLIES FOR EU PATH — TAGESSCHAU" },
  { n: 21, region: 4, text: "TIRANA PROTESTS TURN VIOLENT; 30 HURT — CBC" },
  { n: 22, region: 4, text: "ESTONIA CLOSES LAST RUSSIA BUS LINK — MEDUZA" },
  { n: 23, region: 4, text: "TRIBUNAL REJECTS FALKLANDS DRILLING HALT — BBC" },
  { n: 24, region: 5, text: "PAKISTAN SENDS TROOPS TO SAUDI ARABIA — FRANCE 24" },
  { n: 25, region: 5, text: "NETANYAHU OFFERS EISENKOT ROTATION — BBC" },
  { n: 26, region: 5, text: "UN CONDEMNS GAZA STRIKE KILLING MSF STAFF — BBC" },
  { n: 27, region: 5, text: "WEST BANK: SETTLERS BURN 30 CARS — S. TIMES" },
  { n: 28, region: 5, text: "IRAN WARNS IRAQ OVER BORDER CROSSINGS — BBC" },
  { n: 29, region: 6, text: "GUNMEN HIJACK VESSEL OFF YEMEN, THEN LEAVE — AFP" },
  { n: 30, region: 7, text: "UGANDA TRIALS MRNA EBOLA VACCINE — AFRICANEWS" },
  { n: 31, region: 7, text: "CAMEROON WOMEN LEAD RED FRIDAY — EL PAIS" },
  { n: 32, region: 7, text: "MASHABA ELECTED JOHANNESBURG MAYOR — AFRICANEWS" },
  { n: 33, region: 7, text: "DANGOTE REFINERY PLANS $47BN IPO — CNBC" },
  { n: 34, region: 8, text: "INDIANA BANK SHUT; $5.9BN ASSETS — CNN" },
  { n: 35, region: 8, text: "OPENAI COUNTERSUES APPLE — BBC" },
  { n: 36, region: 8, text: "MACY'S 100TH PARADE, TWO DAYS LATE — BBC" },
  { n: 37, region: 8, text: "BEACH BOYS' MIKE LOVE DIES AT 85 — FRANCE 24" },
  { n: 38, region: 9, text: "PALMEIRAS WIN COPA LIBERTADORES — FIFA" },
  { n: 39, region: 9, text: "HONDURAS BUS CRASH KILLS AT LEAST NINE — REUTERS" },
  { n: 40, region: 9, text: "EL NINO FLOODS HIT PERU, ECUADOR — GUARDIAN" },
  { n: 41, region: 10, text: "COALITION WINS VICTORIA ELECTION — GUARDIAN" },
  { n: 42, region: 10, text: "BONDI HERO WINS CROSS OF VALOUR — AL JAZEERA" },
  { n: 43, region: 10, text: "MATILDAS BEAT COLOMBIA 3-1 — ABC" },
  { n: 44, region: 11, text: "OIL FALLS AS OPEC+ FACES 2027 TALKS — S. TIMES" },
  { n: 45, region: 11, text: "BINANCE HACK BLAMED ON N. KOREA — YONHAP" },
  { n: 46, region: 11, text: "COP31 ENDS, NO FOSSIL-FUEL MENTION — ECO-BUSINESS" },
];

const GRID_SCENES: { label: string; fn: (g: Canvas, x: number, y: number, w: number, h: number) => void }[] = [
  { label: "TAIPEI BALLOT", fn: sceneTaipei },
  { label: "DUTERTE: ICC TRIAL", fn: sceneDuterte },
  { label: "GAZA CLINIC", fn: sceneGaza },
  { label: "PAKISTAN TROOPS", fn: scenePakistan },
  { label: "SWISS REFERENDUM", fn: sceneSwiss },
  { label: "GEORGIA RALLY", fn: sceneGeorgia },
  { label: "UGANDA VACCINE", fn: sceneUganda },
  { label: "VICTORIA VOTES", fn: sceneVictoria },
  { label: "BOREHOLE RESCUE", fn: sceneBorehole },
];

const NUMBERS: [string, string][] = [
  ["350+209", "SPAIN SEATS"], ["2", "TANKERS HIT"], ["60+", "KILLED, MYANMAR"],
  ["$5.9BN", "BANK FAILURE"], ["$6.3BN", "BINANCE HACK"], ["18-3", "FALKLANDS VOTE"],
  ["100TH", "MACY'S PARADE"], ["4TH", "PALMEIRAS TITLE"],
];

const ALSO_ON = "ZELENSKYY OFFERS CEASEFIRE ALONG FRONT LINE · US BOND YIELDS HIT 4.921% · EU GAS RESERVES FALL TO 66.6% · UN WARNS HUNGER THREATENS 16 COUNTRIES · FRANCE ENTERS TECHNICAL RECESSION · NATO SCRAMBLES OVER LATVIA DRONE · LULA NAMES TRABUCO FINANCE MINISTER · EU BUDGET TALKS FAIL, RESUME DEC 17 · KATSEYE CANCELS MEXICO CITY CONCERT · S. KOREA R&D SPENDING UP 6% · RUSSELL TAKES POLE AT QATAR GP · GUKESH-SINDAROV DRAW GAME 4";

const DATE_CHECK_LEFT = "LEFT OUT (NOT 29 NOV): KUNAR SCHOOL BLAST, BLACK FRIDAY $13.1BN, LA QUAKE 5.0, RUSSIAN DRONE CLAIM, GERMAN BUDGET.";
const DATE_CHECK_NOTYET = "NOT YET: SPAIN RESULTS, CYBER MONDAY, ESTONIA BUS LINK, EU SPACE VOTE, SAMSUNG ROBOT.";
const DATE_CHECK_LEGEND = "LEGEND: EVERY STORY DATED 29 NOV 2026 OR FIRST REPORTED THAT DAY, IN ANY TIME ZONE.";

const SOURCES_TEXT = "EVERY STORY DATED 29 NOV 2026 OR FIRST REPORTED THAT DAY, IN ANY TIME ZONE. SOURCES NAMED PER STORY: BBC, GUARDIAN, REUTERS, AFP, AL JAZEERA, CNBC, YONHAP, FRANCE 24, SCMP, AFRICANEWS, CNN, FIFA, ABC.";
const SOURCES_CHECK = "46 STORIES · 11 REGIONS · 12 SCENES · NO LOCAL NEWS · NO PHOTOS — ALL DRAWN";

// ---------------------------------------------------------------- layout helpers
function sectionBar(g: Canvas, x: number, y: number, w: number, title: string): void {
  g.rect(x, y, w, 13, INK);
  g.text(title, x + 5, y + 3, 1, WHITE);
}
function spectrumStripe(g: Canvas, x: number, y: number, w: number, h: number): void {
  const bw = w / SPECTRUM.length;
  for (let i = 0; i < SPECTRUM.length; i++) g.rect(x + i * bw, y, bw + 1, h, SPECTRUM[i]);
}
function drawLead(g: Canvas, lead: Lead, x: number, y: number, w: number, h: number): void {
  g.rect(x, y, w, h, WHITE);
  g.frame(x, y, w, h, INK, 1);
  lead.scene(g, x + 1, y + 1, w - 2, 50);
  let cy = y + 54;
  g.text(lead.tag, x + 6, cy, 1, lead.tagColor);
  cy += 11;
  for (const line of lead.headline) {
    g.text(line, x + 6, cy, 3, INK);
    cy += 23;
  }
  cy += 2;
  for (const line of g.wrap(lead.body, w - 12, 1)) {
    g.text(line, x + 6, cy, 1, [60, 70, 80]);
    cy += 8;
  }
  cy += 2;
  for (const line of g.wrap(lead.why, w - 12, 1)) {
    g.text(line, x + 6, cy, 1, [190, 90, 10]);
    cy += 8;
  }
  // decorative spectrum divider when a 2-line headline leaves air
  if (cy <= y + h - 34) spectrumStripe(g, x + 6, cy + 2, w - 12, 3);
  // key fact + sources pinned to the panel bottom
  g.text(lead.key, x + 6, y + h - 18, 1, INK);
  g.rect(x + 6, y + h - 10, w - 12, 1, [200, 205, 210]);
  g.text(lead.sources, x + 6, y + h - 8, 1, [90, 100, 110]);
}

// ---------------------------------------------------------------- assembly
function build(): Canvas {
  const g = new Canvas(W, H);
  g.rect(0, 0, W, H, PAPER);

  // ---- masthead
  // prism logo: gold sun + spectrum rays
  g.circle(30, 38, 13, [255, 205, 0]);
  g.circle(30, 38, 9, [255, 230, 120]);
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.32;
    g.line(30 + Math.round(15 * Math.cos(a)), 38 + Math.round(15 * Math.sin(a)),
      30 + Math.round(22 * Math.cos(a)), 38 + Math.round(22 * Math.sin(a)), SPECTRUM[i], 2);
  }
  g.text("PRISM", 62, 10, 6, INK);
  g.text("THE WORLD IN ONE DAY", 64, 58, 2, [90, 100, 110]);
  g.text("SUNDAY 29 NOVEMBER 2026", 602, 12, 3, INK);
  g.text("SUN 29 NOV 2026 · 23:59 UTC · THE DAY IN FULL", 602, 40, 1, [90, 100, 110]);
  const stats = ["STORIES 46", "REGIONS 11", "SCENES 12"];
  for (let i = 0; i < 3; i++) {
    const bx = 676 + i * 116;
    g.rect(bx, 56, 108, 22, WHITE);
    g.frame(bx, 56, 108, 22, INK, 1);
    g.textCenter(stats[i], bx + 54, 63, 1, INK);
  }
  spectrumStripe(g, 8, 86, 1008, 4);

  // ---- leads
  for (let i = 0; i < 3; i++) drawLead(g, LEADS[i], 8 + i * 336, 94, 328, 200);

  // ---- scenes strip
  sectionBar(g, 8, 298, 1008, "THE DAY IN PICTURES · 12 DRAWN SCENES");
  const row1W = 195, row2W = 246;
  for (let i = 0; i < 5; i++) {
    const sx = 8 + i * (row1W + 8);
    GRID_SCENES[i].fn(g, sx, 314, row1W, 60);
    g.frame(sx, 314, row1W, 60, INK, 1);
    g.textCenter(GRID_SCENES[i].label, sx + row1W / 2, 376, 1, INK);
  }
  for (let i = 0; i < 4; i++) {
    const sx = 8 + i * (row2W + 8);
    GRID_SCENES[5 + i].fn(g, sx, 388, row2W, 60);
    g.frame(sx, 388, row2W, 60, INK, 1);
    g.textCenter(GRID_SCENES[5 + i].label, sx + row2W / 2, 450, 1, INK);
  }

  // ---- map + breadth band
  sectionBar(g, 8, 462, 492, "WORLD MAP · WHERE THE DAY HAPPENED");
  drawMap(g, 8, 478, 492, 106);
  drawTimeline(g, 8, 588, 492, 40);

  const rx = 508, rw = 508;
  sectionBar(g, rx, 462, rw, "BREADTH · 46 STORIES, 11 REGIONS, 6 FIELDS");
  g.rect(rx, 478, rw, 150, WHITE);
  g.frame(rx, 478, rw, 150, INK, 1);
  const colW = 246;
  drawBarRows(g, rx + 8, 486, colW, REGION_BARS.slice(0, 6), 11, 7, 92);
  drawBarRows(g, rx + 262, 486, colW, REGION_BARS.slice(6), 11, 7, 92);
  g.text("FIELDS", rx + 8, 560, 1, [90, 100, 110]);
  g.rect(rx + 8, 570, rw - 16, 1, [200, 205, 210]);
  for (let i = 0; i < FIELD_BARS.length; i++) {
    const fx = rx + 8 + (i % 3) * 166;
    const fy = 576 + Math.floor(i / 3) * 14;
    const f = FIELD_BARS[i];
    g.rect(fx, fy, 8, 8, f.color);
    g.text(f.name + " " + f.n, fx + 12, fy + 1, 1, INK);
  }
  g.text("PINS: 1-3 LEADS · 4-12 KEY STORIES", rx + 8, 610, 1, [90, 100, 110]);

  // ---- story list
  sectionBar(g, 8, 632, 1008, "ALL 46 STORIES · IN FULL, BY REGION");
  const colX = [8, 348, 688];
  for (let i = 0; i < STORIES.length; i++) {
    const s = STORIES[i];
    const col = Math.floor(i / 16);
    const row = i % 16;
    const x = colX[col];
    const y = 649 + row * 13;
    const dot = REGION_COLORS[s.region];
    g.rect(x, y + 1, 6, 6, dot);
    g.text(String(s.n).padStart(2, "0"), x + 10, y, 1, INK);
    g.text(s.text, x + 30, y, 1, [40, 50, 60]);
  }

  // ---- numbers strip
  sectionBar(g, 8, 860, 1008, "THE DAY IN NUMBERS");
  for (let i = 0; i < NUMBERS.length; i++) {
    const cx = 8 + i * 126;
    g.textCenter(NUMBERS[i][0], cx + 63, 875, 2, INK);
    g.textCenter(NUMBERS[i][1], cx + 63, 890, 1, [90, 100, 110]);
    if (i > 0) g.rect(cx, 878, 1, 20, [200, 205, 210]);
  }

  // ---- bottom row: date check / also on / sources
  const panels = [
    { x: 8, title: "DATE CHECK", lines: [DATE_CHECK_LEFT, DATE_CHECK_NOTYET, DATE_CHECK_LEGEND] },
    { x: 348, title: "ALSO ON", lines: [ALSO_ON] },
    { x: 688, title: "SOURCES & VERIFICATION", lines: [SOURCES_TEXT, SOURCES_CHECK] },
  ];
  for (const p of panels) {
    g.rect(p.x, 900, 328, 96, WHITE);
    g.frame(p.x, 900, 328, 96, INK, 1);
    sectionBar(g, p.x + 1, 901, 326, p.title);
    let cy = 918;
    for (const para of p.lines) {
      for (const line of g.wrap(para, 316, 1)) {
        g.text(line, p.x + 6, cy, 1, [40, 50, 60]);
        cy += 8;
      }
      cy += 2;
    }
  }

  // ---- footer
  g.textCenter("PRISM — THE WORLD IN ONE DAY · SUNDAY 29 NOVEMBER 2026 · DRAWN BY CODE, NO PHOTOGRAPHS · 46 STORIES · 11 REGIONS · 12 SCENES",
    W / 2, 1002, 1, [90, 100, 110]);
  return g;
}

// ---------------------------------------------------------------- main
function main(): void {
  // Overflow guard: warn (to stderr) if any story line would run past its column.
  for (const s of STORIES) {
    const w = new Canvas(1, 1).textWidth(s.text, 1);
    if (w > 298) console.error("OVERFLOW story " + s.n + ": " + w + "px");
  }
  const canvas = build();
  const png = encodePng(canvas.buf, W, H);
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + "/entry.png", png);
  console.log("wrote " + outDir + "/entry.png (" + png.length + " bytes, " + W + "x" + H + ")");
}

main();
