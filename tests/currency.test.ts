import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatSignedAmount,
  parseAmount,
  getCurrencyMeta,
} from '../src/utils/currency';

test('INR uses the Indian grouping format', () => {
  const formatted = formatCurrency(125000, 'INR', { decimals: 0 });
  assert.match(formatted, /1,25,000/);
  assert.ok(formatted.includes('₹'));
});

test('JPY is formatted without decimals', () => {
  const meta = getCurrencyMeta('JPY');
  assert.equal(meta.decimals, 0);
  assert.ok(!formatCurrency(1234, 'JPY').includes('.'));
});

test('negative amounts are prefixed with a true minus sign', () => {
  assert.ok(formatCurrency(-450, 'USD').startsWith('−'));
});

test('income and expense signs are explicit', () => {
  assert.ok(formatSignedAmount(1200, 'INR', 'income').startsWith('+'));
  assert.ok(formatSignedAmount(1200, 'INR', 'expense').startsWith('−'));
  assert.ok(!formatSignedAmount(1200, 'INR', 'transfer').startsWith('+'));
});

test('masked formatting hides every digit', () => {
  assert.ok(!/[0-9]/.test(formatCurrency(987654, 'INR', { masked: true })));
});

test('parseAmount understands Indian and European grouping', () => {
  assert.equal(parseAmount('1,25,000.50'), 125000.5);
  assert.equal(parseAmount('₹ 450'), 450);
  assert.equal(parseAmount('1.250,50'), 1250.5);
  assert.equal(parseAmount('1,250'), 1250);
  assert.equal(parseAmount(''), 0);
  assert.equal(parseAmount('abc'), 0);
  assert.equal(parseAmount('-300'), -300);
});

test('all supported currencies are present', () => {
  const codes = ['INR', 'USD', 'EUR', 'GBP', 'AED', 'JPY'];
  for (const code of codes) {
    assert.equal(getCurrencyMeta(code).code, code);
  }
});
