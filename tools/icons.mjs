// Custom Device Mockup icon: layered laptop + overlapping phone silhouette.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function u32(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n >>> 0);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([u32(data.length), input, u32(crc32(input))]);
}

function roundedRectSDF(px, py, cx, cy, hw, hh, r) {
  const qx = Math.abs(px - cx) - hw + r;
  const qy = Math.abs(py - cy) - hh + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - r;
}

function blend(bg, fg, alpha) {
  const a = Math.max(0, Math.min(1, alpha));
  return [
    Math.round(bg[0] * (1 - a) + fg[0] * a),
    Math.round(bg[1] * (1 - a) + fg[1] * a),
    Math.round(bg[2] * (1 - a) + fg[2] * a)
  ];
}

function cov(d, aa) {
  return Math.max(0, Math.min(1, 0.5 - d / aa));
}

const BG = [0x2f, 0x55, 0x46];        // architectural forest slate
const BG_HI = [0x3d, 0x69, 0x57];     // subtle studio top glow
const CREAM = [0xf3, 0xf1, 0xea];     // warm paper frame
const SCREEN = [0x21, 0x3b, 0x30];    // recessed screen well
const ACCENT = [0x9c, 0xc0, 0xad];    // crisp screen accent bar
const SHADOW = [0x14, 0x26, 0x1f];    // soft overlapping shadow

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const aa = 1.15;
  for (let y = 0; y < n; y++) {
    const row = y * (n * 3 + 1);
    data[row] = 0;
    const ny = (y + 0.5) / n;
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const g = Math.max(0, 1 - Math.hypot(nx - 0.3, ny - 0.25) * 1.35);
      let c = blend(BG, BG_HI, g * 0.6);

      // Laptop lid outer
      const lid = roundedRectSDF(nx, ny, 0.43, 0.47, 0.27, 0.19, 0.032);
      c = blend(c, CREAM, cov(lid * n, aa));
      // Laptop screen inner
      const lidScr = roundedRectSDF(nx, ny, 0.43, 0.465, 0.23, 0.145, 0.015);
      c = blend(c, SCREEN, cov(lidScr * n, aa));
      // Subtle UI lines inside laptop screen
      const bar1 = roundedRectSDF(nx, ny, 0.34, 0.41, 0.095, 0.016, 0.008);
      c = blend(c, ACCENT, cov(bar1 * n, aa) * 0.85);
      const card1 = roundedRectSDF(nx, ny, 0.365, 0.495, 0.12, 0.048, 0.012);
      c = blend(c, CREAM, cov(card1 * n, aa) * 0.28);

      // Laptop base deck
      const deck = roundedRectSDF(nx, ny, 0.43, 0.68, 0.315, 0.028, 0.014);
      c = blend(c, CREAM, cov(deck * n, aa));

      // Phone soft drop shadow on laptop
      const pSh = roundedRectSDF(nx - 0.018, ny - 0.022, 0.70, 0.565, 0.125, 0.225, 0.045);
      c = blend(c, SHADOW, cov((pSh - 0.01) * n, aa * 14) * 0.48);

      // Phone outer body
      const phone = roundedRectSDF(nx, ny, 0.70, 0.565, 0.12, 0.22, 0.042);
      c = blend(c, BG, cov((phone - 0.008) * n, aa));
      c = blend(c, CREAM, cov(phone * n, aa));
      // Phone screen
      const pScr = roundedRectSDF(nx, ny, 0.70, 0.565, 0.096, 0.194, 0.028);
      c = blend(c, SCREEN, cov(pScr * n, aa));
      // Phone UI card + pill cutout
      const pill = roundedRectSDF(nx, ny, 0.70, 0.405, 0.028, 0.009, 0.005);
      c = blend(c, CREAM, cov(pill * n, aa) * 0.45);
      const pCard = roundedRectSDF(nx, ny, 0.70, 0.535, 0.068, 0.068, 0.016);
      c = blend(c, ACCENT, cov(pCard * n, aa) * 0.85);
      const pBar = roundedRectSDF(nx, ny, 0.70, 0.655, 0.068, 0.018, 0.009);
      c = blend(c, CREAM, cov(pBar * n, aa) * 0.35);

      const off = row + 1 + x * 3;
      data[off] = c[0];
      data[off + 1] = c[1];
      data[off + 2] = c[2];
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([u32(n), u32(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
console.log('Generated icons/app-180.png, app-192.png, app-512.png');
