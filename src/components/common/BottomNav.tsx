import React from 'react';
import { useAppStore, type ActiveTab } from '@/store/useAppStore';
import { LayoutDashboard, Wallet, ArrowLeftRight, Vault, Grid, Sparkles } from 'lucide-react';

export const BottomNav: React.FC = () => {
  const { activeTab, setActiveTab, toggleMobileMenu, isMobileMenuOpen } = useAppStore();

  const primaryTabs: Array<{ id: ActiveTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: 'Início', icon: LayoutDashboard },
    { id: 'transactions', label: 'Lançamentos', icon: ArrowLeftRight },
    { id: 'accounts', label: 'Contas', icon: Wallet },
    { id: 'goals', label: 'Metas', icon: Vault },
  ];

  const isOtherActive = !primaryTabs.some(t => t.id === activeTab);

  const handleTabClick = (tabId: ActiveTab) => {
    setActiveTab(tabId);
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(8);
    }
  };

  const handleMenuClick = () => {
    toggleMobileMenu();
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(10);
    }
  };

  return (
    <nav className="fixed bottom-0 inset-x-0 z-40 md:hidden bg-[#0A0A0A]/95 backdrop-blur-xl border-t border-[#1F1F1F] px-2 py-1.5 pb-[max(0.5rem,var(--safe-area-bottom))] shadow-2xl">
      <div className="flex items-center justify-around max-w-md mx-auto">
        {primaryTabs.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;

          return (
            <button
              key={tab.id}
              onClick={() => handleTabClick(tab.id)}
              className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-200 ${
                isActive
                  ? 'text-amber-400 font-semibold'
                  : 'text-gray-400 hover:text-gray-200 active:scale-95'
              }`}
            >
              <div className={`relative p-1 rounded-lg transition-colors ${
                isActive ? 'bg-amber-500/15 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.25)]' : ''
              }`}>
                <Icon className="w-5 h-5" />
                {isActive && (
                  <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-amber-400 rounded-full animate-pulse" />
                )}
              </div>
              <span className="text-[10px] mt-0.5 tracking-tight leading-none">
                {tab.label}
              </span>
            </button>
          );
        })}

        {/* Botão Mais / Menus Extras */}
        <button
          onClick={handleMenuClick}
          className={`flex flex-col items-center justify-center flex-1 py-1 px-1 rounded-xl transition-all duration-200 ${
            isMobileMenuOpen || isOtherActive
              ? 'text-amber-400 font-semibold'
              : 'text-gray-400 hover:text-gray-200 active:scale-95'
          }`}
        >
          <div className={`relative p-1 rounded-lg transition-colors ${
            isMobileMenuOpen || isOtherActive ? 'bg-amber-500/15 text-amber-400 shadow-[0_0_12px_rgba(245,158,11,0.25)]' : ''
          }`}>
            {isOtherActive ? (
              <Sparkles className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: '8s' }} />
            ) : (
              <Grid className="w-5 h-5" />
            )}
            {isOtherActive && (
              <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 bg-amber-400 rounded-full" />
            )}
          </div>
          <span className="text-[10px] mt-0.5 tracking-tight leading-none">
            {isOtherActive ? 'Módulo' : 'Mais'}
          </span>
        </button>
      </div>
    </nav>
  );
};
