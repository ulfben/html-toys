'use strict';

// Run with: node --test tests/snailmail-codec.test.cjs
// The game stays a single offline-capable HTML file. Exercise its pure
// level, physics and codec functions without loading a browser.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {test} = require('node:test');

const html = fs.readFileSync(path.join(__dirname, '../toys/snailmail.html'), 'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const pureCode = script.split('// 4. Planning state.')[0];
const codec = Function(pureCode + `
  return {LEVELS, initialPlan, levelCode, solutionCode, encodeLevel,
    encodeShare, decodeShare, decodePacket, crc16};
`)();

test('all built-in level layouts round-trip exactly and canonically', () => {
  for (const level of codec.LEVELS) {
    const code = codec.levelCode(level);
    const decoded = codec.decodeShare(code);
    assert.equal(decoded.kind, 'level');
    assert.deepEqual(decoded.level, level);
    assert.equal(codec.encodeShare(decoded), code);
  }
});

test('version 1 tutorial solution is stable and replays to the same tick', () => {
  const level = codec.LEVELS[0];
  const plan = codec.initialPlan(level);
  Object.assign(plan[0], {x: 125, y: 386, fuse: 12});

  const code = codec.solutionCode(level, plan);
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
  }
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
});

test('optional empty text and a single permitted fuse value are lossless', () => {
  const level = {
    name: '', hint: '', width: 28, height: 28, spawn: {x: 14, y: 14},
    goal: {x: 0, y: 0, w: 28, h: 28}, bombs: 1, maxFuse: 10, terrain: []
  };
  const plan = codec.initialPlan(level);
  assert.equal(codec.levelCode(level), 'EAEcHAEAwoAAHOADnCLm');
  assert.deepEqual(codec.decodeShare(codec.levelCode(level)).level, level);
  const code = codec.solutionCode(level, plan);
  assert.equal(code, 'GAEcHAEAwoAAHOADnAAJSw');
  assert.deepEqual(codec.decodeShare(code).bombs, plan);
  assert.equal(codec.encodeShare(codec.decodeShare(code)), code);
});

test('invalid checksums, unsupported versions and unknown fields are rejected', () => {
  const level = codec.LEVELS[0];
  const damaged = codec.encodeLevel(level);
  damaged[5] ^= 16;
  assert.throws(() => codec.decodePacket(damaged), /checksum/);

  // Recompute the checksum to exercise version rejection independently.
  for (const index of [0, 1]) {
    const unsupported = codec.encodeLevel(level);
    unsupported[index] ^= index === 0 ? 0x30 : 1;
    const crc = codec.crc16(unsupported.subarray(0, -2));
    unsupported[unsupported.length - 2] = crc >>> 8;
    unsupported[unsupported.length - 1] = crc & 255;
    assert.throws(() => codec.decodePacket(unsupported), /version/);
  }
  assert.throws(() => codec.encodeLevel({...level, unknown: true}), /Unsupported field/);
  assert.throws(() => codec.solutionCode(level, codec.initialPlan(level)), /does not deliver/);
});
