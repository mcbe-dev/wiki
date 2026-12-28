import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

// Only the single-log, pre-compaction databases created by the generation trial.
// Never open the database for writing. Emit only the 36 designated chunk records.
const areas = { east: [1024, 512], west: [-1024, -512], north: [512, -1024], south: [-512, 1024] };

function* records(file) {
  let pieces = [];
  for (let i = 0; i < file.length; i += 32768) {
    const block = file.subarray(i, i + 32768);
    let p = 0;
    while (p + 7 <= block.length) {
      const n = block.readUInt16LE(p + 4);
      const type = block[p + 6];
      if (type === 0 && block.subarray(p).every(v => !v)) break;
      if (![1, 2, 3, 4].includes(type) || p + 7 + n > block.length ||
          (type <= 2) === Boolean(pieces.length)) throw Error('Unexpected log fragment');
      // LevelDB stores a masked CRC32C over the type and payload.
      let crc = -1;
      for (const byte of block.subarray(p + 6, p + 7 + n)) {
        crc ^= byte;
        for (let bit = 0; bit < 8; bit++) crc = (crc >>> 1) ^ (crc & 1 ? 0x82f63b78 : 0);
      }
      crc = ~crc;
      const masked = (((crc >>> 15) | (crc << 17)) + 0xa282ead8) >>> 0;
      if (masked !== block.readUInt32LE(p)) throw Error('Log checksum mismatch');
      pieces.push(block.subarray(p + 7, p + 7 + n));
      p += 7 + n;
      if (type === 1 || type === 4) {
        yield Buffer.concat(pieces);
        pieces = [];
      }
    }
    if (block.subarray(p).some(byte => byte)) throw Error('Incomplete log fragment header');
  }
  if (pieces.length) throw Error('Incomplete final record');
}

function* entries(batch) {
  if (batch.length < 12) throw Error('Incomplete batch');
  const count = batch.readUInt32LE(8);
  let p = 12;
  const field = () => {
    let size = 0;
    for (let shift = 0; shift < 35; shift += 7) {
      const b = batch.readUInt8(p++);
      size += (b & 127) * (2 ** shift);
      if (b < 128) {
        if (p + size > batch.length) throw Error('Incomplete log field');
        p += size;
        return batch.subarray(p - size, p);
      }
    }
    throw Error('Invalid length prefix');
  };
  for (let i = 0; i < count; i++) {
    const kind = batch.readUInt8(p++);
    if (kind !== 0 && kind !== 1) throw Error('Unexpected batch entry');
    yield [field(), kind === 1 ? field() : undefined];
  }
  if (p !== batch.length) throw Error('Unexpected batch length');
}

export function scanLog(bytes) {
  const targets = new Map();
  const summary = {};
  for (const [site, [cx, cz]] of Object.entries(areas)) {
    const cells = [];
    for (const dx of [-1, 0, 1]) {
      for (const dz of [-1, 0, 1]) {
        const cell = { offset: [16 * dx + 4, 16 * dz + 6], keys: 0, tag2c: null, tag36: null, diamond: false };
        const pos = Buffer.alloc(8);
        pos.writeInt32LE(cx + dx);
        pos.writeInt32LE(cz + dz, 4);
        targets.set(pos.readBigUInt64LE(), { cell, values: new Map() });
        cells.push(cell);
      }
    }
    summary[site] = cells;
  }
  let batches = 0;
  for (const batch of records(bytes)) {
    batches++;
    for (const [key, value] of entries(batch)) {
      if (key.length !== 9 && key.length !== 10) continue;
      const match = targets.get(key.readBigUInt64LE());
      if (!match) continue;
      const suffix = key.subarray(8).toString('hex');
      if (value) match.values.set(suffix, value);
      else match.values.delete(suffix);
    }
  }
  if (!batches) throw Error('No log records');
  for (const { cell, values } of targets.values()) {
    cell.keys = values.size;
    cell.tag2c = values.get('2c')?.readUInt8() ?? null;
    cell.tag36 = values.get('36')?.readUInt32LE() ?? null;
    cell.diamond = values.get('2f11')?.includes('minecraft:diamond_block') ?? false;
  }
  return summary;
}

export function surveySource(world) {
  const db = join(world, 'db');
  const files = readdirSync(db);
  const logs = files.filter(n => /^\d+\.log$/i.test(n));
  if (logs.length !== 1 || files.some(n => /\.(?:ldb|sst)$/i.test(n))) {
    throw Error('Expected one log and no table files in a closed trial world');
  }
  return scanLog(readFileSync(join(db, logs[0])));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3) throw Error('Usage: node chunk-log.mjs <closed-trial-world>');
  console.log(JSON.stringify(surveySource(process.argv[2])));
}
