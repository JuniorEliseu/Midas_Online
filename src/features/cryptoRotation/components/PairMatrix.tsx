import React, { useState } from 'react';
import { Card } from '@/components/ui/Card';
import { generatePairMatrix } from '../services/rotationEngine';
import { ArrowLeftRight, HelpCircle } from 'lucide-react';

interface PairMatrixProps {
  selectedSymbols: string[];
  pricesUSD: Record<string, number>;
  currentAsset: string;
}

export const PairMatrix: React.FC<PairMatrixProps> = ({
  selectedSymbols,
  pricesUSD,
  currentAsset,
}) => {
  const [selectedCell, setSelectedCell] = useState<{ base: string; target: string; ratio: number } | null>(null);
  const matrix = generatePairMatrix(selectedSymbols, pricesUSD);

  return (
    <div className="space-y-6">
      <Card className="p-5 bg-white dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-xs">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-4">
          <div>
            <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-2">
              <ArrowLeftRight className="w-4 h-4 text-blue-500" />
              <span>Matriz Completa de Relações de Preço (Pair Matrix)</span>
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Taxa de câmbio relativa entre todos os pares possíveis (1 unidade da linha compra X unidades da coluna).
            </p>
          </div>

          <span className="text-[11px] px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-medium">
            {selectedSymbols.length} Ativos &bull; {(selectedSymbols.length * (selectedSymbols.length - 1)) / 2} Pares Únicos
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-center border-collapse text-xs">
            <thead>
              <tr>
                <th className="p-3 text-left font-bold uppercase text-gray-400 bg-gray-50/50 dark:bg-gray-800/30 border-b border-gray-200 dark:border-dark-border">
                  Base \ Alvo
                </th>
                {selectedSymbols.map((sym) => (
                  <th
                    key={sym}
                    className={`p-3 font-bold border-b border-gray-200 dark:border-dark-border ${
                      sym === currentAsset
                        ? 'text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'text-gray-700 dark:text-gray-300'
                    }`}
                  >
                    {sym}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800/60">
              {selectedSymbols.map((base) => (
                <tr key={base} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                  <td
                    className={`p-3 text-left font-bold border-r border-gray-100 dark:border-gray-800/80 ${
                      base === currentAsset
                        ? 'text-blue-600 dark:text-blue-400 bg-blue-50/40 dark:bg-blue-950/20'
                        : 'text-gray-800 dark:text-gray-200'
                    }`}
                  >
                    {base}
                  </td>
                  {selectedSymbols.map((target) => {
                    const isSelf = base === target;
                    const ratio = matrix[base]?.[target] || 0;
                    const isCurrentPair = base === currentAsset;

                    return (
                      <td
                        key={target}
                        onClick={() => !isSelf && setSelectedCell({ base, target, ratio })}
                        className={`p-3 font-mono transition-colors ${
                          isSelf
                            ? 'text-gray-300 dark:text-gray-600 bg-gray-50/30 dark:bg-gray-900/30'
                            : isCurrentPair
                            ? 'font-bold text-blue-600 dark:text-blue-400 cursor-pointer hover:bg-blue-100/50 dark:hover:bg-blue-900/30'
                            : 'text-gray-600 dark:text-gray-300 cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800/60'
                        }`}
                      >
                        {isSelf ? '—' : ratio > 1000 ? ratio.toFixed(1) : ratio > 1 ? ratio.toFixed(3) : ratio.toFixed(5)}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {selectedCell && (
          <div className="mt-4 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900/40 flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-blue-700 dark:text-blue-300">
                1 {selectedCell.base} = {selectedCell.ratio.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} {selectedCell.target}
              </span>
              <span className="text-gray-400">&bull;</span>
              <span className="text-gray-500 dark:text-gray-400">
                Preços: ${pricesUSD[selectedCell.base]?.toFixed(2)} vs ${pricesUSD[selectedCell.target]?.toFixed(2)}
              </span>
            </div>
            <button
              onClick={() => setSelectedCell(null)}
              className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 font-semibold"
            >
              Fechar
            </button>
          </div>
        )}
      </Card>
    </div>
  );
};
