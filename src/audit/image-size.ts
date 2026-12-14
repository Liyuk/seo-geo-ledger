import { readFileSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';

export interface ImageDimensions {
  width: number;
  height: number;
}

function positive(width: number, height: number): ImageDimensions | undefined {
  return Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0
    ? { width: Math.round(width), height: Math.round(height) }
    : undefined;
}

function readWebp(buf: Buffer): ImageDimensions | undefined {
  if (
    buf.length < 30 ||
    buf.toString('latin1', 0, 4) !== 'RIFF' ||
    buf.toString('latin1', 8, 12) !== 'WEBP'
  ) {
    return undefined;
  }
  const kind = buf.toString('latin1', 12, 16);
  if (kind === 'VP8 ') {
    if (buf[23] !== 0x9d || buf[24] !== 0x01 || buf[25] !== 0x2a) return undefined;
    return positive(buf.readUInt16LE(26) & 0x3fff, buf.readUInt16LE(28) & 0x3fff);
  }
  if (kind === 'VP8L') {
    if (buf[20] !== 0x2f) return undefined;
    const bits = buf.readUInt32LE(21);
    return positive((bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1);
  }
  if (kind === 'VP8X') {
    return positive(buf.readUIntLE(24, 3) + 1, buf.readUIntLE(27, 3) + 1);
  }
  return undefined;
}

function readPng(buf: Buffer): ImageDimensions | undefined {
  if (
    buf.length < 24 ||
    buf.readUInt32BE(0) !== 0x89504e47 ||
    buf.toString('latin1', 12, 16) !== 'IHDR'
  ) {
    return undefined;
  }
  return positive(buf.readUInt32BE(16), buf.readUInt32BE(20));
}

function readGif(buf: Buffer): ImageDimensions | undefined {
  if (buf.length < 10 || !/^GIF8[79]a$/u.test(buf.toString('latin1', 0, 6))) return undefined;
  return positive(buf.readUInt16LE(6), buf.readUInt16LE(8));
}

function readJpeg(buf: Buffer): ImageDimensions | undefined {
  if (buf.length < 4 || buf[0] !== 0xff || buf[1] !== 0xd8) return undefined;
  let offset = 2;
  while (offset + 9 < buf.length) {
    if (buf[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buf[offset + 1] ?? 0;
    if (marker === 0xff) {
      offset += 1;
      continue;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      offset += 2;
      continue;
    }
    const length = buf.readUInt16BE(offset + 2);
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      marker !== 0xc4 &&
      marker !== 0xc8 &&
      marker !== 0xcc
    ) {
      return positive(buf.readUInt16BE(offset + 7), buf.readUInt16BE(offset + 5));
    }
    offset += 2 + length;
  }
  return undefined;
}

export function readSvgSize(text: string): ImageDimensions | undefined {
  const tag = text.match(/<svg\b[^>]*>/iu)?.[0];
  if (!tag) return undefined;
  const attr = (name: string) =>
    tag.match(new RegExp(`\\s${name}\\s*=\\s*["']([^"']+)["']`, 'iu'))?.[1];
  const length = (value: string | undefined) => {
    const match = value?.trim().match(/^([\d.]+)(px)?$/iu);
    return match ? Number(match[1]) : undefined;
  };
  const width = length(attr('width'));
  const height = length(attr('height'));
  if (width && height) return positive(width, height);
  const viewBox = attr('viewBox')?.trim().split(/[\s,]+/u).map(Number);
  if (viewBox?.length === 4) return positive(viewBox[2] ?? 0, viewBox[3] ?? 0);
  return undefined;
}

export function readImageSize(buf: Buffer): ImageDimensions | undefined {
  return readWebp(buf) ?? readPng(buf) ?? readGif(buf) ?? readJpeg(buf);
}

export function readImageFileSize(file: string): ImageDimensions | undefined {
  try {
    const ext = extname(file).toLowerCase();
    const data = readFileSync(file);
    if (ext === '.svg') return readSvgSize(data.toString('utf8', 0, Math.min(data.length, 8192)));
    return readImageSize(data);
  } catch {
    return undefined;
  }
}

export function resolvePublicImageSize(
  src: string,
  rootDir: string,
): ImageDimensions | undefined {
  if (!src.startsWith('/') || src.startsWith('//')) return undefined;
  try {
    const root = resolve(rootDir);
    const file = resolve(root, `.${decodeURIComponent(src.split(/[?#]/u)[0] ?? '')}`);
    return file.startsWith(root + sep) ? readImageFileSize(file) : undefined;
  } catch {
    return undefined;
  }
}
