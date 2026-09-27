
import { useAppStore, type ActiveTab } from '@/store/useAppStore';
import { auth } from '@/services/firebase';
import { LayoutDashboard, Wallet, ArrowLeftRight, Vault, TrendingUp, ShieldCheck, Sparkles, Trash2, Calendar, LogOut, Users, Tags, Target, Coins, RotateCcw } from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { activeTab, setActiveTab } = useAppStore();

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

  return (
    <aside className="w-full md:w-64 flex-shrink-0 bg-[#0f0f0f] border-r border-[#1f1f1f] flex flex-col justify-between md:sticky md:top-16 md:h-[calc(100vh-4rem)] z-30">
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
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-[#1a1a1a] text-white'
                    : 'text-gray-400 hover:bg-[#151515] hover:text-gray-200'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className={isActive ? 'text-white' : 'text-gray-400'}>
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

      {/* Caixa de Informação do Projeto */}
      <div className="p-4 border-t border-gray-200 dark:border-dark-border space-y-3 bg-white/30 dark:bg-dark-card/30">
        <button
          onClick={() => auth.signOut()}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-xs font-bold text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Sair da Conta (Logout)
        </button>

        <div className="p-3.5 rounded-xl bg-gradient-to-br from-amber-500/10 via-yellow-500/5 to-transparent border border-amber-500/20">
          <div className="flex items-center gap-2 text-amber-500 font-semibold text-xs mb-1.5">
            <Sparkles className="w-4 h-4 text-amber-400 animate-spin" style={{ animationDuration: '6s' }} />
            <span>App Sincronizado</span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
            Seus dados agora são armazenados de forma segura na nuvem usando Firebase Firestore!
          </p>
        </div>
      </div>
    </aside>
  );
};
