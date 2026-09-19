import type {
  RotationConfig,
  RotationPair,
  RotationSwap,
  BenchmarkResult,
  RotationPerformanceSummary
} from '../types';

/**
 * Gera os pares de oportunidade a partir do ativo atualmente mantido.
 * Apenas moedas diferentes da moeda atual são alvos.
 */
export function generatePairs(
  selectedSymbols: string[],
  currentAsset: string,
  pricesUSD: Record<string, number>,
  referenceRatios: Record<string, number>,
  thresholdPercent: number,
  nearThresholdPercent: number,
  currentBalance: number,
  estimatedFeePercent: number = 0.2,
  estimatedSlippagePercent: number = 0.1,
  lastSwapTimestamp?: string,
  cooldownMinutes: number = 30
): RotationPair[] {
  const currentPrice = pricesUSD[currentAsset] || 0;
  if (!currentAsset || currentPrice <= 0) return [];

  // Checagem de cooldown
  let isCooldownActive = false;
  if (lastSwapTimestamp && cooldownMinutes > 0) {
    const lastSwapTime = new Date(lastSwapTimestamp).getTime();
    const now = Date.now();
    const elapsedMinutes = (now - lastSwapTime) / (1000 * 60);
    if (elapsedMinutes < cooldownMinutes) {
      isCooldownActive = true;
    }
  }

  const pairs: RotationPair[] = [];
  const costPercent = (estimatedFeePercent || 0) + (estimatedSlippagePercent || 0);

  for (const targetSymbol of selectedSymbols) {
    if (targetSymbol === currentAsset) continue;

    const targetPrice = pricesUSD[targetSymbol] || 0;
    if (targetPrice <= 0) continue;

    // R = Preço(Atual) / Preço(Alvo) -> Quantas unidades do alvo 1 unidade do atual compra
    const currentRatio = currentPrice / targetPrice;
    
    // Se não houver ratio de referência registrado, assume o ratio atual (variação 0%)
    const refRatio = referenceRatios[targetSymbol] || currentRatio;

    // Variação % bruta do poder de compra
    const grossVariationPercent = refRatio > 0 ? ((currentRatio / refRatio) - 1) * 100 : 0;
    
    // Variação líquida (descontando taxas e slippage)
    const netVariationPercent = grossVariationPercent - costPercent;

    // Definição do status
    let status: 'NORMAL' | 'NEAR' | 'TRIGGERED' = 'NORMAL';
    if (!isCooldownActive) {
      const nearLimit = thresholdPercent * (nearThresholdPercent / 100);
      if (netVariationPercent >= thresholdPercent) {
        status = 'TRIGGERED';
      } else if (netVariationPercent >= nearLimit) {
        status = 'NEAR';
      }
    }

    // Estimativa de tokens recebidos se executar o swap agora
    const estimatedTokensReceived = currentBalance * currentRatio * (1 - costPercent / 100);

    pairs.push({
      baseAsset: currentAsset,
      targetAsset: targetSymbol,
      currentRatio,
      referenceRatio: refRatio,
      grossVariationPercent,
      netVariationPercent,
      status,
      estimatedTokensReceived: Math.max(0, estimatedTokensReceived)
    });
  }

  // Ordena por maior variação líquida (melhores oportunidades no topo)
  return pairs.sort((a, b) => b.netVariationPercent - a.netVariationPercent);
}

/**
 * Gera a matriz completa N x N de ratios entre todos os ativos selecionados
 */
export function generatePairMatrix(
  symbols: string[],
  pricesUSD: Record<string, number>
): Record<string, Record<string, number>> {
  const matrix: Record<string, Record<string, number>> = {};

  for (const base of symbols) {
    matrix[base] = {};
    const priceBase = pricesUSD[base] || 0;

    for (const target of symbols) {
      if (base === target) {
        matrix[base][target] = 1;
      } else {
        const priceTarget = pricesUSD[target] || 0;
        matrix[base][target] = (priceBase > 0 && priceTarget > 0) ? priceBase / priceTarget : 0;
      }
    }
  }

  return matrix;
}

/**
 * Calcula a avaliação retrospectiva de uma operação de swap
 */
export function evaluateSwapRetrospectively(
  swap: RotationSwap,
  currentPricesUSD: Record<string, number>
): RotationSwap['retrospectiveEvaluation'] {
  const currentPriceFrom = currentPricesUSD[swap.fromAsset] || 0;
  const currentPriceTo = currentPricesUSD[swap.toAsset] || 0;

  if (currentPriceFrom <= 0 || currentPriceTo <= 0 || swap.priceFromUSD <= 0 || swap.priceToUSD <= 0) {
    return undefined;
  }

  // Variação do ativo de destino desde o swap
  const targetReturnPercent = ((currentPriceTo / swap.priceToUSD) - 1) * 100;
  
  // Variação que o ativo de origem teria tido se continuasse com ele
  const originReturnPercent = ((currentPriceFrom / swap.priceFromUSD) - 1) * 100;

  // Alpha da decisão: quanto o ativo escolhido rendeu a mais (ou a menos) do que o antigo
  const alphaPercent = targetReturnPercent - originReturnPercent;

  const swapTime = new Date(swap.timestamp).getTime();
  const holdingDays = Math.max(0, Math.round((Date.now() - swapTime) / (1000 * 60 * 60 * 24)));

  let status: 'FAVORABLE' | 'UNFAVORABLE' | 'NEUTRAL' = 'NEUTRAL';
  if (alphaPercent > 0.5) {
    status = 'FAVORABLE';
  } else if (alphaPercent < -0.5) {
    status = 'UNFAVORABLE';
  }

  return {
    status,
    alphaPercent,
    holdingDays,
    targetReturnPercent,
    originReturnPercent
  };
}

/**
 * Calcula o sumário completo de Performance, Benchmarks de HODL e Estatísticas dos Swaps
 */
export function calculatePerformance(
  config: RotationConfig,
  swaps: RotationSwap[],
  currentPricesUSD: Record<string, number>,
  assetNames: Record<string, string> = {}
): RotationPerformanceSummary {
  const currentPriceUSD = currentPricesUSD[config.currentAsset] || 0;
  const totalValueUSD = config.currentBalance * currentPriceUSD;
  const initialCapitalUSD = config.initialCapitalUSD || (config.initialAssetAmount * (config.initialPriceUSD || currentPriceUSD)) || 1;
  
  const totalProfitUSD = totalValueUSD - initialCapitalUSD;
  const returnPercent = initialCapitalUSD > 0 ? ((totalValueUSD / initialCapitalUSD) - 1) * 100 : 0;

  // 1. Benchmarks HODL
  const benchmarks: BenchmarkResult[] = [];

  // Calcula quanto cada ativo teria rendido se 100% do capital inicial tivesse sido mantido nele desde a data inicial
  for (const symbol of config.selectedSymbols) {
    const curPrice = currentPricesUSD[symbol] || 0;
    
    // Estima preço inicial do ativo
    let initPrice = curPrice;
    if (symbol === config.initialAsset && config.initialPriceUSD > 0) {
      initPrice = config.initialPriceUSD;
    } else {
      // Se não tivermos o histórico salvo do início, usamos proporção com base no preço atual ou swaps
      const firstSwap = swaps.find(s => s.fromAsset === symbol || s.toAsset === symbol);
      if (firstSwap) {
        initPrice = firstSwap.fromAsset === symbol ? firstSwap.priceFromUSD : firstSwap.priceToUSD;
      }
    }

    if (initPrice <= 0) initPrice = curPrice || 1;

    const initialTokens = initialCapitalUSD / initPrice;
    const currentValue = initialTokens * curPrice;
    const benchReturnPercent = ((currentValue / initialCapitalUSD) - 1) * 100;
    const alphaPercent = returnPercent - benchReturnPercent;

    benchmarks.push({
      symbol,
      name: assetNames[symbol] || symbol,
      initialTokens,
      currentTokens: initialTokens,
      initialValueUSD: initialCapitalUSD,
      currentValueUSD: currentValue,
      returnPercent: benchReturnPercent,
      alphaPercent
    });
  }

  // Benchmark USDT (se ativado)
  if (config.includeUsdtBenchmark) {
    benchmarks.push({
      symbol: 'USDT',
      name: 'Tether USD (Stablecoin)',
      initialTokens: initialCapitalUSD,
      currentTokens: initialCapitalUSD,
      initialValueUSD: initialCapitalUSD,
      currentValueUSD: initialCapitalUSD,
      returnPercent: 0,
      alphaPercent: returnPercent
    });
  }

  // Ordena benchmarks do maior retorno para o menor
  benchmarks.sort((a, b) => b.returnPercent - a.returnPercent);
  if (benchmarks.length > 0) {
    benchmarks[0].isBest = true;
  }

  // Identifica a melhor alternativa
  const bestBench = benchmarks[0] || { symbol: 'USDT', name: 'USDT', returnPercent: 0 };
  const bestAlternative = {
    symbol: bestBench.symbol,
    name: bestBench.name,
    returnPercent: bestBench.returnPercent,
    diffPercent: returnPercent - bestBench.returnPercent
  };

  // 2. Estatísticas dos Swaps
  let favorableCount = 0;
  let unfavorableCount = 0;
  let totalGains = 0;
  let totalLosses = 0;
  let bestSwapPercent = 0;
  let worstSwapPercent = 0;
  let currentStreak = 0;

  const evaluatedSwaps = swaps.map(s => ({
    ...s,
    retrospective: s.retrospectiveEvaluation || evaluateSwapRetrospectively(s, currentPricesUSD)
  }));

  evaluatedSwaps.forEach((swap, index) => {
    const alpha = swap.retrospective?.alphaPercent || 0;
    if (alpha > 0) {
      favorableCount++;
      totalGains += alpha;
      if (alpha > bestSwapPercent) bestSwapPercent = alpha;
      if (index === evaluatedSwaps.length - 1 || currentStreak >= 0) {
        currentStreak = Math.max(1, currentStreak + 1);
      }
    } else if (alpha < 0) {
      unfavorableCount++;
      totalLosses += Math.abs(alpha);
      if (alpha < worstSwapPercent) worstSwapPercent = alpha;
      if (index === evaluatedSwaps.length - 1 || currentStreak <= 0) {
        currentStreak = Math.min(-1, currentStreak - 1);
      }
    }
  });

  const totalSwaps = swaps.length;
  const winRate = totalSwaps > 0 ? (favorableCount / totalSwaps) * 100 : 0;
  const avgGainPercent = favorableCount > 0 ? totalGains / favorableCount : 0;
  const avgLossPercent = unfavorableCount > 0 ? totalLosses / unfavorableCount : 0;

  return {
    totalValueUSD,
    initialCapitalUSD,
    totalProfitUSD,
    returnPercent,
    currentAsset: config.currentAsset,
    currentBalance: config.currentBalance,
    benchmarks,
    bestAlternative,
    stats: {
      totalSwaps,
      favorableSwaps: favorableCount,
      unfavorableSwaps: unfavorableCount,
      winRate,
      avgGainPercent,
      avgLossPercent,
      bestSwapPercent,
      worstSwapPercent,
      currentStreak
    }
  };
}
