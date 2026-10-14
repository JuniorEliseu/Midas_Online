import React, { useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import type { DCAOperation } from '@/types';
import { Card } from '@/components/ui/Card';

interface DCAPnlChartProps {
  operations: DCAOperation[];
  effectiveQuotes: Record<string, number>;
  usdcRate: number;
}

type TimeFrame = '1M' | '6M' | '1Y' | 'ALL';

export const DCAPnlChart: React.FC<DCAPnlChartProps> = ({ operations, effectiveQuotes, usdcRate }) => {
  const [timeFrame, setTimeFrame] = useState<TimeFrame>('1Y');

  const chartData = useMemo(() => {
    const sortedOps = [...operations].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
    
    // Series data: array of [timestamp, value]
    const btcData: [number, number][] = [];
    const ethData: [number, number][] = [];
    const solData: [number, number][] = [];
    
    // Tracking state for each asset
    const state = {
      BTC: { netAmount: 0, totalCost: 0, realizedPnl: 0 },
      ETH: { netAmount: 0, totalCost: 0, realizedPnl: 0 },
      SOL: { netAmount: 0, totalCost: 0, realizedPnl: 0 }
    };
    
    // We want a point on the global line whenever ANY operation happens
    const globalData: [number, number][] = [];

    // Filter by timeframe
    const now = Date.now();
    let cutoff = 0;
    if (timeFrame === '1M') cutoff = now - 30 * 24 * 60 * 60 * 1000;
    else if (timeFrame === '6M') cutoff = now - 180 * 24 * 60 * 60 * 1000;
    else if (timeFrame === '1Y') cutoff = now - 365 * 24 * 60 * 60 * 1000;

    // Se não houver operações, retorna vazio
    if (sortedOps.length === 0) {
      return { btcData, ethData, solData, globalData };
    }

    // Ponto inicial no gráfico (0 P&L na data da primeira operação ou início do cutoff)
    const firstOpTime = new Date(sortedOps[0].date).getTime();
    const startTime = Math.max(cutoff, firstOpTime - (24 * 60 * 60 * 1000)); // 1 dia antes
    
    btcData.push([startTime, 0]);
    ethData.push([startTime, 0]);
    solData.push([startTime, 0]);
    globalData.push([startTime, 0]);

    sortedOps.forEach(op => {
      const ts = new Date(op.date).getTime();
      const asset = op.asset as 'BTC' | 'ETH' | 'SOL';
      if (!state[asset]) return;

      const s = state[asset];
      
      if (op.type === 'buy') {
        s.netAmount += op.amountAsset;
        s.totalCost += op.totalUSDC;
      } else {
        const avgCost = s.netAmount > 0 ? s.totalCost / s.netAmount : 0;
        s.realizedPnl += op.amountAsset * (op.executedPrice - avgCost);
        s.netAmount = Math.max(0, s.netAmount - op.amountAsset);
        s.totalCost = Math.max(0, s.totalCost - (op.amountAsset * avgCost));
      }

      // Add point for specific asset (only Realized PnL historically)
      if (asset === 'BTC') btcData.push([ts, s.realizedPnl]);
      if (asset === 'ETH') ethData.push([ts, s.realizedPnl]);
      if (asset === 'SOL') solData.push([ts, s.realizedPnl]);

      // Add point for global
      const totalRealized = state.BTC.realizedPnl + state.ETH.realizedPnl + state.SOL.realizedPnl;
      globalData.push([ts, totalRealized]);
    });

    // Add current point (Unrealized + Realized) for today
    const addFinalPoint = (asset: 'BTC' | 'ETH' | 'SOL', dataArray: [number, number][]) => {
      const s = state[asset];
      const livePrice = (effectiveQuotes[asset] || 0) / usdcRate;
      const unrealized = (s.netAmount * livePrice) - s.totalCost;
      const totalPnl = s.realizedPnl + unrealized;
      dataArray.push([now, totalPnl]);
      return totalPnl;
    };

    const finalBtc = addFinalPoint('BTC', btcData);
    const finalEth = addFinalPoint('ETH', ethData);
    const finalSol = addFinalPoint('SOL', solData);
    
    globalData.push([now, finalBtc + finalEth + finalSol]);

    // Apply time cutoff filter
    const filterByTime = (data: [number, number][]) => {
      if (timeFrame === 'ALL') return data;
      // Sempre mantém o último ponto e filtra os anteriores
      const filtered = data.filter(d => d[0] >= cutoff || d[0] === now);
      // Se tiver vazio ou só 1 ponto, adicionamos um ponto inicial simulado no cutoff com o valor do primeiro elemento válido encontrado (ou 0)
      if (filtered.length <= 1 && data.length > 0) {
        const closestPastPoint = [...data].reverse().find(d => d[0] <= cutoff);
        if (closestPastPoint) {
           filtered.unshift([cutoff, closestPastPoint[1]]);
        }
      }
      return filtered;
    };

    return {
      btcData: filterByTime(btcData),
      ethData: filterByTime(ethData),
      solData: filterByTime(solData),
      globalData: filterByTime(globalData)
    };
  }, [operations, effectiveQuotes, usdcRate, timeFrame]);

  const option = {
    tooltip: {
      trigger: 'axis',
      confine: true,
      position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
        return [(size.viewSize[0] - size.contentSize[0]) / 2, 8];
      },
      formatter: function (params: any) {
        let result = `<div class="font-bold mb-1" style="color: #6b7280">${new Date(params[0].value[0]).toLocaleDateString()}</div>`;
        params.forEach((param: any) => {
          const isNegative = param.value[1] < 0;
          const color = isNegative ? '#ef4444' : '#10b981';
          const sign = param.value[1] > 0 ? '+' : '';
          const val = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(param.value[1]);
          result += `<div>${param.marker} ${param.seriesName}: <span style="color:${color};font-weight:bold">${sign}${val}</span></div>`;
        });
        return result;
      },
      backgroundColor: 'rgba(17, 24, 39, 0.95)',
      borderColor: '#374151',
      borderWidth: 1,
      textStyle: { color: '#f3f4f6' },
      extraCssText: 'box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35); border-radius: 10px; z-index: 100;'
    },
    legend: {
      data: ['Global P&L', 'BTC', 'ETH', 'SOL'],
      textStyle: { color: '#9ca3af' },
      bottom: 0,
      icon: 'circle'
    },
    grid: {
      left: '2%',
      right: '4%',
      bottom: '12%',
      top: '5%',
      containLabel: true
    },
    xAxis: {
      type: 'time',
      splitLine: { show: false },
      axisLine: { lineStyle: { color: '#4b5563' } },
      axisLabel: { 
        color: '#9ca3af',
        formatter: (val: number) => {
           const d = new Date(val);
           return `${d.getDate()}/${d.getMonth()+1}`;
        }
      }
    },
    yAxis: {
      type: 'value',
      axisLabel: {
        formatter: '${value}',
        color: '#9ca3af'
      },
      splitLine: { lineStyle: { color: '#374151', type: 'dashed' } }
    },
    series: [
      {
        name: 'Global P&L',
        type: 'line',
        showSymbol: false,
        data: chartData.globalData,
        lineStyle: { width: 3, type: 'dashed' },
        itemStyle: { color: '#d1d5db' }, // Gray 300
        zlevel: 1
      },
      {
        name: 'BTC',
        type: 'line',
        symbolSize: 6,
        data: chartData.btcData,
        itemStyle: { color: '#f59e0b' } // Amber
      },
      {
        name: 'ETH',
        type: 'line',
        symbolSize: 6,
        data: chartData.ethData,
        itemStyle: { color: '#8b5cf6' } // Purple
      },
      {
        name: 'SOL',
        type: 'line',
        symbolSize: 6,
        data: chartData.solData,
        itemStyle: { color: '#06b6d4' } // Cyan
      }
    ]
  };

  return (
    <Card className="p-1 mb-6 border-0 shadow-sm bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border">
      <div className="flex justify-between items-center px-4 pt-3 pb-1 border-b border-gray-100 dark:border-gray-800/60">
        <h3 className="text-[13px] font-bold text-gray-800 dark:text-gray-200 uppercase tracking-wider">Evolução do Patrimônio (DCA)</h3>
        <div className="flex bg-gray-100 dark:bg-gray-800/60 rounded-md p-0.5">
          {(['1M', '6M', '1Y', 'ALL'] as TimeFrame[]).map(tf => (
            <button
              key={tf}
              onClick={() => setTimeFrame(tf)}
              className={`px-3 py-1 text-[10px] font-bold rounded-sm transition-colors ${
                timeFrame === tf 
                  ? 'bg-white dark:bg-gray-700 text-indigo-600 dark:text-indigo-400 shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700 dark:text-gray-400 dark:hover:text-gray-200'
              }`}
            >
              {tf === 'ALL' ? 'TUDO' : tf}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[300px] w-full p-2">
        {operations.length > 0 ? (
          <ReactECharts option={option} style={{ height: '100%', width: '100%' }} />
        ) : (
          <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
            <p className="text-sm">Nenhuma operação de DCA registrada ainda.</p>
          </div>
        )}
      </div>
    </Card>
  );
};
