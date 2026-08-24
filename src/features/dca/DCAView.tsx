import React, { useState } from 'react';
import { Target, TrendingUp, AlertTriangle, ArrowRightLeft, Search, Plus, Wallet, Trash2, Edit2, RotateCcw } from 'lucide-react';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { useAppStore } from '@/store/useAppStore';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { DCAPnlChart } from './DCAPnlChart';
import { addData, updateData, deleteData } from '@/services/db';
import { DCARegionModal } from './DCARegionModal';
import { DCAOperationModal } from './DCAOperationModal';
import { formatCurrency } from '@/utils/formatters';
import type { Account, DCARegion, DCAOperation } from '@/types';

export const DCAView: React.FC = () => {
  const { data: accounts = [] } = useFirestoreCollection<Account>('accounts');
  const { data: dcaRegions = [] } = useFirestoreCollection<DCARegion>('dcaRegions');
  const { data: dcaOperations = [] } = useFirestoreCollection<DCAOperation>('dcaOperations');
  const { quotes, manualPricingEnabled, manualQuotes, customCryptos } = useAppStore();

  const [activeAsset, setActiveAsset] = useState<string>('BTC');
  const [isRegionModalOpen, setIsRegionModalOpen] = useState(false);
  const [selectedRegionForOperation, setSelectedRegionForOperation] = useState<DCARegion | null>(null);
  const [regionToEdit, setRegionToEdit] = useState<DCARegion | null>(null);
  const [operationSuggestion, setOperationSuggestion] = useState<{accountId: string, amount: number, actionType: string} | null>(null);
  const [newNotes, setNewNotes] = useState<Record<string, string>>({});

  // Filtrar contas que têm DCA habilitado e possuem saldo de cripto
  const dcaAccounts = accounts.filter(a => a.dcaEnabled && a.type === 'cripto');
  
  // Filtrar regiões do ativo atual
  const activeRegions = dcaRegions.filter(r => r.asset === activeAsset).sort((a, b) => b.minPrice - a.minPrice);
  const usdcRate = quotes['USDC'] || 1;
  const livePrice = (quotes[activeAsset] || 0) / usdcRate;
  
  // Região engatilhada atual
  const triggeredRegion = activeRegions.find(r => livePrice >= r.minPrice && livePrice <= r.maxPrice);

  const handleCreateOrUpdateRegion = async (data: any) => {
    if (regionToEdit?.id) {
      await updateData('dcaRegions', regionToEdit.id, {
        asset: data.asset,
        minPrice: parseFloat(data.minPrice),
        maxPrice: parseFloat(data.maxPrice),
        percentage: data.percentage ? parseFloat(data.percentage) : 0,
      });
      setRegionToEdit(null);
    } else {
      await addData('dcaRegions', {
        asset: data.asset,
        type: 'auto',
        minPrice: parseFloat(data.minPrice),
        maxPrice: parseFloat(data.maxPrice),
        percentage: data.percentage ? parseFloat(data.percentage) : 0,
        enabled: true
      });
    }
    setIsRegionModalOpen(false);
  };

  const handleDeleteRegion = async (id: string) => {
    if (window.confirm('Deseja realmente excluir esta região DCA?')) {
      await deleteData('dcaRegions', id);
    }
  };

  const handleRegisterOperation = async (data: any, region: DCARegion) => {
    // 1. Achar a conta correspondente
    const account = accounts.find(a => a.id === data.accountId);
    if (!account) return;

    const amountAsset = parseFloat(data.amountAsset);
    const executedPrice = parseFloat(data.executedPrice);
    const totalUSDC = amountAsset * executedPrice;

    // 2. Atualizar saldo da conta
    const cryptoBals = account.cryptoBalances || {};
    let newAssetBal = cryptoBals[region.asset] || 0;
    let newUsdcBal = cryptoBals['USDC'] || 0;

    if (data.type === 'sell') {
      newAssetBal = Math.max(0, newAssetBal - amountAsset);
      newUsdcBal += totalUSDC;
    } else {
      newUsdcBal = Math.max(0, newUsdcBal - totalUSDC);
      newAssetBal += amountAsset;
    }

    await updateData('accounts', account.id!, {
      cryptoBalances: {
        ...cryptoBals,
        [region.asset]: newAssetBal,
        USDC: newUsdcBal
      }
    });

    // 3. Gravar a DCAOperation na nuvem
    await addData('dcaOperations', {
      regionId: region.id,
      accountId: account.id,
      asset: region.asset,
      type: data.type,
      amountAsset,
      executedPrice,
      totalUSDC,
      date: new Date().toISOString(),
      notes: data.notes || ''
    });

    setSelectedRegionForOperation(null);
    setSelectedRegionForOperation(null);
    setOperationSuggestion(null);
  };

  const handleResetPnL = async () => {
    const activeAssetOps = dcaOperations.filter(op => op.asset === activeAsset);
    if (activeAssetOps.length === 0) return;
    
    if (window.confirm(`ATENÇÃO: Você deseja apagar todo o histórico de execuções de DCA do ativo ${activeAsset}? Isso zerará seu P&L acumulado.`)) {
      for (const op of activeAssetOps) {
        if (op.id) await deleteData('dcaOperations', op.id);
      }
    }
  };

  const handleAddNote = async (accountId: string) => {
    const text = newNotes[accountId]?.trim();
    if (!text) return;
    const acc = accounts.find(a => a.id === accountId);
    if (acc) {
      const updatedNotes = [...(acc.dcaNotes || []), { id: Date.now().toString(), text, date: new Date().toISOString() }];
      await updateData('accounts', accountId, { dcaNotes: updatedNotes });
      setNewNotes(prev => ({ ...prev, [accountId]: '' }));
    }
  };

  const handleDeleteNote = async (accountId: string, noteId: string) => {
    const acc = accounts.find(a => a.id === accountId);
    if (acc && acc.dcaNotes) {
      const updatedNotes = acc.dcaNotes.filter((n: any) => n.id !== noteId);
      await updateData('accounts', accountId, { dcaNotes: updatedNotes });
    }
  };

  // Cálculo de P&L (Lucro/Prejuízo) para o ativo atual
  const activeAssetOps = dcaOperations.filter(op => op.asset === activeAsset).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
  let netAmount = 0;
  let totalCost = 0;
  let realizedPnl = 0;

  activeAssetOps.forEach(op => {
    if (op.type === 'buy') {
      netAmount += op.amountAsset;
      totalCost += op.totalUSDC;
    } else {
      const avgCost = netAmount > 0 ? totalCost / netAmount : 0;
      realizedPnl += op.amountAsset * (op.executedPrice - avgCost);
      netAmount = Math.max(0, netAmount - op.amountAsset);
      totalCost = Math.max(0, totalCost - (op.amountAsset * avgCost));
    }
  });

  const unrealizedPnl = (netAmount * livePrice) - totalCost;
  const totalPnl = realizedPnl + unrealizedPnl;

  // Cálculo de P&L Global (Todas as Criptos)
  let globalRealizedPnl = 0;
  let globalUnrealizedPnl = 0;
  let globalOpsCount = 0;

  ['BTC', 'ETH', 'SOL', ...customCryptos.filter(c => !['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol)).map(c => c.symbol)].forEach(asset => {
    const assetOps = dcaOperations.filter(op => op.asset === asset).sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    globalOpsCount += assetOps.length;
    let nAmount = 0;
    let tCost = 0;
    let rPnl = 0;
    
    assetOps.forEach(op => {
      if (op.type === 'buy') {
        nAmount += op.amountAsset;
        tCost += op.totalUSDC;
      } else {
        const avgCost = nAmount > 0 ? tCost / nAmount : 0;
        rPnl += op.amountAsset * (op.executedPrice - avgCost);
        nAmount = Math.max(0, nAmount - op.amountAsset);
        tCost = Math.max(0, tCost - (op.amountAsset * avgCost));
      }
    });

    const assetLivePrice = (quotes[asset] || 0) / usdcRate;
    const uPnl = (nAmount * assetLivePrice) - tCost;
    
    globalRealizedPnl += rPnl;
    globalUnrealizedPnl += uPnl;
  });

  const globalTotalPnl = globalRealizedPnl + globalUnrealizedPnl;

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Target className="w-8 h-8 text-indigo-500" />
            Gerenciamento DCA
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mt-1">
            Controle regiões de preço, gerencie liquidações parciais e acompanhe o P&L das suas estratégias.
          </p>
        </div>
        <Button 
          variant="primary" 
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => { setRegionToEdit(null); setIsRegionModalOpen(true); }}
        >
          Nova Região
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm relative group">
          <div className="flex justify-between items-start">
            <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">P&L Acumulado ({activeAsset})</p>
            {activeAssetOps.length > 0 && (
              <button 
                onClick={handleResetPnL}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5 text-gray-400 hover:text-rose-500 bg-gray-50 hover:bg-rose-50 dark:bg-gray-800 dark:hover:bg-rose-900/30 rounded-lg"
                title={`Zerar P&L e apagar operações de ${activeAsset}`}
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
          <div className="mt-1 flex items-baseline gap-2">
            <p className={`text-xl font-bold font-mono ${totalPnl >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
              {totalPnl >= 0 ? '+' : ''}{formatCurrency(totalPnl, 'USD', false)}
            </p>
          </div>
          {activeAssetOps.length > 0 && (
            <p className="text-[10px] font-medium text-gray-400 mt-1">Realizado: {formatCurrency(realizedPnl, 'USD', false)}</p>
          )}
        </div>

        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/30 shadow-sm relative group">
          <p className="text-xs font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">Global P&L (Total)</p>
          <div className="mt-1 flex items-baseline gap-2">
            <p className={`text-xl font-bold font-mono ${globalTotalPnl >= 0 ? 'text-indigo-700 dark:text-indigo-300' : 'text-red-600 dark:text-red-400'}`}>
              {globalTotalPnl >= 0 ? '+' : ''}{formatCurrency(globalTotalPnl, 'USD', false)}
            </p>
          </div>
          {globalOpsCount > 0 && (
            <p className="text-[10px] font-medium text-indigo-500/70 dark:text-indigo-400/70 mt-1">Realizado: {formatCurrency(globalRealizedPnl, 'USD', false)}</p>
          )}
        </div>
        
        <div className="p-4 rounded-xl bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Operações ({activeAsset})</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{activeAssetOps.length}</p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm">
          <p className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Total de Contas DCA</p>
          <p className="text-xl font-bold text-gray-900 dark:text-white mt-1">{dcaAccounts.length}</p>
        </div>
      </div>

      {/* Gráfico de Evolução P&L */}
      <DCAPnlChart 
        operations={dcaOperations} 
        effectiveQuotes={quotes} 
        usdcRate={usdcRate} 
      />

      <div className="flex flex-col lg:flex-row gap-6">
        {/* Painel Esquerdo: Lista de Regiões */}
        <div className="lg:w-2/3 space-y-4">
          <div className="flex gap-2 mb-4 border-b border-gray-200 dark:border-dark-border pb-2">
            {['BTC', 'ETH', 'SOL', ...customCryptos.filter(c => !['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol)).map(c => c.symbol)].map((asset) => (
              <button
                key={asset}
                onClick={() => setActiveAsset(asset)}
                className={`px-4 py-2 rounded-lg text-sm font-bold transition-all ${
                  activeAsset === asset 
                  ? 'bg-indigo-500 text-white shadow-md' 
                  : 'text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800'
                }`}
              >
                {asset}
              </button>
            ))}
          </div>

          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4">
            Regiões Configuradas ({activeAsset})
          </h3>

          {activeRegions.length === 0 ? (
            <div className="p-8 text-center rounded-2xl bg-gray-50 dark:bg-dark-card border border-gray-200 dark:border-dark-border border-dashed">
              <Target className="w-10 h-10 text-gray-300 dark:text-gray-700 mx-auto mb-2" />
              <p className="text-gray-500 dark:text-gray-400 font-medium">
                Nenhuma região configurada para {activeAsset}.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {activeRegions.map((region) => {
                const isTriggered = region.id === triggeredRegion?.id;
                const activeOps = dcaOperations.filter(op => op.regionId === region.id);
                
                return (
                <div key={region.id} className={`p-4 rounded-xl bg-white dark:bg-dark-card border ${isTriggered ? 'border-indigo-500 shadow-md shadow-indigo-500/10' : 'border-gray-200 dark:border-dark-border'} flex items-center justify-between transition-all`}>
                  <div>
                    <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider mb-1 bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400">
                      Alvo: {region.percentage}% em USDC
                    </span>
                    <p className="font-mono text-base font-extrabold text-gray-900 dark:text-white flex items-center gap-2">
                      {formatCurrency(region.minPrice, 'USD', false)} — {formatCurrency(region.maxPrice, 'USD', false)}
                      {isTriggered && (
                        <span className="text-[10px] bg-indigo-500 text-white px-2 py-0.5 rounded-full animate-pulse">ALERTA</span>
                      )}
                    </p>
                    <div className="flex gap-4 mt-1">
                      <p className="text-sm font-medium text-indigo-500">{activeOps.length} Execução(ões)</p>
                    </div>
                  </div>
                  
                  <div className="text-right flex items-center justify-end gap-2">
                    <button onClick={() => { setRegionToEdit(region); setIsRegionModalOpen(true); }} className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 dark:hover:bg-indigo-900/30 rounded-lg transition-colors">
                      <Edit2 className="w-4 h-4" />
                    </button>
                    <button onClick={() => handleDeleteRegion(region.id!)} className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <Button variant={isTriggered ? 'primary' : 'outline'} size="sm" onClick={() => setSelectedRegionForOperation(region)}>
                      Executar
                    </Button>
                  </div>
                </div>
              )})}
            </div>
          )}
        </div>

        {/* Painel Direito: Ações / Info Adicional */}
        <div className="lg:w-1/3 space-y-6">
          <div className="p-5 rounded-2xl bg-indigo-50 dark:bg-indigo-900/10 border border-indigo-100 dark:border-indigo-800/30">
            <h3 className="text-sm font-bold text-indigo-900 dark:text-indigo-400 mb-3 uppercase tracking-wider">
              Painel de Operação
            </h3>
            <p className="text-sm text-indigo-700/70 dark:text-indigo-300/70 mb-4 leading-relaxed">
              Registre execuções manuais de DCA. Elas serão descontadas automaticamente da carteira escolhida e registrarão seu lucro real.
            </p>
            <Button variant="primary" className="w-full" disabled>
              Registrar Operação
            </Button>
          </div>

          <div className="p-5 rounded-2xl bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm">
            <h3 className="text-sm font-bold text-gray-900 dark:text-white mb-3 flex items-center gap-2">
              <Wallet className="w-4 h-4 text-gray-400" />
              Contas DCA Ativas
            </h3>

            {dcaAccounts.length === 0 ? (
              <p className="text-sm text-gray-500">Nenhuma conta com DCA habilitado.</p>
            ) : (
              <ul className="space-y-3 mt-2">
                {dcaAccounts.map(acc => {
                  const cryptoBals = acc.cryptoBalances || {};
                  const nonStableAssets = ['BTC', 'ETH', 'SOL', ...customCryptos.filter(c => !['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol)).map(c => c.symbol)].filter(a => (cryptoBals[a] || 0) > 0);
                  const numNonStable = Math.max(1, nonStableAssets.length);
                  const allocatedUSDC = (cryptoBals['USDC'] || 0) / numNonStable;
                  
                  const assetValue = (cryptoBals[activeAsset] || 0) * livePrice;
                  const totalValue = assetValue + allocatedUSDC;
                  const currentPercentage = totalValue > 0 ? (allocatedUSDC / totalValue) * 100 : 0;
                  
                  let alertElement = null;
                  const hasAsset = (cryptoBals[activeAsset] || 0) > 0;
                  
                  if (triggeredRegion && totalValue > 0 && hasAsset) {
                    const targetPercentage = triggeredRegion.percentage || 0;
                    const targetUSDC = totalValue * (targetPercentage / 100);
                    
                    if (allocatedUSDC < targetUSDC) {
                      const diffUSDC = targetUSDC - allocatedUSDC;
                      if (diffUSDC > 20) {
                        const suggestedVolume = diffUSDC / livePrice;
                        const diffPercent = targetPercentage - currentPercentage;
                        alertElement = (
                          <div className="mt-3 p-2.5 bg-amber-50 dark:bg-amber-900/10 border border-amber-200 dark:border-amber-800/30 rounded-lg flex flex-col gap-2">
                            <p className="text-[11px] font-bold text-amber-700 dark:text-amber-400 uppercase">🔴 Alerta de Venda</p>
                            <p className="text-xs text-amber-900 dark:text-amber-300">Necessário liquidar <strong>{diffPercent.toFixed(1)}%</strong> ({suggestedVolume.toFixed(6)} {activeAsset}) para atingir o alvo de {targetPercentage}%.</p>
                            <Button size="sm" variant="primary" onClick={() => {
                               setOperationSuggestion({ accountId: acc.id!, amount: suggestedVolume, actionType: 'sell' });
                               setSelectedRegionForOperation(triggeredRegion);
                            }}>Executar Agora</Button>
                          </div>
                        );
                      }
                    } else if (allocatedUSDC > targetUSDC) {
                      const diffUSDC = allocatedUSDC - targetUSDC;
                      if (diffUSDC > 20) {
                        const suggestedVolume = diffUSDC / livePrice;
                        const diffPercent = currentPercentage - targetPercentage;
                        alertElement = (
                          <div className="mt-3 p-2.5 bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200 dark:border-emerald-800/30 rounded-lg flex flex-col gap-2">
                            <p className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 uppercase">🟢 Alerta de Recompra</p>
                            <p className="text-xs text-emerald-900 dark:text-emerald-300">Recomprar <strong>{diffPercent.toFixed(1)}%</strong> ({suggestedVolume.toFixed(6)} {activeAsset}) para abaixar saldo livre para {targetPercentage}%.</p>
                            <Button size="sm" variant="primary" onClick={() => {
                               setOperationSuggestion({ accountId: acc.id!, amount: suggestedVolume, actionType: 'buy' });
                               setSelectedRegionForOperation(triggeredRegion);
                            }}>Executar Agora</Button>
                          </div>
                        );
                      }
                    }
                  }

                  // Calcula saldo total de todas as moedas na conta para exibir em dólares
                  let accountTotalUSD = 0;
                  const balancesList = Object.entries(cryptoBals).filter(([_, amt]) => amt > 0);
                  balancesList.forEach(([asset, amt]) => {
                    if (asset === 'USDC' || asset === 'USDT' || asset === 'USD') {
                      accountTotalUSD += amt;
                    } else {
                      accountTotalUSD += amt * ((quotes[asset] || 0) / usdcRate);
                    }
                  });

                  return { acc, cryptoBals, balancesList, accountTotalUSD, currentPercentage, alertElement, hasAlert: !!alertElement };
                }).sort((a, b) => {
                  if (a.hasAlert && !b.hasAlert) return -1;
                  if (!a.hasAlert && b.hasAlert) return 1;
                  return 0;
                }).map(({ acc, cryptoBals, balancesList, accountTotalUSD, currentPercentage, alertElement }) => (
                    <li key={acc.id} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-gray-700 dark:text-gray-300">{acc.name}</span>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-gray-900 dark:text-white">
                            {formatCurrency(accountTotalUSD, 'USD', false)}
                          </span>
                          <span className="text-[10px] font-medium bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300 px-1.5 py-0.5 rounded uppercase">
                            Liq: {currentPercentage.toFixed(1)}%
                          </span>
                        </div>
                      </div>
                      
                      {/* Mostrar Saldos da Conta */}
                      {balancesList.length > 0 && (
                        <div className="flex flex-wrap gap-2 mb-2">
                          {balancesList.map(([asset, amt]) => (
                            <span key={asset} className="text-[10px] font-medium text-gray-500 dark:text-gray-400 bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 px-1.5 py-0.5 rounded">
                              {amt >= 1 ? amt.toFixed(2) : amt.toFixed(6)} {asset}
                            </span>
                          ))}
                        </div>
                      )}

                      {alertElement}

                      {/* Sistema de Notas DCA */}
                      <div className="mt-3 pt-3 border-t border-gray-200 dark:border-gray-700">
                        <div className="flex items-center justify-between mb-2">
                          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Notas de Estratégia</p>
                        </div>
                        {acc.dcaNotes && acc.dcaNotes.length > 0 && (
                          <div className="space-y-1.5 mb-2">
                            {acc.dcaNotes.map((note: any) => (
                              <div key={note.id} className="flex justify-between items-start group p-1.5 bg-fuchsia-50 dark:bg-fuchsia-900/20 border border-fuchsia-200 dark:border-fuchsia-800/30 rounded">
                                <p className="text-xs font-medium text-fuchsia-800 dark:text-fuchsia-200 flex-1 leading-snug">{note.text}</p>
                                <button
                                  onClick={() => handleDeleteNote(acc.id!, note.id)}
                                  className="opacity-0 group-hover:opacity-100 transition-opacity ml-2 text-fuchsia-400 hover:text-fuchsia-600 dark:hover:text-fuchsia-400"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            placeholder="Nova nota (ex: Vender 50% em 90k)..."
                            className="flex-1 text-xs px-2 py-1.5 rounded bg-white dark:bg-dark-card border border-gray-200 dark:border-gray-700 focus:outline-none focus:border-indigo-500 text-gray-900 dark:text-gray-100"
                            value={newNotes[acc.id!] || ''}
                            onChange={(e) => setNewNotes(prev => ({ ...prev, [acc.id!]: e.target.value }))}
                            onKeyDown={(e) => e.key === 'Enter' && handleAddNote(acc.id!)}
                          />
                          <Button size="sm" variant="secondary" className="px-2" onClick={() => handleAddNote(acc.id!)}>
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>

                    </li>
                  ))
                }
              </ul>
            )}
          </div>
        </div>
      </div>

      <DCARegionModal 
        isOpen={isRegionModalOpen} 
        onClose={() => { setIsRegionModalOpen(false); setRegionToEdit(null); }} 
        onSubmit={handleCreateOrUpdateRegion}
        defaultAsset={activeAsset}
        regionToEdit={regionToEdit}
      />
      <DCAOperationModal
        isOpen={!!selectedRegionForOperation}
        onClose={() => {
          setSelectedRegionForOperation(null);
          setOperationSuggestion(null);
        }}
        onSubmit={handleRegisterOperation}
        region={selectedRegionForOperation}
        dcaAccounts={dcaAccounts}
        livePrice={livePrice}
        suggestion={operationSuggestion}
      />
    </div>
  );
};
