import React, { useState, useMemo } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { addData, updateData, deleteData } from '@/services/db';
import {
  RotateCcw,
  LayoutDashboard,
  ArrowLeftRight,
  BarChart3,
  History,
  Settings,
  Coins,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type {
  RotationConfig,
  RotationCycle,
  RotationSwap,
  AvailableCryptoAsset,
  WalletAllocation,
} from './types';
import type { Account } from '@/types';
import { generatePairs, calculatePerformance } from './services/rotationEngine';
import { RotationDashboard } from './components/RotationDashboard';
import { PairMatrix } from './components/PairMatrix';
import { PerformanceReport } from './components/PerformanceReport';
import { SwapHistoryTable } from './components/SwapHistoryTable';
import { SwapModal } from './components/SwapModal';
import { SwapEditModal } from './components/SwapEditModal';
import { RotationSettingsModal } from './components/RotationSettingsModal';

type SubTab = 'dashboard' | 'matrix' | 'report' | 'history';

export const CryptoRotationView: React.FC = () => {
  const { quotes, manualQuotes, manualPricingEnabled, customCryptos, refreshRates, isRefreshingRates } = useAppStore();
  const { data: accountsData = [] } = useFirestoreCollection<Account>('accounts');
  const { data: configData = [] } = useFirestoreCollection<RotationConfig>('rotationConfig', 'updatedAt');
  const { data: cyclesData = [] } = useFirestoreCollection<RotationCycle>('rotationCycles', 'cycleNumber');
  const { data: swapsData = [] } = useFirestoreCollection<RotationSwap>('rotationSwaps', 'timestamp');

  const [activeSubTab, setActiveSubTab] = useState<SubTab>('dashboard');
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false);
  const [targetForSwap, setTargetForSwap] = useState<string | undefined>(undefined);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [swapToEdit, setSwapToEdit] = useState<RotationSwap | null>(null);

  // 1. Taxa USD/BRL a partir do USDC
  const usdcRate = quotes['USDC'] || quotes['USD'] || 5.50;

  // 2. Mapeamento de Preços em USD para todos os ativos conhecidos no Midas
  const pricesUSD = useMemo(() => {
    const map: Record<string, number> = {};

    // Moedas padrão
    ['BTC', 'ETH', 'SOL', 'USDC', 'USDT'].forEach((sym) => {
      if (manualPricingEnabled && manualQuotes[sym]) {
        map[sym] = manualQuotes[sym];
      } else if (quotes[sym]) {
        map[sym] = sym === 'USDC' || sym === 'USDT' ? 1 : quotes[sym] / usdcRate;
      } else {
        map[sym] = sym === 'BTC' ? 65000 : sym === 'ETH' ? 3200 : sym === 'SOL' ? 150 : 1;
      }
    });

    // Custom Cryptos cadastradas
    customCryptos.forEach((c) => {
      if (manualQuotes[c.symbol]) {
        map[c.symbol] = manualQuotes[c.symbol];
      } else if (quotes[c.symbol]) {
        map[c.symbol] = quotes[c.symbol] / usdcRate;
      } else {
        map[c.symbol] = 1;
      }
    });

    // Ativos presentes em contas do usuário
    accountsData.forEach((acc) => {
      if (acc.cryptoBalances) {
        Object.keys(acc.cryptoBalances).forEach((sym) => {
          if (!map[sym]) {
            if (manualQuotes[sym]) {
              map[sym] = manualQuotes[sym];
            } else if (quotes[sym]) {
              map[sym] = quotes[sym] / usdcRate;
            } else {
              map[sym] = 1;
            }
          }
        });
      }
    });

    return map;
  }, [quotes, manualQuotes, manualPricingEnabled, customCryptos, accountsData, usdcRate]);

  // 3. Lista consolidada de criptomoedas disponíveis para rotação
  const availableAssets = useMemo<AvailableCryptoAsset[]>(() => {
    const assets: AvailableCryptoAsset[] = [
      { symbol: 'BTC', name: 'Bitcoin', priceUSD: pricesUSD['BTC'] || 65000, priceBRL: (pricesUSD['BTC'] || 65000) * usdcRate, source: 'native' },
      { symbol: 'ETH', name: 'Ethereum', priceUSD: pricesUSD['ETH'] || 3200, priceBRL: (pricesUSD['ETH'] || 3200) * usdcRate, source: 'native' },
      { symbol: 'SOL', name: 'Solana', priceUSD: pricesUSD['SOL'] || 150, priceBRL: (pricesUSD['SOL'] || 150) * usdcRate, source: 'native' },
    ];

    customCryptos.forEach((c) => {
      if (!assets.some((a) => a.symbol === c.symbol)) {
        const pUSD = pricesUSD[c.symbol] || 1;
        assets.push({
          symbol: c.symbol,
          name: c.name,
          priceUSD: pUSD,
          priceBRL: pUSD * usdcRate,
          source: 'custom',
        });
      }
    });

    accountsData.forEach((acc) => {
      if (acc.cryptoBalances) {
        Object.keys(acc.cryptoBalances).forEach((sym) => {
          if (!assets.some((a) => a.symbol === sym)) {
            const pUSD = pricesUSD[sym] || 1;
            assets.push({
              symbol: sym,
              name: `${sym} (${acc.name})`,
              priceUSD: pUSD,
              priceBRL: pUSD * usdcRate,
              source: 'account',
            });
          }
        });
      }
    });

    return assets;
  }, [customCryptos, accountsData, pricesUSD, usdcRate]);

  // 4. Ciclos e Swaps mais recentes
  const latestCycle = cyclesData.length > 0
    ? [...cyclesData].sort((a, b) => b.cycleNumber - a.cycleNumber)[0]
    : undefined;

  const latestSwap = swapsData.length > 0
    ? [...swapsData].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())[0]
    : undefined;

  // 5. Configuração Ativa
  const rawConfig = configData[0];
  const config: RotationConfig = useMemo(() => {
    const defaultSymbols = availableAssets.slice(0, 3).map((a) => a.symbol);
    const fallbackAsset = defaultSymbols[1] || 'ETH';
    const curP = pricesUSD[fallbackAsset] || 3200;

  // Updated base configuration defaults
  const baseConfig: RotationConfig = rawConfig || {
    selectedSymbols: defaultSymbols.length >= 2 ? defaultSymbols : ['BTC', 'ETH', 'SOL'],
    currentAsset: fallbackAsset,
    currentBalance: 0,
    initialCapitalUSD: 0,
    initialAsset: fallbackAsset,
    initialAssetAmount: 0,
    initialPriceUSD: curP,
    startDate: new Date().toISOString(),
    thresholdPercent: 10,
    nearThresholdPercent: 80,
    cooldownMinutes: 30,
    includeUsdtBenchmark: true,
    estimatedFeePercent: 0.2,
    estimatedSlippagePercent: 0.1,
    // lastManualUpdate is added when user saves config
  };

  // Determine if manual update should take precedence over automatic sync
  const manualIsNewer =
    rawConfig?.lastManualUpdate &&
    (!latestCycle || new Date(rawConfig.lastManualUpdate) > new Date(latestCycle.startTime)) &&
    (!latestSwap || new Date(rawConfig.lastManualUpdate) > new Date(latestSwap.timestamp));

  const effectiveAsset = manualIsNewer
    ? baseConfig.currentAsset
    : latestCycle?.asset || latestSwap?.toAsset || baseConfig.currentAsset;

  const effectiveBalance = manualIsNewer
    ? baseConfig.currentBalance
    : latestCycle?.initialBalance ?? latestSwap?.amountReceived ?? baseConfig.currentBalance;

    // Removed duplicate automatic sync block; manual precedence logic already applied above

    return {
      ...baseConfig,
      currentAsset: effectiveAsset,
      currentBalance: effectiveBalance,
    };
  }, [rawConfig, latestCycle, latestSwap, availableAssets, pricesUSD]);

  const referenceRatios = useMemo(() => {
    if (latestCycle?.referenceRatios) {
      return latestCycle.referenceRatios;
    }
    // Se não há ciclo salvo, monta referências a partir dos preços atuais
    const curP = pricesUSD[config.currentAsset] || 1;
    const refs: Record<string, number> = {};
    config.selectedSymbols.forEach((s) => {
      const targetP = pricesUSD[s] || 1;
      refs[s] = curP / targetP;
    });
    return refs;
  }, [latestCycle, pricesUSD, config]);

  // 6. Geração de Pares e Sinais
  const pairs = useMemo(() => {
    return generatePairs(
      config.selectedSymbols,
      config.currentAsset,
      pricesUSD,
      referenceRatios,
      config.thresholdPercent,
      config.nearThresholdPercent,
      config.currentBalance,
      config.estimatedFeePercent,
      config.estimatedSlippagePercent,
      config.lastSwapTimestamp,
      config.cooldownMinutes
    );
  }, [config, pricesUSD, referenceRatios]);

  // 7. Sumário de Performance e Benchmarks
  const performanceSummary = useMemo(() => {
    const assetNames = availableAssets.reduce((acc, a) => {
      acc[a.symbol] = a.name;
      return acc;
    }, {} as Record<string, string>);

    return calculatePerformance(config, swapsData, pricesUSD, assetNames);
  }, [config, swapsData, pricesUSD, availableAssets]);

  // Handlers
  const handleOpenSwapModal = (targetSymbol?: string) => {
    setTargetForSwap(targetSymbol);
    setIsSwapModalOpen(true);
  };

  const handleSaveConfig = async (updated: Partial<RotationConfig>) => {
    const currentPrice = pricesUSD[updated.currentAsset || config.currentAsset] || 1;
    const initialCap = (updated.currentBalance || config.currentBalance) * currentPrice;

    const dataToSave = {
      ...config,
      ...updated,
      // Preserve existing initial capital if set, otherwise compute based on updated balance
      initialCapitalUSD: config.initialCapitalUSD ?? initialCap,
      initialAsset: config.initialAsset ?? updated.currentAsset ?? config.currentAsset,
      initialAssetAmount: config.initialAssetAmount ?? updated.currentBalance ?? config.currentBalance,
      initialPriceUSD: config.initialPriceUSD ?? currentPrice,

    };

    if (rawConfig?.id) {
      await updateData('rotationConfig', rawConfig.id, dataToSave);
    } else {
      await addData('rotationConfig', dataToSave);
    }

    // Se ainda não existir nenhum ciclo, cria o ciclo 1
    if (cyclesData.length === 0) {
      const curAsset = dataToSave.currentAsset;
      const curP = pricesUSD[curAsset] || 1;
      const initialRefs: Record<string, number> = {};
      dataToSave.selectedSymbols.forEach((s) => {
        const targetP = pricesUSD[s] || 1;
        initialRefs[s] = curP / targetP;
      });

      await addData('rotationCycles', {
        cycleNumber: 1,
        asset: curAsset,
        initialBalance: dataToSave.currentBalance,
        startTime: new Date().toISOString(),
        startPriceUSD: curP,
        referenceRatios: initialRefs,
      });
    }
  };

  const handleConfirmSwap = async (swapData: {
    fromAsset: string;
    toAsset: string;
    amountSent: number;
    amountReceived: number;
    executionRatio: number;
    priceFromUSD: number;
    priceToUSD: number;
    feeUSD: number;
    slippagePercent: number;
    timestamp: string;
    notes: string;
    destinationAccountId?: string;
  }) => {
    // 1. Grava o swap
    const nextCycleNum = (latestCycle?.cycleNumber || 0) + 1;
    await addData('rotationSwaps', {
      cycleId: `cycle-${nextCycleNum - 1}`,
      ...swapData,
    });

    // 2. Fecha o ciclo anterior
    if (latestCycle?.id) {
      await updateData('rotationCycles', latestCycle.id, {
        finalBalance: swapData.amountSent,
        endTime: swapData.timestamp,
        endPriceUSD: swapData.priceFromUSD,
      });
    }

    // 3. Calcula novos Reference Ratios para o novo ciclo a partir do toAsset
    const curP = swapData.priceToUSD;
    const newRefs: Record<string, number> = {};
    config.selectedSymbols.forEach((s) => {
      const p = s === swapData.toAsset ? curP : pricesUSD[s] || 1;
      newRefs[s] = curP / p;
    });

    // 4. Cria o novo ciclo
    await addData('rotationCycles', {
      cycleNumber: nextCycleNum,
      asset: swapData.toAsset,
      initialBalance: swapData.amountReceived,
      startTime: swapData.timestamp,
      startPriceUSD: swapData.priceToUSD,
      referenceRatios: newRefs,
    });

    // 5. Determina a carteira de destino e atualiza alocações
    const targetAccountId = swapData.destinationAccountId || config.walletAllocations?.[0]?.accountId;
    let nextAllocations: WalletAllocation[] = [];
    if (targetAccountId) {
      const targetAcc = accountsData.find((a) => a.id === targetAccountId);
      nextAllocations = [
        {
          accountId: targetAccountId,
          accountName: targetAcc?.name || 'Carteira Midas',
          amount: swapData.amountReceived,
        },
      ];

      // Sincroniza saldo da carteira Midas correspondente
      const curBals = { ...(targetAcc?.cryptoBalances || {}) };
      const oldFromBal = curBals[swapData.fromAsset] || 0;
      const oldToBal = curBals[swapData.toAsset] || 0;

      await updateData('accounts', targetAccountId, {
        cryptoBalances: {
          ...curBals,
          [swapData.fromAsset]: Math.max(0, oldFromBal - swapData.amountSent),
          [swapData.toAsset]: oldToBal + swapData.amountReceived,
        },
      });
    }

    // 6. Atualiza o estado da configuração da rotação
    const updatedConfigData: Partial<RotationConfig> = {
      currentAsset: swapData.toAsset,
      currentBalance: swapData.amountReceived,
      walletAllocations: nextAllocations.length > 0 ? nextAllocations : config.walletAllocations,
      lastSwapTimestamp: swapData.timestamp,
    };

    if (rawConfig?.id) {
      await updateData('rotationConfig', rawConfig.id, updatedConfigData);
    } else {
      await addData('rotationConfig', { ...config, ...updatedConfigData });
    }

    // Limpa documentos duplicados antigos de rotationConfig se houver mais de 1
    if (configData.length > 1) {
      for (let i = 1; i < configData.length; i++) {
        if (configData[i].id) {
          await deleteData('rotationConfig', configData[i].id!);
        }
      }
    }
  };

  const handleDeleteSwap = async (id: string) => {
  if (window.confirm('Deseja realmente remover este registro de swap?')) {
    await deleteData('rotationSwaps', id);
  }
};

// Open edit modal for a swap
const handleEditSwap = (swap: RotationSwap) => {
  setSwapToEdit(swap);
  setIsEditModalOpen(true);
};

// Confirm edit and update Firestore
const handleConfirmEdit = async (updatedPartial: Partial<RotationSwap>) => {
  if (!swapToEdit) return;

  const updated: RotationSwap = { ...swapToEdit, ...updatedPartial };

  // 1. Persist the updated swap
  await updateData('rotationSwaps', swapToEdit.id!, updated);

  // 2. Determine if this was the latest swap (most recent by timestamp)
  const isLatestSwap =
    !latestSwap ||
    new Date(swapToEdit.timestamp).getTime() >= new Date(latestSwap.timestamp).getTime();

  if (isLatestSwap) {
    // 3. Update rotationConfig so Monitor & Sinais reflects new balance
    const configUpdate: Partial<RotationConfig> = {
      currentAsset: updated.toAsset,
      currentBalance: updated.amountReceived,
      lastManualUpdate: new Date().toISOString(),
    };
    if (rawConfig?.id) {
      await updateData('rotationConfig', rawConfig.id, configUpdate);
    }

    // 4. Update the corresponding rotationCycle's initialBalance if it exists
    const correspondingCycle = cyclesData.find(
      (c) => c.asset === updated.toAsset
    );
    if (correspondingCycle?.id) {
      await updateData('rotationCycles', correspondingCycle.id, {
        initialBalance: updated.amountReceived,
        startPriceUSD: updated.priceToUSD,
      });
    }
  }

  setIsEditModalOpen(false);
  setSwapToEdit(null);
};

  const currentPriceUSD = pricesUSD[config.currentAsset] || 0;

  return (
    <div className="space-y-6 pb-12">
      {/* 1. Header do Módulo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-200 dark:border-dark-border">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-black text-gray-900 dark:text-gray-100 flex items-center gap-2 tracking-tight">
              <RotateCcw className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              <span>Crypto Rotation Engine</span>
            </h1>
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-600 dark:text-blue-400 font-bold border border-blue-500/30">
              Quant & Alpha
            </span>
          </div>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Motor algorítmico de valorização relativa entre criptomoedas com relatório de ganhos e perdas vs HODL.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refreshRates()}
            disabled={isRefreshingRates}
            className="text-xs flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshingRates ? 'animate-spin text-blue-500' : ''}`} />
            <span>Atualizar Cotações</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsSettingsModalOpen(true)}
            className="text-xs flex items-center gap-1.5"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Ajustes</span>
          </Button>
        </div>
      </div>

      {/* 2. Barra de Navegação Interna (SubTabs) */}
      <div className="flex border-b border-gray-200 dark:border-dark-border gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveSubTab('dashboard')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
            activeSubTab === 'dashboard'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <LayoutDashboard className="w-4 h-4" />
          <span>Monitor & Sinais</span>
          {pairs.some((p) => p.status === 'TRIGGERED') && (
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
          )}
        </button>

        <button
          onClick={() => setActiveSubTab('matrix')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
            activeSubTab === 'matrix'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Matriz de Pares</span>
        </button>

        <button
          onClick={() => setActiveSubTab('report')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
            activeSubTab === 'report'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <BarChart3 className="w-4 h-4" />
          <span>Relatório de Ganhos & Perdas</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-indigo-500/15 text-indigo-600 dark:text-indigo-400 font-bold">
            P&L
          </span>
        </button>

        <button
          onClick={() => setActiveSubTab('history')}
          className={`flex items-center gap-2 px-4 py-2 text-xs font-bold rounded-t-xl transition-all border-b-2 ${
            activeSubTab === 'history'
              ? 'border-blue-600 text-blue-600 dark:text-blue-400 bg-blue-50/50 dark:bg-blue-950/20'
              : 'border-transparent text-gray-500 hover:text-gray-900 dark:hover:text-gray-200'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Histórico de Swaps</span>
          <span className="text-[10px] px-1.5 py-0.2 rounded bg-gray-200 dark:bg-gray-800 text-gray-700 dark:text-gray-300 font-semibold">
            {swapsData.length}
          </span>
        </button>
      </div>

      {/* 3. Conteúdo da Aba Ativa */}
      {activeSubTab === 'dashboard' && (
        <RotationDashboard
          config={config}
          pairs={pairs}
          currentPriceUSD={currentPriceUSD}
          usdcRate={usdcRate}
          onOpenSwapModal={handleOpenSwapModal}
          onOpenSettings={() => setIsSettingsModalOpen(true)}
        />
      )}

      {activeSubTab === 'matrix' && (
        <PairMatrix
          selectedSymbols={config.selectedSymbols}
          pricesUSD={pricesUSD}
          currentAsset={config.currentAsset}
        />
      )}

      {activeSubTab === 'report' && (
        <PerformanceReport
          summary={performanceSummary}
          config={config}
          swaps={swapsData}
        />
      )}

      {activeSubTab === 'history' && (
        <SwapHistoryTable
          swaps={swapsData}
          pricesUSD={pricesUSD}
          onDeleteSwap={handleDeleteSwap}
          onEditSwap={handleEditSwap}
        />
      )}

      {/* Modais */}
      <SwapModal
        isOpen={isSwapModalOpen}
        onClose={() => setIsSwapModalOpen(false)}
        currentAsset={config.currentAsset}
        currentBalance={config.currentBalance}
        walletAllocations={config.walletAllocations}
        selectedSymbols={config.selectedSymbols}
        pricesUSD={pricesUSD}
        preselectedTarget={targetForSwap}
        accounts={accountsData}
        onConfirmSwap={handleConfirmSwap}
      />

      <RotationSettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        config={config}
        availableAssets={availableAssets}
        accounts={accountsData}
        onSaveConfig={handleSaveConfig}
      />
      <SwapEditModal
        isOpen={isEditModalOpen}
        onClose={() => { setIsEditModalOpen(false); setSwapToEdit(null); }}
        swap={swapToEdit as any}
        accounts={accountsData}
        onConfirmEdit={handleConfirmEdit}
      />

    </div>
  );
};
