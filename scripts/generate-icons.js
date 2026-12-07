import fs from 'fs';
import path from 'path';
import zlib from 'zlib';

function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c >>> 0;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = data.length;
  const buf = Buffer.alloc(12 + len);
  buf.writeUInt32BE(len, 0);
  buf.write(type, 4, 4, 'ascii');
  data.copy(buf, 8);
  const crc = crc32(buf.subarray(4, 8 + len));
  buf.writeUInt32BE(crc, 8 + len);
  return buf;
}

function generatePNG(size, outputPath) {
  const rowLength = 1 + size * 4;
  const rawData = Buffer.alloc(rowLength * size);

  const cx = size / 2;
  const cy = size / 2;
  const rOuter = size * 0.44;
  const rInner = size * 0.29;

  for (let y = 0; y < size; y++) {
    const rowOffset = y * rowLength;
    rawData[rowOffset] = 0;

    for (let x = 0; x < size; x++) {
      const pxOffset = rowOffset + 1 + x * 4;
      const dx = x - cx;
      const dy = y - cy;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const t = (x + y) / (2 * size); // diagonal gradient 0..1

      let r = 11, g = 15, b = 25, a = 255;

      const nx = Math.abs(x - cx) / (size * 0.46);
      const ny = Math.abs(y - cy) / (size * 0.46);
      const inBox = Math.pow(nx, 4) + Math.pow(ny, 4) < 1.0;

      if (!inBox) {
        a = 0;
      } else if (dist > rInner && dist < rOuter) {
        // Tricolor cyan -> emerald -> purple gradient ring
        if (t < 0.5) {
          const k = t * 2;
          r = Math.floor(34 * (1 - k) + 16 * k);
          g = Math.floor(211 * (1 - k) + 185 * k);
          b = Math.floor(238 * (1 - k) + 129 * k);
        } else {
          const k = (t - 0.5) * 2;
          r = Math.floor(16 * (1 - k) + 168 * k);
          g = Math.floor(185 * (1 - k) + 85 * k);
          b = Math.floor(129 * (1 - k) + 247 * k);
        }
      } else if (dist <= rInner) {
        r = 15;
        g = 23;
        b = 42;
        if (x > cx - size * 0.06 && x < cx + size * 0.07 && y > cy - size * 0.14 && y < cy + size * 0.1) {
          r = 34; g = 211; b = 238;
        } else if (x > cx - size * 0.14 && x < cx + size * 0.07 && y >= cy + size * 0.05 && y < cy + size * 0.14) {
          r = 168; g = 85; b = 247;
        }
      }

      rawData[pxOffset] = r;
      rawData[pxOffset + 1] = g;
      rawData[pxOffset + 2] = b;
      rawData[pxOffset + 3] = a;
    }
  }

  const compressed = zlib.deflateSync(rawData);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const signature = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const png = Buffer.concat([
    signature,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0))
  ]);

  fs.writeFileSync(outputPath, png);
  console.log(`Generated ${outputPath} (${size}x${size})`);
}

generatePNG(192, path.resolve('public', 'icon-192.png'));
generatePNG(512, path.resolve('public', 'icon-512.png'));
generatePNG(180, path.resolve('public', 'apple-touch-icon.png'));
