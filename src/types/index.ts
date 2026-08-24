export type AccountType = 'banco' | 'corretora' | 'cripto' | 'caixinha' | 'dinheiro';
export type Currency = 'BRL' | 'USD' | 'USDC' | 'EUR' | 'BTC' | 'ETH' | 'SOL';
export type BaseCurrency = 'BRL' | 'USD' | 'USDC' | 'EUR';
export type TransactionType = 'income' | 'expense' | 'transfer';
export type InvestmentType = 'acao' | 'renda_fixa' | 'fundo' | 'cripto_ativo';

export interface Account {
  id?: string;
  name: string;
  type: AccountType;
  currency: Currency;
  initialBalance: number;
  cryptoBalances?: Record<string, number>; // Novo: saldos separados por token para contas 'cripto'
  color: string;
  icon?: string;
  dcaEnabled?: boolean; // Habilita a conta no módulo de DCA
  dcaNotes?: { id: string, text: string, date: string }[]; // Notas do DCA associadas à conta
  updatedAt: string;
}

export interface Transaction {
  id?: string;
  type: TransactionType;
  accountId: string;
  destinationAccountId?: string;
  amount: number;
  destinationAmount?: number;
  cryptoToken?: string; // Qual token originou/reduziu
  destinationCryptoToken?: string; // Em qual token entrou
  category: string;
  description: string;
  date: string;
  goalId?: string;
  fixedExpenseId?: string;
}

export interface GoalAllocation {
  accountId: string;
  amount: number;
}

export interface Goal {
  id?: string;
  title: string;
  targetAmount: number;
  currentAmount: number;
  currency: Currency;
  accountId?: string; // Legacy, mantido opcional
  allocations?: GoalAllocation[]; // Novo sistema multi-contas
  deadline: string;
  color: string;
  icon?: string;
  category?: string;
  isIdea?: boolean;
  description?: string;
}

export interface Investment {
  id?: string;
  name: string;
  ticker: string;
  type: InvestmentType;
  quantity: number;
  purchasePrice: number;
  currentPrice: number;
  currency: Currency;
  yieldPercentage?: number;
  accountId?: string;
  purchaseDate?: string;
}

export interface DeFiPool {
  id?: string;
  protocol: string;
  pair: string;
  tokenA: string;
  tokenB: string;
  tokenAQuantity: number;
  tokenBQuantity: number;
  tokenAPriceUSD: number;
  tokenBPriceUSD: number;
  initialTokenAPriceUSD?: number;
  initialTokenBPriceUSD?: number;
  apr: number;
  apy?: number;
  stakedTotalValueUSD: number;
  pendingRewardsUSD: number;
  rewardToken: string;
  harvestCount?: number;
  totalHarvestedUSD?: number;
}

export interface RatesCache {
  id: string; // ex: 'latest'
  rates: Record<string, number>; // cotação em BRL (ex: BRL: 1, USD: 5.45, BTC: 350000)
  change24h: Record<string, number>; // variação 24h (%)
  timestamp: number;
  isOfflineFallback?: boolean;
}

export interface FixedExpense {
  id?: string;
  name: string;
  amount: number;
  accountId: string;
  category: string;
  isRecurring: boolean;
  startDate: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD
  lastProcessedMonth?: string; // YYYY-MM
}

export interface CustomCrypto {
  id: string;
  symbol: string;
  name: string;
  network: string;
  addedAt: number;
  svgIcon?: string;
}

export interface BackupPayload {
  version: string;
  createdAt: string;
  accounts: Account[];
  transactions: Transaction[];
  goals: Goal[];
  investments: Investment[];
  defiPools: DeFiPool[];
  fixedExpenses?: FixedExpense[];
  customCryptos?: CustomCrypto[];
}

export interface Category {
  id?: string;
  name: string;
  type: 'income' | 'expense' | 'both';
  icon: string;
  color: string;
}

export interface DCARegion {
  id?: string;
  asset: string; // ex: 'BTC'
  type: 'sell' | 'buy';
  minPrice: number;
  maxPrice: number;
  percentage?: number; // Percentual planejado (0 a 100)
  enabled: boolean;
}

export interface DCAOperation {
  id?: string;
  accountId: string;
  asset: string; 
  type: 'sell' | 'buy';
  amountAsset: number;
  executedPrice: number;
  totalUSDC: number;
  date: string;
  regionId?: string; // ID da DCARegion, se aplicável
  notes?: string;
}
