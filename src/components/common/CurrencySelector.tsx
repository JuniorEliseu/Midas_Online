import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppStore } from '@/store/useAppStore';
import type { BaseCurrency } from '@/types';
import { ChevronDown, Check, X } from 'lucide-react';

interface CurrencyOption {
  code: BaseCurrency;
  label: string;
  symbol: string;
  flag: string;
}

const CURRENCIES: CurrencyOption[] = [
  { code: 'BRL', label: 'Real Brasileiro', symbol: 'R$', flag: '🇧🇷' },
  { code: 'USD', label: 'Dólar Comercial', symbol: '$', flag: '🇺🇸' },
  { code: 'USDC', label: 'Dólar Cripto', symbol: '$', flag: '🪙' },
  { code: 'EUR', label: 'Euro Europeu', symbol: '€', flag: '🇪🇺' },
];

export const CurrencySelector: React.FC = () => {
  const { baseCurrency, setBaseCurrency } = useAppStore();
  const [isOpen, setIsOpen] = useState(false);

  const currentOption = CURRENCIES.find((c) => c.code === baseCurrency) || CURRENCIES[0];

  const handleSelect = (code: BaseCurrency) => {
    setBaseCurrency(code);
    setIsOpen(false);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  const handleToggle = () => {
    setIsOpen((prev) => !prev);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(8);
    }
  };

  return (
    <>
      {/* 1. Versão Desktop (Segmented Control Horizontal) */}
      <div className="hidden md:flex items-center bg-gray-100 dark:bg-[#121212] rounded-lg p-1 border border-gray-200 dark:border-[#1A1A1A]">
        <span className="text-[10px] text-gray-400 font-semibold px-1.5">Base:</span>
        {CURRENCIES.map((curr) => {
          const isSelected = baseCurrency === curr.code;
          return (
            <button
              key={curr.code}
              onClick={() => handleSelect(curr.code)}
              className={`px-2 py-0.5 text-xs font-semibold rounded-md transition-all select-none ${
                isSelected
                  ? 'bg-brand-primary text-white shadow-sm'
                  : 'text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white'
              }`}
              title={`Definir ${curr.label} como moeda base`}
            >
              {curr.code}
            </button>
          );
        })}
      </div>

      {/* 2. Versão Mobile (Botão Compacto + Modal Flutuante Centralizado) */}
      <div className="relative md:hidden">
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={isOpen}
          aria-haspopup="dialog"
          className={`flex items-center gap-1.5 h-9 px-2.5 rounded-lg border text-xs font-bold transition-all select-none active:scale-95 ${
            isOpen
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-500 shadow-sm'
              : 'bg-gray-100 dark:bg-[#121212] border-gray-200 dark:border-[#1A1A1A] text-gray-700 dark:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-[#1a1a1a]'
          }`}
          title="Alterar moeda base de exibição"
        >
          <span className="text-sm leading-none" role="img" aria-label={currentOption.label}>
            {currentOption.flag}
          </span>
          <span className="tracking-tight text-[11px] font-extrabold">{currentOption.code}</span>
          <ChevronDown
            className={`w-3 h-3 text-gray-400 transition-transform duration-200 ${
              isOpen ? 'rotate-180 text-amber-500' : ''
            }`}
          />
        </button>

        {/* Modal Flutuante Centralizado no Document Body */}
        {isOpen && typeof document !== 'undefined' && createPortal(
          <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4">
            {/* Backdrop escuro com blur */}
            <div
              className="fixed inset-0 bg-black/75 backdrop-blur-sm transition-opacity"
              onClick={() => setIsOpen(false)}
            />

            <div className="relative w-full max-w-xs rounded-2xl bg-white dark:bg-[#141414] border border-gray-200 dark:border-[#222222] shadow-2xl overflow-hidden z-10 animate-in fade-in zoom-in-95 duration-200 my-auto">
              <div className="flex items-center justify-between px-4 py-3.5 border-b border-gray-200 dark:border-[#222222] bg-gray-50/70 dark:bg-[#181818]">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-3.5 bg-amber-500 rounded-full" />
                  <span className="text-xs font-bold uppercase tracking-wider text-gray-900 dark:text-gray-100">
                    Moeda Base do App
                  </span>
                </div>
                <button
                  onClick={() => setIsOpen(false)}
                  className="p-1 rounded-lg text-gray-400 hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#222222]"
                  aria-label="Fechar"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2 space-y-1">
                {CURRENCIES.map((curr) => {
                  const isSelected = baseCurrency === curr.code;
                  return (
                    <button
                      key={curr.code}
                      onClick={() => handleSelect(curr.code)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-left transition-all ${
                        isSelected
                          ? 'bg-amber-500/15 text-amber-400 font-bold border border-amber-500/30'
                          : 'text-gray-700 dark:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1C1C1C] border border-transparent'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="text-2xl flex-shrink-0">{curr.flag}</span>
                        <div>
                          <div className="font-bold text-sm leading-none flex items-center gap-1.5">
                            {curr.code}
                            <span className="text-xs text-gray-400 font-normal">({curr.symbol})</span>
                          </div>
                          <div className="text-[11px] text-gray-400 mt-0.5">{curr.label}</div>
                        </div>
                      </div>
                      {isSelected && (
                        <Check className="w-5 h-5 text-amber-500 flex-shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>,
          document.body
        )}
      </div>
    </>
  );
};
