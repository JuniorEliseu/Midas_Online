import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatCurrency,
  formatPercentage,
  formatDate,
  getCurrencySymbol,
  formatCompactNumber,
  getLocalDateString,
  isYieldTransaction,
} from '@/utils/formatters';

describe('utils/formatters', () => {
  describe('formatCurrency', () => {
    it('masks values when privacyMode is true', () => {
      assert.equal(formatCurrency(100, 'BRL', true), 'R$ •••••••');
      assert.equal(formatCurrency(100, 'USD', true), '$ •••••••');
      assert.equal(formatCurrency(100, 'USDC', true), 'USDC •••••••');
      assert.equal(formatCurrency(100, 'EUR', true), '€ •••••••');
      assert.equal(formatCurrency(100, 'BTC', true), '₿ •••••••');
      assert.equal(formatCurrency(100, 'ETH', true), 'Ξ •••••••');
      assert.equal(formatCurrency(100, 'SOL', true), '◎ •••••••');
      assert.equal(formatCurrency(100, 'XYZ', true), '$ •••••••');
    });

    it('formats crypto currencies with expected symbols and decimals', () => {
      const btc = formatCurrency(0.123456, 'BTC', false);
      assert.ok(btc.startsWith('₿ '));
      assert.ok(btc.endsWith(' BTC'));

      const eth = formatCurrency(1.5, 'ETH', false);
      assert.ok(eth.startsWith('Ξ '));
      assert.ok(eth.endsWith(' ETH'));

      const sol = formatCurrency(10.25, 'SOL', false);
      assert.ok(sol.startsWith('◎ '));
      assert.ok(sol.endsWith(' SOL'));
    });

    it('formats fiat currencies and falls back on invalid currency codes', () => {
      const brl = formatCurrency(1234.56);
      assert.ok(brl.includes('1.234,56'));

      const usdc = formatCurrency(50, 'USDC');
      assert.ok(usdc.includes('50,00'));

      const invalid = formatCurrency(42.5, 'INVALID_CODE');
      assert.equal(invalid, 'INVALID_CODE 42.50');
    });
  });

  describe('formatPercentage', () => {
    it('formats positive, negative, zero and NaN values', () => {
      assert.equal(formatPercentage(NaN), '0,00%');
      assert.equal(formatPercentage(5.5), '+5,50%');
      assert.equal(formatPercentage(-2.3), '-2,30%');
      assert.equal(formatPercentage(0), '0,00%');
    });
  });

  describe('formatDate', () => {
    it('formats ISO date strings and handles empty or malformed inputs', () => {
      assert.equal(formatDate(''), 'Data não informada');
      assert.equal(formatDate('2026-12-06'), '06 Dez 2026');
      assert.equal(formatDate('2026-01-15T12:00:00Z'), '15 Jan 2026');
      assert.equal(formatDate('invalid'), 'invalid');
    });
  });

  describe('getCurrencySymbol', () => {
    it('returns mapped currency symbols and defaults to $', () => {
      assert.equal(getCurrencySymbol('BRL'), 'R$');
      assert.equal(getCurrencySymbol('USD'), '$');
      assert.equal(getCurrencySymbol('USDC'), 'USDC');
      assert.equal(getCurrencySymbol('EUR'), '€');
      assert.equal(getCurrencySymbol('BTC'), '₿');
      assert.equal(getCurrencySymbol('ETH'), 'Ξ');
      assert.equal(getCurrencySymbol('SOL'), '◎');
      assert.equal(getCurrencySymbol('OTHER'), '$');
    });
  });

  describe('formatCompactNumber', () => {
    it('formats billions, millions, thousands, small numbers and privacyMode', () => {
      assert.equal(formatCompactNumber(5000, true), '••••');
      assert.equal(formatCompactNumber(2_500_000_000), '2.5B');
      assert.equal(formatCompactNumber(1_200_000), '1.2M');
      assert.equal(formatCompactNumber(15_500), '15.5K');
      assert.equal(formatCompactNumber(950.25), '950,25');
    });
  });

  describe('getLocalDateString', () => {
    it('formats date as YYYY-MM-DD', () => {
      const d = new Date(2026, 2, 9); // March 9, 2026
      assert.equal(getLocalDateString(d), '2026-03-09');
    });
  });

  describe('isYieldTransaction', () => {
    it('detects yield categories, partial keywords, and descriptions while excluding pure investments', () => {
      assert.equal(isYieldTransaction(null as any), false);
      assert.equal(isYieldTransaction({ category: 'Rendimentos' }), true);
      assert.equal(isYieldTransaction({ category: 'Dividendos' }), true);
      assert.equal(isYieldTransaction({ category: 'Coleta de Pool' }), true);
      assert.equal(isYieldTransaction({ category: 'Meus Proventos Extras' }), true);
      assert.equal(isYieldTransaction({ category: 'Investimentos' }), false);
      assert.equal(isYieldTransaction({ category: 'Saque de Investimento' }), false);
      assert.equal(isYieldTransaction({ category: 'Outros', description: 'Harvest de Uniswap' }), true);
      assert.equal(isYieldTransaction({ category: 'Outros', description: 'Lucro no encerramento da pool' }), true);
      assert.equal(isYieldTransaction({ category: 'Mercado', description: 'Compras do mês' }), false);
    });
  });
});
