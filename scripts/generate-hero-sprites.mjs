// 勇者ドット絵スプライト生成スクリプト
// PIXEL_ART_GUIDE.md 準拠: キャラ 32x48 / 小物 32x32 / 全フレーム同一キャンバス / bottom-center アンカー固定
// 使い方: node scripts/generate-hero-sprites.mjs
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'assets', 'sprites', 'hero');
mkdirSync(OUT, { recursive: true });

// ---------- PNG encoder ----------
const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c;
  }
  return table;
})();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}
function encodePNG(w, h, data) {
  const raw = Buffer.alloc((w * 4 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 4 + 1)] = 0;
    Buffer.from(data.buffer, y * w * 4, w * 4).copy(raw, y * (w * 4 + 1) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

// ---------- canvas helpers ----------
function canvas(w, h) {
  return { w, h, data: new Uint8Array(w * h * 4) };
}
function px(c, x, y, col) {
  if (x < 0 || y < 0 || x >= c.w || y >= c.h || !col) return;
  const i = (y * c.w + x) * 4;
  c.data[i] = col[0]; c.data[i + 1] = col[1]; c.data[i + 2] = col[2]; c.data[i + 3] = col[3] ?? 255;
}
function rect(c, x, y, w, h, col) {
  for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) px(c, xx, yy, col);
}
function line(c, x0, y0, x1, y1, col) {
  const dx = Math.abs(x1 - x0), dy = Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
  let err = dx - dy, x = x0, y = y0;
  for (;;) {
    px(c, x, y, col);
    if (x === x1 && y === y1) break;
    const e2 = 2 * err;
    if (e2 > -dy) { err -= dy; x += sx; }
    if (e2 < dx) { err += dx; y += sy; }
  }
}
function saveSheet(frames, name) {
  const w = frames[0].w, h = frames[0].h;
  const sheet = canvas(w * frames.length, h);
  frames.forEach((f, i) => {
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const si = (y * w + x) * 4, di = (y * sheet.w + i * w + x) * 4;
      sheet.data[di] = f.data[si]; sheet.data[di + 1] = f.data[si + 1];
      sheet.data[di + 2] = f.data[si + 2]; sheet.data[di + 3] = f.data[si + 3];
    }
  });
  writeFileSync(join(OUT, name), encodePNG(sheet.w, sheet.h, sheet.data));
  console.log('wrote', name, `${sheet.w}x${sheet.h}`);
}
function saveSingle(c, name) {
  writeFileSync(join(OUT, name), encodePNG(c.w, c.h, c.data));
  console.log('wrote', name, `${c.w}x${c.h}`);
}

// ---------- palette ----------
const K = [46, 38, 32];        // 輪郭
const SKIN = [240, 192, 138];
const HAIR = [107, 74, 47];
const HOOD = [52, 58, 66];
const TUNIC = [78, 125, 90];
const TUNIC_D = [60, 98, 71];
const PANTS = [122, 90, 56];
const BOOT = [74, 52, 35];
const BELT = [166, 124, 61];
const GOLD = [242, 179, 61];
const METAL = [201, 206, 214];
const METAL_D = [139, 147, 161];
const WOOD = [154, 107, 63];
const WOOD_D = [122, 84, 47];
const WHITE = [255, 253, 248];
const RED = [201, 79, 67];
const BLUE = [84, 156, 214];
const WATER = [110, 186, 224];
const WATER_D = [70, 144, 196];
const GREEN = [96, 168, 92];
const GREEN_D = [64, 128, 62];
const GRAY = [150, 148, 142];
const GRAY_D = [110, 108, 102];
const CYAN = [120, 224, 214];
const PAPER = [250, 246, 232];
const SOIL = [128, 92, 58];

// ---------- hero base (32x48, feet at y44-47, bottom-center) ----------
function drawLegs(c) {
  rect(c, 11, 28, 5, 14, PANTS);
  rect(c, 17, 28, 5, 14, PANTS);
  rect(c, 10, 42, 6, 4, BOOT);
  rect(c, 17, 42, 6, 4, BOOT);
  rect(c, 10, 46, 6, 1, K);
  rect(c, 17, 46, 6, 1, K);
}
function drawTorso(c, tunic = TUNIC, tunicD = TUNIC_D) {
  rect(c, 10, 14, 12, 13, tunic);
  rect(c, 10, 14, 12, 1, tunicD);
  rect(c, 10, 24, 12, 3, BELT);
  rect(c, 15, 24, 2, 3, GOLD);
  rect(c, 11, 27, 10, 1, tunicD);
}
function drawHead(c, bob, { hood = false } = {}) {
  const y = bob;
  if (hood) {
    rect(c, 10, 3 + y, 12, 5, HOOD);
    rect(c, 9, 7 + y, 14, 7, HOOD);
    rect(c, 11, 7 + y, 10, 6, SKIN);
    rect(c, 11, 13 + y, 10, 1, HOOD);
  } else {
    rect(c, 11, 3 + y, 10, 4, HAIR);
    rect(c, 10, 6 + y, 12, 2, HAIR);
    rect(c, 11, 8 + y, 10, 5, SKIN);
    rect(c, 10, 8 + y, 1, 4, HAIR);
    rect(c, 21, 8 + y, 1, 4, HAIR);
  }
  px(c, 13, 10 + y, K);
  px(c, 18, 10 + y, K);
  rect(c, 14, 13, 4, 1, SKIN); // 首と繋ぐ
}
function drawArmL(c, dx = 0, dy = 0, sleeve = TUNIC) {
  rect(c, 7 + dx, 15 + dy, 3, 5, sleeve);
  rect(c, 7 + dx, 20 + dy, 3, 5, SKIN);
}
function drawArmR(c, dx = 0, dy = 0, sleeve = TUNIC) {
  rect(c, 22 + dx, 15 + dy, 3, 5, sleeve);
  rect(c, 22 + dx, 20 + dy, 3, 5, SKIN);
}
function baseHero(frame, opts = {}) {
  const c = canvas(32, 48);
  const bob = frame % 2 === 1 ? -1 : 0;
  drawLegs(c);
  drawTorso(c, opts.tunic, opts.tunicD);
  drawHead(c, bob, opts);
  return { c, bob };
}

// ---------- job motions (4 frames each) ----------
const FRAMES = 4;
function heroFishing(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  // 右腕は竿を持つため少し前へ
  rect(c, 22, 15 + bob, 3, 5, TUNIC);
  rect(c, 23, 20 + bob, 3, 4, SKIN);
  const tips = [[31, 3], [31, 5], [30, 3], [31, 5]];
  const lineEnds = [27, 31, 27, 35];
  const [tx, ty] = tips[f];
  line(c, 24, 20 + bob, tx, ty + bob, WOOD_D);
  line(c, tx, ty + bob, tx, lineEnds[f], [230, 236, 240]);
  px(c, tx, lineEnds[f], RED);
  px(c, tx, lineEnds[f] + 1, WHITE);
  return c;
}
function heroWoodcutting(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  const ends = [[30, 5], [31, 12], [30, 23], [31, 12]]; // 振りかぶり→振り下ろし
  const [ex, ey] = ends[f];
  line(c, 23, 20 + bob, ex, ey, WOOD);
  rect(c, ex - 1, ey - 2, 4, 3, METAL);
  rect(c, ex - 1, ey - 2, 4, 1, METAL_D);
  rect(c, 22, 15 + bob, 3, 5, TUNIC);
  rect(c, 22, 19 + bob, 3, 4, SKIN);
  return c;
}
function heroMining(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  const ends = [[29, 4], [31, 11], [31, 22], [31, 11]];
  const [ex, ey] = ends[f];
  line(c, 23, 20 + bob, ex, ey, WOOD);
  // ツルハシの弧
  px(c, ex - 3, ey - 1, METAL); px(c, ex - 2, ey - 2, METAL); px(c, ex - 1, ey - 2, METAL);
  px(c, ex, ey - 1, METAL); px(c, ex + 1, ey - 2, METAL); px(c, ex + 2, ey - 2, METAL); px(c, ex + 3, ey - 1, METAL);
  px(c, ex - 3, ey, METAL_D); px(c, ex + 3, ey, METAL_D);
  rect(c, 22, 15 + bob, 3, 5, TUNIC);
  rect(c, 22, 19 + bob, 3, 4, SKIN);
  if (f === 2) { // ヒット時の欠片
    px(c, 29, 26, GRAY); px(c, 26, 28, GRAY); px(c, 30, 30, GRAY_D);
  }
  return c;
}
function heroFarming(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  const ends = [[29, 8], [30, 16], [29, 25], [30, 16]];
  const [ex, ey] = ends[f];
  line(c, 23, 20 + bob, ex, ey, WOOD);
  rect(c, ex - 2, ey, 5, 2, METAL_D); // 鍬の刃
  rect(c, 22, 15 + bob, 3, 5, TUNIC);
  rect(c, 22, 19 + bob, 3, 4, SKIN);
  if (f === 2) { px(c, 27, 30, SOIL); px(c, 30, 32, SOIL); px(c, 25, 33, SOIL); }
  return c;
}
function heroMerchant(f) {
  const { c, bob } = baseHero(f);
  const bounce = [0, -1, 0, -1][f];
  // 左手に金袋
  rect(c, 7, 15 + bob, 3, 5, TUNIC);
  rect(c, 5, 20 + bob + bounce, 6, 2, GOLD);
  rect(c, 4, 22 + bob + bounce, 8, 7, [168, 124, 74]);
  rect(c, 4, 28 + bob + bounce, 8, 1, WOOD_D);
  px(c, 7, 24 + bob + bounce, GOLD); px(c, 8, 25 + bob + bounce, GOLD);
  // 右手は小さく振る
  const wave = f % 2 === 0 ? 0 : -3;
  rect(c, 22, 15 + bob + wave, 3, 5, TUNIC);
  rect(c, 22, 20 + bob + wave, 3, 4, SKIN);
  return c;
}
function heroAdventure(f) {
  const { c, bob } = baseHero(f);
  // 左手に盾
  rect(c, 2, 15 + bob, 7, 12, WOOD);
  rect(c, 2, 15 + bob, 7, 1, METAL_D); rect(c, 2, 26 + bob, 7, 1, METAL_D);
  rect(c, 5, 20 + bob, 2, 2, GOLD);
  // 右手の剣: 上→斜め→斬り下ろし→斜め
  const blades = [
    [[26, 2], [26, 13]],
    [[31, 8], [25, 15]],
    [[31, 22], [24, 19]],
    [[31, 8], [25, 15]],
  ];
  const [[bx0, by0], [bx1, by1]] = blades[f];
  line(c, bx0, by0 + bob, bx1, by1 + bob, METAL);
  line(c, bx0 + 1, by0 + bob, bx1 + 1, by1 + bob, WHITE);
  rect(c, 22, 18 + bob, 5, 2, GOLD); // 鍔
  rect(c, 22, 15 + bob, 3, 5, TUNIC);
  rect(c, 22, 20 + bob, 3, 3, SKIN);
  return c;
}
function heroOffice(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  drawArmR(c);
  // 両手で書類を持つ（小さく上下）
  const dy = f % 2 === 0 ? 0 : 1;
  rect(c, 12, 18 + bob + dy, 8, 10, PAPER);
  rect(c, 12, 18 + bob + dy, 8, 1, METAL_D);
  rect(c, 14, 21 + bob + dy, 4, 1, METAL_D);
  rect(c, 14, 23 + bob + dy, 5, 1, METAL_D);
  rect(c, 14, 25 + bob + dy, 3, 1, METAL_D);
  return c;
}
function heroRemote(f) {
  const { c, bob } = baseHero(f);
  drawArmL(c);
  drawArmR(c);
  // 胸元にノートPC
  rect(c, 11, 20 + bob, 10, 7, HOOD);
  rect(c, 12, 21 + bob, 8, 5, f === 3 ? [110, 150, 160] : [159, 216, 232]);
  rect(c, 11, 27 + bob, 10, 1, METAL_D);
  return c;
}
function heroShady(f) {
  const { c, bob } = baseHero(f, { hood: true, tunic: [66, 71, 80], tunicD: [50, 55, 62] });
  drawArmL(c, 0, 0, [66, 71, 80]);
  // 右手に短剣
  const sway = f % 2 === 0 ? 0 : 1;
  line(c, 24, 22 + bob, 28 + sway, 16 + bob, METAL);
  rect(c, 22, 15 + bob, 3, 5, [66, 71, 80]);
  rect(c, 22, 20 + bob, 3, 3, SKIN);
  return c;
}
function heroRest(f) {
  // 横たわる勇者 + 立ち上る Zzz（足元アンカーは底辺固定）
  const c = canvas(32, 48);
  rect(c, 2, 40, 12, 5, WHITE); // 枕
  rect(c, 3, 38, 9, 4, HAIR);
  rect(c, 4, 39, 8, 5, SKIN);
  px(c, 6, 41, K); // 閉じ目
  rect(c, 12, 40, 16, 6, TUNIC); // 体（布団代わりの上着）
  rect(c, 12, 45, 16, 1, TUNIC_D);
  rect(c, 28, 41, 4, 4, PANTS);
  rect(c, 30, 39, 2, 3, BOOT); // 飛び出た足
  rect(c, 1, 46, 30, 1, [196, 178, 150]); // ござ
  // Zzz がフレームごとに上昇
  const zy = [22, 18, 14, 10][f];
  const zx = 20 + (f % 2);
  const drawZ = (x, y, s, col) => {
    rect(c, x, y, s, 1, col); rect(c, x, y + s - 1, s, 1, col);
    for (let i = 0; i < s; i++) px(c, x + s - 1 - i, y + i, col);
  };
  drawZ(zx, zy, 5, [120, 150, 190]);
  drawZ(zx + 7, zy + 6, 3, [150, 175, 205]);
  return c;
}
const HERO_BUILDERS = {
  fishing: heroFishing,
  woodcutting: heroWoodcutting,
  mining: heroMining,
  farming: heroFarming,
  merchant: heroMerchant,
  adventure: heroAdventure,
  office: heroOffice,
  remote: heroRemote,
  shady: heroShady,
  rest: heroRest,
};
for (const [job, build] of Object.entries(HERO_BUILDERS)) {
  saveSheet(Array.from({ length: FRAMES }, (_, f) => build(f)), `hero-${job}.png`);
}

// ---------- props (32x32, bottom-center) ----------
function propFishing() {
  const c = canvas(32, 32);
  for (let y = 24; y < 32; y++) {
    const inset = y === 24 ? 4 : y === 25 ? 2 : 0;
    rect(c, 1 + inset, y, 30 - inset * 2, 1, y % 2 ? WATER : WATER_D);
  }
  px(c, 7, 27, WHITE); px(c, 8, 27, WHITE); px(c, 21, 29, WHITE); px(c, 24, 26, WHITE);
  return c;
}
function propWoodcutting() {
  const c = canvas(32, 32);
  rect(c, 14, 14, 4, 18, WOOD_D);
  const leaf = (x, y, w, h, col) => rect(c, x, y, w, h, col);
  leaf(8, 4, 16, 5, GREEN_D); leaf(5, 8, 22, 6, GREEN); leaf(7, 13, 18, 5, GREEN_D);
  leaf(11, 2, 9, 3, GREEN); px(c, 10, 6, GREEN); px(c, 22, 10, GREEN_D);
  return c;
}
function propMining() {
  const c = canvas(32, 32);
  rect(c, 6, 20, 20, 4, GRAY_D); rect(c, 3, 24, 26, 8, GRAY);
  rect(c, 9, 16, 13, 4, GRAY); rect(c, 12, 13, 7, 3, GRAY_D);
  px(c, 15, 10, CYAN); rect(c, 14, 11, 3, 3, CYAN); px(c, 21, 18, CYAN); px(c, 8, 22, CYAN);
  return c;
}
function propFarming() {
  const c = canvas(32, 32);
  rect(c, 1, 26, 30, 6, SOIL);
  rect(c, 1, 26, 30, 1, WOOD_D);
  for (const x of [6, 15, 24]) {
    rect(c, x, 21, 1, 5, GREEN_D);
    px(c, x - 2, 20, GREEN); px(c, x + 2, 20, GREEN); px(c, x, 19, GREEN);
    px(c, x, 28, WHITE); px(c, x, 29, WHITE); // 大根の白
  }
  return c;
}
function propMerchant() {
  const c = canvas(32, 32);
  rect(c, 4, 17, 24, 15, WOOD);
  rect(c, 4, 17, 24, 2, WOOD_D); rect(c, 4, 24, 24, 1, WOOD_D);
  rect(c, 6, 12, 5, 5, RED); rect(c, 13, 11, 5, 6, GOLD); rect(c, 20, 12, 5, 5, GREEN);
  px(c, 8, 10, GREEN_D); px(c, 15, 9, GOLD);
  return c;
}
function propAdventure() {
  const c = canvas(32, 32);
  rect(c, 15, 10, 2, 22, WOOD_D);
  rect(c, 7, 8, 17, 5, WOOD);
  px(c, 22, 10, WOOD_D); px(c, 21, 11, WOOD_D); // 矢印の先
  rect(c, 10, 16, 12, 4, WOOD);
  return c;
}
function propRest() {
  const c = canvas(32, 32);
  rect(c, 3, 23, 26, 8, [140, 170, 205]);
  rect(c, 3, 23, 26, 1, [110, 140, 175]);
  rect(c, 4, 20, 9, 4, WHITE);
  rect(c, 20, 26, 6, 2, [110, 140, 175]);
  return c;
}
function propOffice() {
  const c = canvas(32, 32);
  rect(c, 3, 18, 26, 3, WOOD);
  rect(c, 4, 21, 3, 11, WOOD_D); rect(c, 25, 21, 3, 11, WOOD_D);
  rect(c, 6, 14, 8, 4, PAPER); rect(c, 7, 12, 8, 4, WHITE); // 書類の山
  rect(c, 22, 13, 4, 5, RED); px(c, 24, 11, K); // カップ
  return c;
}
function propRemote() {
  const c = canvas(32, 32);
  rect(c, 5, 20, 22, 3, WOOD);
  rect(c, 6, 23, 3, 9, WOOD_D); rect(c, 23, 23, 3, 9, WOOD_D);
  rect(c, 12, 12, 9, 7, HOOD); rect(c, 13, 13, 7, 5, [159, 216, 232]); // ノートPC
  rect(c, 24, 16, 4, 4, GOLD); // マグ
  return c;
}
function propShady() {
  const c = canvas(32, 32);
  rect(c, 9, 13, 13, 19, WOOD);
  rect(c, 9, 17, 13, 2, WOOD_D); rect(c, 9, 27, 13, 2, WOOD_D);
  rect(c, 8, 13, 15, 2, WOOD_D);
  rect(c, 23, 24, 7, 8, [168, 124, 74]); px(c, 26, 22, GOLD); // 袋
  px(c, 15, 21, K); // 樽の「？」
  rect(c, 14, 20, 3, 1, K); px(c, 16, 22, K); px(c, 15, 23, K);
  return c;
}
const PROP_BUILDERS = {
  fishing: propFishing, woodcutting: propWoodcutting, mining: propMining, farming: propFarming,
  merchant: propMerchant, adventure: propAdventure, rest: propRest, office: propOffice,
  remote: propRemote, shady: propShady,
};
for (const [job, build] of Object.entries(PROP_BUILDERS)) saveSingle(build(), `prop-${job}.png`);

// ---------- ambient: cloud (64x32) & leaf (16x16) ----------
// 2026-10-26 作り直し: 単色ブロック→丸みのある2トーン雲 / 輪郭のはっきりした葉
{
  const c = canvas(64, 32);
  const W = [255, 255, 255, 235], SHADE = [206, 222, 236, 235], HI = [255, 255, 255, 245];
  // 下地（影色で輪郭を作る）
  rect(c, 8, 20, 48, 7, SHADE);
  rect(c, 12, 14, 16, 8, SHADE); rect(c, 24, 10, 18, 12, SHADE); rect(c, 38, 15, 14, 7, SHADE);
  rect(c, 18, 6, 12, 6, SHADE); rect(c, 44, 18, 8, 4, SHADE);
  // 本体（白）
  rect(c, 9, 19, 46, 6, W);
  rect(c, 13, 13, 15, 7, W); rect(c, 25, 9, 16, 11, W); rect(c, 39, 14, 12, 6, W);
  rect(c, 19, 5, 10, 5, W);
  // ハイライトと底面の丸み
  rect(c, 20, 6, 8, 2, HI); rect(c, 27, 10, 10, 2, HI);
  rect(c, 12, 25, 40, 2, SHADE); px(c, 10, 25, SHADE); px(c, 53, 25, SHADE);
  saveSingle(c, 'cloud.png');
}
{
  const c = canvas(16, 16);
  const G = [106, 178, 98], Gd = [58, 122, 58], GL = [156, 216, 140];
  // 葉の輪郭（左下→右上に対角の葉）
  const body = [[4, 12], [5, 11], [6, 10], [7, 9], [8, 8], [9, 7], [10, 6], [11, 5], [12, 4], [13, 3], [13, 4], [12, 6], [11, 8], [10, 10], [9, 11], [7, 12], [5, 13], [4, 12]];
  body.forEach(([x, y]) => px(c, x, y, G));
  [[6, 11], [7, 10], [8, 9], [9, 8], [10, 7], [11, 6], [12, 5], [8, 10], [9, 9], [10, 8], [11, 7], [7, 11], [9, 10], [10, 9]].forEach(([x, y]) => px(c, x, y, G));
  px(c, 12, 4, GL); px(c, 10, 6, GL); px(c, 8, 8, GL);
  line(c, 3, 14, 12, 4, Gd); // 葉脈＋茎
  px(c, 2, 15, Gd);
  saveSingle(c, 'leaf.png');
}
// ---------- monsters: 撤去済み（2026-12-03） ----------
// 全126体のモンスターに専用絵（src/assets/monsterArt.ts）が揃ったため、プログラム生成の
// モンスタースプライトは生成しない。MonsterThumb は専用絵のみを使う。
// 以下の定数はアイテムアイコン生成で使うため残している。
const GOB_SKIN = [110, 172, 84], GOB_D = [78, 132, 56];
const RUST = [172, 102, 66], RUST_D = [128, 72, 44], RUST_L = [206, 146, 102];

// ---------- far layer: 遠景シルエット (256x48, 横タイル可能) ----------
{
  const c = canvas(256, 48);
  const COL = [88, 114, 96], COLD = [64, 90, 74], TREE = [50, 76, 60];
  const prof = (x) => Math.round(31 - 7 * Math.sin(2 * Math.PI * x / 256) - 4 * Math.sin(4 * Math.PI * x / 256 + 1.3) - 2 * Math.sin(6 * Math.PI * x / 256 + 0.5));
  for (let x = 0; x < 256; x++) {
    const y0 = prof(x);
    for (let y = y0; y < 48; y++) px(c, x, y, y === y0 ? COLD : COL);
  }
  const tree = (x) => {
    const y = prof(x);
    rect(c, x, y - 6, 1, 6, TREE);
    rect(c, x - 3, y - 11, 7, 6, TREE);
    rect(c, x - 2, y - 13, 5, 3, TREE);
  };
  [20, 58, 122, 170, 214, 246].forEach(tree);
  const cy = prof(88); // 遠くの小さな城
  rect(c, 82, cy - 15, 12, 15, COLD);
  rect(c, 84, cy - 20, 3, 5, COLD); rect(c, 89, cy - 20, 3, 5, COLD);
  px(c, 87, cy - 10, GOLD);
  saveSingle(c, 'far-hills.png');
}
// ---------- sun / moon (16x16) ----------
{
  const c = canvas(16, 16);
  for (let y = 4; y <= 11; y++) for (let x = 4; x <= 11; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    if (d <= 3.8) px(c, x, y, d <= 2.6 ? [255, 214, 90] : [244, 179, 61]);
  }
  for (const [x, y] of [[7, 0], [7, 14], [0, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12]]) px(c, x, y, [244, 179, 61]);
  saveSingle(c, 'sun.png');
}
{
  const c = canvas(16, 16);
  for (let y = 2; y <= 13; y++) for (let x = 2; x <= 13; x++) {
    const d = Math.hypot(x - 7.5, y - 7.5);
    const cut = Math.hypot(x - 11, y - 5.5);
    if (d <= 5.6 && cut > 4.4) px(c, x, y, [240, 236, 208]);
  }
  px(c, 4, 4, [255, 248, 214]);
  saveSingle(c, 'moon.png');
}
// ---------- item icons (32x32) ----------
const RED2 = [206, 62, 52], TEAL = [96, 190, 170], BROWN = [122, 84, 47];
function iconCanvas(draw) { const c = canvas(32, 32); draw(c); return c; }
const ITEM_ICON_BUILDERS = {
  resolve_to_fish: (c) => { rect(c, 8, 4, 2, 24, WOOD_D); rect(c, 10, 5, 14, 9, RED2); px(c, 21, 8, WHITE); px(c, 20, 9, WHITE); px(c, 21, 10, WHITE); },
  permission_to_rest: (c) => { rect(c, 5, 14, 22, 10, WHITE); rect(c, 5, 14, 22, 2, [222, 226, 232]); rect(c, 7, 24, 18, 2, [200, 206, 216]); const z = (x, y, s) => { rect(c, x, y, s, 1, BLUE); rect(c, x, y + s - 1, s, 1, BLUE); for (let i = 0; i < s; i++) px(c, x + s - 1 - i, y + i, BLUE); }; z(20, 2, 6); z(14, 6, 4); },
  small_fish: (c) => { rect(c, 6, 13, 14, 7, BLUE); rect(c, 8, 11, 10, 2, BLUE); rect(c, 8, 20, 10, 2, WATER_D); px(c, 20, 12, BLUE); px(c, 20, 21, BLUE); rect(c, 21, 13, 5, 7, WATER_D); px(c, 9, 15, K); px(c, 10, 18, WATER_D); px(c, 14, 18, WATER_D); },
  quiet_scale: (c) => { px(c, 15, 4, CYAN); px(c, 16, 4, CYAN); rect(c, 13, 6, 6, 4, CYAN); rect(c, 11, 10, 10, 6, TEAL); rect(c, 12, 16, 8, 5, TEAL); rect(c, 14, 21, 4, 4, [62, 158, 138]); px(c, 14, 9, WHITE); px(c, 13, 12, WHITE); },
  field_note: (c) => { rect(c, 8, 4, 16, 24, PAPER); rect(c, 8, 4, 16, 2, [222, 214, 190]); rect(c, 11, 10, 10, 1, GRAY_D); rect(c, 11, 14, 10, 1, GRAY_D); rect(c, 11, 18, 7, 1, GRAY_D); px(c, 20, 23, GREEN_D); px(c, 21, 22, GREEN); px(c, 22, 23, GREEN_D); },
  twig: (c) => { line(c, 6, 26, 24, 8, WOOD); line(c, 7, 27, 25, 9, WOOD_D); line(c, 16, 16, 21, 12, WOOD); line(c, 13, 20, 12, 13, WOOD); px(c, 22, 11, GREEN); px(c, 23, 10, GREEN_D); },
  hinoki_stick: (c) => { line(c, 9, 24, 22, 9, WOOD); line(c, 10, 25, 23, 10, WOOD_D); rect(c, 7, 24, 4, 4, WOOD_D); px(c, 20, 10, [196, 158, 104]); px(c, 17, 13, [196, 158, 104]); },
  old_pickaxe: (c) => { line(c, 14, 14, 22, 26, WOOD); rect(c, 21, 25, 3, 4, WOOD_D); px(c, 6, 8, METAL); px(c, 8, 6, METAL); px(c, 11, 5, METAL); px(c, 14, 5, METAL); px(c, 17, 6, METAL); px(c, 20, 8, METAL); px(c, 6, 9, METAL_D); px(c, 20, 9, METAL_D); },
  pebble_ore: (c) => { rect(c, 8, 14, 16, 12, GRAY); rect(c, 11, 10, 10, 5, GRAY); rect(c, 8, 14, 16, 2, GRAY_D); px(c, 13, 18, CYAN); px(c, 19, 21, GOLD); px(c, 15, 23, [196, 198, 204]); },
  daikon_seed: (c) => { rect(c, 9, 6, 14, 20, [196, 158, 104]); rect(c, 9, 6, 14, 3, WOOD_D); px(c, 13, 14, SOIL); px(c, 18, 16, SOIL); px(c, 15, 20, SOIL); px(c, 19, 12, SOIL); px(c, 12, 18, SOIL); },
  daikon: (c) => { rect(c, 13, 10, 6, 12, WHITE); rect(c, 14, 22, 4, 4, WHITE); px(c, 15, 26, WHITE); px(c, 16, 27, [222, 226, 232]); rect(c, 13, 10, 6, 2, [222, 226, 232]); px(c, 12, 6, GREEN_D); px(c, 15, 4, GREEN); px(c, 19, 5, GREEN_D); px(c, 16, 7, GREEN); rect(c, 11, 8, 10, 2, GREEN_D); },
  sleepy_herb: (c) => { line(c, 16, 28, 16, 16, GREEN_D); px(c, 10, 10, GREEN); px(c, 9, 13, GREEN); px(c, 11, 15, GREEN_D); px(c, 21, 8, GREEN); px(c, 22, 11, GREEN_D); px(c, 20, 14, GREEN); px(c, 13, 18, GREEN); px(c, 19, 19, GREEN_D); rect(c, 10, 27, 12, 3, SOIL); },
  safe_potato: (c) => { rect(c, 9, 11, 14, 13, [178, 132, 84]); rect(c, 11, 9, 10, 3, [178, 132, 84]); rect(c, 11, 23, 10, 3, [156, 112, 66]); px(c, 13, 15, BROWN); px(c, 18, 18, BROWN); px(c, 15, 21, BROWN); px(c, 20, 13, [196, 158, 104]); },
  moonbean: (c) => { rect(c, 10, 12, 12, 7, GREEN); rect(c, 11, 19, 10, 4, GREEN_D); rect(c, 12, 10, 8, 2, GREEN); px(c, 14, 15, [196, 232, 170]); px(c, 18, 16, [196, 232, 170]); px(c, 24, 5, GOLD); px(c, 25, 4, GOLD); px(c, 25, 6, [255, 226, 140]); },
  rent_rice: (c) => { rect(c, 7, 16, 18, 11, [168, 124, 74]); rect(c, 7, 16, 18, 2, WOOD_D); rect(c, 9, 10, 14, 6, WHITE); px(c, 11, 9, WHITE); px(c, 16, 8, WHITE); px(c, 20, 9, WHITE); px(c, 13, 12, [238, 232, 214]); px(c, 18, 12, [238, 232, 214]); px(c, 15, 21, GOLD); },
  slime_jelly: (c) => { rect(c, 10, 14, 12, 10, TEAL); rect(c, 12, 11, 8, 3, [168, 232, 210]); rect(c, 10, 22, 12, 2, [62, 158, 138]); px(c, 14, 17, K); px(c, 19, 17, K); px(c, 13, 14, WHITE); },
  rusty_armor_plate: (c) => { rect(c, 8, 7, 16, 18, RUST); rect(c, 8, 7, 16, 2, RUST_L); rect(c, 8, 23, 16, 2, RUST_D); px(c, 11, 11, RUST_D); px(c, 19, 16, RUST_D); px(c, 14, 20, RUST_L); px(c, 11, 8, K); px(c, 21, 8, K); px(c, 11, 23, K); px(c, 21, 23, K); },
  overdue_notice: (c) => { rect(c, 8, 4, 16, 24, PAPER); rect(c, 11, 9, 10, 1, GRAY_D); rect(c, 11, 13, 10, 1, GRAY_D); rect(c, 11, 17, 7, 1, GRAY_D); for (let a = 0; a < 8; a++) { const sx = 19 + Math.round(3 * Math.cos(a * Math.PI / 4)), sy = 22 + Math.round(3 * Math.sin(a * Math.PI / 4)); px(c, sx, sy, RED2); } px(c, 19, 20, RED2); px(c, 19, 22, RED2); px(c, 19, 24, RED2); },
  castle_key_fragment: (c) => { rect(c, 7, 12, 8, 8, GOLD); rect(c, 9, 14, 4, 4, [250, 246, 232]); rect(c, 15, 15, 6, 3, GOLD); rect(c, 19, 18, 3, 4, GOLD); px(c, 22, 14, GOLD); px(c, 23, 13, [250, 246, 232]); px(c, 24, 15, GOLD); px(c, 16, 13, [184, 128, 30]); },
  quiet_crown: (c) => { rect(c, 7, 17, 18, 6, GOLD); for (const x of [7, 12, 17, 22]) rect(c, x, 12, 3, 5, GOLD); px(c, 13, 19, BLUE); px(c, 19, 19, RED2); rect(c, 7, 23, 18, 2, [184, 128, 30]); },
  throne_key: (c) => { rect(c, 7, 12, 8, 8, GOLD); rect(c, 9, 14, 4, 4, [250, 246, 232]); rect(c, 15, 15, 7, 3, GOLD); rect(c, 20, 18, 3, 4, GOLD); px(c, 22, 14, GOLD); px(c, 23, 13, [250, 246, 232]); px(c, 24, 15, GOLD); px(c, 16, 13, [184, 128, 30]); px(c, 10, 18, BLUE); },
  rebirth_guidebook: (c) => { rect(c, 8, 8, 16, 18, [120, 90, 180]); rect(c, 8, 8, 16, 3, [150, 120, 210]); rect(c, 10, 13, 12, 2, GOLD); rect(c, 10, 17, 12, 1, [250, 246, 232]); rect(c, 10, 20, 8, 1, [250, 246, 232]); px(c, 16, 22, GOLD); },
  second_life_note: (c) => { rect(c, 9, 7, 14, 19, [250, 246, 232]); rect(c, 9, 7, 14, 2, [200, 190, 170]); rect(c, 12, 12, 8, 1, [120, 120, 130]); rect(c, 12, 16, 10, 1, [120, 120, 130]); rect(c, 12, 20, 6, 1, [120, 120, 130]); px(c, 20, 22, BLUE); },
  // 無限の塔（2026-11-08）: 階段のかけら。石段が3段、金の欠片が上にのる。
  tower_shard: (c) => { rect(c, 8, 20, 16, 6, GRAY); rect(c, 11, 14, 13, 6, GRAY_D); rect(c, 14, 8, 10, 6, GOLD); px(c, 16, 6, [250, 246, 232]); px(c, 20, 5, [250, 246, 232]); px(c, 11, 21, [196, 198, 204]); px(c, 18, 15, [196, 198, 204]); },
  retiree_tea: (c) => { rect(c, 9, 14, 13, 9, [210, 160, 110]); rect(c, 9, 14, 13, 2, [150, 110, 70]); rect(c, 22, 16, 3, 5, [210, 160, 110]); px(c, 13, 10, [200, 200, 200]); px(c, 16, 8, [200, 200, 200]); px(c, 19, 10, [200, 200, 200]); },
  life_stamp: (c) => { rect(c, 13, 5, 6, 8, WOOD_D); rect(c, 10, 13, 12, 4, WOOD); rect(c, 8, 17, 16, 9, RED2); rect(c, 10, 19, 12, 5, [226, 96, 84]); px(c, 14, 20, WHITE); px(c, 17, 20, WHITE); px(c, 15, 22, WHITE); },
  employee_badge: (c) => { rect(c, 10, 8, 12, 17, WHITE); rect(c, 10, 8, 12, 3, BLUE); rect(c, 14, 4, 4, 4, METAL_D); px(c, 13, 14, GRAY); px(c, 18, 14, GRAY); px(c, 13, 13, GRAY); px(c, 18, 13, GRAY); rect(c, 12, 19, 8, 1, GRAY_D); rect(c, 12, 22, 8, 1, GRAY_D); },
  mute_button: (c) => { rect(c, 8, 8, 16, 16, [84, 92, 104]); rect(c, 10, 10, 12, 12, [120, 130, 144]); px(c, 13, 14, WHITE); px(c, 19, 14, WHITE); px(c, 14, 15, WHITE); px(c, 18, 15, WHITE); line(c, 12, 20, 20, 12, RED2); },
  red_flag: (c) => { rect(c, 9, 4, 2, 24, WOOD_D); rect(c, 11, 5, 13, 8, RED2); px(c, 20, 7, [226, 96, 84]); px(c, 17, 9, [226, 96, 84]); },
  merchant_license: (c) => { rect(c, 6, 8, 20, 16, PAPER); rect(c, 6, 8, 20, 2, GOLD); rect(c, 9, 14, 9, 1, GRAY_D); rect(c, 9, 17, 9, 1, GRAY_D); for (let a = 0; a < 8; a++) { const sx = 21 + Math.round(2.6 * Math.cos(a * Math.PI / 4)), sy = 18 + Math.round(2.6 * Math.sin(a * Math.PI / 4)); px(c, sx, sy, RED2); } px(c, 21, 18, RED2); },
  bike_upgrade: (c) => { for (let a = 0; a < 12; a++) { const sx = 16 + Math.round(7 * Math.cos(a * Math.PI / 6)), sy = 16 + Math.round(7 * Math.sin(a * Math.PI / 6)); px(c, sx, sy, METAL_D); } rect(c, 13, 13, 6, 6, METAL); px(c, 15, 15, K); px(c, 16, 15, K); for (const [x, y] of [[16, 6], [16, 24], [6, 16], [24, 16]]) px(c, x, y, METAL_D); },
  delivery_app: (c) => { rect(c, 10, 4, 12, 24, HOOD); rect(c, 12, 7, 8, 16, [210, 232, 244]); px(c, 16, 11, RED2); rect(c, 15, 10, 2, 2, RED2); px(c, 16, 13, RED2); rect(c, 14, 19, 4, 1, GRAY_D); px(c, 15, 25, METAL_D); px(c, 16, 25, METAL_D); },
  webcam: (c) => { rect(c, 8, 11, 16, 11, HOOD); for (let y = 13; y <= 20; y++) for (let x = 12; x <= 19; x++) { const d = Math.hypot(x - 15.5, y - 16.5); if (d <= 3.6) px(c, x, y, d <= 1.6 ? [70, 144, 196] : [36, 40, 48]); } px(c, 14, 14, WHITE); rect(c, 13, 24, 6, 2, HOOD); },
  mic: (c) => { rect(c, 13, 4, 6, 12, METAL_D); rect(c, 13, 4, 6, 2, METAL); rect(c, 10, 10, 12, 8, [84, 92, 104]); rect(c, 15, 18, 2, 6, K); rect(c, 10, 24, 12, 2, K); px(c, 15, 7, RED2); },
  goblin_ear: (c) => { px(c, 8, 10, GOB_D); rect(c, 9, 11, 6, 3, GOB_SKIN); rect(c, 12, 14, 9, 4, GOB_SKIN); rect(c, 14, 18, 8, 3, GOB_SKIN); px(c, 20, 21, GOB_D); px(c, 15, 15, GOB_D); },
  wolf_fang: (c) => { rect(c, 11, 5, 10, 5, [238, 232, 214]); rect(c, 12, 10, 8, 5, WHITE); rect(c, 13, 15, 6, 5, WHITE); rect(c, 14, 20, 4, 4, WHITE); px(c, 15, 24, WHITE); px(c, 16, 25, [222, 216, 200]); px(c, 13, 8, [206, 198, 178]); },
  rusty_hook: (c) => { line(c, 14, 5, 14, 20, METAL_D); px(c, 14, 21, RUST); px(c, 14, 22, RUST); px(c, 15, 23, RUST); px(c, 16, 24, RUST); px(c, 17, 24, RUST); px(c, 18, 23, RUST); px(c, 18, 20, RUST); px(c, 18, 19, METAL); px(c, 12, 5, METAL_D); px(c, 16, 5, METAL_D); },
  acorn: (c) => { rect(c, 11, 7, 10, 5, BROWN); rect(c, 12, 12, 8, 11, [196, 158, 104]); px(c, 14, 23, [196, 158, 104]); px(c, 15, 24, [196, 158, 104]); px(c, 15, 5, WOOD_D); px(c, 16, 4, GREEN_D); px(c, 13, 9, WOOD_D); px(c, 17, 9, WOOD_D); px(c, 15, 15, [178, 132, 84]); },
  glimmer_pebble: (c) => { rect(c, 9, 14, 14, 11, GRAY); rect(c, 11, 11, 10, 4, GRAY); rect(c, 9, 14, 14, 2, GRAY_D); px(c, 14, 17, CYAN); px(c, 18, 19, WHITE); px(c, 15, 21, CYAN); px(c, 21, 13, WHITE); px(c, 12, 12, WHITE); },
  mossy_coin: (c) => { rect(c, 9, 9, 14, 14, GOLD); rect(c, 11, 11, 10, 10, [250, 220, 110]); px(c, 14, 14, [184, 128, 30]); px(c, 17, 17, [184, 128, 30]); px(c, 10, 10, GREEN); px(c, 21, 10, GREEN_D); px(c, 9, 20, GREEN_D); px(c, 20, 21, GREEN); px(c, 13, 9, GREEN); },
  echo_stone: (c) => { rect(c, 8, 12, 16, 12, GRAY); rect(c, 10, 10, 12, 3, GRAY); px(c, 12, 15, WHITE); px(c, 20, 15, WHITE); px(c, 12, 20, WHITE); px(c, 20, 20, WHITE); px(c, 16, 13, WATER); px(c, 16, 21, WATER); rect(c, 8, 12, 16, 2, GRAY_D); },
  cold_coffee: (c) => { rect(c, 10, 12, 12, 13, [210, 232, 244]); rect(c, 10, 12, 12, 2, [120, 80, 50]); rect(c, 22, 15, 4, 7, [210, 232, 244]); rect(c, 10, 25, 12, 2, [120, 80, 50]); px(c, 14, 16, WHITE); px(c, 17, 18, WHITE); px(c, 13, 8, GRAY); px(c, 16, 6, GRAY); },
  soggy_receipt: (c) => { rect(c, 9, 5, 14, 22, PAPER); rect(c, 9, 5, 14, 2, [222, 214, 190]); rect(c, 12, 11, 8, 1, GRAY_D); rect(c, 12, 15, 8, 1, GRAY_D); rect(c, 12, 19, 5, 1, GRAY_D); px(c, 18, 12, BLUE); px(c, 19, 16, BLUE); px(c, 16, 22, BLUE); },
  stray_sprout: (c) => { rect(c, 9, 24, 14, 4, SOIL); line(c, 16, 24, 16, 12, GREEN_D); px(c, 12, 10, GREEN); px(c, 13, 9, GREEN); px(c, 19, 11, GREEN); px(c, 20, 9, GREEN_D); px(c, 16, 8, GREEN); },
  tangled_cable: (c) => { line(c, 6, 8, 20, 20, K); line(c, 20, 8, 8, 22, K); line(c, 8, 22, 24, 12, K); px(c, 12, 14, METAL_D); px(c, 18, 16, METAL_D); px(c, 15, 19, METAL); },
  crumpled_coupon: (c) => { rect(c, 7, 9, 18, 14, PAPER); rect(c, 7, 9, 18, 2, GOLD); rect(c, 7, 21, 18, 2, GOLD); px(c, 10, 13, RED2); px(c, 14, 13, RED2); px(c, 18, 13, RED2); px(c, 12, 17, GRAY_D); px(c, 16, 17, GRAY_D); px(c, 20, 17, GRAY_D); },
  dusty_keycap: (c) => { rect(c, 9, 9, 14, 12, WHITE); rect(c, 9, 9, 14, 2, [222, 226, 232]); rect(c, 9, 19, 14, 2, GRAY_D); px(c, 13, 13, GRAY); px(c, 18, 14, GRAY); px(c, 15, 16, GRAY); px(c, 20, 11, GRAY); },
  folded_map: (c) => { rect(c, 7, 6, 18, 20, PAPER); rect(c, 7, 6, 18, 2, [222, 214, 190]); line(c, 7, 18, 25, 12, BLUE); px(c, 19, 10, RED2); px(c, 20, 9, RED2); px(c, 21, 10, RED2); px(c, 20, 11, RED2); px(c, 11, 20, GRAY_D); px(c, 15, 22, GRAY_D); },
  sunken_bottle_cap: (c) => { rect(c, 10, 10, 12, 12, METAL); rect(c, 12, 12, 8, 8, METAL_D); px(c, 14, 14, BLUE); px(c, 18, 14, BLUE); px(c, 14, 18, BLUE); px(c, 18, 18, BLUE); px(c, 16, 16, WHITE); },
  loose_blanket_thread: (c) => { rect(c, 7, 8, 18, 12, WHITE); rect(c, 7, 8, 18, 2, [222, 226, 232]); line(c, 10, 20, 22, 26, GRAY_D); px(c, 14, 22, GRAY_D); px(c, 18, 24, GRAY_D); },
  chipped_gear: (c) => { rect(c, 10, 10, 12, 12, METAL_D); rect(c, 13, 13, 6, 6, [250, 246, 232]); px(c, 14, 8, METAL); px(c, 18, 8, METAL); px(c, 8, 14, METAL); px(c, 8, 18, METAL); px(c, 22, 14, METAL); px(c, 22, 18, METAL); },
  wilted_clover: (c) => { px(c, 13, 10, GREEN); px(c, 18, 10, GREEN_D); px(c, 13, 15, GREEN_D); px(c, 18, 15, GREEN); line(c, 16, 18, 16, 26, GREEN_D); px(c, 12, 12, GREEN); px(c, 19, 12, GREEN); },
  peeled_shipping_label: (c) => { rect(c, 7, 9, 18, 14, PAPER); rect(c, 7, 9, 18, 2, [222, 214, 190]); rect(c, 10, 13, 9, 1, GRAY_D); rect(c, 10, 17, 9, 1, GRAY_D); px(c, 20, 14, RED2); px(c, 21, 19, RED2); },
  spare_thumbnail_sketch: (c) => { rect(c, 7, 7, 18, 14, PAPER); rect(c, 7, 7, 18, 2, GOLD); px(c, 13, 11, RED2); px(c, 18, 11, RED2); rect(c, 11, 15, 10, 1, GRAY_D); rect(c, 11, 18, 7, 1, GRAY_D); },
  bent_nail: (c) => { line(c, 14, 5, 14, 20, METAL_D); line(c, 14, 20, 19, 24, METAL_D); px(c, 19, 24, METAL); px(c, 11, 5, METAL); px(c, 17, 5, METAL); px(c, 13, 12, METAL); px(c, 16, 17, METAL); },
  dry_soil_clod: (c) => { rect(c, 9, 12, 14, 11, SOIL); rect(c, 11, 9, 10, 4, SOIL); rect(c, 9, 12, 14, 2, [104, 74, 46]); px(c, 13, 16, [160, 118, 76]); px(c, 18, 18, [160, 118, 76]); px(c, 15, 20, [104, 74, 46]); },
  rusty_screw: (c) => { rect(c, 13, 5, 6, 16, RUST); rect(c, 11, 5, 10, 4, RUST_D); rect(c, 13, 21, 6, 3, METAL_D); px(c, 15, 9, RUST_L); px(c, 17, 13, RUST_L); px(c, 14, 17, RUST_D); line(c, 13, 24, 19, 24, METAL); },
  wet_leaf: (c) => { rect(c, 9, 8, 14, 12, GREEN); rect(c, 11, 20, 10, 4, GREEN_D); line(c, 16, 24, 16, 27, GREEN_D); px(c, 12, 11, GREEN_D); px(c, 19, 10, GREEN_D); px(c, 10, 14, BLUE); px(c, 21, 16, BLUE); px(c, 14, 22, WATER); },
  scribbled_memo: (c) => { rect(c, 8, 5, 16, 22, PAPER); rect(c, 8, 5, 16, 2, [222, 214, 190]); line(c, 11, 11, 20, 13, GRAY_D); line(c, 20, 13, 12, 17, GRAY_D); line(c, 12, 17, 19, 19, GRAY_D); px(c, 21, 10, RED2); px(c, 22, 22, GRAY); },
  crushed_paper_bag: (c) => { rect(c, 9, 9, 14, 16, [196, 158, 104]); rect(c, 9, 9, 14, 2, WOOD_D); rect(c, 12, 13, 8, 2, [168, 124, 74]); rect(c, 11, 18, 10, 2, [168, 124, 74]); px(c, 15, 11, [168, 124, 74]); px(c, 18, 21, [168, 124, 74]); px(c, 11, 23, WOOD_D); },
  driftwood_piece: (c) => { line(c, 7, 22, 24, 10, WOOD); line(c, 7, 23, 24, 11, WOOD_D); line(c, 10, 20, 22, 11, [196, 158, 104]); px(c, 9, 21, WATER); px(c, 20, 12, WATER); px(c, 14, 17, [168, 124, 74]); px(c, 24, 10, WOOD_D); },
  slipped_slipper: (c) => { rect(c, 8, 20, 16, 4, WOOD_D); rect(c, 8, 16, 16, 4, [196, 158, 104]); rect(c, 11, 10, 10, 6, [168, 124, 74]); rect(c, 11, 10, 10, 2, [122, 84, 47]); px(c, 14, 12, [196, 158, 104]); px(c, 18, 13, [196, 158, 104]); px(c, 20, 22, WOOD_D); },
  peeled_bark: (c) => { rect(c, 9, 7, 14, 18, WOOD); rect(c, 9, 7, 3, 18, WOOD_D); rect(c, 20, 7, 3, 18, [196, 158, 104]); px(c, 13, 11, [168, 124, 74]); px(c, 17, 15, [168, 124, 74]); px(c, 14, 20, [122, 84, 47]); line(c, 11, 9, 21, 23, WOOD_D); },
  empty_seed_packet: (c) => { rect(c, 9, 8, 14, 18, PAPER); rect(c, 9, 8, 14, 3, [222, 214, 190]); rect(c, 9, 23, 14, 3, [222, 214, 190]); px(c, 13, 14, SOIL); px(c, 18, 16, SOIL); px(c, 15, 19, SOIL); px(c, 12, 18, GREEN_D); px(c, 19, 12, GREEN_D); },
  cracked_lantern: (c) => { rect(c, 12, 5, 8, 3, METAL_D); rect(c, 10, 8, 12, 16, GOLD); rect(c, 10, 8, 12, 2, METAL_D); rect(c, 10, 22, 12, 2, METAL_D); rect(c, 10, 8, 2, 16, METAL_D); rect(c, 20, 8, 2, 16, METAL_D); line(c, 13, 10, 17, 20, K); px(c, 15, 14, WHITE); px(c, 18, 12, [255, 236, 170]); },
  faded_sticky_note: (c) => { rect(c, 8, 8, 16, 16, [244, 224, 150]); rect(c, 8, 8, 16, 2, [230, 204, 110]); rect(c, 11, 13, 10, 1, GRAY_D); rect(c, 11, 17, 7, 1, GRAY_D); px(c, 19, 20, GRAY_D); px(c, 20, 9, RED2); },
  chipped_float: (c) => { rect(c, 13, 6, 6, 18, RED2); rect(c, 13, 6, 2, 18, [206, 62, 52]); rect(c, 15, 6, 2, 18, WHITE); px(c, 13, 12, WHITE); px(c, 18, 18, GRAY_D); line(c, 16, 24, 16, 27, GRAY_D); },
  torn_price_tag: (c) => { rect(c, 8, 10, 16, 12, PAPER); rect(c, 8, 10, 16, 2, [222, 214, 190]); line(c, 11, 14, 19, 19, GRAY_D); px(c, 20, 21, GRAY_D); px(c, 9, 21, RED2); rect(c, 21, 10, 3, 3, WHITE); },
  worn_mousepad: (c) => { rect(c, 6, 10, 20, 14, GRAY); rect(c, 6, 10, 20, 2, GRAY_D); rect(c, 10, 13, 12, 8, [170, 168, 162]); px(c, 14, 16, GRAY_D); px(c, 18, 19, GRAY_D); px(c, 12, 21, GRAY_D); },
  torn_delivery_slip: (c) => { rect(c, 9, 6, 14, 20, PAPER); rect(c, 9, 6, 14, 2, [222, 214, 190]); line(c, 12, 11, 20, 11, GRAY_D); line(c, 12, 15, 18, 15, GRAY_D); line(c, 12, 19, 16, 19, GRAY_D); px(c, 20, 24, WATER); px(c, 21, 23, WATER); },
  cracked_phone_stand: (c) => { rect(c, 8, 22, 16, 4, METAL_D); rect(c, 12, 8, 8, 14, METAL); rect(c, 14, 10, 4, 10, [84, 156, 214]); line(c, 14, 10, 16, 18, WHITE); line(c, 16, 18, 14, 14, WHITE); px(c, 17, 12, WHITE); },
  anonymous_letter: (c) => { rect(c, 8, 9, 16, 14, PAPER); rect(c, 8, 9, 16, 2, [222, 214, 190]); line(c, 8, 9, 16, 16, GRAY_D); line(c, 24, 9, 16, 16, GRAY_D); px(c, 16, 15, RED2); px(c, 12, 13, GRAY_D); },
  cracked_mug: (c) => { rect(c, 9, 10, 12, 14, WHITE); rect(c, 9, 10, 12, 2, [120, 80, 50]); rect(c, 21, 13, 4, 8, WHITE); line(c, 13, 12, 15, 18, GRAY_D); line(c, 15, 18, 13, 22, GRAY_D); px(c, 17, 15, GRAY_D); rect(c, 9, 24, 12, 2, [200, 206, 216]); },
  bent_hanger: (c) => { px(c, 15, 5, METAL_D); px(c, 16, 6, METAL_D); line(c, 16, 8, 7, 20, METAL_D); line(c, 16, 8, 25, 18, METAL_D); line(c, 7, 20, 24, 24, METAL_D); px(c, 24, 23, METAL); px(c, 11, 14, METAL); px(c, 20, 12, METAL); },
  dried_ink_pen: (c) => { line(c, 8, 24, 20, 12, BLUE); line(c, 9, 25, 21, 13, BLUE); rect(c, 20, 8, 5, 5, METAL_D); px(c, 7, 25, GRAY_D); px(c, 25, 6, GRAY); rect(c, 14, 16, 4, 3, GOLD); },
  faded_timetable: (c) => { rect(c, 8, 6, 16, 20, PAPER); rect(c, 8, 6, 16, 2, [222, 214, 190]); for (const y of [12, 17, 22]) rect(c, 10, y, 12, 1, [200, 196, 180]); for (const x of [13, 18]) rect(c, x, 10, 1, 14, [200, 196, 180]); px(c, 11, 9, RED2); },
  split_chopstick: (c) => { line(c, 10, 6, 13, 26, WOOD); line(c, 14, 6, 17, 26, WOOD); line(c, 20, 6, 22, 16, WOOD_D); line(c, 23, 18, 25, 26, WOOD_D); px(c, 21, 17, WOOD); px(c, 11, 10, WOOD_D); },
  dust_clump: (c) => { rect(c, 10, 16, 12, 9, GRAY); rect(c, 13, 12, 8, 5, GRAY); px(c, 12, 18, GRAY_D); px(c, 18, 20, GRAY_D); px(c, 15, 14, [196, 198, 204]); },
  loose_shoelace: (c) => { line(c, 8, 8, 22, 22, WHITE); line(c, 8, 10, 22, 24, [222, 226, 232]); px(c, 8, 8, GRAY_D); px(c, 22, 24, GRAY_D); px(c, 12, 14, RED2); px(c, 18, 18, RED2); },
  old_ticket: (c) => { rect(c, 7, 10, 18, 12, PAPER); rect(c, 7, 10, 18, 2, [222, 214, 190]); rect(c, 16, 10, 2, 12, [222, 214, 190]); px(c, 11, 14, RED2); px(c, 21, 14, GRAY_D); px(c, 13, 18, GRAY_D); px(c, 19, 18, GRAY_D); },
  chipped_bowl: (c) => { rect(c, 9, 12, 14, 10, [120, 156, 214]); rect(c, 9, 12, 14, 2, [84, 120, 180]); rect(c, 9, 22, 14, 2, [84, 120, 180]); px(c, 13, 14, WHITE); px(c, 19, 12, GRAY_D); px(c, 20, 15, WHITE); },
  wet_glove: (c) => { rect(c, 11, 6, 10, 14, BLUE); rect(c, 11, 6, 2, 14, [84, 156, 214]); rect(c, 21, 6, 2, 14, [84, 156, 214]); rect(c, 11, 20, 10, 6, [84, 156, 214]); px(c, 15, 10, WHITE); px(c, 18, 12, WATER); px(c, 13, 22, WATER); },
  frayed_rope: (c) => { line(c, 7, 10, 25, 20, BROWN); line(c, 7, 12, 25, 22, [154, 107, 63]); px(c, 12, 13, WOOD_D); px(c, 18, 16, WOOD_D); px(c, 22, 19, WOOD_D); px(c, 25, 20, GRAY_D); px(c, 7, 10, GRAY_D); },
  snapped_rubber_band: (c) => { line(c, 8, 14, 22, 14, RED2); line(c, 8, 18, 22, 18, RED2); px(c, 8, 14, [150, 60, 60]); px(c, 22, 18, [150, 60, 60]); px(c, 15, 14, WHITE); px(c, 15, 18, WHITE); },
  mossy_button: (c) => { rect(c, 10, 10, 12, 12, WHITE); rect(c, 10, 10, 12, 2, [222, 226, 232]); px(c, 14, 14, GRAY_D); px(c, 18, 14, GRAY_D); px(c, 14, 18, GRAY_D); px(c, 18, 18, GRAY_D); px(c, 12, 12, GREEN); px(c, 20, 20, GREEN_D); px(c, 19, 11, GREEN); },
  bent_compass: (c) => { for (let y = 6; y <= 25; y++) for (let x = 6; x <= 25; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 9.5 && d > 8) px(c, x, y, GOLD); else if (d <= 8) px(c, x, y, PAPER); } line(c, 16, 15, 21, 10, RED2); line(c, 15, 16, 10, 21, BLUE); px(c, 15, 15, K); px(c, 16, 15, K); px(c, 21, 10, [150, 60, 60]); },
  damp_torch: (c) => { rect(c, 13, 12, 6, 14, WOOD_D); rect(c, 13, 12, 6, 3, BROWN); rect(c, 11, 6, 10, 6, [244, 179, 61]); px(c, 14, 8, [255, 236, 170]); px(c, 17, 8, [255, 236, 170]); px(c, 13, 26, WATER); px(c, 17, 26, WATER); px(c, 15, 24, WATER_D); },
  lost_lure: (c) => { rect(c, 12, 10, 9, 6, RED2); rect(c, 12, 10, 9, 2, [226, 96, 84]); px(c, 18, 12, WHITE); px(c, 18, 13, K); line(c, 16, 10, 16, 4, GRAY_D); px(c, 14, 19, METAL_D); px(c, 15, 21, METAL_D); px(c, 14, 23, METAL_D); px(c, 18, 19, METAL_D); px(c, 17, 21, METAL_D); },
  chipped_chisel: (c) => { line(c, 12, 6, 18, 22, METAL); line(c, 13, 6, 19, 22, METAL_D); rect(c, 10, 4, 6, 4, WOOD_D); px(c, 18, 22, METAL); px(c, 19, 23, METAL_D); px(c, 11, 5, BROWN); px(c, 14, 10, GRAY_D); },
  bent_stapler: (c) => { rect(c, 7, 12, 18, 7, METAL_D); rect(c, 7, 12, 18, 2, METAL); rect(c, 7, 19, 18, 3, GRAY_D); line(c, 9, 12, 13, 8, METAL_D); line(c, 13, 8, 20, 12, METAL_D); px(c, 11, 14, GRAY); px(c, 20, 15, GRAY); px(c, 15, 10, METAL); },
  samsara_guidebook: (c) => { rect(c, 9, 5, 14, 22, [90, 110, 160]); rect(c, 9, 5, 14, 2, [70, 88, 130]); rect(c, 12, 8, 8, 16, PAPER); rect(c, 13, 11, 6, 1, GRAY_D); rect(c, 13, 14, 6, 1, GRAY_D); rect(c, 13, 17, 4, 1, GRAY_D); rect(c, 20, 24, 2, 4, RED); px(c, 14, 9, GOLD); px(c, 19, 9, GOLD); },
  samsara_petal: (c) => { for (const [x, y, col] of [[16, 8, [244, 170, 200]], [10, 14, [140, 200, 120]], [22, 14, [230, 130, 60]], [16, 20, WHITE]]) { rect(c, x - 3, y - 3, 6, 6, col); } px(c, 15, 15, GOLD); px(c, 16, 15, GOLD); px(c, 15, 16, GOLD); px(c, 16, 16, GOLD); px(c, 10, 24, [244, 170, 200]); px(c, 22, 26, [230, 130, 60]); },
  samsara_seed: (c) => { rect(c, 12, 12, 8, 10, [168, 124, 74]); rect(c, 12, 12, 8, 2, WOOD_D); px(c, 14, 16, WHITE); px(c, 17, 16, WHITE); rect(c, 15, 8, 2, 4, GREEN); rect(c, 13, 6, 4, 2, GREEN); px(c, 13, 22, GREEN_D); px(c, 18, 22, GREEN_D); },
  frayed_handkerchief: (c) => { rect(c, 8, 8, 16, 16, WHITE); rect(c, 8, 8, 16, 2, [120, 160, 220]); rect(c, 8, 22, 16, 2, [120, 160, 220]); px(c, 12, 14, K); px(c, 19, 14, K); px(c, 25, 26, [120, 160, 220]); px(c, 26, 27, [120, 160, 220]); px(c, 24, 27, [120, 160, 220]); },
  bent_bookmark: (c) => { rect(c, 11, 4, 10, 22, RED2); rect(c, 11, 4, 10, 2, [150, 60, 60]); rect(c, 14, 20, 4, 6, PAPER); px(c, 15, 10, WHITE); px(c, 16, 12, WHITE); line(c, 13, 26, 17, 22, [150, 60, 60]); },
  damp_candle: (c) => { rect(c, 13, 12, 6, 14, WHITE); rect(c, 13, 12, 6, 2, [222, 226, 232]); px(c, 15, 8, [255, 236, 170]); px(c, 16, 8, [255, 236, 170]); px(c, 13, 26, WATER); px(c, 17, 26, WATER); px(c, 15, 24, WATER_D); },
  lost_pass: (c) => { rect(c, 8, 9, 16, 12, [90, 110, 160]); rect(c, 8, 9, 16, 2, [70, 88, 130]); rect(c, 11, 13, 5, 5, PAPER); px(c, 12, 14, K); px(c, 14, 14, K); rect(c, 18, 13, 4, 1, GRAY_D); rect(c, 18, 16, 4, 1, GRAY_D); px(c, 20, 22, GOLD); },
  chipped_spoon: (c) => { rect(c, 14, 6, 4, 8, METAL); rect(c, 13, 5, 6, 3, METAL); rect(c, 15, 14, 2, 12, METAL_D); px(c, 14, 7, METAL_D); px(c, 16, 26, METAL); },
  bent_clip: (c) => { line(c, 10, 8, 20, 8, METAL); line(c, 20, 8, 20, 20, METAL_D); line(c, 20, 20, 12, 20, METAL); line(c, 12, 20, 12, 12, METAL_D); line(c, 12, 12, 17, 12, METAL); px(c, 22, 10, METAL); px(c, 22, 14, METAL_D); },
  single_glove: (c) => { rect(c, 12, 8, 8, 16, [168, 124, 74]); rect(c, 12, 8, 8, 2, WOOD_D); rect(c, 20, 12, 4, 8, [168, 124, 74]); px(c, 14, 24, WOOD_D); px(c, 16, 24, WOOD_D); px(c, 22, 22, [222, 226, 232]); },
  faded_towel: (c) => { rect(c, 8, 10, 16, 13, [178, 205, 220]); rect(c, 8, 10, 16, 2, [150, 185, 205]); rect(c, 8, 20, 16, 3, [150, 185, 205]); line(c, 12, 13, 20, 20, [220, 225, 230]); px(c, 12, 21, [150, 185, 205]); },
  burnt_wick: (c) => { rect(c, 14, 12, 4, 12, [70, 60, 50]); px(c, 15, 10, [120, 110, 100]); px(c, 16, 9, [120, 110, 100]); px(c, 15, 7, [150, 150, 150]); px(c, 16, 6, [150, 150, 150]); rect(c, 11, 24, 10, 2, [90, 90, 90]); },
  sunken_key: (c) => { rect(c, 10, 14, 8, 4, GOLD); px(c, 12, 15, K); px(c, 14, 15, K); line(c, 18, 15, 24, 15, METAL_D); px(c, 22, 17, METAL_D); px(c, 24, 17, METAL_D); px(c, 12, 20, WATER); px(c, 18, 22, WATER); px(c, 21, 24, WATER_D); },
  rusty_nail: (c) => { line(c, 11, 6, 19, 22, METAL); line(c, 12, 6, 20, 22, [150, 90, 60]); rect(c, 9, 4, 6, 4, [150, 90, 60]); px(c, 19, 22, METAL_D); px(c, 13, 12, [150, 90, 60]); },
  dried_ink: (c) => { rect(c, 12, 10, 8, 14, [40, 40, 60]); rect(c, 12, 10, 8, 2, [70, 70, 90]); rect(c, 14, 6, 4, 4, [70, 70, 90]); px(c, 14, 16, [90, 90, 120]); px(c, 17, 18, [90, 90, 120]); px(c, 15, 24, [40, 40, 60]); },
  // コンテンツ小バッチ（2026-11-09 15時台）：置き去りの日用品シリーズの続き。
  cracked_hand_mirror: (c) => { rect(c, 10, 5, 12, 12, [178, 205, 220]); rect(c, 10, 5, 12, 2, [150, 185, 205]); line(c, 12, 7, 20, 15, WHITE); line(c, 18, 6, 14, 16, [220, 230, 235]); rect(c, 14, 17, 4, 9, WOOD_D); px(c, 15, 26, WOOD_D); },
  clouded_hand_mirror: (c) => { rect(c, 10, 5, 12, 12, [150, 160, 165]); rect(c, 10, 5, 12, 2, [130, 140, 145]); px(c, 13, 9, [190, 200, 205]); px(c, 18, 13, [190, 200, 205]); rect(c, 14, 17, 4, 9, WOOD_D); px(c, 15, 26, WOOD_D); },
  cracked_compass: (c) => { rect(c, 9, 6, 14, 14, GOLD); rect(c, 11, 8, 10, 10, PAPER); line(c, 13, 16, 19, 10, RED2); line(c, 19, 10, 13, 16, RED2); px(c, 16, 13, K); line(c, 11, 9, 20, 17, [120, 120, 120]); px(c, 20, 20, GRAY_D); },
  rusty_compass_needle: (c) => { line(c, 10, 20, 22, 10, [150, 90, 60]); line(c, 11, 21, 21, 11, [120, 70, 45]); px(c, 16, 15, K); px(c, 15, 15, [200, 120, 80]); px(c, 17, 15, [200, 120, 80]); },
  melted_candle: (c) => { rect(c, 13, 12, 6, 10, WHITE); rect(c, 13, 12, 6, 2, [222, 226, 232]); rect(c, 11, 22, 10, 3, [240, 240, 240]); rect(c, 19, 20, 4, 2, [240, 240, 240]); px(c, 15, 8, [120, 110, 100]); px(c, 16, 9, [120, 110, 100]); },
  melted_candle_wick: (c) => { rect(c, 14, 10, 4, 14, [70, 60, 50]); px(c, 15, 8, [200, 120, 60]); px(c, 16, 7, [200, 120, 60]); px(c, 15, 24, [40, 40, 40]); rect(c, 12, 24, 8, 2, [240, 240, 240]); },
  // コンテンツ小バッチ（2026-11-10 05時台）：置き去りの日用品シリーズの続き。
  cracked_watering_can: (c) => { rect(c, 10, 12, 12, 10, [150, 160, 165]); rect(c, 10, 12, 12, 2, [130, 140, 145]); line(c, 10, 15, 4, 9, [150, 160, 165]); line(c, 4, 9, 6, 9, [130, 140, 145]); line(c, 12, 13, 19, 20, [100, 110, 115]); line(c, 22, 13, 22, 20, WOOD_D); px(c, 13, 10, [190, 200, 205]); },
  dented_watering_can: (c) => { rect(c, 10, 12, 12, 10, [130, 140, 145]); rect(c, 10, 12, 12, 2, [110, 120, 125]); px(c, 15, 16, [100, 110, 115]); px(c, 16, 17, [100, 110, 115]); line(c, 10, 15, 4, 9, [130, 140, 145]); line(c, 22, 13, 22, 20, WOOD_D); px(c, 13, 10, [170, 180, 185]); },
  cracked_telescope: (c) => { line(c, 8, 23, 22, 9, [120, 110, 90]); line(c, 9, 24, 23, 10, [100, 90, 70]); rect(c, 21, 6, 5, 5, [170, 200, 220]); line(c, 21, 6, 25, 10, [120, 120, 120]); px(c, 12, 19, [170, 200, 220]); rect(c, 7, 22, 4, 3, WOOD_D); },
  cracked_telescope_lens: (c) => { rect(c, 10, 10, 12, 12, [170, 200, 220]); rect(c, 12, 12, 8, 8, [200, 220, 235]); line(c, 11, 11, 20, 20, [120, 120, 120]); line(c, 20, 11, 12, 19, [120, 120, 120]); px(c, 16, 16, K); },
  torn_sleeping_bag: (c) => { rect(c, 10, 8, 12, 18, [90, 120, 90]); rect(c, 10, 8, 12, 2, [70, 100, 70]); line(c, 13, 12, 19, 18, [240, 240, 220]); line(c, 19, 12, 13, 18, [240, 240, 220]); px(c, 15, 14, WHITE); px(c, 17, 16, WHITE); rect(c, 14, 26, 4, 2, [70, 100, 70]); },
  broken_sleeping_bag_zipper: (c) => { line(c, 16, 6, 16, 26, [150, 150, 150]); for (const y of [8, 11, 14, 17, 20, 23]) { px(c, 15, y, GRAY_D); px(c, 17, y, GRAY_D); } rect(c, 13, 19, 6, 4, GOLD); px(c, 14, 21, K); line(c, 16, 23, 19, 26, [150, 150, 150]); },
  cracked_wristwatch: (c) => { rect(c, 13, 5, 6, 5, WOOD_D); rect(c, 13, 22, 6, 5, WOOD_D); rect(c, 10, 10, 12, 12, [200, 200, 190]); rect(c, 12, 12, 8, 8, WHITE); line(c, 11, 11, 20, 20, GRAY_D); line(c, 20, 11, 12, 19, GRAY_D); px(c, 16, 16, K); line(c, 16, 16, 16, 12, K); },
  stopped_wristwatch: (c) => { rect(c, 13, 5, 6, 5, GRAY_D); rect(c, 13, 22, 6, 5, GRAY_D); rect(c, 10, 10, 12, 12, [170, 170, 160]); rect(c, 12, 12, 8, 8, [220, 220, 210]); line(c, 16, 16, 16, 12, K); line(c, 16, 16, 19, 16, K); px(c, 16, 16, K); },
  cracked_camera: (c) => { rect(c, 7, 11, 18, 11, [90, 90, 95]); rect(c, 12, 8, 6, 3, [70, 70, 75]); rect(c, 13, 13, 6, 6, [170, 200, 220]); rect(c, 15, 15, 2, 2, K); line(c, 13, 13, 18, 18, GRAY_D); px(c, 9, 13, WHITE); rect(c, 23, 12, 2, 3, GOLD); },
  cracked_camera_lens: (c) => { rect(c, 9, 9, 14, 14, [170, 200, 220]); rect(c, 11, 11, 10, 10, [200, 220, 235]); rect(c, 13, 13, 6, 6, [140, 170, 200]); line(c, 10, 10, 22, 22, GRAY_D); line(c, 22, 10, 11, 21, GRAY_D); px(c, 16, 16, K); },
  bent_shovel: (c) => { line(c, 9, 24, 16, 12, WOOD_D); line(c, 16, 12, 21, 6, WOOD_D); rect(c, 17, 5, 7, 8, [150, 160, 165]); rect(c, 18, 6, 5, 6, [170, 180, 185]); px(c, 14, 14, K); },
  broken_shovel_handle: (c) => { line(c, 10, 6, 15, 14, WOOD_D); line(c, 17, 18, 22, 26, WOOD_D); px(c, 15, 15, K); px(c, 16, 16, K); px(c, 16, 17, K); px(c, 15, 17, [200, 190, 160]); },
  // コンテンツ小バッチ（2026-11-10 15時台）：置き去りの日用品シリーズの続き。
  frayed_ribbon: (c) => { line(c, 10, 8, 20, 12, [200, 80, 90]); line(c, 10, 12, 20, 16, [220, 100, 110]); line(c, 20, 12, 24, 10, [200, 80, 90]); line(c, 20, 16, 24, 18, [220, 100, 110]); px(c, 16, 14, [240, 140, 150]); px(c, 12, 9, WHITE); px(c, 22, 17, GRAY_D); },
  faded_ribbon: (c) => { line(c, 10, 8, 20, 12, [210, 180, 180]); line(c, 10, 12, 20, 16, [220, 195, 195]); line(c, 20, 12, 24, 10, [210, 180, 180]); line(c, 20, 16, 24, 18, [220, 195, 195]); px(c, 16, 14, [230, 210, 210]); px(c, 12, 9, [240, 235, 230]); px(c, 22, 17, GRAY_D); },
  dented_bottle: (c) => { rect(c, 11, 8, 10, 4, [170, 200, 220]); rect(c, 13, 12, 6, 14, [190, 215, 230]); rect(c, 11, 12, 3, 14, [160, 190, 210]); rect(c, 13, 12, 6, 3, [150, 180, 205]); px(c, 17, 18, [120, 160, 190]); px(c, 12, 14, WHITE); rect(c, 12, 26, 8, 2, [150, 180, 205]); },
  bottle_cap: (c) => { rect(c, 10, 12, 12, 8, [220, 90, 60]); rect(c, 10, 12, 12, 2, [240, 120, 90]); px(c, 12, 14, WHITE); px(c, 15, 14, WHITE); px(c, 18, 14, WHITE); px(c, 12, 17, [180, 60, 40]); px(c, 15, 17, [180, 60, 40]); px(c, 18, 17, [180, 60, 40]); },
  tangled_rope: (c) => { line(c, 8, 10, 24, 22, [190, 165, 120]); line(c, 8, 22, 24, 10, [200, 175, 130]); line(c, 10, 8, 20, 24, [180, 155, 110]); px(c, 16, 16, [160, 135, 95]); px(c, 12, 14, [210, 185, 140]); px(c, 20, 18, [210, 185, 140]); px(c, 16, 12, K); },
  snapped_rope: (c) => { line(c, 8, 10, 14, 16, [190, 165, 120]); line(c, 18, 18, 24, 24, [190, 165, 120]); px(c, 15, 17, [210, 185, 140]); px(c, 16, 18, [210, 185, 140]); px(c, 17, 17, K); px(c, 14, 15, [160, 135, 95]); px(c, 20, 20, [160, 135, 95]); },
  // コンテンツ小バッチ（2026-11-10 17時台）：置き去りの日用品シリーズの続き。
  chipped_comb: (c) => { rect(c, 8, 8, 16, 4, [200, 170, 120]); line(c, 10, 12, 10, 20, [200, 170, 120]); line(c, 13, 12, 13, 20, [200, 170, 120]); line(c, 16, 12, 16, 20, [200, 170, 120]); line(c, 19, 12, 19, 20, [200, 170, 120]); line(c, 22, 12, 22, 17, [200, 170, 120]); px(c, 22, 18, GRAY_D); px(c, 10, 20, GRAY_D); px(c, 13, 20, GRAY_D); },
  missing_comb_tooth: (c) => { line(c, 14, 8, 14, 22, [200, 170, 120]); px(c, 13, 9, [220, 195, 150]); px(c, 15, 9, [220, 195, 150]); px(c, 14, 22, GRAY_D); px(c, 14, 12, K); px(c, 18, 16, [160, 135, 95]); },
  single_work_glove: (c) => { rect(c, 11, 8, 10, 12, [120, 130, 160]); rect(c, 11, 20, 10, 6, [120, 130, 160]); line(c, 11, 8, 11, 14, [100, 110, 140]); line(c, 14, 8, 14, 14, [100, 110, 140]); line(c, 17, 8, 17, 14, [100, 110, 140]); line(c, 20, 8, 20, 14, [100, 110, 140]); px(c, 13, 18, WHITE); px(c, 18, 22, GRAY_D); },
  frayed_work_glove: (c) => { rect(c, 11, 8, 10, 12, [140, 145, 160]); rect(c, 11, 20, 10, 6, [140, 145, 160]); line(c, 11, 8, 11, 14, [115, 120, 135]); line(c, 14, 8, 14, 14, [115, 120, 135]); line(c, 17, 8, 17, 14, [115, 120, 135]); line(c, 20, 8, 20, 14, [115, 120, 135]); line(c, 12, 26, 14, 28, [160, 165, 180]); line(c, 17, 26, 19, 28, [160, 165, 180]); px(c, 13, 18, [200, 205, 215]); },
  bent_spoon: (c) => { line(c, 12, 24, 16, 14, GRAY_D); line(c, 16, 14, 20, 8, GRAY_D); rect(c, 17, 4, 8, 8, [200, 206, 216]); rect(c, 19, 6, 4, 4, [180, 186, 196]); px(c, 14, 20, K); px(c, 21, 6, WHITE); },
  rusty_spoon: (c) => { line(c, 14, 24, 15, 14, [150, 110, 70]); rect(c, 11, 5, 9, 9, [170, 130, 90]); rect(c, 13, 7, 5, 5, [150, 110, 70]); px(c, 12, 6, [120, 85, 50]); px(c, 18, 12, [120, 85, 50]); px(c, 15, 20, [120, 85, 50]); },
  // コンテンツ小バッチ（2026-11-10 19時台）：置き去りの日用品シリーズの続き。
  worn_slipper: (c) => { rect(c, 8, 20, 16, 4, WOOD_D); rect(c, 8, 16, 16, 4, [170, 135, 85]); rect(c, 11, 10, 10, 6, [140, 105, 60]); rect(c, 11, 10, 10, 2, [105, 75, 42]); px(c, 14, 12, [170, 135, 85]); px(c, 18, 13, [170, 135, 85]); px(c, 20, 22, WOOD_D); },
  faded_slipper: (c) => { rect(c, 8, 20, 16, 4, [150, 140, 125]); rect(c, 8, 16, 16, 4, [205, 195, 180]); rect(c, 11, 10, 10, 6, [185, 170, 150]); rect(c, 11, 10, 10, 2, [150, 140, 125]); px(c, 14, 12, [205, 195, 180]); px(c, 18, 13, [205, 195, 180]); px(c, 20, 22, [150, 140, 125]); },
  empty_wallet: (c) => { rect(c, 8, 12, 16, 10, [120, 70, 50]); rect(c, 8, 12, 16, 3, [150, 95, 65]); rect(c, 10, 15, 12, 4, [70, 40, 30]); px(c, 20, 17, [200, 160, 90]); px(c, 12, 13, WHITE); px(c, 18, 13, [150, 95, 65]); },
  loose_coins: (c) => { rect(c, 9, 9, 6, 6, [230, 190, 80]); rect(c, 17, 13, 6, 6, [230, 190, 80]); rect(c, 12, 18, 6, 6, [210, 170, 60]); px(c, 11, 11, [250, 220, 140]); px(c, 19, 15, [250, 220, 140]); px(c, 14, 20, [250, 220, 140]); },
  // コンテンツ小バッチ（2026-11-10 21時台）：置き去りの日用品シリーズの続き。
  single_earring: (c) => { for (let y = 8; y <= 23; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 7.5 && d > 5) px(c, x, y, GOLD); } px(c, 15, 7, GOLD); px(c, 16, 7, GOLD); px(c, 15, 6, [240, 200, 120]); px(c, 12, 12, WHITE); px(c, 19, 19, [200, 160, 80]); },
  rusty_earring: (c) => { for (let y = 8; y <= 23; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 7.5 && d > 5) px(c, x, y, [150, 100, 60]); } px(c, 15, 7, [150, 100, 60]); px(c, 16, 7, [150, 100, 60]); px(c, 15, 6, [170, 120, 70]); px(c, 12, 12, [120, 90, 60]); px(c, 19, 19, [100, 70, 45]); },
  parasol_rib: (c) => { line(c, 16, 6, 16, 26, [180, 180, 185]); line(c, 16, 10, 8, 22, [200, 200, 205]); line(c, 16, 10, 24, 22, [200, 200, 205]); line(c, 16, 14, 9, 26, [160, 160, 165]); line(c, 16, 14, 23, 26, [160, 160, 165]); px(c, 16, 6, GOLD); px(c, 16, 26, GRAY_D); },
  broken_parasol: (c) => { line(c, 16, 6, 16, 26, [180, 180, 185]); line(c, 8, 12, 24, 12, [220, 90, 60]); line(c, 8, 12, 16, 22, [220, 90, 60]); line(c, 24, 12, 16, 22, [220, 90, 60]); line(c, 10, 13, 14, 20, GRAY_D); line(c, 22, 13, 18, 20, GRAY_D); px(c, 16, 6, GOLD); },
  music_box_spring: (c) => { rect(c, 10, 10, 12, 12, [200, 200, 190]); rect(c, 12, 12, 8, 8, [220, 220, 205]); rect(c, 14, 14, 4, 4, GOLD); line(c, 16, 10, 16, 6, GOLD); line(c, 16, 6, 20, 6, GOLD); px(c, 20, 6, [240, 200, 120]); px(c, 12, 12, K); px(c, 19, 19, K); },
  stopped_music_box: (c) => { rect(c, 8, 12, 16, 12, [150, 100, 60]); rect(c, 8, 12, 16, 3, [180, 130, 80]); rect(c, 11, 15, 10, 6, [220, 200, 160]); line(c, 24, 15, 27, 15, GOLD); px(c, 27, 15, GOLD); px(c, 13, 17, K); px(c, 18, 17, K); px(c, 16, 18, [200, 160, 80]); },
  // コンテンツ小バッチ（2026-11-10 22時台）：置き去りの日用品シリーズの続き。
  bent_hairpin: (c) => { line(c, 12, 8, 12, 24, [200, 170, 90]); line(c, 20, 8, 20, 24, [200, 170, 90]); line(c, 12, 8, 20, 8, [220, 195, 120]); px(c, 12, 24, GRAY_D); px(c, 20, 24, GRAY_D); px(c, 16, 8, GOLD); line(c, 14, 14, 18, 18, [160, 130, 70]); },
  tarnished_hairpin: (c) => { line(c, 12, 8, 12, 24, [150, 140, 120]); line(c, 20, 8, 20, 24, [150, 140, 120]); line(c, 12, 8, 20, 8, [170, 160, 140]); px(c, 12, 24, GRAY_D); px(c, 20, 24, GRAY_D); px(c, 16, 8, [180, 170, 150]); line(c, 14, 14, 18, 18, [120, 110, 95]); },
  scratched_sunglasses: (c) => { rect(c, 7, 12, 9, 6, [40, 40, 55]); rect(c, 17, 12, 9, 6, [40, 40, 55]); rect(c, 7, 12, 9, 2, [70, 70, 90]); rect(c, 17, 12, 9, 2, [70, 70, 90]); line(c, 16, 14, 17, 14, K); line(c, 7, 15, 4, 12, K); line(c, 26, 15, 29, 12, K); line(c, 9, 13, 14, 17, [200, 200, 210]); px(c, 20, 14, WHITE); },
  cracked_sunglasses: (c) => { rect(c, 7, 12, 9, 6, [120, 120, 130]); rect(c, 17, 12, 9, 6, [120, 120, 130]); rect(c, 7, 12, 9, 2, [160, 160, 170]); rect(c, 17, 12, 9, 2, [160, 160, 170]); line(c, 16, 14, 17, 14, K); line(c, 7, 15, 4, 12, K); line(c, 26, 15, 29, 12, K); line(c, 10, 12, 12, 15, GRAY_D); line(c, 12, 15, 9, 18, GRAY_D); px(c, 20, 14, WHITE); },
  torn_diary: (c) => { rect(c, 9, 6, 14, 20, [150, 90, 60]); rect(c, 9, 6, 3, 20, [120, 70, 45]); rect(c, 13, 10, 7, 1, PAPER); rect(c, 13, 14, 7, 1, PAPER); rect(c, 13, 18, 5, 1, PAPER); line(c, 23, 12, 26, 12, PAPER); px(c, 23, 20, PAPER); px(c, 24, 21, PAPER); px(c, 16, 8, GOLD); },
  faded_diary: (c) => { rect(c, 9, 6, 14, 20, [180, 155, 135]); rect(c, 9, 6, 3, 20, [150, 125, 105]); rect(c, 13, 10, 7, 1, [220, 210, 195]); rect(c, 13, 14, 7, 1, [220, 210, 195]); rect(c, 13, 18, 5, 1, [220, 210, 195]); px(c, 16, 8, [200, 180, 150]); px(c, 12, 22, [150, 125, 105]); },
  cracked_wind_chime: (c) => { line(c, 16, 4, 16, 7, K); rect(c, 11, 7, 10, 9, [170, 205, 220]); rect(c, 11, 7, 10, 2, [200, 225, 235]); line(c, 13, 9, 18, 14, [120, 120, 120]); line(c, 18, 9, 14, 14, [120, 120, 120]); rect(c, 14, 17, 4, 8, [240, 230, 200]); px(c, 15, 20, [180, 60, 60]); },
  faded_wind_chime_paper: (c) => { px(c, 16, 4, K); rect(c, 13, 5, 6, 22, [225, 215, 195]); rect(c, 13, 5, 6, 2, [200, 190, 170]); line(c, 15, 9, 17, 9, [190, 180, 160]); line(c, 15, 13, 17, 13, [190, 180, 160]); line(c, 15, 17, 16, 17, [190, 180, 160]); },
  torn_kite: (c) => { line(c, 16, 5, 24, 15, [220, 90, 70]); line(c, 24, 15, 16, 26, [220, 90, 70]); line(c, 16, 26, 8, 15, [220, 90, 70]); line(c, 8, 15, 16, 5, [220, 90, 70]); line(c, 16, 5, 16, 26, [180, 70, 55]); line(c, 8, 15, 24, 15, [180, 70, 55]); line(c, 20, 10, 17, 13, PAPER); line(c, 16, 26, 18, 29, K); },
  snapped_kite_string: (c) => { line(c, 8, 8, 24, 8, [200, 190, 170]); line(c, 24, 8, 20, 16, [200, 190, 170]); line(c, 20, 16, 24, 24, [200, 190, 170]); px(c, 24, 8, K); rect(c, 11, 20, 10, 5, [170, 130, 90]); line(c, 11, 22, 21, 22, [140, 105, 70]); },
  cracked_yutanpo: (c) => { rect(c, 13, 5, 6, 3, [170, 100, 70]); rect(c, 11, 7, 10, 16, [200, 120, 90]); rect(c, 11, 7, 10, 2, [220, 150, 110]); line(c, 13, 10, 19, 18, [120, 80, 60]); px(c, 16, 12, [240, 200, 160]); },
  faded_yutanpo_cover: (c) => { rect(c, 13, 5, 6, 3, [170, 150, 130]); rect(c, 10, 7, 12, 17, [190, 170, 150]); line(c, 10, 11, 22, 11, [160, 140, 120]); line(c, 10, 15, 22, 15, [160, 140, 120]); line(c, 10, 19, 22, 19, [160, 140, 120]); px(c, 16, 9, [150, 130, 110]); },
  holey_socks: (c) => { rect(c, 12, 4, 7, 14, [190, 195, 205]); rect(c, 12, 4, 7, 3, [160, 165, 180]); rect(c, 12, 16, 13, 6, [190, 195, 205]); line(c, 14, 8, 17, 8, [160, 165, 180]); px(c, 22, 19, K); px(c, 23, 20, K); px(c, 21, 20, [120, 125, 135]); px(c, 23, 18, [120, 125, 135]); },
  single_sock: (c) => { rect(c, 13, 5, 6, 13, [210, 195, 170]); rect(c, 13, 5, 6, 3, [185, 170, 145]); rect(c, 13, 16, 11, 6, [210, 195, 170]); px(c, 15, 10, [185, 170, 145]); px(c, 17, 13, [185, 170, 145]); px(c, 21, 19, [185, 170, 145]); },
  cracked_magnifier: (c) => { rect(c, 10, 6, 11, 11, [200, 220, 230]); for (let y = 5; y <= 19; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 11.5); if (d <= 7.5 && d > 5.5) px(c, x, y, [180, 140, 80]); } line(c, 12, 7, 19, 16, K); rect(c, 14, 19, 3, 9, [120, 90, 60]); },
  foggy_magnifier: (c) => { rect(c, 10, 6, 11, 11, [215, 220, 225]); for (let y = 5; y <= 19; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 11.5); if (d <= 7.5 && d > 5.5) px(c, x, y, [150, 140, 120]); } px(c, 13, 9, WHITE); px(c, 17, 13, WHITE); px(c, 14, 14, [190, 195, 200]); rect(c, 14, 19, 3, 9, [110, 100, 85]); },
  torn_blanket: (c) => { rect(c, 8, 8, 16, 14, [190, 120, 110]); rect(c, 8, 8, 16, 3, [210, 150, 140]); line(c, 8, 22, 12, 25, [150, 90, 80]); line(c, 12, 25, 16, 22, [150, 90, 80]); line(c, 16, 22, 20, 25, [150, 90, 80]); line(c, 20, 25, 24, 22, [150, 90, 80]); px(c, 12, 12, [210, 150, 140]); px(c, 18, 15, [210, 150, 140]); },
  faded_blanket: (c) => { rect(c, 8, 8, 16, 16, [185, 175, 160]); line(c, 8, 12, 24, 12, [160, 150, 135]); line(c, 8, 17, 24, 17, [160, 150, 135]); line(c, 8, 21, 24, 21, [160, 150, 135]); px(c, 12, 10, [160, 150, 135]); px(c, 18, 15, [160, 150, 135]); },
  // コンテンツ小バッチ（2026-11-11 13時台）：置き去りの日用品シリーズの続き。
  stained_apron: (c) => { rect(c, 11, 6, 10, 18, [195, 175, 140]); rect(c, 11, 6, 10, 3, [170, 150, 115]); line(c, 12, 6, 12, 3, [170, 150, 115]); line(c, 20, 6, 20, 3, [170, 150, 115]); rect(c, 13, 14, 6, 5, [170, 150, 115]); px(c, 14, 10, [120, 90, 60]); px(c, 18, 12, [120, 90, 60]); px(c, 16, 17, [120, 90, 60]); line(c, 11, 24, 14, 26, [150, 130, 100]); line(c, 14, 26, 17, 24, [150, 130, 100]); line(c, 17, 24, 21, 26, [150, 130, 100]); },
  torn_apron: (c) => { rect(c, 11, 6, 10, 18, [175, 185, 195]); rect(c, 11, 6, 10, 3, [150, 160, 170]); line(c, 12, 6, 12, 3, [150, 160, 170]); line(c, 20, 6, 20, 3, [150, 160, 170]); rect(c, 13, 14, 6, 5, [150, 160, 170]); px(c, 15, 11, [110, 120, 130]); px(c, 18, 16, [110, 120, 130]); line(c, 11, 24, 14, 27, [130, 140, 150]); line(c, 14, 27, 17, 24, [130, 140, 150]); line(c, 17, 24, 21, 27, [130, 140, 150]); },
  bent_trekking_pole: (c) => { line(c, 14, 5, 14, 26, [170, 170, 175]); line(c, 14, 5, 18, 8, [170, 170, 175]); rect(c, 12, 2, 4, 4, [120, 90, 60]); line(c, 14, 26, 14, 29, K); px(c, 16, 7, [200, 200, 205]); px(c, 14, 15, [200, 200, 205]); px(c, 14, 20, [140, 140, 145]); },
  // コンテンツ小バッチ（2026-11-15 16時台・lostバッチ救済）：置き去りの日用品シリーズの続き。
  crushed_cookie_tin: (c) => { rect(c, 10, 8, 12, 14, [200, 185, 160]); rect(c, 10, 8, 12, 3, [220, 205, 180]); line(c, 10, 15, 22, 12, [150, 135, 115]); px(c, 13, 12, [150, 135, 115]); px(c, 18, 18, [150, 135, 115]); px(c, 12, 19, [170, 155, 135]); },
  empty_cookie_tin: (c) => { rect(c, 10, 8, 12, 14, [215, 205, 185]); rect(c, 10, 8, 12, 3, [235, 225, 205]); px(c, 12, 9, [160, 150, 130]); px(c, 19, 9, [160, 150, 130]); px(c, 15, 14, [190, 180, 160]); px(c, 13, 19, [190, 180, 160]); },
  snapped_trekking_pole: (c) => { line(c, 11, 5, 15, 15, [140, 120, 90]); line(c, 17, 19, 21, 28, [140, 120, 90]); rect(c, 9, 4, 6, 3, [90, 70, 50]); px(c, 15, 15, K); px(c, 17, 19, K); },
  rusty_toy_car: (c) => { rect(c, 7, 14, 18, 6, [180, 90, 70]); rect(c, 11, 9, 9, 5, [200, 110, 85]); px(c, 11, 22, K); px(c, 21, 22, K); px(c, 13, 11, [150, 200, 220]); px(c, 17, 11, [150, 200, 220]); px(c, 9, 16, [140, 70, 55]); },
  faded_toy_car: (c) => { rect(c, 7, 14, 18, 6, [190, 170, 150]); rect(c, 11, 9, 9, 5, [205, 190, 170]); px(c, 11, 22, K); px(c, 21, 22, K); px(c, 13, 11, [170, 200, 215]); px(c, 17, 11, [170, 200, 215]); px(c, 9, 16, [165, 145, 125]); },
  worn_trekking_pole: (c) => { line(c, 14, 5, 14, 26, [150, 140, 125]); rect(c, 12, 2, 4, 4, [110, 85, 60]); line(c, 14, 26, 14, 29, K); px(c, 14, 10, [130, 120, 105]); px(c, 14, 16, [130, 120, 105]); px(c, 14, 22, [110, 100, 85]); },
  worn_sandal: (c) => { rect(c, 8, 20, 16, 5, [150, 110, 70]); rect(c, 8, 20, 16, 2, [180, 140, 95]); line(c, 10, 20, 13, 12, [120, 85, 55]); line(c, 22, 20, 19, 12, [120, 85, 55]); line(c, 13, 12, 19, 12, [120, 85, 55]); px(c, 12, 22, [110, 80, 50]); px(c, 20, 22, [110, 80, 50]); },
  single_sandal: (c) => { rect(c, 9, 20, 14, 5, [170, 150, 120]); rect(c, 9, 20, 14, 2, [195, 175, 145]); line(c, 11, 20, 13, 13, [140, 120, 90]); line(c, 21, 20, 19, 13, [140, 120, 90]); line(c, 13, 13, 19, 13, [140, 120, 90]); px(c, 12, 22, [120, 100, 70]); },
  // コンテンツ小バッチ（2026-11-12 08時台）：置き去りの日用品シリーズの続き。
  faded_bandana: (c) => { line(c, 8, 10, 24, 10, [150, 90, 80]); line(c, 8, 10, 16, 22, [150, 90, 80]); line(c, 24, 10, 16, 22, [150, 90, 80]); rect(c, 12, 10, 8, 5, [180, 110, 95]); px(c, 13, 12, [210, 150, 130]); px(c, 18, 13, [210, 150, 130]); px(c, 15, 17, [210, 150, 130]); line(c, 10, 12, 14, 18, [170, 100, 85]); line(c, 22, 12, 18, 18, [170, 100, 85]); },
  torn_bandana: (c) => { line(c, 8, 10, 24, 10, [140, 140, 150]); line(c, 8, 10, 16, 22, [140, 140, 150]); line(c, 24, 10, 16, 22, [140, 140, 150]); rect(c, 12, 10, 8, 5, [160, 160, 170]); px(c, 13, 12, [190, 190, 200]); px(c, 18, 13, [190, 190, 200]); line(c, 16, 22, 16, 26, [120, 120, 130]); line(c, 14, 20, 12, 24, [120, 120, 130]); },
  broken_headlamp: (c) => { rect(c, 10, 10, 12, 8, [90, 95, 105]); rect(c, 13, 12, 6, 4, [230, 230, 200]); line(c, 10, 14, 4, 14, [60, 60, 70]); line(c, 22, 14, 28, 14, [60, 60, 70]); rect(c, 13, 18, 6, 2, [70, 75, 85]); px(c, 15, 13, [255, 250, 220]); line(c, 19, 12, 21, 10, [200, 200, 190]); },
  dim_headlamp: (c) => { rect(c, 10, 10, 12, 8, [110, 105, 95]); rect(c, 13, 12, 6, 4, [170, 165, 140]); line(c, 10, 14, 4, 14, [80, 75, 65]); line(c, 22, 14, 28, 14, [80, 75, 65]); rect(c, 13, 18, 6, 2, [90, 85, 75]); px(c, 15, 13, [200, 195, 170]); },
  rusty_harmonica: (c) => { rect(c, 7, 12, 18, 8, [170, 130, 80]); rect(c, 7, 12, 18, 2, [200, 160, 100]); line(c, 11, 12, 11, 20, [120, 90, 50]); line(c, 15, 12, 15, 20, [120, 90, 50]); line(c, 19, 12, 19, 20, [120, 90, 50]); px(c, 9, 15, [140, 105, 60]); px(c, 13, 17, [140, 105, 60]); px(c, 17, 15, [140, 105, 60]); px(c, 21, 17, [140, 105, 60]); },
  silent_harmonica: (c) => { rect(c, 7, 12, 18, 8, [150, 150, 160]); rect(c, 7, 12, 18, 2, [180, 180, 190]); line(c, 11, 12, 11, 20, [110, 110, 120]); line(c, 15, 12, 15, 20, [110, 110, 120]); line(c, 19, 12, 19, 20, [110, 110, 120]); px(c, 9, 15, [130, 130, 140]); px(c, 13, 17, [130, 130, 140]); px(c, 17, 15, [130, 130, 140]); px(c, 21, 17, [130, 130, 140]); },
  // コンテンツ小バッチ（2026-11-12 20時台）：置き去りの日用品シリーズの続き。
  frayed_yarn_ball: (c) => { for (let y = 7; y <= 24; y++) for (let x = 7; x <= 24; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 8 && d > 6.5) px(c, x, y, [190, 90, 80]); else if (d <= 6.5) px(c, x, y, [215, 120, 105]); } line(c, 10, 12, 20, 18, [170, 75, 65]); line(c, 20, 12, 10, 19, [170, 75, 65]); line(c, 22, 20, 28, 26, [190, 90, 80]); line(c, 9, 22, 4, 27, [190, 90, 80]); },
  yarn_scrap: (c) => { line(c, 8, 10, 22, 20, [200, 120, 110]); line(c, 8, 13, 22, 23, [215, 140, 125]); line(c, 10, 22, 20, 12, [180, 100, 90]); px(c, 8, 10, [170, 90, 80]); px(c, 22, 23, [170, 90, 80]); },
  faded_postcard: (c) => { rect(c, 6, 9, 20, 13, [235, 225, 200]); rect(c, 21, 11, 4, 4, [200, 120, 110]); line(c, 9, 13, 17, 13, [150, 140, 120]); line(c, 9, 16, 17, 16, [150, 140, 120]); line(c, 9, 19, 15, 19, [150, 140, 120]); line(c, 19, 11, 19, 20, [180, 170, 150]); },
  torn_postcard: (c) => { rect(c, 6, 9, 20, 13, [200, 200, 205]); rect(c, 21, 11, 4, 4, [160, 160, 170]); line(c, 9, 13, 17, 13, [140, 140, 150]); line(c, 9, 16, 17, 16, [140, 140, 150]); line(c, 16, 9, 14, 22, [120, 120, 130]); },
  rusty_alarm_clock: (c) => { for (let y = 8; y <= 25; y++) for (let x = 8; x <= 25; x++) { const d = Math.hypot(x - 16.5, y - 17); if (d <= 8.5 && d > 7) px(c, x, y, [170, 130, 80]); else if (d <= 7) px(c, x, y, [220, 200, 170]); } line(c, 17, 17, 21, 12, [120, 90, 50]); line(c, 16, 17, 12, 13, [120, 90, 50]); px(c, 16, 17, K); px(c, 17, 17, K); rect(c, 9, 6, 5, 3, [150, 110, 60]); rect(c, 20, 6, 5, 3, [150, 110, 60]); line(c, 12, 25, 10, 28, [120, 90, 50]); line(c, 21, 25, 23, 28, [120, 90, 50]); },
  stopped_alarm_clock: (c) => { for (let y = 8; y <= 25; y++) for (let x = 8; x <= 25; x++) { const d = Math.hypot(x - 16.5, y - 17); if (d <= 8.5 && d > 7) px(c, x, y, [140, 140, 145]); else if (d <= 7) px(c, x, y, [205, 205, 210]); } line(c, 17, 17, 21, 12, [110, 110, 115]); line(c, 16, 17, 12, 21, [110, 110, 115]); px(c, 16, 17, K); px(c, 17, 17, K); rect(c, 9, 6, 5, 3, [120, 120, 125]); rect(c, 20, 6, 5, 3, [120, 120, 125]); line(c, 12, 25, 10, 28, [110, 110, 115]); line(c, 21, 25, 23, 28, [110, 110, 115]); },
  broken_fishing_rod: (c) => { line(c, 6, 26, 20, 12, WOOD); line(c, 20, 12, 19, 10, WOOD_D); line(c, 22, 9, 27, 5, WOOD); line(c, 20, 12, 18, 20, GRAY_D); rect(c, 12, 20, 4, 4, METAL_D); px(c, 18, 21, METAL); },
  frayed_fishing_line: (c) => { line(c, 8, 8, 24, 12, [200, 200, 210]); line(c, 8, 14, 24, 18, [180, 180, 190]); line(c, 10, 20, 22, 26, [160, 160, 170]); px(c, 24, 12, [170, 170, 180]); px(c, 24, 18, [150, 150, 160]); px(c, 22, 26, [140, 140, 150]); },
  empty_first_aid_kit: (c) => { rect(c, 13, 7, 6, 3, GRAY_D); rect(c, 6, 10, 20, 14, WHITE); rect(c, 6, 10, 20, 3, [220, 60, 50]); rect(c, 14, 14, 4, 8, [200, 60, 50]); rect(c, 12, 16, 8, 4, [200, 60, 50]); line(c, 8, 21, 24, 21, [200, 206, 216]); },
  used_bandage: (c) => { rect(c, 6, 13, 20, 7, [235, 220, 190]); rect(c, 6, 13, 20, 2, [220, 200, 165]); line(c, 8, 17, 24, 17, [200, 180, 150]); px(c, 12, 15, [180, 120, 90]); px(c, 19, 16, [180, 120, 90]); px(c, 15, 18, [190, 140, 100]); },
  worn_pillow: (c) => { rect(c, 6, 12, 20, 9, WHITE); rect(c, 6, 12, 20, 2, [222, 226, 232]); line(c, 10, 18, 22, 18, [200, 206, 216]); px(c, 9, 15, GRAY_D); px(c, 22, 16, GRAY_D); px(c, 15, 14, [200, 206, 216]); },
  torn_pillowcase: (c) => { rect(c, 7, 9, 18, 15, [240, 240, 245]); rect(c, 7, 9, 18, 2, [210, 210, 220]); line(c, 16, 9, 13, 24, [140, 140, 150]); line(c, 13, 24, 16, 20, [140, 140, 150]); px(c, 10, 14, [200, 206, 216]); px(c, 20, 18, [200, 206, 216]); },
  // コンテンツ小バッチ（2026-11-13 01時台）：置き去りの日用品シリーズの続き。
  worn_toothbrush: (c) => { line(c, 8, 27, 18, 11, WATER); line(c, 18, 11, 22, 6, WATER_D); rect(c, 20, 4, 7, 4, WHITE); px(c, 22, 5, [200, 206, 216]); px(c, 24, 6, [200, 206, 216]); px(c, 10, 25, WATER_D); },
  dried_toothpaste: (c) => { rect(c, 10, 8, 12, 18, [200, 220, 235]); rect(c, 13, 26, 6, 3, GRAY_D); line(c, 12, 12, 20, 12, [170, 190, 210]); px(c, 15, 18, [150, 170, 195]); px(c, 18, 20, [150, 170, 195]); px(c, 16, 29, [220, 230, 240]); },
  cracked_whistle: (c) => { rect(c, 8, 12, 16, 10, METAL); rect(c, 22, 14, 6, 5, METAL_D); px(c, 14, 16, GRAY_D); line(c, 12, 12, 16, 22, GRAY_D); px(c, 18, 19, METAL_D); px(c, 10, 20, [180, 186, 196]); },
  tangled_whistle_strap: (c) => { line(c, 6, 10, 14, 16, [200, 60, 50]); line(c, 14, 16, 10, 22, [200, 60, 50]); line(c, 10, 22, 20, 26, [180, 50, 40]); line(c, 20, 26, 26, 18, [200, 60, 50]); px(c, 26, 18, [180, 50, 40]); px(c, 6, 10, [180, 50, 40]); },
  melted_soap: (c) => { rect(c, 7, 13, 18, 9, [240, 230, 200]); rect(c, 7, 13, 18, 2, [250, 242, 220]); line(c, 10, 17, 22, 17, [220, 205, 170]); px(c, 12, 22, [240, 230, 200]); px(c, 12, 23, [240, 230, 200]); px(c, 19, 22, [240, 230, 200]); },
  faded_soap_dish: (c) => { rect(c, 6, 16, 20, 7, [200, 206, 216]); rect(c, 6, 16, 20, 2, [220, 226, 232]); rect(c, 10, 11, 12, 5, [240, 230, 200]); px(c, 14, 13, [220, 205, 170]); px(c, 18, 13, [220, 205, 170]); },
  // コンテンツ小バッチ（2026-11-14 10時台）：置き去りの日用品シリーズの続き。
  broken_bug_cage: (c) => { rect(c, 7, 9, 18, 16, [150, 110, 60]); rect(c, 7, 9, 18, 2, [120, 85, 45]); line(c, 11, 11, 11, 25, GRAY_D); line(c, 16, 11, 16, 25, GRAY_D); line(c, 21, 11, 21, 25, GRAY_D); rect(c, 6, 25, 20, 3, [120, 85, 45]); px(c, 16, 7, METAL_D); },
  tangled_bug_net: (c) => { line(c, 8, 26, 16, 10, WOOD); line(c, 16, 10, 14, 6, WOOD_D); rect(c, 14, 5, 12, 10, [200, 220, 235]); line(c, 14, 10, 26, 5, [170, 190, 210]); line(c, 26, 5, 26, 15, [170, 190, 210]); px(c, 20, 10, [150, 170, 195]); px(c, 10, 24, WOOD_D); },
  rusty_bear_bell: (c) => { rect(c, 11, 8, 10, 12, [170, 130, 80]); rect(c, 9, 20, 14, 4, [150, 110, 60]); line(c, 14, 6, 18, 6, METAL_D); px(c, 16, 24, [120, 90, 50]); px(c, 13, 12, [120, 90, 50]); px(c, 19, 12, [120, 90, 50]); px(c, 14, 17, [140, 105, 65]); },
  frayed_bear_bell_strap: (c) => { line(c, 6, 10, 14, 16, [150, 110, 60]); line(c, 14, 16, 10, 22, [150, 110, 60]); line(c, 10, 22, 20, 26, [120, 85, 45]); line(c, 20, 26, 26, 18, [150, 110, 60]); px(c, 26, 18, [120, 85, 45]); px(c, 6, 10, [120, 85, 45]); },
  broken_chalk: (c) => { rect(c, 8, 10, 16, 5, WHITE); rect(c, 8, 10, 16, 1, [200, 206, 216]); line(c, 16, 10, 13, 16, GRAY_D); rect(c, 12, 18, 6, 4, WHITE); px(c, 20, 12, GRAY_D); px(c, 10, 13, [200, 206, 216]); },
  dusty_chalkboard_eraser: (c) => { rect(c, 6, 12, 20, 8, [120, 90, 60]); rect(c, 6, 20, 20, 4, [200, 200, 205]); px(c, 10, 14, [90, 70, 45]); px(c, 18, 16, [90, 70, 45]); line(c, 8, 22, 24, 22, [180, 180, 185]); },
  // コンテンツ小バッチ（2026-11-15 02時台）：置き去りの日用品シリーズの続き。
  broken_tent_pole: (c) => { line(c, 8, 26, 15, 14, WOOD); line(c, 18, 11, 24, 5, WOOD_D); px(c, 15, 14, WOOD_D); px(c, 18, 11, WOOD); rect(c, 7, 25, 4, 3, METAL_D); px(c, 23, 6, METAL_D); },
  frayed_tent_rope: (c) => { rect(c, 10, 10, 12, 12, [150, 110, 60]); rect(c, 13, 13, 6, 6, [120, 85, 45]); line(c, 10, 22, 6, 28, [150, 110, 60]); line(c, 22, 10, 26, 4, [150, 110, 60]); px(c, 6, 28, [120, 85, 45]); px(c, 26, 4, [120, 85, 45]); px(c, 16, 16, [170, 130, 80]); },
  faded_tenugui: (c) => { rect(c, 6, 10, 20, 12, [210, 220, 225]); rect(c, 6, 10, 20, 2, [230, 238, 240]); line(c, 6, 16, 26, 16, [170, 190, 200]); px(c, 10, 14, [150, 170, 185]); px(c, 20, 18, [150, 170, 185]); line(c, 8, 22, 24, 22, [190, 200, 205]); },
  frayed_tenugui_edge: (c) => { rect(c, 6, 8, 14, 12, [210, 220, 225]); line(c, 20, 8, 20, 20, [170, 190, 200]); line(c, 20, 12, 26, 10, [190, 200, 205]); line(c, 20, 16, 25, 18, [190, 200, 205]); px(c, 26, 10, [170, 190, 200]); px(c, 25, 18, [170, 190, 200]); px(c, 10, 12, [150, 170, 185]); },
  burnt_torch: (c) => { line(c, 15, 14, 17, 28, WOOD); rect(c, 12, 6, 8, 9, [40, 36, 32]); rect(c, 12, 6, 8, 2, [70, 64, 58]); px(c, 14, 10, [90, 80, 70]); px(c, 18, 12, [90, 80, 70]); px(c, 16, 4, [200, 160, 60]); },
  melted_torch_handle: (c) => { line(c, 10, 6, 12, 20, WOOD_D); line(c, 12, 20, 18, 26, WOOD); px(c, 18, 26, [90, 70, 45]); px(c, 13, 22, [90, 70, 45]); rect(c, 9, 4, 6, 3, [60, 52, 44]); px(c, 11, 8, [120, 100, 80]); },
  // コンテンツ小バッチ（2026-11-15 14時台）：置き去りの日用品シリーズの続き。
  torn_picnic_sheet: (c) => { rect(c, 6, 10, 20, 14, [200, 90, 80]); rect(c, 6, 10, 20, 2, [220, 120, 110]); rect(c, 14, 10, 2, 14, WHITE); rect(c, 6, 16, 20, 2, WHITE); line(c, 6, 10, 12, 16, [150, 60, 55]); px(c, 24, 22, [150, 60, 55]); px(c, 8, 22, [150, 60, 55]); },
  faded_picnic_sheet: (c) => { rect(c, 6, 10, 20, 14, [215, 180, 170]); rect(c, 6, 10, 20, 2, [228, 200, 192]); rect(c, 14, 10, 2, 14, [235, 225, 220]); rect(c, 6, 16, 20, 2, [235, 225, 220]); px(c, 10, 14, [190, 155, 145]); px(c, 20, 20, [190, 155, 145]); },
  cracked_thermos: (c) => { rect(c, 11, 8, 10, 18, [180, 190, 195]); rect(c, 11, 8, 10, 2, [120, 130, 138]); rect(c, 13, 4, 6, 4, [90, 100, 108]); line(c, 14, 10, 18, 16, GRAY_D); line(c, 18, 16, 15, 20, GRAY_D); px(c, 19, 12, [220, 228, 232]); rect(c, 11, 26, 10, 2, [150, 160, 168]); },
  dented_thermos: (c) => { rect(c, 11, 8, 10, 18, [160, 170, 178]); rect(c, 11, 8, 10, 2, [110, 120, 128]); rect(c, 13, 4, 6, 4, [80, 90, 98]); px(c, 15, 15, GRAY_D); px(c, 16, 16, GRAY_D); px(c, 17, 15, [140, 150, 158]); line(c, 13, 12, 15, 18, GRAY_D); rect(c, 11, 26, 10, 2, [135, 145, 153]); },
  sooty_oil_lamp: (c) => { rect(c, 12, 6, 8, 10, [90, 95, 105]); rect(c, 12, 6, 8, 2, [60, 64, 72]); rect(c, 10, 16, 12, 8, [70, 74, 82]); rect(c, 13, 24, 6, 3, [50, 54, 62]); px(c, 15, 9, [200, 170, 90]); px(c, 17, 12, [160, 130, 70]); px(c, 12, 18, [120, 125, 135]); },
  cracked_lamp_glass: (c) => { rect(c, 10, 8, 12, 12, [190, 210, 220]); rect(c, 10, 8, 12, 2, [220, 235, 240]); rect(c, 10, 20, 12, 2, [150, 170, 185]); line(c, 13, 10, 17, 16, GRAY_D); line(c, 17, 16, 14, 20, GRAY_D); px(c, 19, 11, [240, 248, 250]); px(c, 12, 15, [210, 228, 236]); },
  // コンテンツ小バッチ（2026-11-16 06時台）：置き去りの日用品シリーズの続き。
  cracked_vase: (c) => { rect(c, 11, 8, 10, 18, [120, 140, 170]); rect(c, 11, 8, 10, 2, [150, 170, 200]); rect(c, 13, 4, 6, 4, [95, 115, 145]); line(c, 14, 10, 18, 16, GRAY_D); line(c, 18, 16, 15, 20, GRAY_D); px(c, 19, 12, [190, 210, 230]); rect(c, 11, 26, 10, 2, [100, 120, 150]); },
  faded_vase: (c) => { rect(c, 11, 8, 10, 18, [170, 180, 190]); rect(c, 11, 8, 10, 2, [195, 205, 215]); rect(c, 13, 4, 6, 4, [145, 155, 165]); px(c, 15, 14, [140, 150, 160]); px(c, 17, 18, [140, 150, 160]); rect(c, 11, 26, 10, 2, [150, 160, 170]); },
  bitten_onigiri: (c) => { rect(c, 9, 10, 14, 12, WHITE); rect(c, 9, 10, 14, 2, [235, 238, 240]); rect(c, 13, 18, 6, 6, [40, 48, 40]); px(c, 11, 8, [200, 205, 208]); px(c, 19, 9, [200, 205, 208]); px(c, 21, 12, [200, 205, 208]); px(c, 16, 13, [180, 185, 188]); },
  cold_onigiri: (c) => { rect(c, 9, 10, 14, 12, [215, 220, 225]); rect(c, 9, 10, 14, 2, [228, 232, 235]); rect(c, 13, 18, 6, 6, [60, 68, 60]); px(c, 12, 12, [180, 186, 190]); px(c, 18, 15, [180, 186, 190]); },
  cracked_cup: (c) => { rect(c, 10, 10, 12, 14, [200, 220, 225]); rect(c, 10, 10, 12, 2, [225, 240, 245]); rect(c, 22, 13, 4, 6, [200, 220, 225]); line(c, 13, 12, 17, 18, GRAY_D); line(c, 17, 18, 14, 22, GRAY_D); px(c, 19, 13, [240, 248, 250]); rect(c, 10, 24, 12, 2, [170, 190, 195]); },
  chipped_cup: (c) => { rect(c, 10, 10, 12, 14, [190, 205, 210]); rect(c, 13, 10, 9, 2, [215, 228, 232]); rect(c, 22, 13, 4, 6, [190, 205, 210]); px(c, 14, 14, [160, 175, 180]); px(c, 18, 18, [160, 175, 180]); rect(c, 10, 24, 12, 2, [165, 180, 185]); },
  // コンテンツ小バッチ（2026-11-10 09時台）：置き去りの日用品シリーズの続き。
  broken_mug: (c) => { rect(c, 9, 12, 12, 12, WHITE); rect(c, 9, 12, 12, 2, [120, 80, 50]); rect(c, 21, 14, 4, 7, WHITE); line(c, 12, 13, 18, 20, GRAY_D); line(c, 18, 20, 14, 23, GRAY_D); px(c, 19, 12, GRAY_D); px(c, 20, 13, [200, 206, 216]); rect(c, 9, 24, 12, 2, [200, 206, 216]); },
  dented_mug: (c) => { rect(c, 9, 10, 12, 14, [200, 206, 216]); rect(c, 9, 10, 12, 2, [120, 80, 50]); rect(c, 21, 13, 4, 8, [200, 206, 216]); px(c, 14, 15, GRAY_D); px(c, 15, 16, GRAY_D); px(c, 16, 15, [180, 186, 196]); line(c, 13, 12, 15, 18, GRAY_D); rect(c, 9, 24, 12, 2, [180, 186, 196]); },
  broken_hiking_boots: (c) => { rect(c, 10, 8, 8, 12, [150, 90, 60]); rect(c, 10, 20, 16, 6, [120, 70, 45]); rect(c, 10, 26, 16, 2, [90, 55, 35]); px(c, 13, 11, WHITE); px(c, 15, 13, WHITE); px(c, 13, 15, WHITE); line(c, 12, 18, 20, 18, [90, 55, 35]); px(c, 22, 22, [200, 206, 216]); px(c, 24, 21, [200, 206, 216]); },
  frayed_hiking_boot_lace: (c) => { line(c, 8, 8, 22, 22, [222, 226, 232]); line(c, 8, 10, 22, 24, WHITE); px(c, 8, 8, GRAY_D); px(c, 22, 24, GRAY_D); px(c, 12, 14, [150, 90, 60]); px(c, 18, 18, [150, 90, 60]); px(c, 22, 22, GRAY_D); px(c, 24, 24, GRAY_D); px(c, 10, 10, WHITE); },
  broken_pocket_watch: (c) => { for (let y = 6; y <= 25; y++) for (let x = 6; x <= 25; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 9.5 && d > 8) px(c, x, y, GOLD); else if (d <= 8) px(c, x, y, PAPER); } line(c, 16, 15, 21, 10, RED2); line(c, 15, 16, 10, 21, BLUE); px(c, 15, 15, K); px(c, 16, 15, K); line(c, 11, 9, 20, 17, [120, 120, 120]); px(c, 16, 4, GOLD); px(c, 15, 5, GOLD); px(c, 17, 5, GOLD); },
  stopped_pocket_watch: (c) => { for (let y = 6; y <= 25; y++) for (let x = 6; x <= 25; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 9.5 && d > 8) px(c, x, y, GOLD); else if (d <= 8) px(c, x, y, [200, 196, 180]); } line(c, 16, 15, 16, 22, K); line(c, 15, 16, 10, 16, K); px(c, 15, 15, RED2); px(c, 16, 15, RED2); px(c, 16, 4, GOLD); px(c, 15, 5, GOLD); px(c, 17, 5, GOLD); },
  // コンテンツ小バッチ（2026-11-10 09時台の統合分。08時台バッチから移植）：置き去りの日用品シリーズの続き。
  frayed_plushie: (c) => { rect(c, 11, 7, 10, 10, [190, 160, 120]); rect(c, 10, 9, 3, 3, [190, 160, 120]); rect(c, 19, 9, 3, 3, [190, 160, 120]); px(c, 14, 11, K); px(c, 18, 11, K); px(c, 16, 14, K); rect(c, 12, 17, 8, 8, [190, 160, 120]); line(c, 14, 18, 18, 22, [150, 120, 85]); line(c, 18, 18, 14, 22, [150, 120, 85]); px(c, 13, 25, [150, 120, 85]); },
  plushie_button: (c) => { rect(c, 11, 11, 10, 10, [120, 100, 80]); rect(c, 13, 13, 6, 6, [140, 120, 95]); px(c, 14, 15, K); px(c, 17, 15, K); px(c, 14, 18, K); px(c, 17, 18, K); },
  broken_radio: (c) => { rect(c, 8, 12, 16, 11, [150, 100, 60]); rect(c, 8, 12, 16, 2, [170, 120, 75]); rect(c, 11, 15, 6, 5, [220, 220, 200]); line(c, 12, 16, 16, 19, [120, 120, 120]); px(c, 19, 16, RED2); px(c, 20, 19, GOLD); rect(c, 10, 8, 2, 4, METAL); line(c, 11, 8, 14, 5, METAL); },
  broken_radio_dial: (c) => { rect(c, 10, 10, 12, 12, [200, 200, 190]); rect(c, 12, 12, 8, 8, [230, 230, 220]); line(c, 12, 13, 20, 13, [120, 120, 120]); line(c, 12, 16, 20, 16, [120, 120, 120]); line(c, 12, 19, 20, 19, [120, 120, 120]); px(c, 16, 16, RED2); },
  pocket_watch_hand: (c) => { line(c, 12, 24, 20, 8, [180, 150, 60]); line(c, 13, 24, 21, 9, [200, 170, 80]); px(c, 16, 16, K); rect(c, 11, 23, 4, 3, GOLD); },
  worn_rag: (c) => { rect(c, 8, 10, 16, 13, [178, 190, 200]); rect(c, 8, 10, 16, 2, [150, 164, 176]); line(c, 11, 14, 15, 19, [150, 164, 176]); line(c, 16, 13, 20, 20, [150, 164, 176]); px(c, 12, 21, [150, 164, 176]); },
  lost_glove: (c) => { rect(c, 12, 8, 8, 16, TEAL); rect(c, 12, 8, 8, 2, [62, 158, 138]); rect(c, 20, 12, 4, 8, TEAL); px(c, 14, 24, [62, 158, 138]); px(c, 16, 24, [62, 158, 138]); },
  backlit_photo: (c) => { rect(c, 7, 7, 18, 18, PAPER); rect(c, 9, 9, 14, 14, [255, 240, 190]); rect(c, 9, 16, 14, 7, [90, 90, 100]); rect(c, 14, 13, 4, 10, [60, 60, 70]); px(c, 20, 11, WHITE); },
  blurry_cat_photo: (c) => { rect(c, 7, 7, 18, 18, PAPER); rect(c, 9, 9, 14, 14, [200, 220, 230]); rect(c, 12, 14, 8, 6, [220, 150, 80]); rect(c, 13, 12, 2, 3, [220, 150, 80]); rect(c, 18, 12, 2, 3, [220, 150, 80]); line(c, 11, 17, 21, 17, [220, 150, 80]); },
  undeveloped_film: (c) => { rect(c, 8, 6, 16, 20, [50, 50, 60]); for (const y of [8, 13, 18, 23]) { px(c, 10, y, GRAY); px(c, 21, y, GRAY); } rect(c, 12, 10, 8, 8, [90, 90, 110]); px(c, 14, 12, [140, 140, 160]); },
  patrol_log: (c) => { rect(c, 8, 5, 16, 22, PAPER); rect(c, 8, 5, 16, 2, [222, 214, 190]); line(c, 11, 11, 13, 13, GREEN_D); line(c, 13, 13, 17, 9, GREEN_D); line(c, 11, 16, 13, 18, GREEN_D); line(c, 13, 18, 17, 14, GREEN_D); rect(c, 11, 21, 10, 1, GRAY_D); },
  spare_battery: (c) => { rect(c, 12, 8, 8, 18, [200, 80, 60]); rect(c, 14, 5, 4, 3, METAL); rect(c, 12, 8, 8, 3, [220, 110, 90]); px(c, 14, 14, WHITE); px(c, 16, 14, WHITE); px(c, 15, 17, WHITE); },
  night_shift_cookie: (c) => { rect(c, 9, 9, 14, 14, [196, 150, 90]); rect(c, 11, 11, 10, 10, [214, 170, 110]); px(c, 13, 13, BROWN); px(c, 18, 15, BROWN); px(c, 15, 19, BROWN); px(c, 19, 19, BROWN); },
  faded_paperback: (c) => { rect(c, 9, 6, 14, 20, [200, 190, 170]); rect(c, 9, 6, 3, 20, [180, 168, 148]); rect(c, 12, 10, 8, 1, GRAY_D); rect(c, 12, 14, 8, 1, GRAY_D); rect(c, 12, 18, 5, 1, GRAY_D); },
  torn_bookmark: (c) => { line(c, 14, 5, 14, 22, RED2); line(c, 17, 5, 17, 18, RED2); px(c, 14, 23, RED2); px(c, 15, 24, RED2); px(c, 16, 23, RED2); px(c, 17, 19, RED2); px(c, 18, 20, RED2); },
  annotated_textbook: (c) => { rect(c, 8, 6, 16, 20, BLUE); rect(c, 8, 6, 3, 20, WATER_D); rect(c, 11, 10, 10, 1, WHITE); rect(c, 11, 14, 10, 1, WHITE); line(c, 12, 18, 20, 21, RED2); line(c, 20, 18, 14, 22, RED2); },
  tangled_earphones: (c) => { rect(c, 8, 8, 5, 7, WHITE); rect(c, 19, 7, 5, 7, WHITE); px(c, 10, 11, K); px(c, 21, 10, K); line(c, 10, 15, 14, 20, GRAY_D); line(c, 21, 14, 17, 21, GRAY_D); line(c, 14, 20, 20, 24, GRAY_D); line(c, 20, 24, 12, 26, GRAY_D); px(c, 16, 22, METAL_D); },
  tangled_fishing_line: (c) => { line(c, 6, 8, 20, 20, GRAY_D); line(c, 20, 8, 8, 22, GRAY_D); line(c, 8, 22, 24, 12, GRAY_D); px(c, 12, 14, METAL_D); px(c, 18, 16, METAL); px(c, 15, 19, METAL_D); },
  soggy_bait_bag: (c) => { rect(c, 9, 9, 14, 14, [196, 158, 104]); rect(c, 9, 9, 14, 2, WOOD_D); rect(c, 11, 13, 10, 6, [168, 124, 74]); px(c, 13, 15, WATER); px(c, 18, 17, WATER); px(c, 15, 20, WATER); rect(c, 12, 23, 8, 2, [168, 124, 74]); },
  flat_pillow: (c) => { rect(c, 6, 12, 20, 10, WHITE); rect(c, 6, 12, 20, 2, [222, 226, 232]); rect(c, 6, 20, 20, 2, [200, 206, 216]); px(c, 10, 16, GRAY_D); px(c, 16, 15, GRAY_D); px(c, 21, 17, GRAY_D); },
  broken_pruning_shears: (c) => { line(c, 8, 24, 18, 8, METAL_D); line(c, 22, 24, 14, 8, METAL); px(c, 19, 6, METAL); px(c, 13, 6, METAL_D); rect(c, 6, 22, 4, 4, RED2); rect(c, 20, 22, 4, 4, RED2); px(c, 16, 12, GRAY_D); },
  cracked_ice_pack: (c) => { rect(c, 8, 10, 16, 12, [210, 232, 244]); rect(c, 8, 10, 16, 2, WATER); line(c, 12, 12, 16, 20, WHITE); line(c, 16, 20, 13, 14, WHITE); px(c, 19, 14, WATER_D); px(c, 11, 18, WATER_D); },
  rusty_spout: (c) => { rect(c, 9, 12, 12, 12, RUST); rect(c, 9, 12, 12, 2, RUST_L); line(c, 21, 16, 26, 12, RUST_D); px(c, 26, 12, RUST); px(c, 12, 15, RUST_D); px(c, 17, 19, RUST_L); rect(c, 9, 24, 12, 2, RUST_D); },
  dusty_gloves: (c) => { rect(c, 8, 8, 8, 12, [196, 158, 104]); rect(c, 16, 8, 8, 12, [178, 132, 84]); rect(c, 8, 20, 8, 4, [168, 124, 74]); rect(c, 16, 20, 8, 4, [168, 124, 74]); px(c, 10, 11, GRAY); px(c, 19, 12, GRAY); px(c, 13, 16, GRAY_D); },
  loose_shirt_button: (c) => { rect(c, 10, 10, 12, 12, WHITE); rect(c, 10, 10, 12, 2, [222, 226, 232]); px(c, 14, 14, GRAY_D); px(c, 18, 14, GRAY_D); px(c, 14, 18, GRAY_D); px(c, 18, 18, GRAY_D); px(c, 12, 12, GRAY); px(c, 20, 20, GRAY); },
  bent_paperclip: (c) => { line(c, 10, 8, 10, 24, METAL_D); line(c, 10, 24, 20, 24, METAL_D); line(c, 20, 24, 20, 12, METAL_D); line(c, 20, 12, 14, 12, METAL_D); line(c, 14, 12, 14, 20, METAL_D); px(c, 22, 10, METAL); },
  dented_lunchbox: (c) => { rect(c, 7, 10, 18, 12, [226, 96, 84]); rect(c, 7, 10, 18, 2, RED2); rect(c, 7, 20, 18, 2, RED2); px(c, 11, 13, WHITE); px(c, 18, 16, [200, 60, 50]); px(c, 14, 19, [200, 60, 50]); rect(c, 12, 8, 8, 2, METAL_D); },
  flickering_desk_lamp: (c) => { rect(c, 8, 24, 16, 2, METAL_D); line(c, 16, 24, 16, 12, METAL_D); rect(c, 11, 6, 10, 6, GOLD); px(c, 13, 8, WHITE); px(c, 19, 8, [255, 236, 170]); px(c, 16, 4, GOLD); px(c, 22, 10, GOLD); },
  mossy_pinecone: (c) => { rect(c, 11, 6, 10, 4, BROWN); rect(c, 10, 10, 12, 4, [122, 84, 47]); rect(c, 9, 14, 14, 4, BROWN); rect(c, 10, 18, 12, 4, [122, 84, 47]); rect(c, 12, 22, 8, 4, BROWN); px(c, 12, 11, GREEN); px(c, 19, 15, GREEN_D); px(c, 14, 19, GREEN); },
  upgrade_better_rod: (c) => { line(c, 8, 26, 24, 6, WOOD_D); line(c, 24, 6, 24, 16, [230, 236, 240]); px(c, 24, 17, RED2); px(c, 24, 18, WHITE); px(c, 12, 20, GOLD); px(c, 17, 14, GOLD); },
  upgrade_wrist_care: (c) => { rect(c, 9, 10, 14, 12, WHITE); rect(c, 9, 10, 14, 2, [222, 226, 232]); rect(c, 9, 15, 14, 2, [240, 200, 200]); rect(c, 9, 19, 14, 2, [222, 226, 232]); px(c, 15, 12, RED2); px(c, 16, 12, RED2); px(c, 15, 13, RED2); px(c, 16, 13, RED2); },
  upgrade_small_shelf: (c) => { rect(c, 6, 8, 20, 2, WOOD); rect(c, 6, 18, 20, 2, WOOD); rect(c, 6, 26, 20, 2, WOOD); rect(c, 6, 8, 2, 20, WOOD_D); rect(c, 24, 8, 2, 20, WOOD_D); rect(c, 10, 12, 4, 6, BLUE); rect(c, 16, 13, 3, 5, RED2); rect(c, 12, 21, 5, 5, TEAL); },
};
for (const [id, draw] of Object.entries(ITEM_ICON_BUILDERS)) saveSingle(iconCanvas(draw), `item-${id}.png`);
// 未知アイテム用フォールバック（小包）
saveSingle(iconCanvas((c) => { rect(c, 8, 11, 16, 13, [168, 124, 74]); rect(c, 8, 11, 16, 2, WOOD_D); rect(c, 15, 11, 2, 13, WOOD_D); rect(c, 8, 17, 16, 2, WOOD_D); }), 'item-fallback.png');

// ---------- equipment icons (32x32, by baseId) ----------
const EQUIP_ICON_BUILDERS = {
  better_stick: ITEM_ICON_BUILDERS.hinoki_stick,
  clockout_dagger: (c) => { line(c, 12, 20, 22, 8, METAL); line(c, 13, 21, 23, 9, WHITE); rect(c, 9, 20, 5, 3, GOLD); rect(c, 6, 22, 4, 5, WOOD_D); },
  paid_leave_sword: (c) => { line(c, 13, 19, 23, 5, [255, 236, 170]); line(c, 14, 20, 24, 6, GOLD); rect(c, 9, 19, 6, 3, GOLD); rect(c, 6, 21, 4, 6, [84, 156, 214]); px(c, 25, 4, WHITE); px(c, 21, 3, GOLD); px(c, 26, 9, WHITE); },
  cheap_gloves: (c) => { rect(c, 8, 12, 6, 10, [196, 158, 104]); rect(c, 8, 12, 6, 3, BROWN); rect(c, 18, 12, 6, 10, [196, 158, 104]); rect(c, 18, 12, 6, 3, BROWN); px(c, 9, 8, [196, 158, 104]); px(c, 12, 7, [196, 158, 104]); px(c, 19, 8, [196, 158, 104]); px(c, 22, 7, [196, 158, 104]); rect(c, 8, 22, 6, 2, BROWN); rect(c, 18, 22, 6, 2, BROWN); },
  back_friendly_belt: (c) => { rect(c, 5, 13, 22, 7, BROWN); rect(c, 5, 13, 22, 2, WOOD_D); rect(c, 13, 12, 6, 9, GOLD); rect(c, 15, 15, 2, 3, [184, 128, 30]); },
  holiday_shield: (c) => { rect(c, 9, 5, 14, 12, BLUE); rect(c, 11, 17, 10, 5, BLUE); px(c, 15, 22, BLUE); px(c, 16, 22, BLUE); px(c, 15, 23, WATER_D); rect(c, 9, 5, 14, 2, WATER_D); px(c, 16, 9, WHITE); rect(c, 15, 12, 2, 5, WHITE); rect(c, 13, 13, 6, 2, WHITE); },
  unearned_cloak: (c) => { for (let y = 8; y <= 27; y++) { const w = 5 + Math.round((y - 8) * 0.36); rect(c, 16 - w, y, w * 2, 1, y > 23 ? [50, 55, 62] : [66, 71, 80]); } rect(c, 13, 5, 6, 4, GOLD); px(c, 15, 6, RED2); },
  merchant_abacus: (c) => { rect(c, 6, 9, 20, 14, WOOD_D); rect(c, 8, 11, 16, 10, [240, 226, 190]); rect(c, 8, 15, 16, 1, WOOD_D); for (const x of [10, 14, 18, 22]) { px(c, x, 12, RED2); px(c, x, 13, RED2); px(c, x, 18, BROWN); px(c, x, 19, BROWN); } px(c, 12, 18, RED2); px(c, 12, 19, RED2); px(c, 20, 12, BROWN); px(c, 20, 13, BROWN); },
  quiet_lure: (c) => { rect(c, 12, 10, 9, 6, RED2); rect(c, 12, 10, 9, 2, [226, 96, 84]); px(c, 18, 12, WHITE); px(c, 18, 13, K); line(c, 16, 10, 16, 4, GRAY_D); px(c, 14, 19, METAL_D); px(c, 15, 21, METAL_D); px(c, 14, 23, METAL_D); px(c, 18, 19, METAL_D); px(c, 17, 21, METAL_D); },
  notification_ward: (c) => { rect(c, 11, 6, 10, 20, [240, 236, 220]); rect(c, 11, 6, 10, 3, RED2); rect(c, 14, 13, 4, 5, GRAY_D); px(c, 13, 21, K); px(c, 18, 21, K); line(c, 12, 24, 20, 12, RED2); },
  freedom_compass: (c) => { for (let y = 6; y <= 25; y++) for (let x = 6; x <= 25; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 9.5 && d > 8) px(c, x, y, GOLD); else if (d <= 8) px(c, x, y, PAPER); } line(c, 16, 15, 21, 10, RED2); line(c, 15, 16, 10, 21, BLUE); px(c, 15, 15, K); px(c, 16, 15, K); },
  no_work_ring: (c) => { for (let y = 10; y <= 25; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 17.5); if (d <= 7.5 && d > 5) px(c, x, y, GOLD); } rect(c, 13, 3, 5, 5, CYAN); px(c, 14, 4, WHITE); },
  lunch_break_hammer: (c) => { rect(c, 7, 7, 18, 7, METAL); rect(c, 7, 7, 18, 2, METAL_D); rect(c, 14, 14, 4, 14, WOOD_D); px(c, 10, 9, WHITE); px(c, 20, 9, WHITE); },
  weekend_bow: (c) => { line(c, 8, 6, 8, 26, WOOD); line(c, 8, 6, 20, 16, WOOD_D); line(c, 8, 26, 20, 16, WOOD_D); line(c, 8, 6, 8, 26, GRAY); px(c, 21, 16, METAL); px(c, 22, 16, WHITE); },
  warm_sweater: (c) => { rect(c, 9, 8, 14, 14, [196, 120, 110]); rect(c, 6, 9, 4, 10, [196, 120, 110]); rect(c, 22, 9, 4, 10, [196, 120, 110]); rect(c, 9, 22, 14, 4, [176, 104, 96]); px(c, 12, 12, WHITE); px(c, 18, 15, WHITE); px(c, 14, 18, WHITE); },
  raincoat_of_days_off: (c) => { for (let y = 6; y <= 26; y++) { const w = 4 + Math.round((y - 6) * 0.3); rect(c, 16 - w, y, w * 2, 1, TEAL); } rect(c, 12, 4, 8, 3, [250, 220, 90]); px(c, 15, 8, WHITE); px(c, 17, 11, WHITE); },
  morning_coffee_charm: (c) => { rect(c, 9, 12, 12, 13, WHITE); rect(c, 9, 12, 12, 2, [120, 80, 50]); rect(c, 21, 15, 4, 7, WHITE); rect(c, 9, 25, 12, 2, [120, 80, 50]); px(c, 12, 8, GRAY); px(c, 14, 6, GRAY); px(c, 16, 8, GRAY); },
  receipt_charm: (c) => { rect(c, 10, 5, 12, 22, PAPER); rect(c, 10, 5, 12, 2, GRAY); for (const y of [10, 14, 18, 22]) rect(c, 12, y, 8, 1, GRAY); px(c, 18, 10, RED2); px(c, 19, 10, RED2); },
  overtime_frying_pan: (c) => { for (let y = 8; y <= 23; y++) for (let x = 8; x <= 23; x++) { const d = Math.hypot(x - 15.5, y - 15.5); if (d <= 7.5) px(c, x, y, METAL_D); else if (d <= 8.5) px(c, x, y, METAL); } rect(c, 22, 14, 8, 3, WOOD_D); px(c, 12, 12, WHITE); px(c, 19, 19, METAL); },
  punctual_boomerang: (c) => { line(c, 8, 8, 20, 20, WOOD); line(c, 20, 20, 26, 10, WOOD); line(c, 8, 8, 12, 12, GOLD); line(c, 22, 14, 26, 10, GOLD); px(c, 20, 20, RED2); px(c, 21, 21, RED2); },
  blanket_armor: (c) => { rect(c, 8, 8, 16, 16, [196, 120, 110]); rect(c, 8, 8, 16, 3, [220, 150, 140]); for (const y of [14, 18]) rect(c, 8, y, 16, 1, WHITE); px(c, 12, 12, WHITE); px(c, 19, 20, WHITE); },
  rain_shelter_scarf: (c) => { rect(c, 6, 12, 20, 5, TEAL); rect(c, 8, 17, 16, 4, [90, 170, 180]); px(c, 10, 13, WHITE); px(c, 18, 15, WHITE); px(c, 7, 21, TEAL); px(c, 22, 21, TEAL); px(c, 12, 22, TEAL); },
  front_door_key_charm: (c) => { for (let y = 6; y <= 13; y++) for (let x = 12; x <= 19; x++) { const d = Math.hypot(x - 15.5, y - 9.5); if (d <= 3.5 && d > 1.5) px(c, x, y, GOLD); } rect(c, 15, 13, 2, 13, GOLD); rect(c, 17, 20, 4, 2, GOLD); rect(c, 17, 24, 4, 2, GOLD); },
  paid_leave_calendar_charm: (c) => { rect(c, 7, 7, 18, 18, PAPER); rect(c, 7, 7, 18, 4, RED2); for (const y of [14, 19]) for (const x of [10, 15, 20]) px(c, x, y, GRAY); px(c, 10, 14, GOLD); px(c, 15, 19, GOLD); px(c, 20, 14, GOLD); px(c, 11, 5, GOLD); px(c, 20, 5, GOLD); },
  nap_pillow_mace: (c) => { rect(c, 7, 10, 18, 12, WHITE); rect(c, 7, 10, 18, 3, [220, 220, 210]); rect(c, 12, 22, 3, 8, WOOD_D); rect(c, 12, 22, 8, 3, WOOD_D); px(c, 11, 14, TEAL); px(c, 19, 17, TEAL); },
  last_train_spear: (c) => { line(c, 8, 24, 20, 8, WOOD); line(c, 9, 25, 21, 9, WOOD_D); rect(c, 20, 4, 8, 8, METAL); px(c, 24, 3, WHITE); px(c, 22, 6, RED2); px(c, 25, 9, WHITE); },
  kotatsu_armor: (c) => { rect(c, 6, 10, 20, 5, WOOD_D); rect(c, 8, 15, 16, 9, [196, 120, 110]); rect(c, 8, 15, 16, 2, [220, 150, 140]); rect(c, 10, 24, 3, 4, WOOD_D); rect(c, 19, 24, 3, 4, WOOD_D); px(c, 13, 19, WHITE); },
  day_off_hoodie: (c) => { rect(c, 9, 9, 14, 15, [150, 170, 190]); rect(c, 9, 9, 14, 4, [170, 190, 205]); rect(c, 12, 5, 8, 5, [130, 150, 170]); rect(c, 9, 24, 14, 3, [130, 150, 170]); px(c, 14, 15, WHITE); px(c, 18, 18, WHITE); },
  cat_nap_charm: (c) => { rect(c, 6, 14, 20, 10, [200, 170, 130]); rect(c, 6, 14, 6, 6, [200, 170, 130]); rect(c, 20, 14, 6, 6, [200, 170, 130]); px(c, 12, 17, K); px(c, 20, 17, K); px(c, 9, 12, [240, 200, 170]); px(c, 23, 12, [240, 200, 170]); },
  evening_bath_charm: (c) => { rect(c, 9, 14, 14, 12, [110, 186, 224]); rect(c, 9, 14, 14, 2, WATER_D); px(c, 12, 10, GRAY); px(c, 15, 8, GRAY); px(c, 18, 10, GRAY); px(c, 13, 20, WHITE); px(c, 18, 22, WHITE); },
  folding_umbrella_sword: (c) => { line(c, 8, 26, 20, 10, METAL); line(c, 9, 27, 21, 11, WHITE); rect(c, 20, 4, 8, 7, RED2); px(c, 22, 3, RED2); rect(c, 6, 26, 4, 3, WOOD_D); px(c, 24, 6, WHITE); },
  midnight_fridge_axe: (c) => { rect(c, 9, 5, 14, 12, WHITE); rect(c, 9, 5, 14, 2, [222, 226, 232]); rect(c, 9, 17, 14, 11, [210, 232, 244]); rect(c, 9, 17, 14, 2, [222, 226, 232]); px(c, 20, 8, TEAL); px(c, 20, 20, GOLD); rect(c, 12, 26, 3, 4, WOOD_D); },
  bath_towel_armor: (c) => { rect(c, 8, 9, 16, 16, WHITE); rect(c, 8, 9, 16, 3, [222, 226, 232]); rect(c, 8, 22, 16, 3, [200, 206, 216]); px(c, 12, 14, TEAL); px(c, 18, 17, TEAL); px(c, 14, 20, [200, 206, 216]); },
  zabuton_armor: (c) => { rect(c, 7, 16, 18, 7, [196, 120, 110]); rect(c, 7, 16, 18, 2, [220, 150, 140]); rect(c, 9, 12, 14, 4, [220, 150, 140]); px(c, 12, 18, WHITE); px(c, 18, 18, WHITE); rect(c, 7, 23, 18, 2, [176, 104, 96]); },
  toothbrush_charm: (c) => { line(c, 10, 26, 10, 10, [110, 186, 224]); line(c, 11, 26, 11, 10, WATER_D); rect(c, 10, 6, 2, 4, WHITE); px(c, 13, 7, WHITE); px(c, 16, 6, WHITE); px(c, 19, 8, WHITE); px(c, 22, 7, WHITE); px(c, 13, 12, WHITE); px(c, 19, 12, WHITE); },
  balcony_stargazing_charm: (c) => { rect(c, 6, 20, 20, 3, WOOD_D); rect(c, 6, 23, 20, 2, WOOD); px(c, 10, 6, GOLD); px(c, 18, 4, WHITE); px(c, 22, 9, GOLD); px(c, 13, 11, WHITE); px(c, 20, 14, WHITE); px(c, 9, 14, GOLD); },
  alarm_clock_sword: (c) => { line(c, 10, 26, 20, 10, METAL); line(c, 11, 27, 21, 11, WHITE); rect(c, 18, 4, 10, 10, GOLD); px(c, 20, 6, K); px(c, 26, 6, K); line(c, 23, 9, 23, 12, K); line(c, 23, 9, 26, 9, K); rect(c, 8, 26, 4, 3, WOOD_D); },
  stationery_scissors_sword: (c) => { line(c, 8, 24, 20, 8, METAL); line(c, 20, 8, 26, 4, METAL); line(c, 8, 24, 14, 14, METAL_D); rect(c, 6, 22, 5, 5, RED2); rect(c, 10, 26, 5, 5, RED2); px(c, 22, 6, WHITE); },
  futon_armor: (c) => { rect(c, 8, 9, 16, 16, [240, 226, 190]); rect(c, 8, 9, 16, 3, WHITE); for (const y of [15, 19]) rect(c, 8, y, 16, 1, [200, 180, 150]); px(c, 12, 13, TEAL); px(c, 18, 21, TEAL); },
  loungewear_armor: (c) => { rect(c, 9, 8, 14, 14, [170, 190, 205]); rect(c, 6, 9, 4, 10, [170, 190, 205]); rect(c, 22, 9, 4, 10, [170, 190, 205]); rect(c, 9, 22, 14, 3, [130, 150, 170]); px(c, 13, 13, WHITE); px(c, 18, 16, WHITE); },
  plant_watering_charm: (c) => { rect(c, 9, 14, 14, 10, TEAL); rect(c, 9, 14, 14, 2, WATER_D); line(c, 23, 16, 27, 12, TEAL); px(c, 15, 8, [90, 180, 90]); px(c, 17, 6, [90, 180, 90]); px(c, 19, 9, [90, 180, 90]); px(c, 13, 10, [90, 180, 90]); },
  sunset_walk_charm: (c) => { rect(c, 6, 16, 20, 4, [250, 180, 90]); rect(c, 6, 20, 20, 2, [240, 140, 70]); px(c, 20, 6, GOLD); px(c, 10, 8, WHITE); px(c, 14, 5, WHITE); px(c, 22, 10, GOLD); line(c, 8, 24, 24, 24, WOOD_D); },
  laundry_pole_sword: (c) => { line(c, 6, 26, 22, 8, METAL); line(c, 7, 27, 23, 9, WHITE); rect(c, 19, 4, 6, 6, WHITE); rect(c, 19, 4, 6, 2, [200, 206, 216]); rect(c, 12, 12, 5, 5, [170, 190, 205]); px(c, 24, 6, METAL_D); },
  sticky_note_dagger: (c) => { line(c, 10, 26, 22, 10, METAL); line(c, 11, 27, 23, 11, WHITE); rect(c, 20, 4, 8, 8, [250, 220, 90]); rect(c, 20, 4, 8, 2, [240, 200, 70]); px(c, 22, 7, RED2); px(c, 25, 9, RED2); rect(c, 8, 24, 4, 4, GOLD); },
  rain_boots_armor: (c) => { rect(c, 8, 6, 6, 14, [90, 170, 180]); rect(c, 18, 6, 6, 14, [90, 170, 180]); rect(c, 8, 20, 8, 5, TEAL); rect(c, 18, 20, 8, 5, TEAL); px(c, 10, 10, WHITE); px(c, 20, 13, WHITE); px(c, 12, 22, WHITE); px(c, 22, 22, WHITE); },
  apron_armor: (c) => { rect(c, 9, 8, 14, 17, [220, 150, 140]); rect(c, 9, 8, 14, 3, [196, 120, 110]); line(c, 11, 8, 11, 4, BROWN); line(c, 21, 8, 21, 4, BROWN); rect(c, 11, 16, 10, 5, PAPER); px(c, 13, 18, RED2); px(c, 18, 18, RED2); px(c, 15, 20, TEAL); },
  morning_window_charm: (c) => { rect(c, 7, 7, 18, 18, WOOD_D); rect(c, 9, 9, 14, 14, [170, 210, 240]); line(c, 16, 9, 16, 23, WOOD_D); line(c, 9, 16, 23, 16, WOOD_D); px(c, 12, 12, GOLD); px(c, 13, 11, GOLD); px(c, 20, 10, WHITE); px(c, 11, 20, WHITE); },
  first_snow_charm: (c) => { rect(c, 8, 8, 16, 16, BLUE); rect(c, 8, 8, 16, 2, WATER_D); px(c, 12, 12, WHITE); px(c, 20, 14, WHITE); px(c, 16, 18, WHITE); px(c, 14, 16, WHITE); px(c, 18, 11, WHITE); px(c, 11, 20, GOLD); px(c, 21, 20, GOLD); px(c, 16, 10, WHITE); },
  broom_spear: (c) => { line(c, 9, 26, 21, 8, WOOD); line(c, 10, 27, 22, 9, WOOD_D); rect(c, 20, 4, 6, 6, METAL); px(c, 24, 3, WHITE); rect(c, 6, 24, 6, 4, BROWN); px(c, 7, 28, BROWN); px(c, 10, 28, BROWN); px(c, 8, 23, GOLD); },
  extension_cord_whip: (c) => { line(c, 6, 26, 20, 10, METAL_D); line(c, 20, 10, 26, 6, WHITE); rect(c, 23, 4, 6, 6, WHITE); rect(c, 23, 4, 6, 2, GRAY_D); px(c, 25, 6, GOLD); px(c, 26, 7, GOLD); px(c, 8, 24, METAL); px(c, 12, 20, METAL); px(c, 16, 16, METAL); },
  rubber_gloves_armor: (c) => { rect(c, 8, 10, 6, 12, TEAL); rect(c, 18, 10, 6, 12, TEAL); px(c, 9, 8, TEAL); px(c, 11, 8, TEAL); px(c, 19, 8, TEAL); px(c, 21, 8, TEAL); rect(c, 8, 22, 6, 2, [62, 158, 138]); rect(c, 18, 22, 6, 2, [62, 158, 138]); px(c, 10, 14, WHITE); px(c, 20, 14, WHITE); },
  hot_water_bottle_armor: (c) => { rect(c, 10, 8, 12, 16, RED2); rect(c, 10, 8, 12, 3, [226, 96, 84]); rect(c, 13, 5, 6, 3, BROWN); px(c, 13, 12, WHITE); px(c, 18, 18, WHITE); px(c, 14, 20, [226, 96, 84]); rect(c, 10, 24, 12, 2, [160, 40, 34]); },
  evening_newspaper_charm: (c) => { rect(c, 8, 6, 16, 20, PAPER); rect(c, 8, 6, 16, 2, [222, 214, 190]); rect(c, 11, 10, 10, 2, RED2); rect(c, 11, 14, 10, 1, GRAY_D); rect(c, 11, 17, 10, 1, GRAY_D); rect(c, 11, 20, 7, 1, GRAY_D); px(c, 20, 23, GRAY_D); },
  streetlight_charm: (c) => { rect(c, 14, 12, 4, 16, METAL_D); rect(c, 11, 6, 10, 6, GOLD); rect(c, 13, 12, 6, 2, GOLD); px(c, 16, 9, WHITE); px(c, 10, 12, GOLD); px(c, 22, 12, GOLD); px(c, 8, 16, GOLD); px(c, 24, 16, GOLD); rect(c, 12, 28, 8, 2, METAL_D); },
  mop_lance: (c) => { line(c, 16, 4, 16, 18, WOOD); line(c, 15, 4, 15, 18, WOOD_D); for (const x of [11, 14, 17, 20]) { line(c, x, 19, x - 1, 27, [200, 206, 216]); } rect(c, 11, 18, 11, 2, METAL_D); px(c, 16, 3, METAL); },
  rice_cooker_hammer: (c) => { rect(c, 8, 14, 16, 11, WHITE); rect(c, 8, 14, 16, 3, [200, 206, 216]); rect(c, 12, 10, 8, 4, METAL_D); px(c, 15, 19, RED2); px(c, 18, 19, GRAY_D); rect(c, 6, 17, 2, 5, [200, 206, 216]); rect(c, 24, 17, 2, 5, [200, 206, 216]); rect(c, 10, 25, 12, 2, METAL_D); },
  cardboard_armor: (c) => { rect(c, 8, 8, 16, 17, [196, 158, 104]); rect(c, 8, 8, 16, 2, WOOD_D); line(c, 16, 8, 16, 25, WOOD_D); line(c, 8, 16, 24, 16, WOOD_D); px(c, 11, 11, [168, 124, 74]); px(c, 19, 20, [168, 124, 74]); rect(c, 5, 10, 3, 9, [196, 158, 104]); rect(c, 24, 10, 3, 9, [196, 158, 104]); },
  electric_blanket_armor: (c) => { rect(c, 8, 9, 16, 15, [150, 90, 80]); rect(c, 8, 9, 16, 3, [176, 104, 96]); for (const y of [15, 19]) rect(c, 8, y, 16, 1, [220, 150, 140]); line(c, 22, 24, 26, 27, K); rect(c, 26, 26, 3, 3, K); px(c, 12, 12, GOLD); px(c, 18, 21, GOLD); },
  grocery_list_charm: (c) => { rect(c, 9, 6, 14, 20, PAPER); rect(c, 9, 6, 14, 2, [222, 214, 190]); rect(c, 11, 11, 3, 3, GRAY); rect(c, 11, 16, 3, 3, GRAY); rect(c, 11, 21, 3, 3, GRAY); px(c, 12, 12, TEAL); px(c, 12, 17, TEAL); rect(c, 16, 12, 6, 1, GRAY_D); rect(c, 16, 17, 6, 1, GRAY_D); rect(c, 16, 22, 4, 1, GRAY_D); },
  dawn_silence_charm: (c) => { rect(c, 9, 7, 14, 18, [44, 48, 74]); rect(c, 9, 7, 14, 2, [28, 30, 48]); px(c, 12, 11, WHITE); px(c, 19, 10, GOLD); px(c, 15, 14, WHITE); rect(c, 11, 20, 10, 2, [250, 180, 90]); rect(c, 13, 18, 6, 2, [240, 140, 70]); px(c, 16, 4, GOLD); },
  waribashi_swords: (c) => { line(c, 9, 26, 19, 6, WOOD); line(c, 10, 27, 20, 7, WOOD_D); line(c, 23, 26, 13, 6, WOOD); line(c, 22, 27, 12, 7, WOOD_D); px(c, 19, 5, METAL); px(c, 13, 5, METAL); rect(c, 7, 25, 5, 3, BROWN); rect(c, 20, 25, 5, 3, BROWN); },
  tv_remote_wand: (c) => { rect(c, 12, 8, 8, 18, [52, 58, 66]); rect(c, 12, 8, 8, 3, RED2); px(c, 14, 13, RED2); px(c, 17, 13, GREEN); px(c, 14, 16, BLUE); px(c, 17, 16, GOLD); px(c, 15, 20, WHITE); px(c, 16, 22, WHITE); line(c, 16, 8, 16, 3, GRAY_D); px(c, 16, 2, GOLD); px(c, 14, 4, GOLD); px(c, 18, 4, GOLD); },
  cardboard_box_armor: (c) => { rect(c, 8, 8, 16, 16, [196, 158, 104]); rect(c, 8, 8, 16, 2, WOOD_D); rect(c, 8, 8, 16, 1, [220, 190, 140]); rect(c, 15, 8, 2, 16, [170, 130, 80]); rect(c, 8, 15, 16, 2, [170, 130, 80]); px(c, 12, 12, BROWN); px(c, 20, 20, BROWN); rect(c, 10, 24, 12, 3, WOOD_D); },
  sleeping_bag_armor: (c) => { rect(c, 9, 5, 14, 22, [96, 168, 92]); rect(c, 9, 5, 14, 3, GREEN_D); rect(c, 9, 24, 14, 3, GREEN_D); line(c, 15, 5, 15, 27, GRAY_D); px(c, 18, 10, WHITE); px(c, 18, 16, GOLD); px(c, 12, 20, WHITE); rect(c, 9, 12, 14, 1, [120, 190, 110]); },
  radio_exercise_charm: (c) => { rect(c, 7, 12, 18, 12, [52, 58, 66]); rect(c, 7, 12, 18, 2, GRAY_D); px(c, 11, 17, GOLD); px(c, 13, 17, GOLD); px(c, 15, 17, GOLD); px(c, 18, 17, WHITE); px(c, 20, 17, WHITE); line(c, 22, 12, 27, 4, METAL_D); px(c, 27, 3, GOLD); px(c, 10, 9, RED2); px(c, 13, 7, RED2); px(c, 16, 9, RED2); },
  midnight_convenience_charm: (c) => { rect(c, 6, 10, 20, 16, BLUE); rect(c, 6, 10, 20, 3, GOLD); rect(c, 10, 18, 5, 8, WHITE); rect(c, 17, 18, 5, 8, WHITE); rect(c, 6, 26, 20, 2, METAL_D); px(c, 12, 13, WHITE); px(c, 20, 13, WHITE); px(c, 16, 7, GOLD); px(c, 8, 4, WHITE); px(c, 22, 5, WHITE); },
  // 季節限定のお守り（ロードマップ7）。アイコンは既存の32x32ドット絵パターンで描く。
  spring_sprout_charm: (c) => { line(c, 16, 26, 16, 12, GREEN_D); line(c, 16, 18, 9, 11, GREEN); line(c, 16, 18, 23, 11, GREEN); px(c, 8, 10, GREEN); px(c, 10, 9, GREEN); px(c, 22, 10, GREEN); px(c, 24, 9, GREEN); px(c, 16, 9, GREEN); px(c, 15, 8, GREEN); px(c, 17, 8, GREEN); rect(c, 12, 26, 8, 3, BROWN); },
  summer_lantern_charm: (c) => { rect(c, 11, 4, 10, 3, GOLD); rect(c, 8, 7, 16, 16, RED2); rect(c, 8, 7, 16, 2, [226, 96, 84]); rect(c, 8, 13, 16, 2, [226, 96, 84]); rect(c, 8, 19, 16, 2, [226, 96, 84]); rect(c, 11, 23, 10, 3, GOLD); px(c, 13, 10, GOLD); px(c, 18, 16, GOLD); px(c, 15, 11, WHITE); line(c, 16, 4, 16, 2, GRAY_D); },
  autumn_harvest_charm: (c) => { for (let y = 10; y <= 25; y++) for (let x = 9; x <= 22; x++) { const d = Math.hypot(x - 15.5, y - 17.5); if (d <= 7.5) px(c, x, y, BROWN); } rect(c, 9, 10, 14, 4, [120, 80, 50]); px(c, 13, 8, GREEN); px(c, 18, 7, GREEN); px(c, 15, 6, GREEN); px(c, 12, 15, [220, 180, 140]); px(c, 19, 20, [220, 180, 140]); },
  winter_lamp_charm: (c) => { rect(c, 12, 6, 8, 4, GOLD); rect(c, 10, 10, 12, 14, [250, 220, 140]); rect(c, 10, 10, 12, 2, GOLD); rect(c, 10, 22, 12, 2, GOLD); px(c, 16, 14, WHITE); px(c, 14, 17, WHITE); px(c, 18, 17, WHITE); line(c, 16, 6, 16, 3, GRAY_D); px(c, 8, 12, GOLD); px(c, 24, 12, GOLD); px(c, 6, 16, GOLD); px(c, 26, 16, GOLD); },
};
for (const [id, draw] of Object.entries(EQUIP_ICON_BUILDERS)) saveSingle(iconCanvas(draw), `equip-${id}.png`);
saveSingle(iconCanvas((c) => { rect(c, 10, 10, 12, 12, GRAY); rect(c, 10, 10, 12, 2, GRAY_D); px(c, 15, 15, WHITE); px(c, 16, 15, WHITE); px(c, 15, 16, WHITE); }), 'equip-fallback.png');
// ---------- treasure chest (48x48, 6 frames) — AI生成GIFからの作り直し ----------
function chestFrame(f) {
  const c = canvas(48, 48);
  const WD = WOOD_D, W = WOOD, BAND = GOLD, BAND_D = [184, 128, 30], DARK = [40, 30, 22, 255];
  const glow = f >= 3;
  // 本体
  rect(c, 10, 24, 28, 16, W);
  rect(c, 10, 24, 28, 2, WD); rect(c, 10, 38, 28, 2, WD);
  rect(c, 10, 24, 3, 16, WD); rect(c, 35, 24, 3, 16, WD);
  rect(c, 22, 24, 4, 16, BAND_D);
  if (glow) { // 内側の光とコインの山
    rect(c, 12, 20, 24, 4, [255, 214, 110]);
    rect(c, 15, 17, 18, 3, [255, 226, 140]);
    px(c, 17, 16, GOLD); px(c, 24, 15, GOLD); px(c, 30, 16, GOLD); px(c, 20, 18, [255, 240, 190]); px(c, 28, 18, [255, 240, 190]);
  } else if (f > 0) {
    rect(c, 12, 22, 24, 2, DARK);
  }
  // 蓋（開くにつれて上へ持ち上がり、最後は後ろに倒れる）
  if (f === 0) {
    rect(c, 10, 15, 28, 9, W); rect(c, 13, 12, 22, 4, W); rect(c, 10, 15, 28, 2, [150, 108, 62]);
    rect(c, 10, 22, 28, 2, WD); rect(c, 22, 12, 4, 12, BAND_D);
    rect(c, 21, 22, 6, 7, BAND); px(c, 23, 25, DARK); px(c, 24, 25, DARK);
  } else if (f === 1) {
    rect(c, 10, 12, 28, 8, W); rect(c, 13, 9, 22, 4, W); rect(c, 10, 18, 28, 2, WD); rect(c, 22, 9, 4, 11, BAND_D);
  } else if (f === 2) {
    rect(c, 11, 6, 26, 7, W); rect(c, 11, 6, 26, 2, [150, 108, 62]); rect(c, 22, 6, 4, 7, BAND_D);
    rect(c, 12, 14, 24, 2, DARK);
  } else {
    // 開いた蓋: 本体の上に薄く倒れた状態
    rect(c, 11, 8, 26, 5, W); rect(c, 11, 8, 26, 2, [150, 108, 62]); rect(c, 22, 8, 4, 5, BAND_D);
    rect(c, 13, 14, 22, 3, WD);
  }
  if (f === 4) { px(c, 8, 12, GOLD); px(c, 40, 10, GOLD); px(c, 24, 6, [255, 240, 190]); px(c, 14, 8, [255, 240, 190]); }
  if (f === 5) {
    for (const [x, y] of [[6, 8], [41, 6], [24, 3], [12, 4], [36, 12], [18, 8]]) { px(c, x, y, [255, 244, 200]); px(c, x - 1, y, GOLD); px(c, x + 1, y, GOLD); px(c, x, y - 1, GOLD); px(c, x, y + 1, GOLD); }
  }
  return c;
}
saveSheet([0, 1, 2, 3, 4, 5].map(chestFrame), 'chest-open-sheet.png');
saveSingle(chestFrame(0), 'chest-closed.png');
console.log('done');
