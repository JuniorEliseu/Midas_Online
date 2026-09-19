import React from 'react';
import { Card } from '@/components/ui/Card';
import { CheckCircle2, XCircle, MinusCircle, ArrowRight, Trash2, Calendar, Edit } from 'lucide-react';
import type { RotationSwap } from '../types';
import { evaluateSwapRetrospectively } from '../services/rotationEngine';

interface SwapHistoryTableProps {
  swaps: RotationSwap[];
  pricesUSD: Record<string, number>;
  onDeleteSwap?: (swapId: string) => Promise<void>;
  onEditSwap?: (swap: RotationSwap) => void;
}

export const SwapHistoryTable: React.FC<SwapHistoryTableProps> = ({
  swaps,
  pricesUSD,
  onDeleteSwap,
  onEditSwap,
}) => {
  const sortedSwaps = [...swaps].sort(
    (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
  );

  return (
    <Card className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider">
            Livro de Operações (Histórico de Swaps)
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Registro contábil de todas as rotações executadas com avaliação retrospectiva de acerto.
          </p>
        </div>
        <span className="text-xs text-gray-400 font-semibold">
          {swaps.length} operações registradas
        </span>
      </div>

      {swaps.length === 0 ? (
        <div className="text-center py-10 text-gray-400">
          <Calendar className="w-8 h-8 mx-auto mb-2 opacity-40" />
          <p className="text-sm">Nenhum swap registrado até o momento.</p>
          <p className="text-xs mt-1 text-gray-500">
            Quando você registrar sua primeira troca, ela aparecerá aqui com sua análise quantitativa.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-gray-800">
              <tr>
                <th className="py-2.5 px-3">Data / Hora</th>
                <th className="py-2.5 px-3">Operação</th>
                <th className="py-2.5 px-3">Enviado</th>
                <th className="py-2.5 px-3">Recebido</th>
                <th className="py-2.5 px-3">Ratio Executado</th>
                <th className="py-2.5 px-3">Avaliação Retrospectiva</th>
                {onDeleteSwap && <th className="py-2.5 px-3 text-right">Ações</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60 font-medium">
              {sortedSwaps.map((swap) => {
                const evalResult =
                  swap.retrospectiveEvaluation || evaluateSwapRetrospectively(swap, pricesUSD);

                return (
                  <tr
                    key={swap.id}
                    className="hover:bg-gray-50/60 dark:hover:bg-gray-800/40 transition-colors"
                  >
                    <td className="py-3 px-3 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                      {new Date(swap.timestamp).toLocaleString('pt-BR', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5 font-bold">
                        <span className="text-gray-800 dark:text-gray-200">{swap.fromAsset}</span>
                        <ArrowRight className="w-3.5 h-3.5 text-blue-500" />
                        <span className="text-blue-600 dark:text-blue-400">{swap.toAsset}</span>
                      </div>
                    </td>

                    <td className="py-3 px-3 text-gray-700 dark:text-gray-300">
                      {swap.amountSent.toLocaleString('pt-BR', { maximumFractionDigits: 6 })}{' '}
                      {swap.fromAsset}
                    </td>

                    <td className="py-3 px-3 font-semibold text-gray-900 dark:text-gray-100">
                      {swap.amountReceived.toLocaleString('pt-BR', { maximumFractionDigits: 6 })}{' '}
                      {swap.toAsset}
                    </td>

                    <td className="py-3 px-3 font-mono text-gray-600 dark:text-gray-300">
                      {swap.executionRatio.toFixed(6)}
                    </td>

                    <td className="py-3 px-3">
                      {evalResult ? (
                        evalResult.status === 'FAVORABLE' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-bold">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Favorável (+{evalResult.alphaPercent.toFixed(1)} p.p.)</span>
                          </span>
                        ) : evalResult.status === 'UNFAVORABLE' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 font-bold">
                            <XCircle className="w-3.5 h-3.5" />
                            <span>Desfavorável ({evalResult.alphaPercent.toFixed(1)} p.p.)</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-500 font-medium">
                            <MinusCircle className="w-3.5 h-3.5" />
                            <span>Neutro ({evalResult.alphaPercent.toFixed(1)} p.p.)</span>
                          </span>
                        )
                      ) : (
                        <span className="text-gray-400 text-[11px]">Calculando...</span>
                      )}
                    </td>

                    {(onEditSwap || onDeleteSwap) && (
                      <td className="py-3 px-3 text-right">
                        {onEditSwap && (
                          <button
                            onClick={() => onEditSwap(swap)}
                            className="p-1 rounded-md text-gray-400 hover:text-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/30 transition-colors mr-2"
                            title="Editar este swap"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                        )}
                        {onDeleteSwap && (
                          <button
                            onClick={() => swap.id && onDeleteSwap(swap.id)}
                            className="p-1 rounded-md text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                            title="Excluir este swap"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
};
