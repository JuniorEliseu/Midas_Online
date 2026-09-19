import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Check, Plus, Trash2, Wallet, Coins, AlertCircle, Info } from 'lucide-react';
import type { RotationConfig, AvailableCryptoAsset, WalletAllocation } from '../types';
import type { Account } from '@/types';

interface RotationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  config: RotationConfig;
  availableAssets: AvailableCryptoAsset[];
  accounts: Account[];
  onSaveConfig: (updatedConfig: Partial<RotationConfig>) => Promise<void>;
}

export const RotationSettingsModal: React.FC<RotationSettingsModalProps> = ({
  isOpen,
  onClose,
  config,
  availableAssets,
  accounts,
  onSaveConfig,
}) => {
  const [selectedSymbols, setSelectedSymbols] = useState<string[]>(config.selectedSymbols || ['BTC', 'ETH', 'SOL']);
  const [currentAsset, setCurrentAsset] = useState<string>(config.currentAsset || 'ETH');
  const [manualBalance, setManualBalance] = useState<string>(config.currentBalance?.toString() || '1');
  const [useWallets, setUseWallets] = useState<boolean>(
    config.walletAllocations && config.walletAllocations.length > 0 ? true : false
  );

  // Mapeamento de quanto usar de cada carteira: { [accountId]: amount }
  const [walletAmounts, setWalletAmounts] = useState<Record<string, string>>({});
  const [thresholdPercent, setThresholdPercent] = useState<string>('10');
  const [cooldownMinutes, setCooldownMinutes] = useState<string>('30');
  const [estimatedFeePercent, setEstimatedFeePercent] = useState<string>('0.2');
  const [estimatedSlippagePercent, setEstimatedSlippagePercent] = useState<string>('0.1');
  const [includeUsdtBenchmark, setIncludeUsdtBenchmark] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Re-sincroniza valores sempre que o modal for aberto ou config mudar
  useEffect(() => {
    if (isOpen) {
      setSelectedSymbols(config.selectedSymbols || ['BTC', 'ETH', 'SOL']);
      setCurrentAsset(config.currentAsset || 'ETH');
      setManualBalance(config.currentBalance?.toString() || '1');
      setUseWallets(!!(config.walletAllocations && config.walletAllocations.length > 0));

      const initial: Record<string, string> = {};
      if (config.walletAllocations && config.walletAllocations.length > 0) {
        config.walletAllocations.forEach((w) => {
          initial[w.accountId] = w.amount.toString();
        });
      }
      setWalletAmounts(initial);
      setThresholdPercent(config.thresholdPercent?.toString() || '10');
      setCooldownMinutes(config.cooldownMinutes?.toString() || '30');
      setEstimatedFeePercent(config.estimatedFeePercent?.toString() || '0.2');
      setEstimatedSlippagePercent(config.estimatedSlippagePercent?.toString() || '0.1');
      setIncludeUsdtBenchmark(config.includeUsdtBenchmark !== undefined ? config.includeUsdtBenchmark : true);
    }
  }, [isOpen, config]);

  // Filtrar contas cripto
  const cryptoAccounts = accounts.filter((a) => a.type === 'cripto' || (a.cryptoBalances && Object.keys(a.cryptoBalances).length > 0));

  // Toggle de seleção de moeda
  const toggleSymbol = (sym: string) => {
    if (selectedSymbols.includes(sym)) {
      if (selectedSymbols.length <= 2) {
        alert('A estratégia necessita de pelo menos 2 moedas para rotação.');
        return;
      }
      if (sym === currentAsset) {
        alert('Não é possível remover a moeda que você está alocado atualmente.');
        return;
      }
      setSelectedSymbols(selectedSymbols.filter((s) => s !== sym));
    } else {
      if (selectedSymbols.length >= 10) {
        alert('Limite máximo de 10 moedas atingido.');
        return;
      }
      setSelectedSymbols([...selectedSymbols, sym]);
    }
  };

  // Cálculo do saldo total vindo das carteiras selecionadas
  const computedWalletTotal = Object.entries(walletAmounts).reduce((acc, [_, amtStr]) => {
    const n = parseFloat(amtStr);
    return acc + (isNaN(n) || n <= 0 ? 0 : n);
  }, 0);

  const effectiveBalance = useWallets ? computedWalletTotal : parseFloat(manualBalance) || 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedSymbols.length < 2) {
      alert('Selecione pelo menos 2 moedas.');
      return;
    }
    if (!selectedSymbols.includes(currentAsset)) {
      alert('A moeda atual deve fazer parte da lista de moedas selecionadas.');
      return;
    }
    if (effectiveBalance <= 0) {
      alert('Informe um saldo inicial positivo para o ativo atual.');
      return;
    }

    const allocations: WalletAllocation[] = [];
    if (useWallets) {
      Object.entries(walletAmounts).forEach(([accId, amtStr]) => {
        const amt = parseFloat(amtStr);
        if (!isNaN(amt) && amt > 0) {
          const acc = accounts.find((a) => a.id === accId);
          allocations.push({
            accountId: accId,
            accountName: acc?.name || 'Carteira',
            amount: amt,
          });
        }
      });
    }

    const curAssetPrice = availableAssets.find((a) => a.symbol === currentAsset)?.priceUSD || 1;
    const initialCap = effectiveBalance * curAssetPrice;

    setIsSubmitting(true);
    try {
      await onSaveConfig({
        selectedSymbols,
        currentAsset,
        currentBalance: effectiveBalance,
        walletAllocations: allocations,
        // Preserve existing initial capital if set, otherwise compute based on effective balance; if none allocated, will be 0
        initialCapitalUSD: config.initialCapitalUSD ?? (effectiveBalance * curAssetPrice),
        initialAsset: config.initialAsset || currentAsset,
        initialAssetAmount: config.initialAssetAmount ?? effectiveBalance,
        initialPriceUSD: config.initialPriceUSD ?? curAssetPrice,
        thresholdPercent: parseFloat(thresholdPercent) || 10,
        cooldownMinutes: parseInt(cooldownMinutes, 10) || 30,
        estimatedFeePercent: parseFloat(estimatedFeePercent) || 0.2,
        estimatedSlippagePercent: parseFloat(estimatedSlippagePercent) || 0.1,
        includeUsdtBenchmark,
        lastManualUpdate: new Date().toISOString(),
      });
      onClose();
    } catch (err) {
      console.error('Erro ao salvar configurações de rotação:', err);
      alert('Ocorreu um erro ao salvar as configurações.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Configurações do Crypto Rotation">
      <form onSubmit={handleSubmit} className="space-y-5 text-xs max-h-[75vh] overflow-y-auto pr-1">
        {/* 1. Seleção de Ativos Cadastrados no Midas */}
        <div>
          <div className="flex justify-between items-center mb-1.5">
            <label className="text-gray-800 dark:text-gray-200 font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Coins className="w-3.5 h-3.5 text-blue-500" />
              <span>Moedas para Rotação ({selectedSymbols.length}/10)</span>
            </label>
            <span className="text-[10px] text-gray-400">Clique para ativar/desativar</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200 dark:border-dark-border">
            {availableAssets.map((asset) => {
              const isSelected = selectedSymbols.includes(asset.symbol);
              return (
                <button
                  key={asset.symbol}
                  type="button"
                  onClick={() => toggleSymbol(asset.symbol)}
                  className={`flex items-center justify-between p-2 rounded-lg text-left transition-all border ${
                    isSelected
                      ? 'bg-blue-50 dark:bg-blue-950/40 border-blue-400 dark:border-blue-700 text-blue-800 dark:text-blue-200 font-bold shadow-xs'
                      : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border text-gray-500 dark:text-gray-400 opacity-70 hover:opacity-100'
                  }`}
                >
                  <div className="truncate">
                    <span className="block font-bold">{asset.symbol}</span>
                    <span className="text-[10px] text-gray-400 truncate block">
                      ${asset.priceUSD > 0 ? asset.priceUSD.toFixed(2) : '0.00'}
                    </span>
                  </div>
                  {isSelected ? (
                    <span className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3" />
                    </span>
                  ) : (
                    <Plus className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Moeda Atual da Posição */}
        <div>
          <label className="block text-gray-800 dark:text-gray-200 font-bold uppercase tracking-wider text-[11px] mb-1.5">
            Moeda Atual que Detém o Saldo
          </label>
          <Select
            value={currentAsset}
            onChange={(e) => setCurrentAsset(e.target.value)}
            className="w-full font-semibold"
            options={selectedSymbols.map((sym) => ({ value: sym, label: sym }))}
          />
          <p className="text-[10px] text-gray-400 mt-1">
            Todos os cálculos e oportunidades de rotação serão orientados a partir desta moeda.
          </p>
        </div>

        {/* 3. Seleção de Saldo e Multi-Carteiras */}
        <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200 dark:border-dark-border space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-gray-800 dark:text-gray-200 font-bold uppercase tracking-wider text-[11px] flex items-center gap-1.5">
              <Wallet className="w-3.5 h-3.5 text-indigo-500" />
              <span>Alocação de Carteiras (Saldo Inicial)</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                type="checkbox"
                id="toggleWallets"
                checked={useWallets}
                onChange={(e) => setUseWallets(e.target.checked)}
                className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
              />
              <label htmlFor="toggleWallets" className="text-[11px] text-gray-600 dark:text-gray-300 cursor-pointer">
                Usar carteiras do Midas
              </label>
            </div>
          </div>

          {useWallets ? (
            <div className="space-y-2">
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Selecione as carteiras e especifique a quantidade de <strong>{currentAsset}</strong> que será alocada de cada uma:
              </p>

              {cryptoAccounts.length === 0 ? (
                <p className="text-[11px] text-amber-600 dark:text-amber-400">
                  Nenhuma conta do tipo "Cripto" encontrada no Midas. Cadastre uma carteira na aba "Contas & Carteiras" ou use o modo manual abaixo.
                </p>
              ) : (
                <div className="space-y-2">
                  {cryptoAccounts.map((acc) => {
                    const availableBal = acc.cryptoBalances?.[currentAsset] || 0;
                    const isAllocated = !!walletAmounts[acc.id!];

                    return (
                      <div
                        key={acc.id}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 rounded-lg bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={isAllocated && parseFloat(walletAmounts[acc.id!] || '0') > 0}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setWalletAmounts({
                                  ...walletAmounts,
                                  [acc.id!]: availableBal > 0 ? availableBal.toString() : '1',
                                });
                              } else {
                                const copy = { ...walletAmounts };
                                delete copy[acc.id!];
                                setWalletAmounts(copy);
                              }
                            }}
                            className="rounded border-gray-300 text-blue-600"
                          />
                          <div>
                            <span className="font-bold text-gray-800 dark:text-gray-200 block">{acc.name}</span>
                            <span className="text-[10px] text-gray-400">
                              Disponível na carteira: {availableBal} {currentAsset}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 w-full sm:w-36">
                          <Input
                            type="number"
                            step="any"
                            placeholder="Qtd a usar"
                            value={walletAmounts[acc.id!] || ''}
                            onChange={(e) =>
                              setWalletAmounts({
                                ...walletAmounts,
                                [acc.id!]: e.target.value,
                              })
                            }
                            className="text-right text-xs"
                          />
                          <span className="text-[11px] font-bold text-gray-400">{currentAsset}</span>
                        </div>
                      </div>
                    );
                  })}

                  <div className="pt-2 flex justify-between items-center text-xs font-bold border-t border-gray-200 dark:border-dark-border">
                    <span className="text-gray-500">Saldo Total Consolidado:</span>
                    <span className="text-blue-600 dark:text-blue-400 text-sm">
                      {computedWalletTotal.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {currentAsset}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
                Saldo Atual em {currentAsset} (Definição Manual)
              </label>
              <Input
                type="number"
                step="any"
                value={manualBalance}
                onChange={(e) => setManualBalance(e.target.value)}
                placeholder="Ex: 10.0"
                required
              />
            </div>
          )}
        </div>

        {/* 4. Parâmetros Quantitativos da Estratégia */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
              Gatilho de Swap (%)
            </label>
            <Input
              type="number"
              step="0.5"
              value={thresholdPercent}
              onChange={(e) => setThresholdPercent(e.target.value)}
              placeholder="Ex: 10"
              required
            />
            <span className="text-[10px] text-gray-400">Dispara alerta de rotação</span>
          </div>

          <div>
            <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
              Cooldown (Minutos)
            </label>
            <Input
              type="number"
              value={cooldownMinutes}
              onChange={(e) => setCooldownMinutes(e.target.value)}
              placeholder="Ex: 30"
              required
            />
            <span className="text-[10px] text-gray-400">Bloqueia falsos sinais pós-swap</span>
          </div>

          <div>
            <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
              Taxa Estimada (%)
            </label>
            <Input
              type="number"
              step="0.05"
              value={estimatedFeePercent}
              onChange={(e) => setEstimatedFeePercent(e.target.value)}
              placeholder="Ex: 0.2"
            />
            <span className="text-[10px] text-gray-400">Descontado da variação</span>
          </div>

          <div>
            <label className="block text-gray-600 dark:text-gray-300 font-semibold mb-1">
              Slippage Est. (%)
            </label>
            <Input
              type="number"
              step="0.05"
              value={estimatedSlippagePercent}
              onChange={(e) => setEstimatedSlippagePercent(e.target.value)}
              placeholder="Ex: 0.1"
            />
            <span className="text-[10px] text-gray-400">Descontado da variação</span>
          </div>
        </div>

        {/* 5. Benchmarks */}
        <div className="flex items-center gap-2 p-2 rounded-lg bg-gray-50 dark:bg-dark-card/60">
          <input
            type="checkbox"
            id="includeUsdt"
            checked={includeUsdtBenchmark}
            onChange={(e) => setIncludeUsdtBenchmark(e.target.checked)}
            className="rounded border-gray-300 text-blue-600"
          />
          <label htmlFor="includeUsdt" className="text-xs text-gray-700 dark:text-gray-300 cursor-pointer font-medium">
            Incluir USDT (Stablecoin) como Benchmark no Relatório de Ganhos e Perdas
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold" disabled={isSubmitting}>
            {isSubmitting ? 'Salvando...' : 'Salvar Configurações'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
