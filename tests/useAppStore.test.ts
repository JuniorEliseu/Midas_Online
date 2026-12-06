import './setup-globals.mjs';
import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { classListSet, styleProps, scrollCalls, resetBrowserMocks } from './setup-globals.mjs';
import { useAppStore } from '@/store/useAppStore';

describe('store/useAppStore', () => {
  const originalFetch = globalThis.fetch;

  beforeEach(() => {
    resetBrowserMocks();
  });

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('manages theme, hue, baseCurrency, privacyMode, and mobile menu', () => {
    const store = useAppStore.getState();

    localStorage.setItem('midas_theme', 'light');
    localStorage.setItem('midas_theme_hue', '120');
    store.initTheme();
    assert.equal(useAppStore.getState().theme, 'light');
    assert.equal(classListSet.has('dark'), false);
    assert.equal(styleProps.get('--theme-hue'), '120');

    store.toggleTheme();
    assert.equal(useAppStore.getState().theme, 'dark');
    assert.equal(classListSet.has('dark'), true);
    assert.equal(localStorage.getItem('midas_theme'), 'dark');

    store.toggleTheme();
    assert.equal(useAppStore.getState().theme, 'light');
    assert.equal(classListSet.has('dark'), false);

    store.setThemeHue(200);
    assert.equal(useAppStore.getState().themeHue, 200);
    assert.equal(localStorage.getItem('midas_theme_hue'), '200');

    store.setBaseCurrency('USD');
    assert.equal(useAppStore.getState().baseCurrency, 'USD');
    assert.equal(localStorage.getItem('midas_base_currency'), 'USD');

    const prevPrivacy = useAppStore.getState().privacyMode;
    store.togglePrivacyMode();
    assert.equal(useAppStore.getState().privacyMode, !prevPrivacy);

    store.setMobileMenuOpen(true);
    assert.equal(useAppStore.getState().isMobileMenuOpen, true);
    store.toggleMobileMenu();
    assert.equal(useAppStore.getState().isMobileMenuOpen, false);

    store.setActiveTab('transactions');
    assert.equal(useAppStore.getState().activeTab, 'transactions');
    assert.equal(scrollCalls.length > 0, true);

    store.setActiveHouseholdId('household-123');
    assert.equal(useAppStore.getState().activeHouseholdId, 'household-123');
  });

  it('adds, updates, and removes custom cryptos with localStorage persistence', () => {
    const store = useAppStore.getState();
    store.addCustomCrypto({ id: 'c1', symbol: 'LINK', name: 'Chainlink', network: 'ETH', addedAt: 100 });
    assert.equal(useAppStore.getState().customCryptos.length, 1);

    store.updateCustomCrypto({ id: 'c1', symbol: 'LINK', name: 'Chainlink v2', network: 'ARB', addedAt: 100 });
    assert.equal(useAppStore.getState().customCryptos[0].name, 'Chainlink v2');

    store.removeCustomCrypto('c1');
    assert.equal(useAppStore.getState().customCryptos.length, 0);
  });

  it('applies manual pricing and updates quotes for default and custom cryptos', () => {
    const store = useAppStore.getState();
    store.addCustomCrypto({ id: 'c2', symbol: 'AVAX', name: 'Avalanche', network: 'AVAX', addedAt: 200 });

    store.updateManualQuote('BTC', 70000);
    store.updateManualQuote('AVAX', 40);
    store.setManualPricingEnabled(true);

    const state = useAppStore.getState();
    const usdcRate = state.liveQuotes.USDC || 1;
    assert.equal(state.manualPricingEnabled, true);
    assert.equal(state.quotes.BTC, 70000 * usdcRate);
    assert.equal(state.quotes.AVAX, 40 * usdcRate);

    store.setManualPricingEnabled(false);
    assert.equal(useAppStore.getState().manualPricingEnabled, false);
    assert.equal(useAppStore.getState().quotes.BTC, state.liveQuotes.BTC);

    store.removeCustomCrypto('c2');
  });

  it('refreshes live rates and merges manual quotes when enabled', async () => {
    globalThis.fetch = (async (url: string) => {
      if (url.includes('awesomeapi')) {
        return {
          ok: true,
          json: async () => ({ USDBRL: { bid: '6.00', pctChange: '0.2' }, EURBRL: { bid: '6.50', pctChange: '0.1' } }),
        } as Response;
      }
      return {
        ok: true,
        json: async () => ([
          { symbol: 'BTCBRL', price: '400000' },
          { symbol: 'ETHBRL', price: '15000' },
          { symbol: 'SOLBRL', price: '900' },
        ]),
      } as Response;
    }) as typeof fetch;

    const store = useAppStore.getState();
    store.updateManualQuote('BTC', 80000);
    store.setManualPricingEnabled(true);

    await store.refreshRates();
    const state = useAppStore.getState();
    assert.equal(state.isRefreshingRates, false);
    assert.equal(state.liveQuotes.USD, 6.0);
    assert.equal(state.quotes.BTC, 80000 * 6.0);
  });
});
