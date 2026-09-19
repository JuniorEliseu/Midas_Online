import React, { useState, useEffect } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { ArrowRightLeft, Wallet, AlertCircle, Info } from 'lucide-react';
import type { Account } from '@/types';
import type { WalletAllocation } from '../types';

interface SwapModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAsset: string;
  currentBalance: number;
  walletAllocations?: WalletAllocation[];
  selectedSymbols: string[];
  pricesUSD: Record<string, number>;
  preselectedTarget?: string;
  accounts: Account[];
  onConfirmSwap: (swapData: {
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
  }) => Promise<void>;
}

export const SwapModal: React.FC<SwapModalProps> = ({
  isOpen,
  onClose,
  currentAsset,
  currentBalance,
  walletAllocations,
  selectedSymbols,
  pricesUSD,
  preselectedTarget,
  accounts,
  onConfirmSwap,
}) => {
  const availableTargets = selectedSymbols.filter((s) => s !== currentAsset);
  const [toAsset, setToAsset] = useState<string>(preselectedTarget || availableTargets[0] || 'ETH');
  const [amountSent, setAmountSent] = useState<string>(currentBalance.toString());
  const [amountReceived, setAmountReceived] = useState<string>('');
  const [feeUSD, setFeeUSD] = useState<string>('0');
  const [slippagePercent, setSlippagePercent] = useState<string>('0');
  const [notes, setNotes] = useState<string>('');
  const [destinationAccountId, setDestinationAccountId] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Sincroniza estado sempre que o modal abre ou props mudam
  useEffect(() => {
    if (isOpen) {
      const targets = selectedSymbols.filter((s) => s !== currentAsset);
      const chosenTarget = preselectedTarget && targets.includes(preselectedTarget)
        ? preselectedTarget
        : targets[0] || 'ETH';

      setToAsset(chosenTarget);
      setAmountSent(currentBalance > 0 ? currentBalance.toString() : '1');
      setAmountReceived('');
      setFeeUSD('0');
      setSlippagePercent('0');
      setNotes('');

      // Pré-seleciona a carteira usada na alocação inicial ou a primeira conta cripto
      const defaultAccId =
        walletAllocations?.[0]?.accountId ||
        accounts.find((a) => a.type === 'cripto')?.id ||
        '';
      setDestinationAccountId(defaultAccId);
    }
  }, [isOpen, currentAsset, currentBalance, preselectedTarget, selectedSymbols, walletAllocations, accounts]);

  // Preços atuais
  const priceFrom = pricesUSD[currentAsset] || 0;
  const priceTo = pricesUSD[toAsset] || 0;
  const estimatedRatio = priceFrom > 0 && priceTo > 0 ? priceFrom / priceTo : 0;
  const numAmountSent = parseFloat(amountSent) || 0;
  const estimatedReceived = numAmountSent * estimatedRatio;

  // Ratio efetivo
  const numAmountReceived = parseFloat(amountReceived) || 0;
  const executionRatio = numAmountSent > 0 && numAmountReceived > 0 ? numAmountReceived / numAmountSent : 0;

  const handleUseEstimated = () => {
    if (estimatedReceived > 0) {
      setAmountReceived(estimatedReceived.toFixed(6));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (numAmountSent <= 0) {
      alert('Informe uma quantidade enviada válida.');
      return;
    }
    if (numAmountReceived <= 0) {
      alert('Informe a quantidade de tokens efetivamente recebida na sua carteira/exchange.');
      return;
    }

    setIsSubmitting(true);
    try {
      await onConfirmSwap({
        fromAsset: currentAsset,
        toAsset,
        amountSent: numAmountSent,
        amountReceived: numAmountReceived,
        executionRatio: executionRatio || estimatedRatio,
        priceFromUSD: priceFrom,
        priceToUSD: priceTo,
        feeUSD: parseFloat(feeUSD) || 0,
        slippagePercent: parseFloat(slippagePercent) || 0,
        timestamp: new Date().toISOString(),
        notes,
        destinationAccountId: destinationAccountId || undefined,
      });
      onClose();
    } catch (err) {
      console.error('Erro ao registrar swap:', err);
      alert('Ocorreu um erro ao registrar a operação.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const cryptoAccounts = accounts.filter((a) => a.type === 'cripto');

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Registrar Swap Executado">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        {/* Banner Explicativo */}
        <div className="p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 flex items-start gap-2.5">
          <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 mt-0.5 shrink-0" />
          <p className="text-[11px] text-blue-800 dark:text-blue-300 leading-relaxed">
            Informe os dados da troca que você executou. Após a confirmação, a sessão de rotação atualizará a <strong>Moeda Atual para {toAsset}</strong> com o novo saldo e iniciará um <strong>Novo Ciclo</strong> recalculando as referências.
          </p>
        </div>

        {/* Par de Rotação */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
              Moeda de Origem (De)
            </label>
            <div className="p-2.5 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 font-bold">
              {currentAsset} (Saldo: {currentBalance})
            </div>
          </div>

          <div>
            <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
              Moeda de Destino (Para)
            </label>
            <Select
              value={toAsset}
              onChange={(e) => setToAsset(e.target.value)}
              className="w-full font-bold"
              options={availableTargets.map((sym) => ({
                value: sym,
                label: `${sym} ($${pricesUSD[sym]?.toFixed(2) || '0.00'})`,
              }))}
            />
          </div>
        </div>

        {/* Quantidades */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-gray-500 dark:text-gray-400 font-semibold">
                Quantidade Enviada ({currentAsset})
              </label>
              <button
                type="button"
                onClick={() => setAmountSent(currentBalance.toString())}
                className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline"
              >
                Usar Saldo Total
              </button>
            </div>
            <Input
              type="number"
              step="any"
              value={amountSent}
              onChange={(e) => setAmountSent(e.target.value)}
              placeholder="Ex: 10.0"
              required
            />
          </div>

          <div>
            <div className="flex justify-between items-center mb-1">
              <label className="text-gray-500 dark:text-gray-400 font-semibold">
                Quantidade Recebida ({toAsset}) *
              </label>
              {estimatedReceived > 0 && (
                <button
                  type="button"
                  onClick={handleUseEstimated}
                  className="text-[10px] text-emerald-600 dark:text-emerald-400 font-bold hover:underline"
                >
                  Est.: ~{estimatedReceived.toFixed(4)}
                </button>
              )}
            </div>
            <Input
              type="number"
              step="any"
              value={amountReceived}
              onChange={(e) => setAmountReceived(e.target.value)}
              placeholder="Qtd exata recebida"
              required
            />
          </div>
        </div>

        {/* Ratio Efetivo Calculado */}
        {executionRatio > 0 && (
          <div className="p-2.5 rounded-lg bg-gray-50 dark:bg-dark-card/60 border border-gray-200 dark:border-dark-border text-center">
            <span className="text-gray-500 text-[11px]">Ratio de Execução Efetivo:</span>
            <div className="font-bold text-sm text-gray-900 dark:text-gray-100">
              1 {currentAsset} = {executionRatio.toFixed(6)} {toAsset}
            </div>
          </div>
        )}

        {/* Taxas e Slippage */}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
              Taxa Total (USD)
            </label>
            <Input
              type="number"
              step="any"
              value={feeUSD}
              onChange={(e) => setFeeUSD(e.target.value)}
              placeholder="Ex: 2.50"
            />
          </div>

          <div>
            <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
              Slippage Estimado (%)
            </label>
            <Input
              type="number"
              step="any"
              value={slippagePercent}
              onChange={(e) => setSlippagePercent(e.target.value)}
              placeholder="Ex: 0.15"
            />
          </div>
        </div>

        {/* Sincronização de Saldo na Carteira Midas */}
        <div>
          <label className="block text-gray-700 dark:text-gray-300 font-semibold mb-1 flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5 text-blue-500" />
            <span>Atualizar Saldo na Carteira Midas:</span>
          </label>
          <Select
            value={destinationAccountId}
            onChange={(e) => setDestinationAccountId(e.target.value)}
            className="w-full"
            options={[
              ...cryptoAccounts.map((a) => ({
                value: a.id || '',
                label: `${a.name} (Atualizará para ${toAsset})`,
              })),
              { value: '', label: 'Não sincronizar com carteiras (Apenas registrar na estratégia)' },
            ]}
          />
          {destinationAccountId && (
            <p className="text-[10px] text-gray-400 mt-1">
              Debitará {amountSent || '0'} {currentAsset} e creditará {amountReceived || '0'} {toAsset} na carteira selecionada.
            </p>
          )}
        </div>

        {/* Notas / Observações */}
        <div>
          <label className="block text-gray-500 dark:text-gray-400 font-semibold mb-1">
            Observações (Opcional)
          </label>
          <Input
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Ex: Swap executado na Uniswap v3"
          />
        </div>

        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            className="bg-blue-600 hover:bg-blue-700 text-white font-bold"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Gravando...' : 'Confirmar e Iniciar Novo Ciclo'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
