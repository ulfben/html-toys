'use strict';

// Run with: node --test tests/snailmail-codec.test.cjs
// The game stays a single offline-capable HTML file. Exercise its pure
// level, physics and codec functions without loading a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const {test} = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../toys/snailmail.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const pureCode = script.split('// 4. Planning state.')[0];
const codec = Function(pureCode + `
  return {LEVELS, initialPlan, levelCode, solutionCode, planCode, encodeLevel,
    encodeShare, decodeShare, decodePacket, crc16, crc32, crc32SuffixMask,
    CRC32_RESIDUE, SHARE_WORDS, wordText, wordBytes, shareBytes};
`)();

test('all built-in level layouts round-trip exactly and canonically', () => {
  for (const level of codec.LEVELS) {
    const code = codec.levelCode(level);
    const decoded = codec.decodeShare(code);
    assert.equal(decoded.kind, 'level');
    assert.deepEqual(decoded.level, level);
    assert.equal(codec.encodeShare(decoded), code);
    assert.equal(decoded.formatVersion, 2);
    assert.equal(codec.crc32(codec.shareBytes(code)).toString(36), 'ulfben');
    const words = codec.encodeShare(decoded, 'words');
    assert.deepEqual(codec.decodeShare(words), decoded);
    assert.equal(codec.encodeShare(codec.decodeShare(words), 'words'), words);
  }
});

test('version 1 tutorial solution is stable and replays to the same tick', () => {
  const level = codec.LEVELS[0];
  const plan = codec.initialPlan(level);
  Object.assign(plan[0], {x: 125, y: 386, fuse: 12});

  const code = codec.solutionCode(level, plan, undefined, 'compact', 1);
  assert.equal(code, 'FAEBAY-4IBAeKA');
  const expected = {
    formatVersion: 1, physicsVersion: 1, kind: 'solution',
    level, reference: {id: 1, revision: 1}, bombs: plan, completionTick: 55
  };
  for (const input of [
    code, `  ${code}\n`, `#s=${code}`, `?s=${code}`,
    `file:///snailmail.html#s=${code}`, `https://example.test/snailmail.html?s=${code}`
  ]) {
    const decoded = codec.decodeShare(input);
    assert.deepEqual(decoded, expected);
    assert.equal(codec.encodeShare(decoded), code);
    assert.deepEqual(codec.decodeShare(codec.encodeShare(decoded, 'words')), expected);
  }
});

test('format 2 uses the ulfben CRC32 residue and identical compact and word packets', () => {
  const level = codec.LEVELS[0];
  const plan = codec.initialPlan(level);
  Object.assign(plan[0], {x: 125, y: 386, fuse: 12});

  const code = codec.solutionCode(level, plan);
  const words = codec.solutionCode(level, plan, undefined, 'words');
  assert.equal(code, 'JAEBAY-4IBDsX1GK');
  assert.equal(words, 'w:catch-amount-document-buyer-link-anchor-ramp-tuition-melody');
  const bytes = codec.shareBytes(code);
  assert.equal(codec.CRC32_RESIDUE, 0x6e44547f);
  assert.equal(codec.crc32(bytes).toString(36), 'ulfben');
  assert.deepEqual(codec.wordBytes(words.slice(2)), bytes);
  const expected = {
    formatVersion: 2, physicsVersion: 1, kind: 'solution',
    level, reference: {id: 1, revision: 1}, bombs: plan, completionTick: 55
  };
  for (const input of [
    code, `#s=${code}`, `?s=${code}`, words, words.slice(2),
    words.slice(2).replaceAll('-', ' ').toUpperCase(),
    `#w=${words.slice(2)}`, `?w=${words.slice(2)}`,
    `file:///snailmail.html#w=${words.slice(2)}`,
    `https://example.test/snailmail.html?w=${words.slice(2)}`
  ]) {
    const decoded = codec.decodeShare(input);
    assert.deepEqual(decoded, expected);
    assert.equal(codec.encodeShare(decoded), code);
    assert.equal(codec.encodeShare(decoded, 'words'), words);
  }
});

test('fixed vocabulary and word framing preserve all byte lengths and trailing zeroes', () => {
  const words = codec.SHARE_WORDS;
  assert.equal(words.length, 2048);
  assert.equal(new Set(words).size, 2048);
  assert(words.every(word => /^[a-z]+$/.test(word)));
  assert.equal(crypto.createHash('sha256').update(words.join('\n') + '\n').digest('hex'),
    '2f5eed53a4727b4bf8880d8f3f199efc90e58503646d9ff8eff3a2ed3b24dbda');
  for (let length = 0; length < 100; length++) {
    const bytes = Uint8Array.from({length}, (_, i) => (i * 13 + length * 29) & 255);
    if (length) bytes[length - 1] = 0;
    assert.deepEqual(codec.wordBytes(codec.wordText(bytes)), bytes);
  }
  assert.throws(() => codec.wordBytes('notaword'), /Unknown share word/);
  assert.throws(() => codec.wordBytes('abandon'), /terminator/);
  assert.throws(() => codec.wordBytes('about'), /padding/);
  assert.throws(() => codec.decodeShare('#s=abc&w=about'), /Expected one share code/);
});

test('a large custom level and its completed solution preserve every field', () => {
  const level = {
    name: 'Över the garden 🐌', hint: '\uFEFFÅngström\nTest',
    width: 8000, height: 8000, spawn: {x: 188, y: 386},
    goal: {x: 390, y: 338, w: 86, h: 62}, bombs: 40, maxFuse: 500,
    terrain: [
      {x: 0, y: 400, w: 8000, h: 7600},
      ...Array.from({length: 99}, (_, i) => ({x: 1000 + i * 50, y: 40, w: 20, h: 30}))
    ]
  };
  const plan = codec.initialPlan(level);
  Object.assign(plan[0], {x: 125, y: 386, fuse: 12});
  for (let i = 1; i < 39; i++) {
    Object.assign(plan[i], {x: 1000 + i * 100, y: 2000 + i * 100, fuse: 10 + i * 12});
  }
  // An unused slot with an edited fuse is also part of the player's plan.
  plan[39].fuse = 11;

  const levelCode = codec.levelCode(level);
  assert.deepEqual(codec.decodeShare(levelCode).level, level);
  const solutionCode = codec.solutionCode(level, plan);
  const decoded = codec.decodeShare(solutionCode);
  assert.deepEqual(decoded.level, level);
  assert.deepEqual(decoded.bombs, plan);
  assert.equal(decoded.reference, null);
  assert.equal(decoded.completionTick, 55);
  assert.equal(codec.encodeShare(decoded), solutionCode);
  assert(solutionCode.length < 1250);
  const wordCode = codec.encodeShare(decoded, 'words');
  assert.deepEqual(codec.decodeShare(wordCode), decoded);
  assert.equal(codec.encodeShare(codec.decodeShare(wordCode), 'words'), wordCode);
});

test('a shared setup preserves placements and edited unused fuses without a win', () => {
  const level = codec.LEVELS[4];
  const plan = codec.initialPlan(level);
  Object.assign(plan[0], {x: 700, y: 470, fuse: 12});
  plan[2].fuse = 111;

  const code = codec.planCode(level, plan);
  const decoded = codec.decodeShare(code);
  assert.equal(decoded.kind, 'plan');
  assert.equal(decoded.formatVersion, 2);
  assert.deepEqual(decoded.reference, {id: 5, revision: 1});
  assert.deepEqual(decoded.level, level);
  assert.deepEqual(decoded.bombs, plan);
  assert.equal(decoded.completionTick, undefined);
  assert.equal(codec.crc32(codec.shareBytes(code)).toString(36), 'ulfben');
  assert.equal(codec.encodeShare(decoded), code);
  const words = codec.encodeShare(decoded, 'words');
  assert.deepEqual(codec.decodeShare(`https://example.test/snailmail.html#w=${words.slice(2)}`), decoded);

  const custom = {...level, name: 'Custom setup'};
  const empty = codec.initialPlan(custom);
  empty[0].fuse = 22;
  const customCode = codec.planCode(custom, empty);
  const customPacket = codec.decodeShare(customCode);
  assert.equal(customPacket.reference, null);
  assert.deepEqual(customPacket.level, custom);
  assert.deepEqual(customPacket.bombs, empty);
  assert.equal(codec.encodeShare(customPacket), customCode);
  assert.throws(() => codec.planCode(level, plan, undefined, 'compact', 1), /version 2/);
});

test('optional empty text and a single permitted fuse value are lossless', () => {
  const level = {
    name: '', hint: '', width: 28, height: 28, spawn: {x: 14, y: 14},
    goal: {x: 0, y: 0, w: 28, h: 28}, bombs: 1, maxFuse: 10, terrain: []
  };
  const plan = codec.initialPlan(level);
  assert.equal(codec.levelCode(level, 'compact', 1), 'EAEcHAEAwoAAHOADnCLm');
  assert.equal(codec.levelCode(level), 'IAEcHAEAwoAAHOADnP6goCg');
  assert.deepEqual(codec.decodeShare(codec.levelCode(level)).level, level);
  const code = codec.solutionCode(level, plan);
  assert.equal(codec.solutionCode(level, plan, undefined, 'compact', 1), 'GAEcHAEAwoAAHOADnAAJSw');
  assert.equal(code, 'KAEcHAEAwoAAHOADnABkmJMr');
  assert.deepEqual(codec.decodeShare(code).bombs, plan);
  assert.equal(codec.encodeShare(codec.decodeShare(code)), code);
});

test('invalid checksums, unsupported versions and unknown fields are rejected', () => {
  const level = codec.LEVELS[0];
  const damaged = codec.encodeLevel(level);
  damaged[5] ^= 16;
  assert.throws(() => codec.decodePacket(damaged), /checksum/);

  const unsupportedFormat = codec.encodeLevel(level);
  unsupportedFormat[0] ^= 0x10;
  assert.throws(() => codec.decodePacket(unsupportedFormat), /format version/);
  // Recompute the v2 checksum to exercise physics version rejection independently.
  const unsupportedPhysics = codec.encodeLevel(level);
  unsupportedPhysics[1] ^= 1;
  const payload = unsupportedPhysics.subarray(0, -4);
  const suffix = (codec.crc32(payload) ^ codec.crc32SuffixMask(codec.CRC32_RESIDUE)) >>> 0;
  new DataView(unsupportedPhysics.buffer).setUint32(payload.length, suffix);
  assert.throws(() => codec.decodePacket(unsupportedPhysics), /physics version/);
  const oldDamaged = codec.encodeLevel(level, 1);
  oldDamaged[5] ^= 16;
  assert.throws(() => codec.decodePacket(oldDamaged), /checksum/);
  assert.throws(() => codec.encodeLevel({...level, unknown: true}), /Unsupported field/);
  assert.throws(() => codec.solutionCode(level, codec.initialPlan(level)), /does not deliver/);
});
