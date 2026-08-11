import React from 'react';
import { useAppStore } from '@/store/useAppStore';
import { formatDate } from '@/utils/formatters';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { ShieldCheck, RefreshCw, Database, Sparkles } from 'lucide-react';

export const SettingsView: React.FC = () => {
  const { quotesUpdated, quotesSource, isOffline, refreshRates, theme, toggleTheme } = useAppStore();

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300 max-w-5xl mx-auto">
      {/* Cabeçalho */}
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <ShieldCheck className="w-7 h-7 text-emerald-500" />
          Segurança, Criptografia & Controle Local
        </h2>
          Gerencie a aparência do seu aplicativo e a sincronização das cotações. Seus dados já estão salvos e seguros na nuvem (Firestore).
      </div>



      <Card title={
        <span className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
          <Database className="w-5 h-5 text-purple-500" /> Estado da Sincronização de Cotações
        </span>
      } subtitle="Parâmetros de sincronização das APIs gratuitas (AwesomeAPI & CoinGecko)">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-2">
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/60 dark:border-gray-800">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Modo da Conexão</span>
            <div className="flex items-center gap-2 mt-1">
              <Badge variant={isOffline ? 'warning' : 'success'}>
                {isOffline ? 'Modo Offline (IndexedDB Cache)' : 'Online (APIs Ao Vivo)'}
              </Badge>
            </div>
            <p className="text-[10px] text-gray-400 mt-2">Fonte: {quotesSource}</p>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/60 dark:border-gray-800">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Última Sincronização</span>
            <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
              {new Date(quotesUpdated).toLocaleTimeString('pt-BR')} ({formatDate(new Date(quotesUpdated).toISOString())})
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refreshRates()}
              leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
              className="mt-2 text-xs w-full"
            >
              Forçar Sincronização Agora
            </Button>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/60 dark:border-gray-800">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Aparência do Sistema</span>
            <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
              {theme === 'dark' ? '🌙 Modo Escuro Premium (Ativo)' : '☀️ Modo Claro (Ativo)'}
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={toggleTheme}
              className="mt-2 text-xs w-full"
            >
              Alternar Tema Agora
            </Button>
          </div>
        </div>
      </Card>


    </div>
  );
};
