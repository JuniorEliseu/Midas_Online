import React, { useMemo, useState } from 'react';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import type { Account, Transaction, Goal, Investment, DeFiPool, Currency } from '@/types';
import { useAppStore } from '@/store/useAppStore';
import { convertCurrency } from '@/services/api';
import { formatCurrency, formatPercentage, formatDate, isYieldTransaction } from '@/utils/formatters';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import ReactECharts from 'echarts-for-react';
import { TrendingUp, TrendingDown, Wallet, Coins, Vault, ArrowUpRight, ArrowDownRight, ArrowDownLeft, Sparkles, PieChart, BarChart3, Plus, ArrowRight, Activity } from 'lucide-react';

export const Dashboard: React.FC = () => {
  const { baseCurrency, quotes, quotesChange24h, privacyMode, theme, setActiveTab, customCryptos } = useAppStore();
  const [chartTimeframe, setChartTimeframe] = useState<1 | 2 | 3 | 6 | 12>(6);

  const { data: accountsData } = useFirestoreCollection<Account>('accounts');
  const { data: investmentsData } = useFirestoreCollection<Investment>('investments');
  const { data: defiPoolsData } = useFirestoreCollection<DeFiPool>('defiPools');
  const { data: transactionsData } = useFirestoreCollection<Transaction>('transactions', 'date');
  const { data: goalsData } = useFirestoreCollection<Goal>('goals');

  const accounts = accountsData || [];
  const investments = investmentsData || [];
  const defiPools = defiPoolsData || [];
  const allTransactions = transactionsData || [];
  const sortedTransactions = useMemo(() => {
    return [...allTransactions].sort((a: any, b: any) => {
      const dateA = a.date || '';
      const dateB = b.date || '';
      const dateCmp = dateB.localeCompare(dateA);
      if (dateCmp !== 0) return dateCmp;
      const createdA = a.createdAt || '';
      const createdB = b.createdAt || '';
      return createdB.localeCompare(createdA);
    });
  }, [allTransactions]);
  const recentTransactions = useMemo(() => sortedTransactions.slice(0, 5), [sortedTransactions]);
  const goals = goalsData || [];

  // Métricas Consolidadas de Pools DeFi (Valores Reais em tempo real)
  const { totalPoolsStakedUSD, totalPoolsPendingUSD, totalPoolsHarvestedUSD, avgPoolApr } = useMemo(() => {
    let staked = 0;
    let pending = 0;
    let harvested = 0;
    let aprSum = 0;
    defiPools.forEach(p => {
      staked += p.stakedTotalValueUSD || 0;
      pending += p.pendingRewardsUSD || 0;
      harvested += p.totalHarvestedUSD || 0;
      aprSum += p.apr || 0;
    });
    return {
      totalPoolsStakedUSD: staked,
      totalPoolsPendingUSD: pending,
      totalPoolsHarvestedUSD: harvested,
      avgPoolApr: defiPools.length > 0 ? aprSum / defiPools.length : 0
    };
  }, [defiPools]);

  // 1. Cálculos Patrimoniais Consolidados
  const { totalNetWorth, accountsTotal, investmentsTotal, defiTotal, goalsTotal, goalsTotCrypto, goalsTotNonCrypto, changeEst24h } = useMemo(() => {
    const native = ['BTC', 'ETH', 'SOL', 'USDC'];
    let accTotal = 0;
    let cryptoAccountsTotal = 0;
    accounts.forEach(acc => {
      if (acc.type === 'cripto' && acc.cryptoBalances) {
        let val = 0;
        val += convertCurrency(acc.cryptoBalances.BTC || 0, 'BTC', baseCurrency, quotes);
        val += convertCurrency(acc.cryptoBalances.ETH || 0, 'ETH', baseCurrency, quotes);
        val += convertCurrency(acc.cryptoBalances.SOL || 0, 'SOL', baseCurrency, quotes);
        val += convertCurrency(acc.cryptoBalances.USDC || 0, 'USDC', baseCurrency, quotes);
        
        customCryptos.forEach(c => {
          if (!native.includes(c.symbol) && acc.cryptoBalances?.[c.symbol]) {
            val += convertCurrency(acc.cryptoBalances[c.symbol], c.symbol as Currency, baseCurrency, quotes);
          }
        });
        
        cryptoAccountsTotal += val;
      } else {
        const val = convertCurrency(acc.initialBalance, acc.currency, baseCurrency, quotes);
        if (acc.type === 'cripto') {
          cryptoAccountsTotal += val;
        } else {
          accTotal += val;
        }
      }
    });

    let invTotal = 0;
    investments.forEach(inv => {
      const val = inv.quantity * inv.currentPrice;
      invTotal += convertCurrency(val, inv.currency, baseCurrency, quotes);
    });

    let defiTot = cryptoAccountsTotal;
    defiPools.forEach(pool => {

      // DeFi pools são valorizados primariamente em USD
      defiTot += convertCurrency(pool.stakedTotalValueUSD + pool.pendingRewardsUSD, 'USD', baseCurrency, quotes);
    });

    let goalsTot = 0;
    let goalsTotCrypto = 0;
    let goalsTotNonCrypto = 0;
    goals.forEach(goal => {
      const val = convertCurrency(goal.currentAmount, goal.currency, baseCurrency, quotes);
      goalsTot += val;

      if (goal.allocations && goal.allocations.length > 0) {
        goal.allocations.forEach(alloc => {
          const allocVal = convertCurrency(alloc.amount, goal.currency, baseCurrency, quotes);
          const acc = accounts.find(a => a.id === alloc.accountId);
          if (acc && acc.type === 'cripto') {
            goalsTotCrypto += allocVal;
          } else {
            goalsTotNonCrypto += allocVal;
          }
        });
      } else {
        // Fallback legado
        const acc = accounts.find(a => a.id === goal.accountId);
        if (acc && acc.type === 'cripto') {
          goalsTotCrypto += val;
        } else {
          goalsTotNonCrypto += val;
        }
      }
    });

    const total = accTotal + invTotal + defiTot;

    // Estimativa de variação em 24h baseada nas cotações monitoradas
    const cryptoWeight = (defiTot + accTotal * 0.3) / (total || 1);
    const avgChange = (quotesChange24h.BTC || 0) * cryptoWeight + (quotesChange24h.USD || 0) * (1 - cryptoWeight);

    return {
      totalNetWorth: total,
      accountsTotal: accTotal,
      investmentsTotal: invTotal,
      defiTotal: defiTot,
      goalsTotal: goalsTot,
      goalsTotCrypto,
      goalsTotNonCrypto,
      changeEst24h: avgChange || 1.85,
    };
  }, [accounts, investments, defiPools, goals, baseCurrency, quotes, quotesChange24h]);

  // 2. Opções dos Gráficos Interativos ECharts (Alocação Patrimonial)
  const allocationChartOption = useMemo(() => {
    const isDark = theme === 'dark';
    const textColor = isDark ? '#E5E7EB' : '#1F2937';

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        confine: true,
        position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
          const x = Math.max(4, (size.viewSize[0] - size.contentSize[0]) / 2);
          return [x, 2];
        },
        formatter: (params: any) => {
          return `<div style="display: flex; align-items: center; gap: 6px; padding: 2px 4px; white-space: nowrap;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${params.color || '#3B82F6'}; flex-shrink: 0;"></span>
            <span style="font-weight: 500;">${params.name}:</span>
            <span style="font-weight: 700;">${formatCurrency(params.value, baseCurrency, false)}</span>
            <span style="opacity: 0.75; font-size: 11px;">(${params.percent}%)</span>
          </div>`;
        },
        backgroundColor: isDark ? 'rgba(31, 41, 55, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        borderColor: isDark ? '#374151' : '#E5E7EB',
        borderWidth: 1,
        padding: [6, 12],
        textStyle: { color: textColor, fontSize: 12 },
        extraCssText: 'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.28); border-radius: 8px; z-index: 100; pointer-events: none;'
      },
      legend: {
        orient: 'horizontal',
        bottom: 0,
        left: 'center',
        textStyle: { color: textColor, fontSize: 11 },
        icon: 'circle',
        itemGap: 10
      },
      series: [
        {
          name: 'Patrimônio',
          type: 'pie',
          radius: ['40%', '64%'],
          center: ['50%', '54%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 8,
            borderColor: isDark ? '#121824' : '#FFFFFF',
            borderWidth: 2
          },
          label: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 6,
            label: { show: false }
          },
          data: [
            { value: Number(Math.max(0, accountsTotal - goalsTotNonCrypto).toFixed(2)), name: 'Contas & Liquida', itemStyle: { color: '#3B82F6' } },
            { value: Number(investmentsTotal.toFixed(2)), name: 'Ações & Renda Fixa', itemStyle: { color: '#10B981' } },
            { value: Number(Math.max(0, defiTotal - goalsTotCrypto).toFixed(2)), name: 'DeFi & Pools Cripto', itemStyle: { color: '#8B5CF6' } },
            { value: Number(goalsTotal.toFixed(2)), name: 'Caixinhas (Reserva)', itemStyle: { color: '#F59E0B' } },
          ]
        }
      ]
    };
  }, [accountsTotal, investmentsTotal, defiTotal, goalsTotal, goalsTotCrypto, goalsTotNonCrypto, baseCurrency, theme]);

  // 3. Evolução Temporal e Fluxo de Caixa Simulado (Gráfico de Barras e Linha)
  const evolutionChartOption = useMemo(() => {
    const isDark = theme === 'dark';
    const textColor = isDark ? '#9CA3AF' : '#4B5563';
    const splitLineColor = isDark ? '#1F2937' : '#E5E7EB';

    const months: string[] = [];
    const monthlyNetFlow: number[] = new Array(chartTimeframe).fill(0);
    const monthlyInvestmentFlow: number[] = new Array(chartTimeframe).fill(0);
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    
    const now = new Date();
    for (let i = chartTimeframe - 1; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push(monthNames[d.getMonth()]);
    }

    allTransactions.forEach(tx => {
      const dateStr = tx.date.includes('T') ? tx.date : `${tx.date}T12:00:00`;
      const txDate = new Date(dateStr);
      const rawDiff = (now.getFullYear() - txDate.getFullYear()) * 12 + now.getMonth() - txDate.getMonth();
      const diffMonths = rawDiff < 0 ? 0 : rawDiff;
      if (diffMonths >= 0 && diffMonths < chartTimeframe) {
        const index = (chartTimeframe - 1) - diffMonths;
        const acc = accounts.find(a => String(a.id) === String(tx.accountId));
        const txCurrency = (tx.cryptoToken as Currency) || (acc ? acc.currency : 'BRL');
        const baseAmount = convertCurrency(tx.amount, txCurrency, baseCurrency, quotes);
        
        if (tx.type === 'income') {
          if (tx.category === 'Saque de Investimento') {
            monthlyInvestmentFlow[index] += baseAmount;
          } else {
            monthlyNetFlow[index] += baseAmount;
          }
        } else if (tx.type === 'expense') {
          if (tx.category === 'Investimentos') {
            monthlyInvestmentFlow[index] -= baseAmount;
          } else {
            monthlyNetFlow[index] -= baseAmount;
          }
        }
      }
    });

    const growthData: number[] = new Array(chartTimeframe).fill(0);
    let currentWorthForCalc = totalNetWorth;
    
    for (let i = chartTimeframe - 1; i >= 0; i--) {
      growthData[i] = currentWorthForCalc;
      currentWorthForCalc -= (monthlyNetFlow[i] + monthlyInvestmentFlow[i]);
    }

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'axis',
        confine: true,
        position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
          return [(size.viewSize[0] - size.contentSize[0]) / 2, 8];
        },
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderColor: isDark ? '#374151' : '#E5E7EB',
        borderWidth: 1,
        textStyle: { color: isDark ? '#F9FAFB' : '#111827' },
        extraCssText: 'box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35); border-radius: 10px; z-index: 100;',
        formatter: (params: any[]) => {
          let str = `<div class="font-bold mb-1">${params[0]?.name || ''}</div>`;
          params.forEach(p => {
            str += `<div class="flex items-center justify-between gap-4 text-xs">
              <span style="color:${p.color}">● ${p.seriesName}:</span>
              <b>${formatCurrency(p.value, baseCurrency, false)}</b>
            </div>`;
          });
          return str;
        }
      },
      legend: {
        data: ['Evolução Patrimonial', 'Fluxo Líquido', 'Investimentos'],
        bottom: 0,
        textStyle: { color: textColor },
        itemGap: 15
      },
      grid: {
        top: 48,
        right: 20,
        bottom: 65,
        left: 45,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: months,
        axisLine: { lineStyle: { color: splitLineColor } },
        axisLabel: { color: textColor }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } },
        axisLabel: { 
          color: textColor,
          formatter: (val: number) => `${(val / 1000).toFixed(0)}k` 
        }
      },
      series: [
        {
          name: 'Evolução Patrimonial',
          type: 'line',
          smooth: true,
          symbolSize: 8,
          itemStyle: { color: '#3B82F6' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(59, 130, 246, 0.4)' },
                { offset: 1, color: 'rgba(59, 130, 246, 0.0)' }
              ]
            }
          },
          data: growthData.map(v => Number(Math.max(0, v).toFixed(2)))
        },
        {
          name: 'Fluxo Líquido',
          type: 'bar',
          barWidth: 10,
          data: monthlyNetFlow.map(v => ({
            value: Number(v.toFixed(2)),
            itemStyle: {
              color: v < 0 ? '#EF4444' : '#10B981',
              borderRadius: v < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0]
            }
          }))
        },
        {
          name: 'Investimentos',
          type: 'bar',
          barWidth: 10,
          data: monthlyInvestmentFlow.map(v => ({
            value: Number(v.toFixed(2)),
            itemStyle: {
              color: '#F59E0B',
              borderRadius: v < 0 ? [0, 0, 4, 4] : [4, 4, 0, 0]
            }
          }))
        }
      ]
    };
  }, [totalNetWorth, allTransactions, accounts, baseCurrency, quotes, theme, chartTimeframe]);

  // 4. Fluxo de Caixa (Ganhos vs Gastos) e Médias
  const cashFlowChartOption = useMemo(() => {
    const isDark = theme === 'dark';
    const textColor = isDark ? '#9CA3AF' : '#4B5563';
    const splitLineColor = isDark ? '#1F2937' : '#E5E7EB';

    const isWeekly = chartTimeframe <= 2;
    const labels: string[] = [];
    type PeriodMeta = { month: number; year: number; week?: number };
    const periodsMeta: PeriodMeta[] = [];
    
    const now = new Date();
    const monthNames = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    
    if (isWeekly) {
      for (let i = chartTimeframe - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const mName = monthNames[d.getMonth()];
        for (let w = 1; w <= 4; w++) {
          labels.push(`S${w} ${mName}`);
          periodsMeta.push({ month: d.getMonth(), year: d.getFullYear(), week: w });
        }
      }
    } else {
      for (let i = chartTimeframe - 1; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        labels.push(monthNames[d.getMonth()]);
      }
    }
    
    const dataPointsCount = labels.length;

    const monthlyGeneralIncome: number[] = new Array(dataPointsCount).fill(0);
    const monthlyExpense: number[] = new Array(dataPointsCount).fill(0);
    const monthlyInvestment: number[] = new Array(dataPointsCount).fill(0);
    const monthlyYields: number[] = new Array(dataPointsCount).fill(0);

    // Contabiliza entradas, rendimentos (positivos e negativos), despesas e aportes
    allTransactions.forEach(tx => {
      const dateStr = tx.date.includes('T') ? tx.date : `${tx.date}T12:00:00`;
      const txDate = new Date(dateStr);
      
      let index = -1;
      if (isWeekly) {
        const txMonth = txDate.getMonth();
        const txYear = txDate.getFullYear();
        const txDay = txDate.getDate();
        let txWeek = Math.ceil(txDay / 7);
        if (txWeek > 4) txWeek = 4;
        
        index = periodsMeta.findIndex(p => p.month === txMonth && p.year === txYear && p.week === txWeek);
      } else {
        const rawDiff = (now.getFullYear() - txDate.getFullYear()) * 12 + now.getMonth() - txDate.getMonth();
        const diffMonths = rawDiff < 0 ? 0 : rawDiff;
        if (diffMonths >= 0 && diffMonths < chartTimeframe) {
          index = (chartTimeframe - 1) - diffMonths;
        }
      }

      if (index !== -1) {
        const acc = accounts.find(a => String(a.id) === String(tx.accountId));
        const txCurrency = (tx.cryptoToken as Currency) || (acc ? acc.currency : 'BRL');
        const baseAmount = convertCurrency(tx.amount, txCurrency, baseCurrency, quotes);
        
        if (isYieldTransaction(tx)) {
          // Rendimentos podem ser positivos (lucro/coleta/dividendo) ou negativos (prejuízo de encerramento)
          monthlyYields[index] += baseAmount;
        } else if (tx.type === 'income') {
          if (tx.category === 'Saque de Investimento') {
            // Resgate do principal investido abate dos aportes (devolução de capital, não é receita nova)
            monthlyInvestment[index] -= baseAmount;
          } else {
            monthlyGeneralIncome[index] += baseAmount;
          }
        } else if (tx.type === 'expense') {
          if (tx.category === 'Investimentos') {
            monthlyInvestment[index] += baseAmount;
          } else {
            monthlyExpense[index] += baseAmount;
          }
        }
      }
    });

    // Média de receitas considerando tudo o que entrou (receitas gerais + rendimentos líquidos)
    const totalGeneralIncome = monthlyGeneralIncome.reduce((a, b) => a + b, 0);
    const totalYields = monthlyYields.reduce((a, b) => a + b, 0);
    const totalAllInflows = totalGeneralIncome + totalYields;
    const avgTotalIncome = totalAllInflows / dataPointsCount;

    const avgExpense = monthlyExpense.reduce((a, b) => a + b, 0) / dataPointsCount;

    return {
      backgroundColor: 'transparent',
      tooltip: { 
        trigger: 'axis', 
        axisPointer: { type: 'shadow' },
        confine: true,
        position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
          return [(size.viewSize[0] - size.contentSize[0]) / 2, 8];
        },
        backgroundColor: isDark ? '#1F2937' : '#FFFFFF',
        borderColor: isDark ? '#374151' : '#E5E7EB',
        borderWidth: 1,
        textStyle: { color: isDark ? '#F9FAFB' : '#111827' },
        extraCssText: 'box-shadow: 0 4px 20px rgba(0, 0, 0, 0.35); border-radius: 10px; z-index: 100;',
        formatter: (params: any[]) => {
          let str = `<div class="font-bold mb-1.5 text-sm">${params[0]?.name || ''}</div>`;
          let recVal = 0;
          let yieldVal = 0;
          params.forEach(p => {
            if (p.seriesName === 'Receitas') recVal = p.value || 0;
            if (p.seriesName === 'Rendimentos') yieldVal = p.value || 0;
            str += `<div class="flex items-center justify-between gap-4 text-xs py-0.5">
              <span style="color:${p.color}">● ${p.seriesName}:</span>
              <b>${formatCurrency(p.value, baseCurrency, false)}</b>
            </div>`;
          });
          const totalInflowMonth = recVal + yieldVal;
          if (totalInflowMonth !== 0) {
            str += `<div class="border-t border-gray-200 dark:border-gray-700 mt-1.5 pt-1 flex items-center justify-between gap-4 text-xs ${totalInflowMonth >= 0 ? 'text-emerald-500' : 'text-rose-500'} font-bold">
              <span>Total Entradas Líquidas:</span>
              <b>${formatCurrency(totalInflowMonth, baseCurrency, false)}</b>
            </div>`;
          }
          return str;
        }
      },
      legend: { 
        data: ['Receitas', 'Despesas', 'Aportes (Invest.)', 'Rendimentos', 'Média Receitas (Total)', 'Média Despesas'], 
        textStyle: { color: textColor }, 
        bottom: 0,
        itemGap: 10
      },
      grid: { top: 48, right: 20, bottom: 85, left: 45, containLabel: true },
      xAxis: { type: 'category', data: labels, axisLine: { lineStyle: { color: splitLineColor } }, axisLabel: { color: textColor, interval: isWeekly && labels.length > 4 ? 1 : 0, fontSize: 10 } },
      yAxis: { type: 'value', splitLine: { lineStyle: { color: splitLineColor, type: 'dashed' } }, axisLabel: { color: textColor, formatter: (val: number) => `${(val / 1000).toFixed(0)}k` } },
      series: [
        { name: 'Receitas', type: 'bar', itemStyle: { color: '#10B981', borderRadius: [4, 4, 0, 0] }, data: monthlyGeneralIncome.map(v => Number(v.toFixed(2))) },
        { name: 'Despesas', type: 'bar', itemStyle: { color: '#F43F5E', borderRadius: [4, 4, 0, 0] }, data: monthlyExpense.map(v => Number(v.toFixed(2))) },
        { name: 'Aportes (Invest.)', type: 'bar', itemStyle: { color: '#F59E0B', borderRadius: [4, 4, 0, 0] }, data: monthlyInvestment.map(v => Number(Math.max(0, v).toFixed(2))) },
        { name: 'Rendimentos', type: 'bar', itemStyle: { color: '#8B5CF6', borderRadius: [4, 4, 0, 0] }, data: monthlyYields.map(v => Number(v.toFixed(2))) },
        { name: 'Média Receitas (Total)', type: 'line', smooth: true, symbol: 'none', lineStyle: { type: 'dashed', width: 2 }, itemStyle: { color: '#059669' }, data: new Array(dataPointsCount).fill(avgTotalIncome).map(v => Number(v.toFixed(2))) },
        { name: 'Média Despesas', type: 'line', smooth: true, symbol: 'none', lineStyle: { type: 'dashed', width: 2 }, itemStyle: { color: '#E11D48' }, data: new Array(dataPointsCount).fill(avgExpense).map(v => Number(v.toFixed(2))) }
      ]
    };
  }, [allTransactions, accounts, baseCurrency, quotes, theme, chartTimeframe]);

  // 5. Gráficos de Categorias (Pizza)
  const categoryChartsOption = useMemo(() => {
    const isDark = theme === 'dark';
    const textColor = isDark ? '#E5E7EB' : '#1F2937';

    const incomeByCategory: Record<string, number> = {};
    const expenseByCategory: Record<string, number> = {};

    const now = new Date();
    allTransactions.forEach(tx => {
      const dateStr = tx.date.includes('T') ? tx.date : `${tx.date}T12:00:00`;
      const txDate = new Date(dateStr);
      const rawDiff = (now.getFullYear() - txDate.getFullYear()) * 12 + now.getMonth() - txDate.getMonth();
      const diffMonths = rawDiff < 0 ? 0 : rawDiff;
      if (diffMonths >= 0 && diffMonths < chartTimeframe) {
        const acc = accounts.find(a => String(a.id) === String(tx.accountId));
        const txCurrency = (tx.cryptoToken as Currency) || (acc ? acc.currency : 'BRL');
        const baseAmount = convertCurrency(tx.amount, txCurrency, baseCurrency, quotes);
        
        if (tx.type === 'income') {
          if (tx.category !== 'Saque de Investimento') {
            incomeByCategory[tx.category] = (incomeByCategory[tx.category] || 0) + baseAmount;
          }
        } else if (tx.type === 'expense' && tx.category !== 'Investimentos') {
          expenseByCategory[tx.category] = (expenseByCategory[tx.category] || 0) + baseAmount;
        }
      }
    });

    const incomeData = Object.entries(incomeByCategory)
      .map(([name, value]) => ({ 
        name, 
        value: Number(value.toFixed(2)),
        ...(name === 'Rendimentos' || name === 'Rendimentos DeFi' || name === 'Rendimentos de Pools' ? { itemStyle: { color: '#8B5CF6' } } : {})
      }))
      .sort((a,b) => b.value - a.value);

    const expenseData = Object.entries(expenseByCategory)
      .map(([name, value]) => ({ name, value: Number(value.toFixed(2)) }))
      .sort((a,b) => b.value - a.value);

    const basePieConfig = {
      backgroundColor: 'transparent',
      tooltip: { 
        trigger: 'item', 
        confine: true,
        position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
          const x = Math.max(4, (size.viewSize[0] - size.contentSize[0]) / 2);
          return [x, 2];
        },
        formatter: (params: any) => {
          return `<div style="display: flex; align-items: center; gap: 6px; padding: 2px 4px; white-space: nowrap;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${params.color || '#10B981'}; flex-shrink: 0;"></span>
            <span style="font-weight: 500;">${params.name}:</span>
            <span style="font-weight: 700;">${formatCurrency(params.value, baseCurrency, false)}</span>
            <span style="opacity: 0.75; font-size: 11px;">(${params.percent}%)</span>
          </div>`;
        },
        backgroundColor: isDark ? 'rgba(31, 41, 55, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        borderColor: isDark ? '#374151' : '#E5E7EB',
        borderWidth: 1,
        padding: [6, 12],
        textStyle: { color: textColor, fontSize: 12 },
        extraCssText: 'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.28); border-radius: 8px; z-index: 100; pointer-events: none;'
      },
      legend: { 
        orient: 'horizontal' as const,
        bottom: 0,
        type: 'scroll' as const,
        textStyle: { color: textColor, fontSize: 10 },
        icon: 'circle',
        itemGap: 8
      }
    };

    return {
      income: {
        ...basePieConfig,
        series: [{ 
          type: 'pie', 
          radius: ['42%', '65%'], 
          center: ['50%', '55%'], 
          itemStyle: { borderRadius: 6, borderColor: isDark ? '#1F2937' : '#FFF', borderWidth: 2 }, 
          label: { show: false }, 
          labelLine: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 6,
            label: { show: false }
          },
          data: incomeData.length ? incomeData : [{name: 'Sem Dados', value: 0}] 
        }]
      },
      expense: {
        ...basePieConfig,
        series: [{ 
          type: 'pie', 
          radius: ['42%', '65%'], 
          center: ['50%', '55%'], 
          itemStyle: { borderRadius: 6, borderColor: isDark ? '#1F2937' : '#FFF', borderWidth: 2 }, 
          label: { show: false }, 
          labelLine: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 6,
            label: { show: false }
          },
          data: expenseData.length ? expenseData : [{name: 'Sem Dados', value: 0}] 
        }]
      }
    };
  }, [allTransactions, accounts, baseCurrency, quotes, theme, chartTimeframe]);

  // 6. Gráfico de Alocação de Investimentos (Rosca)
  const investmentAllocationOption = useMemo(() => {
    const isDark = theme === 'dark';
    const textColor = isDark ? '#E5E7EB' : '#1F2937';

    let acoesTotal = 0;
    let rendaFixaTotal = 0;
    let fundosTotal = 0;
    let criptoTotal = defiTotal; // Inicia com o DeFi total

    investments.forEach(inv => {
      const val = inv.quantity * inv.currentPrice;
      const baseVal = convertCurrency(val, inv.currency, baseCurrency, quotes);
      
      if (inv.type === 'acao') acoesTotal += baseVal;
      else if (inv.type === 'renda_fixa') rendaFixaTotal += baseVal;
      else if (inv.type === 'fundo') fundosTotal += baseVal;
      else if (inv.type === 'cripto_ativo') criptoTotal += baseVal;
    });

    return {
      backgroundColor: 'transparent',
      tooltip: {
        trigger: 'item',
        confine: true,
        position: function (_point: any, _params: any, _dom: any, _rect: any, size: any) {
          const x = Math.max(4, (size.viewSize[0] - size.contentSize[0]) / 2);
          return [x, 2];
        },
        formatter: (params: any) => {
          return `<div style="display: flex; align-items: center; gap: 6px; padding: 2px 4px; white-space: nowrap;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${params.color || '#3B82F6'}; flex-shrink: 0;"></span>
            <span style="font-weight: 500;">${params.name}:</span>
            <span style="font-weight: 700;">${formatCurrency(params.value, baseCurrency, false)}</span>
            <span style="opacity: 0.75; font-size: 11px;">(${params.percent}%)</span>
          </div>`;
        },
        backgroundColor: isDark ? 'rgba(31, 41, 55, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        borderColor: isDark ? '#374151' : '#E5E7EB',
        borderWidth: 1,
        padding: [6, 12],
        textStyle: { color: textColor, fontSize: 12 },
        extraCssText: 'box-shadow: 0 4px 18px rgba(0, 0, 0, 0.28); border-radius: 8px; z-index: 100; pointer-events: none;'
      },
      legend: {
        orient: 'horizontal',
        bottom: 0,
        left: 'center',
        textStyle: { color: textColor, fontSize: 11 },
        icon: 'circle',
        itemGap: 10
      },
      series: [
        {
          name: 'Alocação de Investimentos',
          type: 'pie',
          radius: ['40%', '64%'],
          center: ['50%', '54%'],
          avoidLabelOverlap: true,
          itemStyle: {
            borderRadius: 8,
            borderColor: isDark ? '#121824' : '#FFFFFF',
            borderWidth: 2
          },
          label: { show: false },
          emphasis: {
            scale: true,
            scaleSize: 6,
            label: { show: false }
          },
          data: [
            { value: Number(acoesTotal.toFixed(2)), name: 'Ações / RV', itemStyle: { color: '#3B82F6' } }, // Azul
            { value: Number(rendaFixaTotal.toFixed(2)), name: 'Renda Fixa', itemStyle: { color: '#10B981' } }, // Verde
            { value: Number(fundosTotal.toFixed(2)), name: 'Fundos / ETFs', itemStyle: { color: '#F59E0B' } }, // Amarelo
            { value: Number(criptoTotal.toFixed(2)), name: 'Cripto & DeFi', itemStyle: { color: '#8B5CF6' } }  // Roxo
          ].filter(item => item.value > 0)
        }
      ]
    };
  }, [investments, defiTotal, baseCurrency, quotes, theme]);

  const timeframeSelector = (
    <select 
      value={chartTimeframe}
      onChange={(e) => setChartTimeframe(Number(e.target.value) as 1 | 2 | 3 | 6 | 12)}
      className="text-xs bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg py-1 px-2 text-gray-700 dark:text-gray-300 outline-none focus:ring-1 focus:ring-emerald-500 cursor-pointer font-medium"
    >
      <option value={1}>Mensal (1 Mês)</option>
      <option value={2}>Bimestral (2 Meses)</option>
      <option value={3}>Trimestral (3 Meses)</option>
      <option value={6}>Semestral (6 Meses)</option>
      <option value={12}>Anual (12 Meses)</option>
    </select>
  );

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Top Banner: Saldo Patrimonial Consolidação */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card glow className="lg:col-span-2 flex flex-col justify-between overflow-hidden relative border-amber-500/20 dark:border-blue-500/30">
          <div className="absolute -right-10 -top-10 w-60 h-60 bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-3xl pointer-events-none"></div>
          
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-500 animate-pulse" />
                <span className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Patrimônio Consolidado ({baseCurrency})
                </span>
              </div>
              <Badge variant="purple" className="flex items-center gap-1 font-semibold">
                <span>Multi-Chain & Tradicional</span>
              </Badge>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-2">
              <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white">
                {formatCurrency(totalNetWorth, baseCurrency, privacyMode)}
              </h2>
              <div className="flex items-center gap-2">
                <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold ${
                  changeEst24h >= 0 ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'
                }`}>
                  {changeEst24h >= 0 ? <TrendingUp className="w-3.5 h-3.5 mr-1" /> : <TrendingDown className="w-3.5 h-3.5 mr-1" />}
                  {formatPercentage(changeEst24h)} (24h Est.)
                </span>
                <span className="text-xs text-gray-400 font-medium">vs. ontem</span>
              </div>
            </div>
          </div>

          {/* Mini Breakdown Grid in Banner */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 mt-6 border-t border-gray-200/60 dark:border-gray-800/80">
            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                <Wallet className="w-3.5 h-3.5 text-blue-500" /> Contas & Caixas
              </p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
                {formatCurrency(accountsTotal, baseCurrency, privacyMode)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                <TrendingUp className="w-3.5 h-3.5 text-emerald-500" /> Ativos Tradicionais
              </p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
                {formatCurrency(investmentsTotal, baseCurrency, privacyMode)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                <Coins className="w-3.5 h-3.5 text-purple-500" /> DeFi Liquidity
              </p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
                {formatCurrency(defiTotal, baseCurrency, privacyMode)}
              </p>
            </div>
            <div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 font-medium flex items-center gap-1">
                <Vault className="w-3.5 h-3.5 text-amber-500" /> Caixinhas (Metas)
              </p>
              <p className="text-sm font-bold text-gray-800 dark:text-gray-200 mt-1">
                {formatCurrency(goalsTotal, baseCurrency, privacyMode)}
              </p>
            </div>
          </div>
        </Card>

        {/* Card de Resumo DeFi & Ações Rápidas */}
        <Card hoverEffect className="flex flex-col justify-between bg-gradient-to-br from-indigo-900/40 via-purple-900/20 to-transparent border-purple-500/30">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Coins className="w-5 h-5 text-purple-400" /> Módulo DeFi & Pools
              </h3>
              <Badge variant="gold" className="text-[10px]">
                {defiPools.length > 0 ? `APR Médio ${avgPoolApr.toFixed(1)}%` : 'Sem Pools'}
              </Badge>
            </div>
            <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
              Gerencie posições de liquidez em <strong>Uniswap V3</strong> e <strong>Raydium</strong>. Nosso motor calcula o <em>Impermanent Loss</em> e projeta retornos de staking em tempo real.
            </p>

            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/20 mb-4 space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Total em Pools (USD):</span>
                <span className="font-bold text-purple-300">{formatCurrency(totalPoolsStakedUSD, 'USD', privacyMode)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Recompensas Pendentes:</span>
                <span className="font-bold text-emerald-400">+ {formatCurrency(totalPoolsPendingUSD, 'USD', privacyMode)}</span>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-gray-400">Total Colhido (Ganhos):</span>
                <span className="font-bold text-amber-400">{formatCurrency(totalPoolsHarvestedUSD, 'USD', privacyMode)}</span>
              </div>
            </div>
          </div>

          <Button 
            variant="primary" 
            className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white shadow-purple-500/30 font-bold"
            rightIcon={<ArrowRight className="w-4 h-4" />}
            onClick={() => setActiveTab('investments')}
          >
            Abrir Simulador de Impermanent Loss
          </Button>
        </Card>
      </div>

      {/* Gráficos Interativos ECharts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Gráfico 1: Alocação Patrimonial */}
        <Card title={
          <span className="flex items-center gap-2 text-base font-bold">
            <PieChart className="w-5 h-5 text-blue-500" /> Patrimônio Geral ({baseCurrency})
          </span>
        } subtitle="Distribuição por classe de liquidez">
          <div className="w-full h-[300px] mt-2">
            <ReactECharts option={allocationChartOption} style={{ height: '300px', width: '100%' }} />
          </div>
        </Card>

        {/* Gráfico de Rosca de Investimentos */}
        <Card title={
          <span className="flex items-center gap-2 text-base font-bold">
            <TrendingUp className="w-5 h-5 text-amber-500" /> Carteira de Ativos ({baseCurrency})
          </span>
        } subtitle="Distribuição de alocação de investimentos">
          <div className="w-full h-[300px] mt-2">
            <ReactECharts option={investmentAllocationOption} style={{ height: '300px', width: '100%' }} />
          </div>
        </Card>

        {/* Gráfico 2: Evolução Patrimonial */}
        <Card title={
          <span className="flex items-center gap-2 text-base font-bold">
            <TrendingUp className="w-5 h-5 text-purple-500" /> Evolução Patrimonial
          </span>
        } 
        subtitle={`Crescimento (Últimos ${chartTimeframe}m)`}
        action={timeframeSelector}
        >
          <div className="w-full h-[300px] mt-2">
            <ReactECharts option={evolutionChartOption} style={{ height: '300px', width: '100%' }} />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Gráfico 3: Análise de Fluxo de Caixa (Ganhos vs Gastos) */}
        <Card 
          title={
            <span className="flex items-center gap-2 text-base font-bold">
              <BarChart3 className="w-5 h-5 text-emerald-500" /> Fluxo de Caixa vs Médias
            </span>
          } 
          subtitle={`Análise de receitas e despesas dos últimos ${chartTimeframe} meses`}
          action={timeframeSelector}
        >
          <div className="w-full h-[300px] mt-2">
            <ReactECharts option={cashFlowChartOption} style={{ height: '300px', width: '100%' }} />
          </div>
        </Card>

        {/* Gráfico 4: Divisão por Categorias */}
        <Card 
          title={
            <span className="flex items-center gap-2 text-base font-bold">
              <Activity className="w-5 h-5 text-amber-500" /> Receitas e Despesas por Categoria
            </span>
          } 
          subtitle={`Análise de fontes de entrada e saída (Últimos ${chartTimeframe} meses)`}
          action={timeframeSelector}
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-2">
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-emerald-500 mb-2">Entradas (Ganhos)</span>
              <div className="w-full h-[280px]">
                <ReactECharts option={categoryChartsOption.income} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-xs font-bold text-rose-500 mb-2">Saídas (Gastos)</span>
              <div className="w-full h-[280px]">
                <ReactECharts option={categoryChartsOption.expense} style={{ height: '100%', width: '100%' }} />
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Lançamentos & Transações Recentes */}
      <Card 
        title="Lançamentos & Transações Recentes" 
        subtitle="Movimentações geradas nas contas e carteiras"
        action={
          <Button 
            size="sm" 
            variant="ghost" 
            onClick={() => setActiveTab('transactions')}
            rightIcon={<ArrowRight className="w-4 h-4" />}
          >
            Ver todas
          </Button>
        }
      >
        {recentTransactions.length === 0 ? (
          <p className="text-center py-8 text-sm text-gray-500">Nenhum lançamento registrado no momento.</p>
        ) : (
          <>
            {/* Visualização Mobile em Cards (Touch-friendly, sem rolagem lateral) */}
            <div className="sm:hidden divide-y divide-gray-200/40 dark:divide-gray-800/60">
              {recentTransactions.map((tx) => {
                const isIncome = tx.type === 'income' && tx.category !== 'Saque de Investimento';
                const isPrincipalWithdrawal = tx.category === 'Saque de Investimento';
                const isTransfer = tx.type === 'transfer';
                const isInvestment = tx.type === 'expense' && tx.category === 'Investimentos';
                const isDeFiYield = isYieldTransaction(tx);
                const account = accounts.find(a => String(a.id) === String(tx.accountId));
                const curr = (tx.cryptoToken as Currency) || (account ? account.currency : 'BRL');

                return (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`p-2 rounded-xl flex-shrink-0 ${
                        isDeFiYield
                          ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                          : isPrincipalWithdrawal
                          ? 'bg-sky-500/15 text-sky-500 border border-sky-500/30'
                          : isIncome 
                          ? 'bg-emerald-500/10 text-emerald-500' 
                          : isTransfer 
                          ? 'bg-blue-500/10 text-blue-500' 
                          : isInvestment
                          ? 'bg-amber-500/10 text-amber-500' 
                          : 'bg-rose-500/10 text-rose-500'
                      }`}>
                        {isDeFiYield ? <Sparkles className="w-4 h-4" /> : isPrincipalWithdrawal ? <ArrowDownLeft className="w-4 h-4" /> : isIncome ? <ArrowUpRight className="w-4 h-4" /> : isTransfer ? <Plus className="w-4 h-4" /> : isInvestment ? <TrendingUp className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 text-xs truncate">
                          {tx.description}
                        </p>
                        <p className="text-[10px] text-gray-400 truncate">
                          {account ? account.name : 'Conta Geral'} &bull; {formatDate(tx.date)}
                        </p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <span className={`text-xs font-bold block ${
                        isDeFiYield ? (tx.amount < 0 ? 'text-rose-500' : 'text-purple-400') : isPrincipalWithdrawal ? 'text-sky-500' : isIncome ? 'text-emerald-500' : isTransfer ? 'text-blue-500' : isInvestment ? 'text-amber-500' : 'text-gray-800 dark:text-gray-200'
                      }`}>
                        {isDeFiYield ? (tx.amount < 0 ? '- ' : '+ ') : (isIncome || isPrincipalWithdrawal) ? '+ ' : isTransfer ? '' : '- '}{formatCurrency(Math.abs(tx.amount), curr, privacyMode)}
                      </span>
                      <span className="text-[9px] px-1.5 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-500 border border-gray-200/50 dark:border-gray-700">
                        {tx.category}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Visualização Desktop em Tabela Completa */}
            <div className="hidden sm:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-gray-200/60 dark:border-gray-800/80 text-gray-400 font-semibold text-xs">
                    <th className="pb-3">Tipo / Data</th>
                    <th className="pb-3">Descrição</th>
                    <th className="pb-3">Categoria</th>
                    <th className="pb-3 text-right">Valor</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200/40 dark:divide-gray-800/50">
                  {recentTransactions.map((tx) => {
                    const isIncome = tx.type === 'income' && tx.category !== 'Saque de Investimento';
                    const isPrincipalWithdrawal = tx.category === 'Saque de Investimento';
                    const isTransfer = tx.type === 'transfer';
                    const isInvestment = tx.type === 'expense' && tx.category === 'Investimentos';
                    const isDeFiYield = isYieldTransaction(tx);
                    const account = accounts.find(a => String(a.id) === String(tx.accountId));
                    const curr = (tx.cryptoToken as Currency) || (account ? account.currency : 'BRL');
                    
                    return (
                      <tr key={tx.id} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30 transition-colors">
                        <td className="py-3.5 pr-4 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <div className={`p-2 rounded-xl ${
                              isDeFiYield
                                ? 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                : isPrincipalWithdrawal
                                ? 'bg-sky-500/15 text-sky-500 border border-sky-500/30'
                                : isIncome 
                                ? 'bg-emerald-500/10 text-emerald-500' 
                                : isTransfer 
                                ? 'bg-blue-500/10 text-blue-500' 
                                : isInvestment
                                ? 'bg-amber-500/10 text-amber-500' 
                                : 'bg-rose-500/10 text-rose-500'
                            }`}>
                              {isDeFiYield ? <Sparkles className="w-4 h-4" /> : isPrincipalWithdrawal ? <ArrowDownLeft className="w-4 h-4" /> : isIncome ? <ArrowUpRight className="w-4 h-4" /> : isTransfer ? <Plus className="w-4 h-4" /> : isInvestment ? <TrendingUp className="w-4 h-4" /> : <ArrowDownRight className="w-4 h-4" />}
                            </div>
                            <div>
                              <p className="font-semibold text-gray-800 dark:text-gray-200 text-xs uppercase">
                                {isDeFiYield ? 'Rendimento' : isPrincipalWithdrawal ? 'Resgate' : isIncome ? 'Entrada' : isTransfer ? 'Transferência' : isInvestment ? 'Investimento' : 'Saída'}
                              </p>
                              <p className="text-[11px] text-gray-400">{formatDate(tx.date)}</p>
                            </div>
                          </div>
                        </td>
                        <td className="py-3.5 pr-4">
                          <p className="font-medium text-gray-800 dark:text-gray-200">{tx.description}</p>
                          <p className="text-xs text-gray-400">{account ? account.name : 'Conta Geral'}</p>
                        </td>
                        <td className="py-3.5 pr-4">
                          <Badge variant={isDeFiYield ? 'purple' : isPrincipalWithdrawal ? 'info' : isIncome ? 'success' : isTransfer ? 'info' : isInvestment ? 'warning' : 'default'}>
                            {tx.category}
                          </Badge>
                        </td>
                        <td className="py-3.5 text-right font-bold whitespace-nowrap">
                          <span className={isDeFiYield ? (tx.amount < 0 ? 'text-rose-500 font-extrabold' : 'text-purple-400 font-extrabold') : isPrincipalWithdrawal ? 'text-sky-500 font-extrabold' : isIncome ? 'text-emerald-500' : isTransfer ? 'text-blue-500' : isInvestment ? 'text-amber-500' : 'text-gray-800 dark:text-gray-200'}>
                            {isDeFiYield ? (tx.amount < 0 ? '- ' : '+ ') : (isIncome || isPrincipalWithdrawal) ? '+ ' : isTransfer ? '' : '- '}{formatCurrency(Math.abs(tx.amount), curr, privacyMode)}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </Card>
    </div>
  );
};
