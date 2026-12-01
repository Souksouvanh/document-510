import test from 'node:test';
import assert from 'node:assert/strict';
import {
  pad,
  toLocalISO,
  todayISO,
  formatThaiDate,
  formatThaiDateShort,
  statusBadge,
  getDigitsForType,
  formatDocNumber,
  getOutgoingPrefixes,
} from './documentData.js';

test('pad formats numbers with leading zeros', () => {
  assert.equal(pad(1, 3), '001');
  assert.equal(pad(42, 4), '0042');
});

test('toLocalISO uses local calendar date instead of UTC', () => {
  const d = new Date(2026, 0, 5, 0, 30, 0); // Jan 5 00:30 local
  assert.equal(toLocalISO(d), '2026-01-05');
});

test('todayISO returns YYYY-MM-DD', () => {
  assert.match(todayISO(), /^\d{4}-\d{2}-\d{2}$/);
});

test('formatThaiDate and formatThaiDateShort handle valid and invalid inputs', () => {
  assert.equal(formatThaiDate('2026-01-15'), '15 ມັງກອນ 2026');
  assert.equal(formatThaiDate('2026-01-15T09:30:00', true), '15 ມັງກອນ 2026 ເວລາ 09:30 ນ.');
  assert.equal(formatThaiDate(''), '-');
  assert.equal(formatThaiDateShort('2026-12-01'), '1 ທັນວາ 2026');
  assert.equal(formatThaiDateShort('invalid'), '-');
});

test('statusBadge returns fallback metadata for unknown status', () => {
  assert.equal(statusBadge('ລໍຖ້າດຳເນີນການ').label, 'ລໍຖ້າດຳເນີນການ');
  assert.equal(statusBadge('custom').label, 'custom');
  assert.equal(statusBadge('').label, '-');
});

test('getDigitsForType separates incoming and outgoing digits with legacy fallback', () => {
  assert.equal(getDigitsForType({ digits: 4, digitsIn: 2, digitsOut: 5 }, 'in'), 2);
  assert.equal(getDigitsForType({ digits: 4, digitsIn: 2, digitsOut: 5 }, 'out'), 5);
  assert.equal(getDigitsForType({ digits: 4 }, 'in'), 4);
  assert.equal(getDigitsForType({ digits: 4 }, 'out'), 4);
  assert.equal(getDigitsForType({}, 'in'), 3);
  assert.equal(getDigitsForType({ digitsIn: 9 }, 'in'), 6);
  assert.equal(formatDocNumber(5, 'ສສ', 4), '0005/ສສ');
});

test('getOutgoingPrefixes normalizes, deduplicates, and falls back to defaults', () => {
  assert.deepEqual(getOutgoingPrefixes({ outgoingPrefixes: ['/ຄບພ', ' ສສ ', 'ຄບພ', ''] }), ['ຄບພ', 'ສສ']);
  assert.ok(getOutgoingPrefixes({ outgoingPrefixes: [] }).includes('ຄບພ'));
  assert.ok(getOutgoingPrefixes(undefined).includes('ສສ'));
});

