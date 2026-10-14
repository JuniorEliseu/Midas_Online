import React, { useEffect, Suspense } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { syncUserProfile, processFixedExpenses } from '@/services/db';
import { Header } from '@/components/common/Header';
import { Sidebar } from '@/components/common/Sidebar';
import { BottomNav } from '@/components/common/BottomNav';
import { Dashboard } from '@/features/dashboard/Dashboard';
import { AccountsView } from '@/features/accounts/AccountsView';
import { TransactionsView } from '@/features/transactions/TransactionsView';
import { GoalsView } from '@/features/goals/GoalsView';
import { InvestmentsView } from '@/features/investments/InvestmentsView';
import { FixedExpensesView } from '@/features/fixedExpenses/FixedExpensesView';
import { CategoriesView } from '@/features/categories/CategoriesView';
import { SettingsView } from '@/features/settings/SettingsView';
import { FamilyView } from '@/features/settings/FamilyView';
import { CustomCryptosView } from '@/features/customCryptos/CustomCryptosView';
import { DCAView } from '@/features/dca/DCAView';
import { CryptoRotationView } from '@/features/cryptoRotation/CryptoRotationView';
import { Loader2 } from 'lucide-react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth } from '@/services/firebase';
import { AuthView } from '@/components/auth/AuthView';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';

export function App() {
  const { activeTab, initTheme, refreshRates } = useAppStore();
  const [user, loading, error] = useAuthState(auth);
  const { touchHandlers } = useSwipeGesture();
  useEffect(() => {
    // 1. Inicializa o tema escuro/claro salvo no localStorage
    initTheme();

    // 2. Requisita as cotações das APIs gratuitas (com fallback gracioso em cache se offline)
    refreshRates();
  }, [initTheme, refreshRates]);

  useEffect(() => {
    const initApp = async () => {
      if (user) {
        try {
          await syncUserProfile();
          await processFixedExpenses();
        } catch (err) {
          console.error('Falha ao inicializar perfil/dados:', err);
        }
      }
    };
    initApp();
  }, [user]);

  const renderActiveView = () => {
    switch (activeTab) {
      case 'dashboard':
        return <Dashboard />;
      case 'accounts':
        return <AccountsView />;
      case 'transactions':
        return <TransactionsView />;
      case 'goals':
        return <GoalsView />;
      case 'investments':
        return <InvestmentsView />;
      case 'fixed_expenses':
        return <FixedExpensesView />;
      case 'categories':
        return <CategoriesView />;
      case 'settings':
        return <SettingsView />;
      case 'custom_cryptos':
        return <CustomCryptosView />;
      case 'family':
        return <FamilyView />;
      case 'dca':
        return <DCAView />;
      case 'crypto_rotation':
        return <CryptoRotationView />;
      default:
        return <Dashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 dark:bg-transparent transition-colors duration-200">
        <Loader2 className="w-10 h-10 text-brand-primary animate-spin" />
        <p className="mt-4 text-sm font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-widest">
          Conectando à Nuvem...
        </p>
      </div>
    );
  }

  const isDemo = typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('demo') === 'true';

  if (!user && !isDemo) {
    return <AuthView />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-transparent text-gray-900 dark:text-gray-100 transition-colors duration-200">
      {/* Header Superior Fixado */}
      <Header />

      {/* Corpo Principal: Sidebar + Container Dinâmico de Conteúdo */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0">
        <Sidebar />
        
        <main 
          {...touchHandlers}
          className="flex-1 px-3 sm:px-6 lg:px-8 py-4 sm:py-6 max-w-7xl mx-auto w-full overflow-y-auto pb-[calc(5.5rem+var(--safe-area-bottom))] md:pb-8"
        >
          <Suspense fallback={
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-3">
              <Loader2 className="w-8 h-8 text-brand-primary animate-spin" />
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Carregando Módulo Midas Wb...</p>
            </div>
          }>
            <div key={activeTab} className="animate-view-entry">
              {renderActiveView()}
            </div>
          </Suspense>
        </main>
      </div>

      {/* Barra de Navegação Inferior (Fixa para Telas Mobile) */}
      <BottomNav />

      {/* Rodapé Institucional (Oculto em telas menores para priorizar o espaço mobile) */}
      <footer className="hidden md:block py-4 px-6 bg-white dark:bg-transparent border-t border-gray-200 dark:border-dark-border text-center text-xs text-gray-500 dark:text-gray-400">
        <p>
          <strong>Projeto Midas Wb</strong> &bull; Sistema Profissional de Planejamento Financeiro & Patrimônio
        </p>
        <p className="mt-0.5 text-[11px] opacity-75">
          Desenvolvido com React, TypeScript, Vite, TailwindCSS, TanStack Table, ECharts & Dexie (IndexedDB Offline-First).
        </p>
      </footer>
    </div>
  );
}

export default App;
