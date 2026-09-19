import React from 'react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  ArrowRightLeft,
  Sparkles,
  Clock,
  Wallet,
  Coins,
  ChevronRight,
  TrendingUp,
  AlertTriangle,
  Layers,
  Percent,
} from 'lucide-react';
import type { RotationConfig, RotationPair } from '../types';

interface RotationDashboardProps {
  config: RotationConfig;
  pairs: RotationPair[];
  currentPriceUSD: number;
  usdcRate: number;
  onOpenSwapModal: (targetSymbol?: string) => void;
  onOpenSettings: () => void;
}

export const RotationDashboard: React.FC<RotationDashboardProps> = ({
  config,
  pairs,
  currentPriceUSD,
  usdcRate,
  onOpenSwapModal,
  onOpenSettings,
}) => {
  const totalUSD = config.currentBalance * currentPriceUSD;
  const totalBRL = totalUSD * usdcRate;

  // Checagem de cooldown
  let cooldownRemainingMinutes = 0;
  if (config.lastSwapTimestamp && config.cooldownMinutes > 0) {
    const elapsedMinutes = (Date.now() - new Date(config.lastSwapTimestamp).getTime()) / (1000 * 60);
    if (elapsedMinutes < config.cooldownMinutes) {
      cooldownRemainingMinutes = Math.ceil(config.cooldownMinutes - elapsedMinutes);
    }
  }

  const triggeredPairs = pairs.filter((p) => p.status === 'TRIGGERED');
  const nearPairs = pairs.filter((p) => p.status === 'NEAR');
  const normalPairs = pairs.filter((p) => p.status === 'NORMAL');

  return (
    <div className="space-y-6">
      {/* 1. Hero Card: Ativo Atual Mantido */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Card Principal da Posição */}
        <Card className="lg:col-span-2 p-6 bg-gradient-to-br from-blue-600/10 via-indigo-600/5 to-transparent dark:from-blue-500/15 dark:via-indigo-500/10 dark:to-transparent border border-blue-500/30 dark:border-blue-500/20 shadow-sm relative overflow-hidden">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 bg-blue-100 dark:bg-blue-900/50 px-2 py-0.5 rounded-full">
                  Ativo Central da Rotação
                </span>
                {cooldownRemainingMinutes > 0 && (
                  <span className="flex items-center gap-1 text-[11px] font-semibold text-amber-600 dark:text-amber-400 bg-amber-100 dark:bg-amber-900/50 px-2 py-0.5 rounded-full animate-pulse">
                    <Clock className="w-3 h-3" />
                    Cooldown: {cooldownRemainingMinutes}m
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-3 mt-2">
                <span className="text-3xl sm:text-4xl font-black text-gray-900 dark:text-gray-100 tracking-tight">
                  {config.currentBalance.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {config.currentAsset}
                </span>
              </div>

              <div className="flex items-center gap-3 mt-1.5 text-xs text-gray-500 dark:text-gray-400">
                <span>≈ ${totalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} USD</span>
                <span>&bull;</span>
                <span>≈ R$ {totalBRL.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span>&bull;</span>
                <span>Preço Unit.: ${currentPriceUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}</span>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <Button
                onClick={() => onOpenSwapModal()}
                className="bg-blue-600 hover:bg-blue-700 text-white shadow-md shadow-blue-600/20 font-semibold flex items-center gap-2"
              >
                <ArrowRightLeft className="w-4 h-4" />
                Registrar Swap
              </Button>

              <Button
                variant="outline"
                onClick={onOpenSettings}
                className="text-xs text-gray-600 dark:text-gray-300 border-gray-200 dark:border-dark-border"
              >
                Configurar Parâmetros
              </Button>
            </div>
          </div>

          {/* Carteiras Alocadas */}
          {config.walletAllocations && config.walletAllocations.length > 0 && (
            <div className="mt-5 pt-4 border-t border-blue-200/50 dark:border-blue-900/40">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-blue-500" />
                <span>Origem do Saldo (Carteiras Midas Utilizadas):</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {config.walletAllocations.map((w, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/80 dark:bg-dark-card/80 border border-gray-200 dark:border-dark-border text-xs text-gray-700 dark:text-gray-300 font-medium"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-blue-500" />
                    <span>{w.accountName}:</span>
                    <strong className="text-gray-900 dark:text-gray-100">{w.amount} {config.currentAsset}</strong>
                  </span>
                ))}
              </div>
            </div>
          )}
        </Card>

        {/* Resumo da Regra & Limiar */}
        <Card className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs flex flex-col justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
              Parâmetros de Rotação
            </span>
            <div className="mt-3 space-y-3">
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 dark:text-gray-400">Gatilho de Swap (Threshold):</span>
                <strong className="text-blue-600 dark:text-blue-400 text-sm">+{config.thresholdPercent}%</strong>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 dark:text-gray-400">Alerta Próximo:</span>
                <strong className="text-amber-500 text-sm">+{((config.thresholdPercent * config.nearThresholdPercent) / 100).toFixed(1)}%</strong>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 dark:text-gray-400">Custos Est. (Taxas+Slippage):</span>
                <span className="text-gray-700 dark:text-gray-300 font-semibold">
                  {(config.estimatedFeePercent + config.estimatedSlippagePercent).toFixed(2)}%
                </span>
              </div>
              <div className="flex justify-between items-center text-xs">
                <span className="text-gray-500 dark:text-gray-400">Moedas no Ciclo:</span>
                <span className="text-gray-700 dark:text-gray-300 font-semibold">
                  {config.selectedSymbols.length} moedas ({pairs.length} pares)
                </span>
              </div>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800/80 text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
            <span className="font-semibold text-gray-700 dark:text-gray-300">Orientação ao Ativo:</span> O sistema compara o poder de compra exclusivo do seu {config.currentAsset} sobre os outros ativos.
          </div>
        </Card>
      </div>

      {/* 2. Seção de Oportunidades & Sinais */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Oportunidades de Rotação ({config.currentAsset} &rarr; Outros)</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Poder de compra atual em relação ao preço de referência do início do ciclo.
            </p>
          </div>
        </div>

        {pairs.length === 0 ? (
          <Card className="p-8 text-center bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border">
            <Coins className="w-10 h-10 text-gray-400 mx-auto mb-2 opacity-50" />
            <p className="text-sm font-medium text-gray-600 dark:text-gray-300">
              Nenhum outro ativo cadastrado para rotação.
            </p>
            <p className="text-xs text-gray-400 mt-1">
              Configure até 10 moedas nas configurações da estratégia para começar a monitorar os pares.
            </p>
            <Button onClick={onOpenSettings} variant="outline" className="mt-3 text-xs">
              Adicionar Moedas
            </Button>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {pairs.map((pair) => {
              const isTriggered = pair.status === 'TRIGGERED';
              const isNear = pair.status === 'NEAR';
              const progress = Math.min(100, Math.max(0, (pair.netVariationPercent / config.thresholdPercent) * 100));

              return (
                <Card
                  key={pair.targetAsset}
                  className={`p-5 transition-all relative overflow-hidden border ${
                    isTriggered
                      ? 'bg-gradient-to-br from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/40 dark:border-emerald-500/30 shadow-md ring-1 ring-emerald-500/20'
                      : isNear
                      ? 'bg-gradient-to-br from-amber-500/10 via-yellow-500/5 to-transparent border-amber-500/40 dark:border-amber-500/30'
                      : 'bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border hover:border-gray-300 dark:hover:border-gray-700'
                  }`}
                >
                  {/* Status Badge */}
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-1.5 font-bold text-sm text-gray-900 dark:text-gray-100">
                      <span>{pair.baseAsset}</span>
                      <ChevronRight className="w-4 h-4 text-gray-400" />
                      <span className="text-blue-600 dark:text-blue-400 font-extrabold">{pair.targetAsset}</span>
                    </div>

                    {isTriggered ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-500 text-white animate-pulse">
                        SWAP DISPONÍVEL
                      </span>
                    ) : isNear ? (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-500/20 text-amber-700 dark:text-amber-300 border border-amber-500/30">
                        PRÓXIMO
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-medium uppercase tracking-wider bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                        MONITORANDO
                      </span>
                    )}
                  </div>

                  {/* Variação Líquida */}
                  <div className="flex items-baseline justify-between mt-1">
                    <div>
                      <span className="text-xs text-gray-400">Ganho de Poder de Compra:</span>
                      <div className="flex items-baseline gap-1.5">
                        <span
                          className={`text-2xl font-black ${
                            pair.netVariationPercent >= 0
                              ? 'text-emerald-600 dark:text-emerald-400'
                              : 'text-rose-600 dark:text-rose-400'
                          }`}
                        >
                          {pair.netVariationPercent >= 0 ? '+' : ''}
                          {pair.netVariationPercent.toFixed(2)}%
                        </span>
                        <span className="text-[11px] text-gray-400">
                          (bruto: {pair.grossVariationPercent >= 0 ? '+' : ''}{pair.grossVariationPercent.toFixed(2)}%)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Barra de Progresso até o Threshold */}
                  <div className="mt-3 space-y-1">
                    <div className="flex justify-between text-[11px] text-gray-400">
                      <span>Progresso até Limiar ({config.thresholdPercent}%)</span>
                      <span className="font-semibold text-gray-600 dark:text-gray-300">
                        {Math.round(progress)}%
                      </span>
                    </div>
                    <div className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-500 ${
                          isTriggered
                            ? 'bg-emerald-500'
                            : isNear
                            ? 'bg-amber-500'
                            : 'bg-blue-500/60'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>

                  {/* Estimativa de Troca */}
                  <div className="mt-4 pt-3 border-t border-gray-100 dark:border-gray-800/80 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-gray-400 block text-[10px] uppercase">Estimativa ao Trocar</span>
                      <strong className="text-gray-800 dark:text-gray-200">
                        {pair.estimatedTokensReceived.toLocaleString('pt-BR', { maximumFractionDigits: 4 })} {pair.targetAsset}
                      </strong>
                    </div>

                    <Button
                      size="sm"
                      onClick={() => onOpenSwapModal(pair.targetAsset)}
                      className={
                        isTriggered
                          ? 'bg-emerald-600 hover:bg-emerald-700 text-white font-bold shadow-xs'
                          : 'bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-200'
                      }
                    >
                      {isTriggered ? 'Executar Swap' : 'Registrar'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
