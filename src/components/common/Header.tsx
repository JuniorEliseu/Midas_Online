import React from 'react';
import { useAppStore } from '@/store/useAppStore';
import { Eye, EyeOff, Sun, Moon, Wifi, WifiOff, RefreshCw, TrendingUp, TrendingDown, Menu, X } from 'lucide-react';
import { formatPercentage } from '@/utils/formatters';
import { CurrencySelector } from './CurrencySelector';

export const Header: React.FC = () => {
  const {
    theme,
    toggleTheme,
    privacyMode,
    togglePrivacyMode,
    quotes,
    quotesChange24h,
    isOffline,
    isRefreshingRates,
    refreshRates,
    quotesSource,
    isMobileMenuOpen,
    toggleMobileMenu
  } = useAppStore();

  // Principais ativos monitorados no Ticker ao vivo
  const tickerItems = [
    { symbol: 'USD', rate: quotes.USD || 5.50, change: quotesChange24h.USD || 0, prefix: 'R$' },
    { symbol: 'EUR', rate: quotes.EUR || 6.05, change: quotesChange24h.EUR || 0, prefix: 'R$' },
    { symbol: 'BTC', rate: quotes.BTC || 345000, change: quotesChange24h.BTC || 0, prefix: 'R$' },
    { symbol: 'ETH', rate: quotes.ETH || 17875, change: quotesChange24h.ETH || 0, prefix: 'R$' },
    { symbol: 'SOL', rate: quotes.SOL || 825, change: quotesChange24h.SOL || 0, prefix: 'R$' },
  ];

  const handleToggleMenu = () => {
    toggleMobileMenu();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  const handleTogglePrivacy = () => {
    togglePrivacyMode();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(12);
    }
  };

  const handleToggleTheme = () => {
    toggleTheme();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0A0A0A]/95 backdrop-blur-md border-b border-gray-200 dark:border-[#1A1A1A] pt-[var(--safe-area-top)] transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-2.5 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 sm:h-16 gap-1.5 sm:gap-4">
          {/* Logo / Título + Botão de Menu Mobile */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              onClick={handleToggleMenu}
              className="md:hidden p-2 -ml-1 text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-[#1A1A1A] rounded-lg transition-colors focus:outline-none active:scale-95"
              aria-label={isMobileMenuOpen ? 'Fechar Menu Lateral' : 'Abrir Menu Lateral'}
            >
              {isMobileMenuOpen ? (
                <X className="w-5 h-5 text-amber-500" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </button>

            <div className="w-8 h-8 sm:w-10 sm:h-10 flex-shrink-0 rounded-xl bg-gradient-to-br from-amber-500 via-yellow-500 to-amber-600 flex items-center justify-center shadow-md text-gray-950 font-black text-lg sm:text-2xl tracking-tighter">
              M
            </div>
            <div className="flex flex-col justify-center min-w-0">
              <h1 className="text-base sm:text-xl font-black tracking-tight text-gray-900 dark:text-white leading-none">
                Midas
              </h1>
              <p className="hidden sm:block text-[8px] sm:text-[8.5px] uppercase font-bold tracking-[0.2em] text-amber-500 dark:text-amber-400 whitespace-nowrap leading-none mt-1">
                Wealth & DeFi Tracker
              </p>
            </div>
          </div>

          {/* Ticker de Cotações Ao Vivo (Apenas em telas médias/grandes) */}
          <div className="hidden lg:flex items-center gap-4 overflow-x-auto py-1.5 px-3 bg-gray-50 dark:bg-[#121212] rounded-lg border border-gray-200/60 dark:border-[#1A1A1A] text-xs">
            <div className="flex items-center gap-1 text-gray-500 font-semibold border-r border-gray-200 dark:border-[#222222] pr-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
              <span>Mercado 24h:</span>
            </div>
            {tickerItems.map((item) => {
              const isPositive = item.change >= 0;
              return (
                <div key={item.symbol} className="flex items-center gap-1.5 font-medium whitespace-nowrap">
                  <span className="text-gray-700 dark:text-gray-300 font-bold">{item.symbol}:</span>
                  <span className="text-gray-900 dark:text-gray-100">
                    {item.symbol === 'BTC' || item.symbol === 'ETH'
                      ? `R$ ${(item.rate / 1000).toFixed(1)}k`
                      : `R$ ${item.rate.toFixed(2)}`}
                  </span>
                  <span className={`flex items-center text-[10px] ${isPositive ? 'text-emerald-500' : 'text-rose-500'}`}>
                    {isPositive ? <TrendingUp className="w-2.5 h-2.5 mr-0.5" /> : <TrendingDown className="w-2.5 h-2.5 mr-0.5" />}
                    {formatPercentage(item.change)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Controles do Sistema: Moeda + Privacidade + Tema */}
          <div className="flex items-center gap-1.5 sm:gap-2.5 flex-shrink-0">
            {/* Badge de Status da Conexão / Fallback Offline */}
            <div 
              title={`Fonte: ${quotesSource}`}
              className={`hidden sm:flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-medium border whitespace-nowrap ${
                isOffline
                  ? 'bg-amber-500/10 text-amber-500 border-amber-500/30'
                  : 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
              }`}
            >
              {isOffline ? <WifiOff className="w-3.5 h-3.5 text-amber-500 flex-shrink-0" /> : <Wifi className="w-3.5 h-3.5 text-emerald-500 flex-shrink-0" />}
              <span>{isOffline ? 'Offline' : 'API Ao Vivo'}</span>
              <button
                onClick={() => refreshRates()}
                disabled={isRefreshingRates}
                className="ml-1 hover:opacity-75 transition-opacity"
                title="Atualizar cotações agora"
              >
                <RefreshCw className={`w-3 h-3 ${isRefreshingRates ? 'animate-spin text-brand-primary' : ''}`} />
              </button>
            </div>

            {/* Seletor de Moeda Base (Adaptativo Mobile Dropdown / Desktop Segmented) */}
            <CurrencySelector />

            {/* Botão de Modo Privacidade */}
            <button
              onClick={handleTogglePrivacy}
              className={`h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg border transition-all active:scale-95 ${
                privacyMode
                  ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 shadow-sm'
                  : 'bg-gray-100 dark:bg-[#121212] border-gray-200 dark:border-[#1A1A1A] text-gray-600 dark:text-gray-300 hover:text-amber-500 dark:hover:text-amber-400 hover:bg-gray-200/60 dark:hover:bg-[#1a1a1a]'
              }`}
              title={privacyMode ? 'Exibir valores (Modo Privacidade Ativado)' : 'Ocultar valores (Ativar Privacidade)'}
              aria-label={privacyMode ? 'Exibir valores financeiros' : 'Ocultar valores financeiros'}
            >
              {privacyMode ? <EyeOff className="w-4 h-4 sm:w-5 sm:h-5 text-amber-500" /> : <Eye className="w-4 h-4 sm:w-5 sm:h-5" />}
            </button>

            {/* Alternador de Tema Claro / Escuro */}
            <button
              onClick={handleToggleTheme}
              className="h-9 w-9 sm:h-10 sm:w-10 flex items-center justify-center rounded-lg bg-gray-100 dark:bg-[#121212] border border-gray-200 dark:border-[#1A1A1A] text-gray-600 dark:text-gray-300 transition-all hover:bg-gray-200/60 dark:hover:bg-[#1A1A1A] active:scale-95"
              title={theme === 'dark' ? 'Alternar para Modo Claro' : 'Alternar para Modo Escuro Premium'}
              aria-label={theme === 'dark' ? 'Ativar Modo Claro' : 'Ativar Modo Escuro'}
            >
              {theme === 'dark' ? <Sun className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400" /> : <Moon className="w-4 h-4 sm:w-5 sm:h-5 text-indigo-400" />}
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};

