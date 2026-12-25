// Removes metadata (position, camera, dates) from JPEG and PNG files without re-encoding the picture.

const latin1 = (b: Uint8Array) => Buffer.from(b).toString('latin1');

interface Exif {
  orientation: number;
  gps: boolean;
}

/** Reads the two Exif values we care about from a TIFF block. */
function readTiff(tiff: Buffer): Exif {
  const result: Exif = { orientation: 1, gps: false };
  if (tiff.length < 8) return result;
  const little = latin1(tiff.subarray(0, 2)) === 'II';
  const u16 = (o: number) => (little ? tiff.readUInt16LE(o) : tiff.readUInt16BE(o));
  const u32 = (o: number) => (little ? tiff.readUInt32LE(o) : tiff.readUInt32BE(o));
  const ifd = u32(4);
  if (ifd + 2 > tiff.length) return result;
  for (let i = 0, n = u16(ifd); i < n; i++) {
    const entry = ifd + 2 + i * 12;
    if (entry + 12 > tiff.length) break;
    if (u16(entry) === 0x0112) result.orientation = u16(entry + 8);
    if (u16(entry) === 0x8825) {
      const gpsIfd = u32(entry + 8);
      // An empty GPS directory holds no position; tag 2 is the latitude.
      if (gpsIfd + 2 <= tiff.length) {
        for (let k = 0, m = u16(gpsIfd); k < m && gpsIfd + 14 + k * 12 <= tiff.length; k++) {
          if (u16(gpsIfd + 2 + k * 12) === 2) result.gps = true;
        }
      }
    }
  }
  return result;
}

const orientationOnly = (value: number) =>
  Buffer.concat([
    Buffer.from([0xff, 0xe1, 0x00, 0x22]),
    Buffer.from('Exif\0\0', 'latin1'),
    Buffer.from([0x4d, 0x4d, 0, 0x2a, 0, 0, 0, 8, 0, 1, 0x01, 0x12, 0, 3, 0, 0, 0, 1, 0, value, 0, 0, 0, 0, 0, 0]),
  ]);

const isJpeg = (b: Buffer) => b[0] === 0xff && b[1] === 0xd8;
const isPng = (b: Buffer) => latin1(b.subarray(1, 4)) === 'PNG';

export interface Inspection {
  /** The same picture without metadata. The input itself if there is nothing to remove. */
  clean: Buffer;
  gps: boolean;
}

function inspectJpeg(data: Buffer): Inspection {
  const parts: Buffer[] = [data.subarray(0, 2)];
  let gps = false;
  let orientation = 1;
  let changed = false;
  let pos = 2;
  while (pos + 4 <= data.length && data[pos] === 0xff) {
    const marker = data[pos + 1] ?? 0;
    if (marker === 0xff) {
      pos++;
      continue;
    }
    if (marker === 0xda) break; // the picture itself starts here
    const end = pos + 2 + data.readUInt16BE(pos + 2);
    const segment = data.subarray(pos, end);
    const id = latin1(segment.subarray(4, 40));
    if (marker === 0xe1 && id.startsWith('Exif\0')) {
      const exif = readTiff(Buffer.from(segment.subarray(10)));
      gps ||= exif.gps;
      orientation = exif.orientation;
    }
    if (marker === 0xe1 && /GPSLatitude/.test(latin1(segment))) gps = true; // XMP
    // Keep JFIF (APP0), color profile (APP2 ICC) and Adobe color info (APP14).
    const isApp = marker >= 0xe0 && marker <= 0xef;
    const keep = marker !== 0xfe && (!isApp || marker === 0xe0 || marker === 0xee || (marker === 0xe2 && id.startsWith('ICC_PROFILE')));
    const isOwnOrientation = marker === 0xe1 && segment.length === 36 && orientation > 1;
    if (keep || isOwnOrientation) parts.push(segment);
    else changed = true;
    pos = end;
  }
  if (!changed) return { clean: data, gps };
  if (orientation > 1 && orientation <= 8) parts.splice(1, 0, orientationOnly(orientation));
  parts.push(data.subarray(pos));
  return { clean: Buffer.concat(parts), gps };
}

function inspectPng(data: Buffer): Inspection {
  const parts: Buffer[] = [data.subarray(0, 8)];
  let gps = false;
  let changed = false;
  let pos = 8;
  while (pos + 12 <= data.length) {
    const type = latin1(data.subarray(pos + 4, pos + 8));
    const end = pos + 12 + data.readUInt32BE(pos);
    if (type === 'eXIf') gps ||= readTiff(Buffer.from(data.subarray(pos + 8, end - 4))).gps;
    if (/^[tiz](TX|EX)t$/.test(type) && /GPSLatitude/.test(latin1(data.subarray(pos, end)))) gps = true;
    if (['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'].includes(type)) changed = true;
    else parts.push(data.subarray(pos, end));
    pos = end;
    if (type === 'IEND') break;
  }
  return { clean: changed ? Buffer.concat(parts) : data, gps };
}

export function inspectPicture(data: Buffer): Inspection {
  if (isJpeg(data)) return inspectJpeg(data);
  if (isPng(data)) return inspectPng(data);
  return { clean: data, gps: false };
}
