export interface WalletAllocation {
  accountId: string;
  accountName: string;
  amount: number;
}

export interface RotationConfig {
  id?: string;
  selectedSymbols: string[];
  currentAsset: string;
  currentBalance: number;
  walletAllocations?: WalletAllocation[];
  initialCapitalUSD: number;
  initialAsset: string;
  initialAssetAmount: number;
  initialPriceUSD: number;
  startDate: string;
  thresholdPercent: number;
  nearThresholdPercent: number;
  cooldownMinutes: number;
  includeUsdtBenchmark: boolean;
  estimatedFeePercent: number;
  estimatedSlippagePercent: number;
  lastSwapTimestamp?: string;
  lastManualUpdate?: string;
}

export interface RotationPair {
  baseAsset: string;
  targetAsset: string;
  currentRatio: number;
  referenceRatio: number;
  grossVariationPercent: number;
  netVariationPercent: number;
  status: 'NORMAL' | 'NEAR' | 'TRIGGERED';
  estimatedTokensReceived: number;
}

export interface RotationSwap {
  id?: string;
  cycleId: string;
  timestamp: string;
  fromAsset: string;
  toAsset: string;
  amountSent: number;
  amountReceived: number;
  executionRatio: number;
  priceFromUSD: number;
  priceToUSD: number;
  feeUSD?: number;
  slippagePercent?: number;
  notes?: string;
  destinationAccountId?: string;
  retrospectiveEvaluation?: {
    status: 'FAVORABLE' | 'UNFAVORABLE' | 'NEUTRAL';
    alphaPercent: number;
    holdingDays: number;
    targetReturnPercent: number;
    originReturnPercent: number;
  };
}

export interface RotationCycle {
  id?: string;
  cycleNumber: number;
  asset: string;
  initialBalance: number;
  finalBalance?: number;
  startTime: string;
  endTime?: string;
  startPriceUSD: number;
  endPriceUSD?: number;
  referenceRatios: Record<string, number>;
}

export interface BenchmarkResult {
  symbol: string;
  name: string;
  initialTokens: number;
  currentTokens: number;
  initialValueUSD: number;
  currentValueUSD: number;
  returnPercent: number;
  alphaPercent: number;
  isBest?: boolean;
}

export interface RotationPerformanceSummary {
  totalValueUSD: number;
  initialCapitalUSD: number;
  totalProfitUSD: number;
  returnPercent: number;
  currentAsset: string;
  currentBalance: number;
  benchmarks: BenchmarkResult[];
  bestAlternative: {
    symbol: string;
    name: string;
    returnPercent: number;
    diffPercent: number;
  };
  stats: {
    totalSwaps: number;
    favorableSwaps: number;
    unfavorableSwaps: number;
    winRate: number;
    avgGainPercent: number;
    avgLossPercent: number;
    bestSwapPercent: number;
    worstSwapPercent: number;
    currentStreak: number;
  };
}

export interface AvailableCryptoAsset {
  symbol: string;
  name: string;
  priceUSD: number;
  priceBRL: number;
  source: 'native' | 'custom' | 'account';
  icon?: string;
}
