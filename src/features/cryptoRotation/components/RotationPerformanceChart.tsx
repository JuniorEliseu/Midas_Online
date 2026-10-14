import React, { useState } from 'react';
import ReactECharts from 'echarts-for-react';
import { Card } from '@/components/ui/Card';
import type { RotationConfig, RotationSwap, BenchmarkResult } from '../types';
import { useAppStore } from '@/store/useAppStore';

interface RotationPerformanceChartProps {
  config: RotationConfig;
  swaps: RotationSwap[];
  benchmarks: BenchmarkResult[];
  currentValueUSD: number;
}

export const RotationPerformanceChart: React.FC<RotationPerformanceChartProps> = ({
  config,
  swaps,
  benchmarks,
  currentValueUSD,
}) => {
  const { theme } = useAppStore();
  const [chartType, setChartType] = useState<'timeline' | 'comparison'>('timeline');

  const isDark = theme === 'dark';
  const textColor = isDark ? '#9ca3af' : '#4b5563';
  const gridColor = isDark ? '#374151' : '#e5e7eb';

  // 1. Linha do Tempo da Estratégia de Rotação e Benchmarks
  const sortedSwaps = [...swaps].sort(
    (a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()
  );

  const startTime = new Date(config.startDate || Date.now()).getTime();
  const now = Date.now();
  const initialCap = config.initialCapitalUSD || 1000;

  // Pontos para a estratégia de rotação
  const rotationPoints: [number, number][] = [[startTime, initialCap]];
  let runningVal = initialCap;

  sortedSwaps.forEach((swap) => {
    const t = new Date(swap.timestamp).getTime();
    if (t > startTime) {
      // Estima o valor no momento do swap
      const valAtSwap = swap.amountReceived * swap.priceToUSD;
      if (valAtSwap > 0) {
        runningVal = valAtSwap;
      }
      rotationPoints.push([t, runningVal]);
    }
  });
  rotationPoints.push([now, currentValueUSD]);

  // Pontos para os benchmarks
  const benchmarkSeries = benchmarks.slice(0, 5).map((bm, index) => {
    const colors = ['#f59e0b', '#8b5cf6', '#06b6d4', '#10b981', '#6b7280'];
    const color = colors[index % colors.length];
    
    return {
      name: `HODL ${bm.symbol}`,
      type: 'line' as const,
      smooth: true,
      symbolSize: 4,
      lineStyle: { width: 2, type: bm.symbol === 'USDT' ? ('dashed' as const) : ('solid' as const) },
      itemStyle: { color },
      data: [
        [startTime, initialCap],
        [now, bm.currentValueUSD],
      ],
    };
  });

  const timelineOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      confine: true,
      position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
        return [(size.viewSize[0] - size.contentSize[0]) / 2, 8];
      },
      backgroundColor: isDark ? '#1f2937' : '#ffffff',
      borderColor: isDark ? '#374151' : '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: isDark ? '#f3f4f6' : '#111827', fontSize: 12 },
      extraCssText: 'box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35); border-radius: 10px; z-index: 100;',
      formatter: (params: any[]) => {
        if (!params || params.length === 0) return '';
        const dateStr = new Date(params[0].value[0]).toLocaleString('pt-BR');
        let content = `<div class="font-bold mb-1">${dateStr}</div>`;
        params.forEach((item) => {
          const val = Number(item.value[1]).toLocaleString('en-US', {
            style: 'currency',
            currency: 'USD',
          });
          content += `<div class="flex items-center gap-2 justify-between">
            <span style="color:${item.color}">${item.seriesName}:</span>
            <span class="font-semibold">${val}</span>
          </div>`;
        });
        return content;
      },
    },
    legend: {
      top: '2%',
      textStyle: { color: textColor, fontSize: 11 },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '5%',
      top: '15%',
      containLabel: true,
    },
    xAxis: {
      type: 'time',
      axisLine: { lineStyle: { color: gridColor } },
      axisLabel: { color: textColor, fontSize: 11 },
      splitLine: { show: false },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: gridColor } },
      axisLabel: {
        color: textColor,
        fontSize: 11,
        formatter: (val: number) => `$${val.toLocaleString('en-US')}`,
      },
      splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
    },
    series: [
      {
        name: 'Crypto Rotation',
        type: 'line',
        smooth: true,
        symbolSize: 7,
        itemStyle: { color: '#3b82f6' }, // Blue
        lineStyle: { width: 3.5 },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(59, 130, 246, 0.28)' },
              { offset: 1, color: 'rgba(59, 130, 246, 0.0)' },
            ],
          },
        },
        data: rotationPoints,
        zlevel: 3,
      },
      ...benchmarkSeries,
    ],
  };

  // 2. Gráfico de Comparação de Retornos (%)
  const strategyReturn = config.initialCapitalUSD > 0
    ? ((currentValueUSD / config.initialCapitalUSD) - 1) * 100
    : 0;

  const comparisonCategories = ['Crypto Rotation', ...benchmarks.slice(0, 6).map((b) => `HODL ${b.symbol}`)];
  const comparisonValues = [
    strategyReturn,
    ...benchmarks.slice(0, 6).map((b) => b.returnPercent),
  ];

  const comparisonColors = [
    '#3b82f6',
    ...benchmarks.slice(0, 6).map((b) => (b.returnPercent >= 0 ? '#10b981' : '#ef4444')),
  ];

  const comparisonOption = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
      confine: true,
      position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
        return [(size.viewSize[0] - size.contentSize[0]) / 2, 8];
      },
      backgroundColor: isDark ? '#1f2937' : '#ffffff',
      borderColor: isDark ? '#374151' : '#e5e7eb',
      borderWidth: 1,
      textStyle: { color: isDark ? '#f3f4f6' : '#111827' },
      extraCssText: 'box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35); border-radius: 10px; z-index: 100;',
      formatter: (params: any[]) => {
        if (!params || params.length === 0) return '';
        const item = params[0];
        const val = Number(item.value).toFixed(2);
        const sign = Number(item.value) >= 0 ? '+' : '';
        return `<strong>${item.name}</strong>: ${sign}${val}%`;
      },
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '10%',
      top: '8%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      data: comparisonCategories,
      axisLabel: { color: textColor, interval: 0, fontSize: 11, rotate: 20 },
      axisLine: { lineStyle: { color: gridColor } },
    },
    yAxis: {
      type: 'value',
      axisLine: { lineStyle: { color: gridColor } },
      axisLabel: {
        color: textColor,
        formatter: '{value}%',
      },
      splitLine: { lineStyle: { color: gridColor, type: 'dashed' } },
    },
    series: [
      {
        name: 'Retorno Acumulado',
        type: 'bar',
        data: comparisonValues.map((val, i) => ({
          value: Number(val.toFixed(2)),
          itemStyle: { color: comparisonColors[i], borderRadius: [4, 4, 0, 0] },
        })),
        label: {
          show: true,
          position: 'top',
          color: textColor,
          formatter: (params: any) => `${params.value >= 0 ? '+' : ''}${params.value}%`,
          fontSize: 10,
          fontWeight: 'bold',
        },
      },
    ],
  };

  return (
    <Card className="p-4 border-0 shadow-sm bg-white dark:bg-dark-card border-gray-200 dark:border-dark-border">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 pb-3 mb-2 border-b border-gray-100 dark:border-gray-800/80">
        <div>
          <h3 className="text-sm font-bold text-gray-800 dark:text-gray-100 uppercase tracking-wider flex items-center gap-2">
            <span>Evolução do Patrimônio & Benchmarks</span>
            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold">
              ECharts Pro
            </span>
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Comparativo de retorno da Rotação vs HODL de cada moeda e USDT.
          </p>
        </div>

        <div className="flex bg-gray-100 dark:bg-gray-800/80 rounded-lg p-1">
          <button
            onClick={() => setChartType('timeline')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              chartType === 'timeline'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            Curva Histórica ($)
          </button>
          <button
            onClick={() => setChartType('comparison')}
            className={`px-3 py-1 text-xs font-semibold rounded-md transition-all ${
              chartType === 'comparison'
                ? 'bg-white dark:bg-gray-700 text-blue-600 dark:text-blue-400 shadow-xs'
                : 'text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100'
            }`}
          >
            Retorno Final (%)
          </button>
        </div>
      </div>

      <div className="h-[340px] w-full pt-2">
        <ReactECharts
          option={chartType === 'timeline' ? timelineOption : comparisonOption}
          style={{ height: '100%', width: '100%' }}
          notMerge={true}
        />
      </div>
    </Card>
  );
};
