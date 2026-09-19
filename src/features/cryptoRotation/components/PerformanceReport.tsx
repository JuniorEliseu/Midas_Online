import React from 'react';
import { Card } from '@/components/ui/Card';
import {
  TrendingUp,
  TrendingDown,
  Award,
  AlertCircle,
  CheckCircle2,
  XCircle,
  Zap,
  Percent,
  DollarSign,
  Activity,
  ArrowUpRight,
  ArrowDownRight,
} from 'lucide-react';
import type { RotationPerformanceSummary, RotationConfig, RotationSwap } from '../types';
import { RotationPerformanceChart } from './RotationPerformanceChart';

interface PerformanceReportProps {
  summary: RotationPerformanceSummary;
  config: RotationConfig;
  swaps: RotationSwap[];
}

export const PerformanceReport: React.FC<PerformanceReportProps> = ({
  summary,
  config,
  swaps,
}) => {
  const isProfitable = summary.totalProfitUSD >= 0;
  const isBeatingBest = summary.bestAlternative.diffPercent >= 0;

  return (
    <div className="space-y-6">
      {/* 1. Header do Relatório com Cards de Métricas Chave */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Card 1: Capital Inicial */}
        <Card className="p-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <span>Capital Inicial</span>
            <DollarSign className="w-4 h-4 text-blue-500" />
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
            ${summary.initialCapitalUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Início: {new Date(config.startDate || Date.now()).toLocaleDateString('pt-BR')} ({config.initialAssetAmount} {config.initialAsset})
          </p>
        </Card>

        {/* Card 2: Patrimônio Atual */}
        <Card className="p-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <span>Patrimônio Atual</span>
            <Activity className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-gray-100">
            ${summary.totalValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Alocado em: <strong>{summary.currentBalance.toFixed(4)} {summary.currentAsset}</strong>
          </p>
        </Card>

        {/* Card 3: Lucro / Prejuízo Líquido */}
        <Card className="p-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <span>Resultado Líquido (P&L)</span>
            {isProfitable ? (
              <TrendingUp className="w-4 h-4 text-emerald-500" />
            ) : (
              <TrendingDown className="w-4 h-4 text-rose-500" />
            )}
          </div>
          <div className={`text-xl font-bold flex items-center gap-1 ${isProfitable ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
            <span>{isProfitable ? '+' : ''}${summary.totalProfitUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
            <span className="text-xs px-1.5 py-0.5 rounded font-semibold bg-gray-100 dark:bg-gray-800">
              {isProfitable ? '+' : ''}{summary.returnPercent.toFixed(2)}%
            </span>
          </div>
          <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            Retorno acumulado desde o ciclo inicial
          </p>
        </Card>

        {/* Card 4: Taxa de Acerto & Swaps */}
        <Card className="p-4 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
          <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 text-xs font-semibold uppercase tracking-wider mb-1">
            <span>Taxa de Acerto (Win Rate)</span>
            <Zap className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-xl font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
            <span>{summary.stats.winRate.toFixed(1)}%</span>
            <span className="text-xs font-normal text-gray-500">
              ({summary.stats.favorableSwaps}/{summary.stats.totalSwaps} swaps)
            </span>
          </div>
          <div className="flex items-center gap-2 text-[11px] text-gray-500 dark:text-gray-400 mt-1">
            <span className="text-emerald-600 dark:text-emerald-400 font-semibold">+{summary.stats.avgGainPercent.toFixed(1)}% ganho méd.</span>
            <span>&bull;</span>
            <span className="text-rose-600 dark:text-rose-400 font-semibold">-{summary.stats.avgLossPercent.toFixed(1)}% perda méd.</span>
          </div>
        </Card>
      </div>

      {/* 2. Banner Transparente: "Melhor Alternativa" */}
      <Card
        className={`p-4 border ${
          isBeatingBest
            ? 'bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/30'
            : 'bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-transparent border-amber-500/30'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2 rounded-xl mt-0.5 ${
              isBeatingBest
                ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
            }`}
          >
            {isBeatingBest ? <Award className="w-5 h-5" /> : <AlertCircle className="w-5 h-5" />}
          </div>
          <div className="flex-1">
            <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 flex items-center gap-2">
              <span>{isBeatingBest ? 'A Rotação está Superando Todos os Benchmarks!' : 'Análise de Oportunidade: Melhor HODL'}</span>
              <span
                className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${
                  isBeatingBest
                    ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400'
                    : 'bg-amber-500/20 text-amber-600 dark:text-amber-400'
                }`}
              >
                {isBeatingBest ? 'Alfa Positivo' : 'Benchmark Superior'}
              </span>
            </h4>
            <p className="text-xs text-gray-600 dark:text-gray-300 mt-1 leading-relaxed">
              {isBeatingBest ? (
                <>
                  Sua estratégia de rotação gerou <strong>+{summary.returnPercent.toFixed(2)}%</strong>, batendo o melhor ativo individual ({summary.bestAlternative.symbol} com {summary.bestAlternative.returnPercent >= 0 ? '+' : ''}{summary.bestAlternative.returnPercent.toFixed(2)}%) por <strong>+{summary.bestAlternative.diffPercent.toFixed(2)} p.p.</strong>!
                </>
              ) : (
                <>
                  Durante este período, simplesmente manter <strong>{summary.bestAlternative.name} ({summary.bestAlternative.symbol})</strong> teria produzido <strong>+{summary.bestAlternative.returnPercent.toFixed(2)}%</strong> (diferença de <strong>{Math.abs(summary.bestAlternative.diffPercent).toFixed(2)} p.p.</strong> em relação aos {summary.returnPercent.toFixed(2)}% da rotação). O sistema exibe essa informação com transparência para você avaliar a aderência real da estratégia.
                </>
              )}
            </p>
          </div>
        </div>
      </Card>

      {/* 3. Gráficos Históricos (ECharts) */}
      <RotationPerformanceChart
        config={config}
        swaps={swaps}
        benchmarks={summary.benchmarks}
        currentValueUSD={summary.totalValueUSD}
      />

      {/* 4. Tabela de Comparação de Benchmarks & Alpha */}
      <Card className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
              Placar de Benchmarks & Alpha
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              O que teria acontecido se 100% do seu capital inicial tivesse permanecido estático em cada ativo?
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-gray-800">
              <tr>
                <th className="py-2.5 px-3">Estratégia / Ativo</th>
                <th className="py-2.5 px-3">Capital Simulado</th>
                <th className="py-2.5 px-3">Retorno</th>
                <th className="py-2.5 px-3">Alpha vs HODL</th>
                <th className="py-2.5 px-3 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60 font-medium">
              {/* Linha da Estratégia de Rotação */}
              <tr className="bg-blue-50/50 dark:bg-blue-950/20 font-semibold text-blue-700 dark:text-blue-300">
                <td className="py-3 px-3 flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                  <span>Crypto Rotation Strategy</span>
                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-200/60 dark:bg-blue-800/60 font-bold">
                    SUA CARTEIRA
                  </span>
                </td>
                <td className="py-3 px-3">
                  ${summary.totalValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>
                <td className="py-3 px-3 font-bold">
                  {summary.returnPercent >= 0 ? '+' : ''}{summary.returnPercent.toFixed(2)}%
                </td>
                <td className="py-3 px-3 text-gray-400">
                  Referência Base
                </td>
                <td className="py-3 px-3 text-right">
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300">
                    Ativo Atual
                  </span>
                </td>
              </tr>

              {/* Benchmarks de cada ativo */}
              {summary.benchmarks.map((b, idx) => {
                const isAlphaPositive = b.alphaPercent >= 0;
                return (
                  <tr key={b.symbol} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors">
                    <td className="py-3 px-3 flex items-center gap-2">
                      <span className="text-gray-400 w-4 font-mono">{idx + 1}.</span>
                      <span className="font-bold text-gray-800 dark:text-gray-200">HODL {b.symbol}</span>
                      <span className="text-gray-400 text-[11px]">({b.name})</span>
                    </td>
                    <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                      ${b.currentValueUSD.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className={`py-3 px-3 font-semibold ${b.returnPercent >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                      {b.returnPercent >= 0 ? '+' : ''}{b.returnPercent.toFixed(2)}%
                    </td>
                    <td className="py-3 px-3">
                      <span className={`inline-flex items-center gap-0.5 font-bold ${isAlphaPositive ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                        {isAlphaPositive ? <ArrowUpRight className="w-3.5 h-3.5" /> : <ArrowDownRight className="w-3.5 h-3.5" />}
                        {isAlphaPositive ? '+' : ''}{b.alphaPercent.toFixed(2)} p.p.
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right">
                      {isAlphaPositive ? (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-emerald-700 dark:text-emerald-300 font-semibold">
                          Superado
                        </span>
                      ) : (
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300 font-semibold">
                          Superior
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* 5. Estatísticas Quantitativas dos Swaps */}
      <Card className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
        <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider mb-4">
          Estatísticas Quantitativas da Estratégia
        </h3>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="p-3 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200/60 dark:border-dark-border/80">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Swaps Favoráveis</span>
            <div className="text-lg font-bold text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              <span>{summary.stats.favorableSwaps} operações</span>
            </div>
            <span className="text-[10px] text-gray-500">Superaram ficar na moeda anterior</span>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200/60 dark:border-dark-border/80">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Swaps Desfavoráveis</span>
            <div className="text-lg font-bold text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1.5">
              <XCircle className="w-4 h-4" />
              <span>{summary.stats.unfavorableSwaps} operações</span>
            </div>
            <span className="text-[10px] text-gray-500">Ficar na moeda anterior teria rendido mais</span>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200/60 dark:border-dark-border/80">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Melhor Swap Realizado</span>
            <div className="text-lg font-bold text-blue-600 dark:text-blue-400 mt-1">
              +{summary.stats.bestSwapPercent.toFixed(2)}%
            </div>
            <span className="text-[10px] text-gray-500">Maior ganho relativo registrado</span>
          </div>

          <div className="p-3 rounded-xl bg-gray-50 dark:bg-dark-card/60 border border-gray-200/60 dark:border-dark-border/80">
            <span className="text-[11px] text-gray-400 uppercase font-semibold">Pior Swap Realizado</span>
            <div className="text-lg font-bold text-amber-600 dark:text-amber-400 mt-1">
              -{Math.abs(summary.stats.worstSwapPercent).toFixed(2)}%
            </div>
            <span className="text-[10px] text-gray-500">Maior drawdown relativo registrado</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
