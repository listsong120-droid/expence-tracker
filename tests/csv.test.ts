import test from 'node:test';
import assert from 'node:assert/strict';
import { parseCsv, toCsv, escapeCsvCell } from '../src/utils/csv';

test('cells containing commas, quotes and newlines are escaped', () => {
  assert.equal(escapeCsvCell('Coffee, milk'), '"Coffee, milk"');
  assert.equal(escapeCsvCell('He said "hi"'), '"He said ""hi"""');
  assert.equal(escapeCsvCell('line1\nline2'), '"line1\nline2"');
  assert.equal(escapeCsvCell(42), '42');
});

test('export produces a header row plus one row per record', () => {
  const csv = toCsv(['Date', 'Amount'], [['2026-01-05', 100], ['2026-01-06', 200]]);
  const rows = parseCsv(csv);
  assert.deepEqual(rows[0], ['Date', 'Amount']);
  assert.equal(rows.length, 3);
  assert.deepEqual(rows[2], ['2026-01-06', '200']);
});

test('parser survives a full round trip including tricky values', () => {
  const original = [
    ['id', 'Merchant', 'Notes'],
    ['txn_1', 'Café "Blue", Mumbai', 'Paid in full'],
    ['txn_2', 'Store', 'Line one\nLine two'],
  ];
  const parsed = parseCsv(toCsv(original[0], original.slice(1)));
  assert.deepEqual(parsed, original);
});

test('parser strips a UTF-8 BOM and ignores blank trailing lines', () => {
  const parsed = parseCsv('\uFEFFDate,Amount\r\n2026-01-01,10\r\n\r\n');
  assert.deepEqual(parsed[0], ['Date', 'Amount']);
  assert.equal(parsed.length, 2);
});

test('unquoted cells are split on commas', () => {
  assert.deepEqual(parseCsv('a,b,c\n1,2,3'), [
    ['a', 'b', 'c'],
    ['1', '2', '3'],
  ]);
});
