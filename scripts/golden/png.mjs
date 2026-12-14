// biome-ignore-all lint/suspicious/noBitwiseOperators: PNG filters and byte math are bitwise by definition.
// Minimal PNG decode/encode and an exact pixel compare, for the golden diff.
// Handles what Chromium's screenshots and next/og produce: 8-bit RGB or RGBA,
// not interlaced.
import { crc32, deflateSync, inflateSync } from "node:zlib";

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS = { 2: 3, 6: 4 };

function paeth(a, b, c) {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) {
    return a;
  }
  return pb <= pc ? b : c;
}

function unfilter(filter, line, prev, channels) {
  for (let x = 0; x < line.length; x += 1) {
    const a = x >= channels ? line[x - channels] : 0;
    const b = prev[x];
    const c = x >= channels ? prev[x - channels] : 0;
    let add = 0;
    if (filter === 1) {
      add = a;
    } else if (filter === 2) {
      add = b;
    } else if (filter === 3) {
      add = (a + b) >> 1;
    } else if (filter === 4) {
      add = paeth(a, b, c);
    }
    line[x] = (line[x] + add) & 0xff;
  }
}

/** `{ width, height, data }` with `data` as RGBA bytes. */
export function decodePng(buf) {
  if (!buf.subarray(0, 8).equals(SIGNATURE)) {
    throw new Error("not a PNG");
  }
  let pos = 8;
  let header;
  const idat = [];
  while (pos < buf.length) {
    const length = buf.readUInt32BE(pos);
    const type = buf.toString("ascii", pos + 4, pos + 8);
    const data = buf.subarray(pos + 8, pos + 8 + length);
    if (type === "IHDR") {
      header = {
        width: data.readUInt32BE(0),
        height: data.readUInt32BE(4),
        depth: data[8],
        color: data[9],
        interlace: data[12],
      };
    } else if (type === "IDAT") {
      idat.push(data);
    } else if (type === "IEND") {
      break;
    }
    pos += 12 + length;
  }
  const channels = CHANNELS[header?.color];
  if (!channels || header.depth !== 8 || header.interlace !== 0) {
    throw new Error("unsupported PNG format");
  }
  const { width, height } = header;
  const stride = width * channels;
  const raw = inflateSync(Buffer.concat(idat));
  const out = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < height; y += 1) {
    const start = y * (stride + 1);
    const line = Buffer.from(raw.subarray(start + 1, start + 1 + stride));
    unfilter(raw[start], line, prev, channels);
    for (let x = 0; x < width; x += 1) {
      const o = (y * width + x) * 4;
      const i = x * channels;
      out[o] = line[i];
      out[o + 1] = line[i + 1];
      out[o + 2] = line[i + 2];
      out[o + 3] = channels === 4 ? line[i + 3] : 0xff;
    }
    prev = line;
  }
  return { width, height, data: out };
}

function chunk(type, data) {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(data.length, 0);
  head.write(type, 4, "ascii");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}

/** RGBA `{ width, height, data }` → PNG bytes. */
export function encodePng({ width, height, data }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y += 1) {
    data.copy(raw, y * (width * 4 + 1) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/**
 * Exact pixel compare. Returns `{ differing, total, box, sizeA, sizeB, image }`
 * where `image` is B faded with the differing pixels in red (null when the
 * sizes differ or nothing differs).
 */
export function comparePng(bufA, bufB) {
  const a = decodePng(bufA);
  const b = decodePng(bufB);
  const sizeA = `${a.width}x${a.height}`;
  const sizeB = `${b.width}x${b.height}`;
  if (sizeA !== sizeB) {
    return {
      differing: null,
      total: null,
      box: null,
      sizeA,
      sizeB,
      image: null,
    };
  }
  const image = Buffer.alloc(b.data.length);
  let differing = 0;
  let box = null;
  for (let i = 0; i < a.data.length; i += 4) {
    const same =
      a.data[i] === b.data[i] &&
      a.data[i + 1] === b.data[i + 1] &&
      a.data[i + 2] === b.data[i + 2] &&
      a.data[i + 3] === b.data[i + 3];
    if (same) {
      for (let c = 0; c < 3; c += 1) {
        image[i + c] = 0xff - ((0xff - b.data[i + c]) >> 2);
      }
    } else {
      differing += 1;
      image[i] = 0xff;
      const pixel = i / 4;
      const x = pixel % a.width;
      const y = Math.floor(pixel / a.width);
      box = box
        ? {
            x0: Math.min(box.x0, x),
            y0: Math.min(box.y0, y),
            x1: Math.max(box.x1, x),
            y1: Math.max(box.y1, y),
          }
        : { x0: x, y0: y, x1: x, y1: y };
    }
    image[i + 3] = 0xff;
  }
  return {
    differing,
    total: a.width * a.height,
    box,
    sizeA,
    sizeB,
    image: differing > 0 ? encodePng({ ...b, data: image }) : null,
  };
}
