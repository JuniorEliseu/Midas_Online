import './setup-globals.mjs';
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { resetBrowserMocks } from './setup-globals.mjs';
import { fetchLiveRates, convertCurrency } from '@/services/api';

describe('services/api', () => {
  const originalFetch = globalThis.fetch;
  let originalOnLine = true;

  beforeEach(() => {
    resetBrowserMocks();
    originalOnLine = navigator.onLine;
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: true },
      configurable: true,
      writable: true,
    });
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
    Object.defineProperty(globalThis, 'navigator', {
      value: { onLine: originalOnLine },
      configurable: true,
      writable: true,
    });
  });

  describe('fetchLiveRates', () => {
    it('fetches live rates from AwesomeAPI and Binance and caches them in localStorage', async () => {
      globalThis.fetch = (async (url: string) => {
        if (url.includes('awesomeapi')) {
          return {
            ok: true,
            json: async () => ({
              USDBRL: { bid: '5.80', pctChange: '0.5' },
              EURBRL: { bid: '6.30', pctChange: '-0.2' },
            }),
          } as Response;
        }
        return {
          ok: true,
          json: async () => ([
            { symbol: 'BTCBRL', price: '500000' },
            { symbol: 'ETHBRL', price: '20000' },
            { symbol: 'SOLBRL', price: '1000' },
          ]),
        } as Response;
      }) as typeof fetch;

      const res = await fetchLiveRates();
      assert.equal(res.isOffline, false);
      assert.equal(res.rates.BRL, 1.0);
      assert.equal(res.rates.USD, 5.8);
      assert.equal(res.rates.USDC, 5.8);
      assert.equal(res.rates.EUR, 6.3);
      assert.equal(res.rates.BTC, 500000);
      assert.equal(res.rates.ETH, 20000);
      assert.equal(res.rates.SOL, 1000);
      assert.equal(res.change24h.USD, 0.5);

      const cached = JSON.parse(localStorage.getItem('ratesCache_latest') || '{}');
      assert.equal(cached.rates.USD, 5.8);
    });

    it('falls back to cached rates when navigator.onLine is false', async () => {
      localStorage.setItem(
        'ratesCache_latest',
        JSON.stringify({
          id: 'latest',
          rates: { BRL: 1, USD: 5.2, USDC: 5.2, EUR: 5.7, BTC: 300000, ETH: 15000, SOL: 700 },
          change24h: { BRL: 0, USD: 0.1 },
          timestamp: 123456,
        })
      );

      Object.defineProperty(globalThis, 'navigator', {
        value: { onLine: false },
        configurable: true,
        writable: true,
      });

      const res = await fetchLiveRates();
      assert.equal(res.isOffline, true);
      assert.equal(res.rates.USD, 5.2);
      assert.equal(res.timestamp, 123456);
    });

    it('falls back to default rates when API fails and cache is empty or corrupted', async () => {
      localStorage.setItem('ratesCache_latest', '{bad-json');
      globalThis.fetch = (async () => ({ ok: false })) as unknown as typeof fetch;

      const res = await fetchLiveRates();
      assert.equal(res.isOffline, true);
      assert.equal(res.rates.BRL, 1.0);
      assert.equal(res.rates.USD, 5.5);
      assert.ok(res.source.includes('Valores Padrão'));
    });

    it('falls back to default individual values when API payload omits fields', async () => {
      globalThis.fetch = (async (url: string) => {
        if (url.includes('awesomeapi')) {
          return { ok: true, json: async () => ({}) } as Response;
        }
        return { ok: true, json: async () => [] } as Response;
      }) as typeof fetch;

      const res = await fetchLiveRates();
      assert.equal(res.isOffline, false);
      assert.equal(res.rates.USD, 5.5);
      assert.equal(res.rates.BTC, 345000);
    });
  });

  describe('convertCurrency', () => {
    const rates = { BRL: 1, USD: 5, USDC: 5, BTC: 500000 };

    it('returns original amount when currencies match or amount is 0', () => {
      assert.equal(convertCurrency(100, 'USD', 'USD', rates), 100);
      assert.equal(convertCurrency(0, 'USD', 'BRL', rates), 0);
    });

    it('converts across fiat and crypto currencies via BRL base', () => {
      assert.equal(convertCurrency(10, 'USD', 'BRL', rates), 50);
      assert.equal(convertCurrency(50, 'BRL', 'USD', rates), 10);
      assert.equal(convertCurrency(1, 'BTC', 'USD', rates), 100000);
    });
  });
});
