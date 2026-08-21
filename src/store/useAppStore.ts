import { create } from 'zustand';
import type { BaseCurrency } from '@/types';
import { fetchLiveRates } from '@/services/api';

export type ActiveTab = 'dashboard' | 'accounts' | 'transactions' | 'goals' | 'investments' | 'settings' | 'fixed_expenses' | 'family' | 'categories' | 'dca';
export type ThemeMode = 'dark' | 'light';

interface AppState {
  theme: ThemeMode;
  baseCurrency: BaseCurrency;
  privacyMode: boolean;
  activeTab: ActiveTab;
  liveQuotes: Record<string, number>;
  quotes: Record<string, number>;
  quotesChange24h: Record<string, number>;
  quotesUpdated: number;
  isOffline: boolean;
  quotesSource: string;
  isRefreshingRates: boolean;
  activeHouseholdId: string | null;

  // Manual Pricing
  manualPricingEnabled: boolean;
  manualQuotes: Record<string, number>;

  // Actions
  toggleTheme: () => void;
  setBaseCurrency: (currency: BaseCurrency) => void;
  togglePrivacyMode: () => void;
  setActiveTab: (tab: ActiveTab) => void;
  refreshRates: () => Promise<void>;
  initTheme: () => void;
  setActiveHouseholdId: (id: string | null) => void;
  setManualPricingEnabled: (enabled: boolean) => void;
  updateManualQuote: (asset: string, price: number) => void;
}

const initialLiveQuotes = { BRL: 1, USD: 5.50, USDC: 5.50, EUR: 6.05, BTC: 345000, ETH: 17875, SOL: 825 };
const initialManualEnabled = localStorage.getItem('midas_manual_pricing') === 'true';
const initialManualQuotes = JSON.parse(localStorage.getItem('midas_manual_quotes') || '{"BTC":60000,"ETH":2500,"SOL":140,"USD":5.50,"USDC":5.50}');

const initialEffectiveQuotes = { ...initialLiveQuotes };
if (initialManualEnabled) {
  const usdcRate = initialLiveQuotes['USDC'] || 1;
  ['BTC', 'ETH', 'SOL'].forEach(asset => {
    if (initialManualQuotes[asset]) initialEffectiveQuotes[asset] = initialManualQuotes[asset] * usdcRate;
  });
}

export const useAppStore = create<AppState>((set, get) => ({
  theme: 'dark',
  baseCurrency: (localStorage.getItem('midas_base_currency') as BaseCurrency) || 'BRL',
  privacyMode: localStorage.getItem('midas_privacy') === 'true',
  activeTab: 'dashboard',
  liveQuotes: initialLiveQuotes,
  quotes: initialEffectiveQuotes,
  quotesChange24h: { BRL: 0, USD: 0.25, USDC: 0.05, EUR: -0.15, BTC: 3.45, ETH: 2.15, SOL: 6.80 },
  quotesUpdated: Date.now(),
  isOffline: !navigator.onLine,
  quotesSource: 'Carregando...',
  isRefreshingRates: false,
  activeHouseholdId: null,

  manualPricingEnabled: initialManualEnabled,
  manualQuotes: initialManualQuotes,

  toggleTheme: () => {
    const nextTheme = get().theme === 'dark' ? 'light' : 'dark';
    set({ theme: nextTheme });
    localStorage.setItem('midas_theme', nextTheme);
    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  initTheme: () => {
    const saved = localStorage.getItem('midas_theme') as ThemeMode;
    const theme: ThemeMode = saved ? saved : 'dark';
    set({ theme });
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  },

  setBaseCurrency: (baseCurrency: BaseCurrency) => {
    localStorage.setItem('midas_base_currency', baseCurrency);
    set({ baseCurrency });
  },

  togglePrivacyMode: () => {
    const next = !get().privacyMode;
    localStorage.setItem('midas_privacy', next ? 'true' : 'false');
    set({ privacyMode: next });
  },

  setActiveTab: (activeTab: ActiveTab) => {
    set({ activeTab });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  },

  refreshRates: async () => {
    set({ isRefreshingRates: true });
    try {
      const res = await fetchLiveRates();
      const st = get();
      const newLiveQuotes = res.rates;
      const effective = { ...newLiveQuotes };
      if (st.manualPricingEnabled) {
        const usdcRate = newLiveQuotes['USDC'] || 1;
        ['BTC', 'ETH', 'SOL'].forEach(asset => {
          if (st.manualQuotes[asset]) effective[asset] = st.manualQuotes[asset] * usdcRate;
        });
      }
      
      set({
        liveQuotes: newLiveQuotes,
        quotes: effective,
        quotesChange24h: res.change24h,
        quotesUpdated: res.timestamp,
        isOffline: res.isOffline,
        quotesSource: res.source,
      });
    } finally {
      set({ isRefreshingRates: false });
    }
  },

  setActiveHouseholdId: (activeHouseholdId: string | null) => {
    set({ activeHouseholdId });
  },

  setManualPricingEnabled: (enabled: boolean) => {
    localStorage.setItem('midas_manual_pricing', enabled ? 'true' : 'false');
    const st = get();
    const effective = { ...st.liveQuotes };
    if (enabled) {
      const usdcRate = st.liveQuotes['USDC'] || 1;
      ['BTC', 'ETH', 'SOL'].forEach(asset => {
        if (st.manualQuotes[asset]) effective[asset] = st.manualQuotes[asset] * usdcRate;
      });
    }
    set({ manualPricingEnabled: enabled, quotes: effective });
  },

  updateManualQuote: (asset: string, price: number) => {
    const current = get().manualQuotes;
    const next = { ...current, [asset]: price };
    localStorage.setItem('midas_manual_quotes', JSON.stringify(next));
    
    const st = get();
    const effective = { ...st.liveQuotes };
    if (st.manualPricingEnabled) {
      const usdcRate = st.liveQuotes['USDC'] || 1;
      ['BTC', 'ETH', 'SOL'].forEach(a => {
        const val = a === asset ? price : next[a];
        if (val) effective[a] = val * usdcRate;
      });
    }
    
    set({ manualQuotes: next, quotes: effective });
  }
}));
