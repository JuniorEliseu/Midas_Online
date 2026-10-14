import React from 'react';
import { useAppStore, type ActiveTab } from '@/store/useAppStore';
import { auth } from '@/services/firebase';
import { LayoutDashboard, Wallet, ArrowLeftRight, Vault, TrendingUp, ShieldCheck, Sparkles, Calendar, LogOut, Users, Tags, Target, Coins, RotateCcw, X } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab, isMobileMenuOpen, setMobileMenuOpen } = useAppStore();

  const navItems: Array<{ id: ActiveTab; label: string; icon: React.ReactNode; badge?: string }> = [
    { id: 'dashboard', label: 'Dashboard Principal', icon: <LayoutDashboard className="w-5 h-5" /> },
    { id: 'accounts', label: 'Contas & Carteiras', icon: <Wallet className="w-5 h-5" /> },
    { id: 'transactions', label: 'Lançamentos', icon: <ArrowLeftRight className="w-5 h-5" /> },
    { id: 'goals', label: 'Caixinhas', icon: <Vault className="w-5 h-5" /> },
    { id: 'investments', label: 'Investimentos', icon: <TrendingUp className="w-5 h-5" />, badge: 'DeFi Pro' },
    { id: 'crypto_rotation', label: 'Crypto Rotation', icon: <RotateCcw className="w-5 h-5 text-blue-500" />, badge: 'Quant' },
    { id: 'dca', label: 'Gestão de DCA', icon: <Target className="w-5 h-5 text-indigo-500" />, badge: 'Novo' },
    { id: 'fixed_expenses', label: 'Gastos Fixos', icon: <Calendar className="w-5 h-5" /> },
    { id: 'settings', label: 'Segurança', icon: <ShieldCheck className="w-5 h-5" /> },
    { id: 'categories', label: 'Categorias', icon: <Tags className="w-5 h-5" /> },
    { id: 'custom_cryptos', label: 'Criptomoedas', icon: <Coins className="w-5 h-5 text-amber-500" />, badge: 'Custom' },
    { id: 'family', label: 'Família', icon: <Users className="w-5 h-5" /> }
  ];

  const renderNavContent = () => (
    <>
      <div className="flex-1 overflow-y-auto px-2 py-4 space-y-1 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-800">
        <div className="px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
          Workspaces
        </div>
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const isConfigStart = item.id === 'settings';
          return (
            <div key={item.id}>
              {isConfigStart && (
                <div className="pt-3 mt-3 mb-2 border-t border-[#1f1f1f] px-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
                    Ajustes & Sistema
                  </span>
                </div>
              )}
              <button
                onClick={() => {
                  setActiveTab(item.id);
                  if (typeof navigator !== 'undefined' && navigator.vibrate) {
                    navigator.vibrate(8);
                  }
                }}
                className={`w-full flex items-center justify-between px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#1a1a1a] text-white shadow-sm border border-amber-500/20'
                    : 'text-gray-400 hover:bg-[#151515] hover:text-gray-200 active:scale-[0.98]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-amber-400' : 'text-gray-400'}>
                    {item.icon}
                  </span>
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-800 text-gray-300 font-semibold border border-gray-700">
                    {item.badge}
                  </span>
                )}
              </button>
            </div>
          );
        })}
      </div>

      {/* Caixa de Informação do Projeto e Logout */}
      <div className="p-4 border-t border-[#1f1f1f] space-y-3 bg-[#0a0a0a]/50">
        <button
          onClick={() => auth.signOut()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-300 bg-gray-800/80 hover:bg-gray-700 active:bg-gray-600 transition-colors border border-gray-700/50"
        >
          <LogOut className="w-4 h-4 text-rose-400" />
          Sair da Conta (Logout)
        </button>

        <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-yellow-500/5 to-transparent border border-amber-500/20">
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs mb-1.5">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span>App Sincronizado</span>
          </div>
          <p className="text-[11px] text-gray-400 leading-relaxed">
            Seus dados são armazenados e sincronizados em tempo real no Firebase Firestore.
          </p>
        </div>
      </div>
    </>
  );

  return (
    <>
      {/* 1. Sidebar Desktop (Fixa e Idêntica à Original) */}
      <aside className="hidden md:flex w-64 flex-shrink-0 bg-[#0f0f0f] border-r border-[#1f1f1f] flex-col justify-between sticky top-[calc(4rem+var(--safe-area-top))] h-[calc(100vh-4rem-var(--safe-area-top))] z-30">
        {renderNavContent()}
      </aside>

      {/* 2. Drawer Mobile (Off-canvas responsivo para Celular com Safe Area) */}
      <div
        onClick={() => setMobileMenuOpen(false)}
        className={`fixed inset-0 bg-black/80 backdrop-blur-sm z-50 md:hidden transition-opacity duration-300 ${
          isMobileMenuOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      />

      <aside
        className={`fixed top-0 bottom-0 left-0 w-[290px] max-w-[85vw] bg-[#0f0f0f] border-r border-[#1f1f1f] z-50 flex flex-col justify-between transition-transform duration-300 ease-in-out md:hidden shadow-2xl pt-[var(--safe-area-top)] pb-[var(--safe-area-bottom)] ${
          isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Cabeçalho do Drawer */}
        <div className="flex items-center justify-between p-4 border-b border-[#1f1f1f]">
          <div className="flex items-center gap-2.5">
            <img
              src="/logo.png"
              alt="Midas Logo"
              className="w-8 h-8 object-contain flex-shrink-0 filter drop-shadow-[0_2px_6px_rgba(245,158,11,0.25)] select-none pointer-events-none"
            />
            <div>
              <h2 className="text-sm font-black text-white leading-tight">Midas</h2>
              <p className="text-[7.5px] uppercase tracking-wider text-amber-400 font-bold">Menu & Módulos</p>
            </div>
          </div>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-[#1a1a1a] transition-colors"
            aria-label="Fechar Menu"
          >
            <X className="w-5 h-5 text-gray-400 hover:text-amber-400" />
          </button>
        </div>

        {renderNavContent()}
      </aside>
    </>
  );
};
