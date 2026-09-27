import React, { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { formatDate } from '@/utils/formatters';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { Input } from '@/components/ui/Input';
import { ShieldCheck, RefreshCw, Database, Sparkles, Trash2, AlertTriangle } from 'lucide-react';
import { deleteAllUserData } from '@/services/db';

export const SettingsView: React.FC = () => {
  const { quotesUpdated, quotesSource, isOffline, refreshRates, theme, toggleTheme, manualPricingEnabled, setManualPricingEnabled, manualQuotes, updateManualQuote, customCryptos } = useAppStore();
  const [isClearDataModalOpen, setIsClearDataModalOpen] = useState(false);
  const [clearDataConfirmText, setClearDataConfirmText] = useState('');
  const [isClearing, setIsClearing] = useState(false);

  const handleClearData = async (e: React.FormEvent) => {
    e.preventDefault();
    if (clearDataConfirmText.trim().toLowerCase() !== 'delete') return;
    
    setIsClearing(true);
    try {
      await deleteAllUserData();
      window.location.reload();
    } catch (err) {
      console.error(err);
      alert('Erro ao apagar os dados.');
      setIsClearing(false);
    }
  };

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
          <div className="p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/60 dark:border-gray-800 col-span-full">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Cor de Destaque (Tema)</span>
            <div className="flex flex-col gap-2 mt-3">
              <div 
                className="w-full h-4 rounded-full border border-gray-200 dark:border-gray-800"
                style={{
                  background: 'linear-gradient(to right, #f00 0%, #ff0 17%, #0f0 33%, #0ff 50%, #00f 67%, #f0f 83%, #f00 100%)'
                }}
              />
              <input
                type="range"
                min="0"
                max="360"
                value={useAppStore(state => state.themeHue)}
                onChange={(e) => useAppStore.getState().setThemeHue(parseInt(e.target.value))}
                className="w-full appearance-none bg-transparent [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-4 [&::-webkit-slider-thumb]:h-4 [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-white [&::-webkit-slider-thumb]:shadow-md cursor-pointer mt-[-20px]"
              />
              <div className="flex justify-between items-center mt-2">
                <span className="text-xs text-gray-500">Ajuste o tom principal do aplicativo</span>
                <div 
                  className="w-6 h-6 rounded-full border border-gray-200 dark:border-gray-700 shadow-sm"
                  style={{ backgroundColor: `hsl(${useAppStore(state => state.themeHue)}, 90%, 50%)` }}
                />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <Card title={
        <span className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
          <Sparkles className="w-5 h-5 text-amber-500" /> Cotações Manuais (Fallback)
        </span>
      } subtitle="Caso as APIs falhem, ative esta opção para injetar manualmente o preço de mercado nas ferramentas do sistema (ex: DCA).">
        <div className="py-2 space-y-4">
          <div className="flex items-center justify-between p-4 rounded-xl bg-gray-50 dark:bg-gray-900/50 border border-gray-200/60 dark:border-gray-800">
            <div>
              <p className="text-sm font-bold text-gray-900 dark:text-white">Forçar Cotações Manuais</p>
              <p className="text-xs text-gray-500 mt-0.5">O sistema usará os valores abaixo e ignorará completamente as atualizações via API.</p>
            </div>
            <button
              onClick={() => setManualPricingEnabled(!manualPricingEnabled)}
              className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                manualPricingEnabled ? 'bg-amber-500' : 'bg-gray-300 dark:bg-gray-700'
              }`}
            >
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                manualPricingEnabled ? 'translate-x-6' : 'translate-x-1'
              }`} />
            </button>
          </div>

          {manualPricingEnabled && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-900/30">
              {Array.from(new Set(['BTC', 'ETH', 'SOL', ...(customCryptos?.map(c => c.symbol) || [])])).map(asset => (
                <Input
                  key={asset}
                  label={`Preço do ${asset}`}
                  type="number"
                  step="any"
                  value={manualQuotes[asset] || ''}
                  onChange={(e) => updateManualQuote(asset, parseFloat(e.target.value))}
                />
              ))}
            </div>
          )}
        </div>
      </Card>

      <Card title={
        <span className="flex items-center gap-2 text-base font-bold text-rose-500">
          <AlertTriangle className="w-5 h-5 text-rose-500" /> Zona de Perigo (Gerenciamento de Dados)
        </span>
      }>
        <div className="py-2 space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Esta ação removerá irreversivelmente <strong>todas as suas contas, transações, investimentos, pools DeFi, metas e despesas fixas</strong> armazenados na nuvem. Use com extrema cautela.
          </p>
          <Button
            variant="outline"
            className="text-rose-500 border-rose-500 hover:bg-rose-500 hover:text-white transition-colors"
            onClick={() => {
              setClearDataConfirmText('');
              setIsClearDataModalOpen(true);
            }}
            leftIcon={<Trash2 className="w-4 h-4" />}
          >
            Apagar Todos os Meus Dados
          </Button>
        </div>
      </Card>

      <Modal isOpen={isClearDataModalOpen} onClose={() => !isClearing && setIsClearDataModalOpen(false)} title="Confirmação de Exclusão de Dados">
        <form onSubmit={handleClearData} className="space-y-4">
          <div className="p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-sm text-rose-600 dark:text-rose-400">
            <strong>Atenção:</strong> Você está prestes a apagar completamente sua base de dados financeira. Esta ação não pode ser desfeita e todos os seus históricos serão perdidos.
          </div>
          <Input 
            label="Para confirmar, digite a palavra 'delete' abaixo:"
            placeholder="delete"
            value={clearDataConfirmText}
            onChange={(e) => setClearDataConfirmText(e.target.value)}
            disabled={isClearing}
            required
            autoFocus
          />
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsClearDataModalOpen(false)} disabled={isClearing}>Cancelar</Button>
            <Button type="submit" variant="primary" className="bg-rose-600 hover:bg-rose-700 text-white border-none" disabled={clearDataConfirmText.trim().toLowerCase() !== 'delete' || isClearing} isLoading={isClearing}>
              Sim, Apagar Tudo
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
