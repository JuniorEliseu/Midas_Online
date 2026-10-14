import React, { useState } from 'react';
import { addData, updateData, deleteData } from '@/services/db';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { useAppStore } from '@/store/useAppStore';
import type { Account, AccountType, Transaction, Currency, DCARegion, CustomCrypto } from '@/types';
import { convertCurrency } from '@/services/api';
import { formatCurrency } from '@/utils/formatters';

import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Wallet, Plus, Trash2, Landmark, TrendingUp, Coins, Vault, DollarSign, ArrowRightLeft, SlidersHorizontal, Target } from 'lucide-react';

const accountSchema = z.object({
  name: z.string().min(3, 'O nome da conta deve ter pelo menos 3 caracteres'),
  type: z.enum(['banco', 'corretora', 'cripto', 'caixinha', 'dinheiro']),
  currency: z.enum(['BRL', 'USD', 'USDC', 'EUR', 'BTC', 'ETH', 'SOL']).optional(),
  initialBalance: z.string().optional(), // Feito opcional para suportar contas cripto sem saldo inicial direto
  color: z.string(),
  balBTC: z.string().optional(),
  balETH: z.string().optional(),
  balSOL: z.string().optional(),
  balUSDC: z.string().optional(),
  customBalances: z.record(z.string(), z.string()).optional(),
  dcaEnabled: z.boolean().optional(),
});

const swapSchema = z.object({
  fromToken: z.string(),
  fromAmount: z.string().min(1, 'Informe o valor vendido'),
  toToken: z.string(),
  toAmount: z.string().min(1, 'Informe o valor recebido'),
});

const adjustSchema = z.object({
  initialBalance: z.string().optional(),
  balBTC: z.string().optional(),
  balETH: z.string().optional(),
  balSOL: z.string().optional(),
  balUSDC: z.string().optional(),
  customBalances: z.record(z.string(), z.string()).optional(),
});

type AccountFormValues = z.infer<typeof accountSchema>;
type SwapFormValues = z.infer<typeof swapSchema>;
type AdjustFormValues = z.infer<typeof adjustSchema>;

export const AccountsView: React.FC = () => {
  const { baseCurrency, quotes, privacyMode, customCryptos } = useAppStore();
  const { data: accountsData } = useFirestoreCollection<any>('accounts');
  const { data: goalsData } = useFirestoreCollection<any>('goals');
  const accounts = accountsData || [];
  const goals = goalsData || [];

  const [filterType, setFilterType] = useState<string>('todos');
  const [sortBy, setSortBy] = useState<'nome' | 'saldo' | 'tipo'>('nome');
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Estados para Delegação para Caixinha
  const [isDelegateModalOpen, setIsDelegateModalOpen] = useState(false);
  const [delegateAccountId, setDelegateAccountId] = useState<string | null>(null);
  const [delegateGoalId, setDelegateGoalId] = useState<string>('');
  const [delegateAmount, setDelegateAmount] = useState<string>('');

  // Estados para Swap Cripto
  const [isSwapModalOpen, setIsSwapModalOpen] = useState(false);
  const [swapAccountId, setSwapAccountId] = useState<string | null>(null);

  // Estados para Ajuste de Saldo
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [adjustAccountId, setAdjustAccountId] = useState<string | null>(null);
  const [adjustAccount, setAdjustAccount] = useState<Account | null>(null);

  // Conversor Multimodal Rápido
  const [calcAmount, setCalcAmount] = useState<string>('100');
  const [calcFrom, setCalcFrom] = useState<Currency>('USD');

  const { register, handleSubmit, reset, watch, formState: { errors, isSubmitting } } = useForm<AccountFormValues>({
    resolver: zodResolver(accountSchema),
    defaultValues: {
      name: '',
      type: 'banco',
      currency: 'BRL',
      initialBalance: '0',
      color: '#3B82F6',
      balBTC: '0',
      balETH: '0',
      balSOL: '0',
      balUSDC: '0',
      customBalances: {},
      dcaEnabled: false,
    }
  });

  const { register: regSwap, handleSubmit: handleSubSwap, reset: resetSwap, watch: watchSwap, formState: { errors: errSwap, isSubmitting: subSwap } } = useForm<SwapFormValues>({
    resolver: zodResolver(swapSchema),
    defaultValues: { fromToken: 'BTC', fromAmount: '', toToken: 'USDC', toAmount: '' }
  });

  const { register: regAdjust, handleSubmit: handleSubAdjust, reset: resetAdjust, formState: { errors: errAdjust, isSubmitting: subAdjust } } = useForm<AdjustFormValues>({
    resolver: zodResolver(adjustSchema),
  });

  const selectedType = watch('type');

  const onSubmit = async (data: AccountFormValues) => {
    const isCripto = data.type === 'cripto';
    let parsedBalance = 0;
    let cryptoBalances: Record<string, number> | undefined = undefined;

    if (isCripto) {
      const btc = parseFloat(String(data.balBTC || '0').replace(',', '.'));
      const eth = parseFloat(String(data.balETH || '0').replace(',', '.'));
      const sol = parseFloat(String(data.balSOL || '0').replace(',', '.'));
      const usdc = parseFloat(String(data.balUSDC || '0').replace(',', '.'));
      
      cryptoBalances = {
        BTC: isNaN(btc) ? 0 : btc,
        ETH: isNaN(eth) ? 0 : eth,
        SOL: isNaN(sol) ? 0 : sol,
        USDC: isNaN(usdc) ? 0 : usdc,
      };

      if (data.customBalances) {
        Object.entries(data.customBalances).forEach(([symbol, valStr]) => {
          if (['BTC', 'ETH', 'SOL', 'USDC'].includes(symbol)) return;
          const val = parseFloat(String(valStr || '0').replace(',', '.'));
          if (!isNaN(val)) cryptoBalances![symbol] = val;
        });
      }
      
      // Calculate total USDC equivalent for initialBalance fallback
      parsedBalance = convertCurrency(cryptoBalances.BTC, 'BTC', 'USDC', quotes) +
                      convertCurrency(cryptoBalances.ETH, 'ETH', 'USDC', quotes) +
                      convertCurrency(cryptoBalances.SOL, 'SOL', 'USDC', quotes) +
                      cryptoBalances.USDC;
      
      if (data.customBalances) {
        Object.keys(data.customBalances).forEach(symbol => {
          if (['BTC', 'ETH', 'SOL', 'USDC'].includes(symbol)) return;
          parsedBalance += convertCurrency(cryptoBalances![symbol] || 0, symbol as Currency, 'USDC', quotes);
        });
      }
      
      data.currency = 'USDC'; // Cripto master currency
    } else {
      const balance = parseFloat(String(data.initialBalance || '0').replace(',', '.'));
      parsedBalance = isNaN(balance) ? 0 : balance;
      if (!data.currency) data.currency = 'BRL';
    }

    const payload: any = {
      name: data.name,
      type: data.type as AccountType,
      currency: data.currency as Currency,
      initialBalance: parsedBalance,
      color: data.color,
      icon: data.type === 'banco' ? 'landmark' : data.type === 'corretora' ? 'trending-up' : data.type === 'cripto' ? 'coins' : 'vault',
      dcaEnabled: data.dcaEnabled ?? false,
    };

    if (isCripto && cryptoBalances) {
      payload.cryptoBalances = cryptoBalances;
    }

    const docRef = await addData('accounts', payload);

    if (parsedBalance > 0 && !isCripto) {
      await addData('transactions', {
        type: 'income',
        accountId: docRef.id,
        amount: parsedBalance,
        category: 'Saldo Inicial',
        description: 'Abertura de Conta',
        date: new Date().toISOString().split('T')[0]
      });
    }

    reset();
    setIsModalOpen(false);
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (window.confirm('Tem certeza que deseja remover esta conta da nuvem? (Todas as transações atreladas devem ser deletadas manualmente)')) {
      await deleteData('accounts', id);
    }
  };

  const handleToggleDca = async (account: Account) => {
    if (!account.id) return;
    await updateData('accounts', account.id, {
      dcaEnabled: !account.dcaEnabled
    });
  };

  const handleOpenDelegate = (accountId: string) => {
    setDelegateAccountId(accountId);
    setDelegateGoalId('');
    setDelegateAmount('');
    setIsDelegateModalOpen(true);
  };

  const handleDelegateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!delegateAccountId || !delegateGoalId || !delegateAmount) return;

    const amountNum = parseFloat(delegateAmount.replace(',', '.'));
    if (isNaN(amountNum) || amountNum <= 0) {
      alert("Valor inválido");
      return;
    }

    const account = accounts.find(a => String(a.id) === String(delegateAccountId));
    if (!account) return;

    // A validação do limite não pode exceder o saldo atual (initialBalance) - o que a conta JÁ DELEGOU nas outras caixinhas
    // Calculando quanto esta conta já delegou globalmente:
    const totalDelegated = goals.reduce((sum, g) => {
      if (g.allocations) {
        const alloc = g.allocations.find((a: any) => String(a.accountId) === String(delegateAccountId));
        return sum + (alloc ? alloc.amount : 0);
      }
      // legacy fallback
      if (String(g.accountId) === String(delegateAccountId)) {
         return sum + g.currentAmount;
      }
      return sum;
    }, 0);

    const availableBalance = account.initialBalance - totalDelegated;
    if (amountNum > availableBalance) {
      alert(`Você não pode delegar mais do que o saldo livre da conta.\nSaldo livre: ${formatCurrency(availableBalance, account.currency, false)}`);
      return;
    }

    const goalId = delegateGoalId;
    const goal = goals.find(g => g.id === goalId);
    if (!goal) return;

    // Atualizar alocações da caixinha
    let updatedAllocations = goal.allocations ? [...goal.allocations] : [];
    if (!goal.allocations && goal.accountId && goal.currentAmount > 0) {
      // Migrate se não estiver migrado
      updatedAllocations = [{ accountId: goal.accountId, amount: goal.currentAmount }];
    }

    const allocIndex = updatedAllocations.findIndex((a: any) => String(a.accountId) === String(delegateAccountId));
    if (allocIndex !== -1) {
      updatedAllocations[allocIndex].amount += amountNum;
    } else {
      updatedAllocations.push({ accountId: delegateAccountId, amount: amountNum } as any);
    }

    await updateData('goals', goalId, {
      allocations: updatedAllocations,
      currentAmount: goal.currentAmount + amountNum
    });

    setIsDelegateModalOpen(false);
  };

  const handleOpenSwap = (accountId: string) => {
    setSwapAccountId(accountId);
    setIsSwapModalOpen(true);
  };

  const handleSwapSubmit = async (data: SwapFormValues) => {
    if (!swapAccountId) return;
    const acc = accounts.find((a: any) => String(a.id) === String(swapAccountId));
    if (!acc || acc.type !== 'cripto' || !acc.cryptoBalances) return;

    if (data.fromToken === data.toToken) {
      alert('As moedas de origem e destino devem ser diferentes.');
      return;
    }

    const fromAmt = parseFloat(String(data.fromAmount).replace(',', '.'));
    const toAmt = parseFloat(String(data.toAmount).replace(',', '.'));

    if (isNaN(fromAmt) || isNaN(toAmt) || fromAmt <= 0 || toAmt <= 0) {
      alert('Valores de conversão inválidos.');
      return;
    }

    const currentBal = acc.cryptoBalances[data.fromToken] || 0;
    if (fromAmt > currentBal) {
      alert(`Saldo insuficiente. Você possui ${currentBal} ${data.fromToken}.`);
      return;
    }

    const newB = { ...acc.cryptoBalances };
    newB[data.fromToken] = (newB[data.fromToken] || 0) - fromAmt;
    newB[data.toToken] = (newB[data.toToken] || 0) + toAmt;

    let newUSDC = convertCurrency(newB.BTC || 0, 'BTC', 'USDC', quotes) +
                  convertCurrency(newB.ETH || 0, 'ETH', 'USDC', quotes) +
                  convertCurrency(newB.SOL || 0, 'SOL', 'USDC', quotes) +
                  (newB.USDC || 0);

    customCryptos.forEach(c => {
      if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol) && newB[c.symbol]) {
        newUSDC += convertCurrency(newB[c.symbol], c.symbol as Currency, 'USDC', quotes);
      }
    });

    await updateData('accounts', acc.id, { cryptoBalances: newB, initialBalance: newUSDC });

    await addData('transactions', {
      type: 'transfer',
      accountId: acc.id,
      destinationAccountId: acc.id,
      amount: fromAmt,
      destinationAmount: toAmt,
      cryptoToken: data.fromToken,
      destinationCryptoToken: data.toToken,
      category: 'Swap / Conversão',
      description: `Conversão de ${data.fromToken} para ${data.toToken}`,
      date: new Date().toISOString().split('T')[0]
    });

    resetSwap();
    setIsSwapModalOpen(false);
  };

  const handleOpenAdjust = (account: any) => {
    if (!account) return;
    setAdjustAccount(account);
    setAdjustAccountId(account.id ? String(account.id) : null);

    if (account.type === 'cripto') {
      const initCustom: Record<string, string> = {};
      (customCryptos || []).forEach(c => {
        if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol)) {
          initCustom[c.symbol] = account.cryptoBalances?.[c.symbol]?.toString() || '0';
        }
      });

      resetAdjust({
        balBTC: account.cryptoBalances?.BTC?.toString() || '0',
        balETH: account.cryptoBalances?.ETH?.toString() || '0',
        balSOL: account.cryptoBalances?.SOL?.toString() || '0',
        balUSDC: account.cryptoBalances?.USDC?.toString() || '0',
        customBalances: initCustom,
      });
    } else {
      resetAdjust({
        initialBalance: account.initialBalance !== undefined && account.initialBalance !== null
          ? String(account.initialBalance)
          : '0',
      });
    }
    setIsAdjustModalOpen(true);
  };

  const handleAdjustSubmit = async (data: AdjustFormValues) => {
    const acc = adjustAccount || accounts.find((a: any) => String(a.id) === String(adjustAccountId));
    if (!acc || !acc.id) return;

    if (acc.type === 'cripto') {
      const btc = parseFloat(String(data.balBTC || '0').replace(',', '.'));
      const eth = parseFloat(String(data.balETH || '0').replace(',', '.'));
      const sol = parseFloat(String(data.balSOL || '0').replace(',', '.'));
      const usdc = parseFloat(String(data.balUSDC || '0').replace(',', '.'));
      
      const newCryptoBalances: Record<string, number> = {
        BTC: isNaN(btc) ? 0 : btc,
        ETH: isNaN(eth) ? 0 : eth,
        SOL: isNaN(sol) ? 0 : sol,
        USDC: isNaN(usdc) ? 0 : usdc,
      };

      if (data.customBalances) {
        Object.entries(data.customBalances).forEach(([symbol, valStr]) => {
          if (['BTC', 'ETH', 'SOL', 'USDC'].includes(symbol)) return;
          const val = parseFloat(String(valStr || '0').replace(',', '.'));
          if (!isNaN(val)) newCryptoBalances[symbol] = val;
        });
      }

      let newUSDC = convertCurrency(newCryptoBalances.BTC, 'BTC', 'USDC', quotes) +
                    convertCurrency(newCryptoBalances.ETH, 'ETH', 'USDC', quotes) +
                    convertCurrency(newCryptoBalances.SOL, 'SOL', 'USDC', quotes) +
                    newCryptoBalances.USDC;

      (customCryptos || []).forEach(c => {
        if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol) && newCryptoBalances[c.symbol]) {
          newUSDC += convertCurrency(newCryptoBalances[c.symbol], c.symbol as Currency, 'USDC', quotes);
        }
      });
                      
      const oldUSDC = acc.initialBalance || 0;
      const diff = newUSDC - oldUSDC;

      await updateData('accounts', acc.id, { cryptoBalances: newCryptoBalances, initialBalance: newUSDC });

      if (Math.abs(diff) > 0.01) {
        await addData('transactions', {
          type: diff > 0 ? 'income' : 'expense',
          accountId: acc.id,
          amount: Math.abs(diff),
          category: 'Ajuste de Saldo',
          description: `Ajuste Manual de Saldo Cripto (${acc.name})`,
          date: new Date().toISOString().split('T')[0]
        });
      }

    } else {
      const balance = parseFloat(String(data.initialBalance || '0').replace(',', '.'));
      const newBalance = isNaN(balance) ? 0 : balance;
      const oldBalance = acc.initialBalance || 0;
      const diff = newBalance - oldBalance;

      await updateData('accounts', acc.id, { initialBalance: newBalance });

      if (Math.abs(diff) > 0.01) {
        await addData('transactions', {
          type: diff > 0 ? 'income' : 'expense',
          accountId: acc.id,
          amount: Math.abs(diff),
          category: 'Ajuste de Saldo',
          description: `Ajuste Manual de Saldo (${acc.name})`,
          date: new Date().toISOString().split('T')[0]
        });
      }
    }

    resetAdjust();
    setIsAdjustModalOpen(false);
    setAdjustAccount(null);
  };

  const getAccountBalanceInBase = (account: any) => {
    let convertedVal = 0;
    if (account.type === 'cripto' && account.cryptoBalances) {
      const btcVal = convertCurrency(account.cryptoBalances.BTC || 0, 'BTC', baseCurrency, quotes);
      const ethVal = convertCurrency(account.cryptoBalances.ETH || 0, 'ETH', baseCurrency, quotes);
      const solVal = convertCurrency(account.cryptoBalances.SOL || 0, 'SOL', baseCurrency, quotes);
      const usdcVal = convertCurrency(account.cryptoBalances.USDC || 0, 'USDC', baseCurrency, quotes);
      convertedVal = btcVal + ethVal + solVal + usdcVal;
      customCryptos.forEach(c => {
        if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol) && account.cryptoBalances?.[c.symbol]) {
          convertedVal += convertCurrency(account.cryptoBalances[c.symbol], c.symbol as Currency, baseCurrency, quotes);
        }
      });
    } else {
      convertedVal = convertCurrency(account.initialBalance, account.currency, baseCurrency, quotes);
    }
    return convertedVal;
  };

  const filteredAccounts = accounts
    .filter((a: any) => filterType === 'todos' ? true : a.type === filterType)
    .sort((a: any, b: any) => {
      if (sortBy === 'saldo') {
        return getAccountBalanceInBase(b) - getAccountBalanceInBase(a);
      }
      if (sortBy === 'tipo') {
        return a.type.localeCompare(b.type);
      }
      return a.name.localeCompare(b.name);
    });

  const getTypeIcon = (type: AccountType) => {
    switch (type) {
      case 'banco': return <Landmark className="w-5 h-5 text-blue-500" />;
      case 'corretora': return <TrendingUp className="w-5 h-5 text-emerald-500" />;
      case 'cripto': return <Coins className="w-5 h-5 text-purple-500" />;
      case 'caixinha': return <Vault className="w-5 h-5 text-amber-500" />;
      default: return <DollarSign className="w-5 h-5 text-gray-400" />;
    }
  };

  const getTypeLabel = (type: AccountType) => {
    switch (type) {
      case 'banco': return 'Conta Bancária';
      case 'corretora': return 'Corretora de Investimentos';
      case 'cripto': return 'Carteira / Exchange Cripto';
      case 'caixinha': return 'Caixinha (Objetivos)';
      default: return 'Dinheiro / Em Pé';
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      {/* Cabeçalho do Módulo & Controles */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Wallet className="w-7 h-7 text-blue-500" />
            Contas & Carteiras Multimodal
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Gerencie saldos em bancos tradicionais, corretoras e cripto com conversão cambial contínua.
          </p>
        </div>
        <Button
          onClick={() => setIsModalOpen(true)}
          variant="primary"
          className="w-full sm:w-auto justify-center"
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Nova Conta ou Carteira
        </Button>
      </div>

      {/* Seletor de Filtros de Tipos de Conta e Ordenação */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-gray-200 dark:border-dark-border">
        <div className="flex items-center gap-2 overflow-x-auto">
          {['todos', 'banco', 'corretora', 'cripto', 'caixinha'].map((type) => {
            const isActive = filterType === type;
            const label = type === 'todos' ? 'Todas' : type === 'banco' ? 'Bancos' : type === 'corretora' ? 'Corretoras' : type === 'cripto' ? 'Cripto Wallets' : 'Caixinhas';
            return (
              <button
                key={type}
                onClick={() => setFilterType(type)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-500/25'
                    : 'bg-white dark:bg-[#151515] text-gray-600 dark:text-gray-400 border border-gray-200 dark:border-[#222222] hover:border-blue-500/30'
                  }`}
              >
                {label}
              </button>
            );
          })}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs text-gray-500 dark:text-gray-400 font-semibold">Ordenar por:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'nome' | 'saldo' | 'tipo')}
            className="text-xs font-semibold bg-gray-50 dark:bg-[#151515] border border-gray-200 dark:border-[#222222] text-gray-700 dark:text-gray-300 rounded-lg px-3 py-1.5 focus:ring-2 focus:ring-brand-primary outline-none cursor-pointer"
          >
            <option value="nome">Nome (A-Z)</option>
            <option value="saldo">Maior Saldo</option>
            <option value="tipo">Tipo da Conta</option>
          </select>
        </div>
      </div>

      {/* Grade de Contas do Portfólio */}
      {filteredAccounts.length === 0 ? (
        <Card className="text-center py-12 text-gray-500">
          Nenhuma conta correspondente ao filtro foi encontrada. Clique em "Nova Conta" para cadastrar.
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredAccounts.map((account) => {
            let convertedVal = 0;
            if (account.type === 'cripto' && account.cryptoBalances) {
              const btcVal = convertCurrency(account.cryptoBalances.BTC || 0, 'BTC', baseCurrency, quotes);
              const ethVal = convertCurrency(account.cryptoBalances.ETH || 0, 'ETH', baseCurrency, quotes);
              const solVal = convertCurrency(account.cryptoBalances.SOL || 0, 'SOL', baseCurrency, quotes);
              const usdcVal = convertCurrency(account.cryptoBalances.USDC || 0, 'USDC', baseCurrency, quotes);
              convertedVal = btcVal + ethVal + solVal + usdcVal;

              customCryptos.forEach(c => {
                if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol) && account.cryptoBalances?.[c.symbol]) {
                  convertedVal += convertCurrency(account.cryptoBalances[c.symbol], c.symbol as Currency, baseCurrency, quotes);
                }
              });
            } else {
              convertedVal = convertCurrency(account.initialBalance, account.currency, baseCurrency, quotes);
            }
            const isDifferentCurr = account.currency !== baseCurrency && account.type !== 'cripto';

            // Calcular Saldo Delegado e Livre (em Moeda Nativa da Conta)
            const totalDelegatedNative = goals.reduce((sum, goal) => {
              if (goal.allocations) {
                const alloc = goal.allocations.find((a: any) => String(a.accountId) === String(account.id));
                if (alloc) {
                  // A alocação foi guardada na moeda da caixinha (goal.currency).
                  // Precisamos converter de volta para a moeda da conta.
                  return sum + convertCurrency(alloc.amount, goal.currency, account.currency, quotes);
                }
              } else if (String(goal.accountId) === String(account.id)) {
                return sum + convertCurrency(goal.currentAmount, goal.currency, account.currency, quotes);
              }
              return sum;
            }, 0);

            let displayBalanceNative = account.initialBalance;
            if (account.type === 'cripto' && account.cryptoBalances) {
              const btcUSDC = convertCurrency(account.cryptoBalances.BTC || 0, 'BTC', 'USDC', quotes);
              const ethUSDC = convertCurrency(account.cryptoBalances.ETH || 0, 'ETH', 'USDC', quotes);
              const solUSDC = convertCurrency(account.cryptoBalances.SOL || 0, 'SOL', 'USDC', quotes);
              const usdcUSDC = account.cryptoBalances.USDC || 0;
              displayBalanceNative = btcUSDC + ethUSDC + solUSDC + usdcUSDC;
              
              customCryptos.forEach(c => {
                if (!['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol) && account.cryptoBalances?.[c.symbol]) {
                  displayBalanceNative += convertCurrency(account.cryptoBalances[c.symbol], c.symbol as Currency, 'USDC', quotes);
                }
              });
            }

            const freeBalanceNative = Math.max(0, displayBalanceNative - totalDelegatedNative);
            const hasDelegation = totalDelegatedNative > 0;

            return (
              <Card
                key={account.id}
                hoverEffect
                className="h-full relative overflow-hidden group"
                bodyClassName="flex flex-col h-full z-10"
              >
                {/* Iluminação discreta da base */}
                <div 
                  className="absolute bottom-0 left-0 w-full h-16 opacity-10 pointer-events-none transition-opacity group-hover:opacity-20 z-0"
                  style={{
                    background: `linear-gradient(to top, ${
                      account.type === 'banco' ? '#eab308' : // Amarelo
                      account.type === 'cripto' ? '#a855f7' : // Violeta
                      account.type === 'dinheiro' ? '#10b981' : // Verde
                      account.type === 'corretora' ? '#3b82f6' : // Azul
                      '#6b7280' // Default (Cinza)
                    }, transparent)`
                  }}
                />
                <div className="relative z-10">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 rounded-xl bg-[#151515] border border-[#222222]">
                        {getTypeIcon(account.type)}
                      </div>
                      <div>
                        <h4 className="text-base font-bold text-gray-900 dark:text-white leading-tight">
                          {account.name}
                        </h4>
                        <span className="text-xs text-gray-400 font-medium">
                          {getTypeLabel(account.type)}
                        </span>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      <Badge variant={account.type === 'cripto' ? 'purple' : account.type === 'corretora' ? 'success' : 'info'}>
                        {account.currency}
                      </Badge>
                      {account.type === 'cripto' && (
                        <button
                          onClick={() => handleToggleDca(account)}
                          className={`p-1 rounded-md transition-colors flex items-center gap-1 text-[10px] font-bold px-1.5 border ${
                            account.dcaEnabled 
                            ? 'text-indigo-600 border-indigo-200 bg-indigo-50 dark:text-indigo-400 dark:border-indigo-800 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50' 
                            : 'text-gray-400 border-gray-200 bg-gray-50 dark:text-gray-500 dark:border-gray-800 dark:bg-gray-800/50 hover:bg-gray-100 dark:hover:bg-gray-800'
                          }`}
                          title={account.dcaEnabled ? "DCA Ativado - Clique para desativar" : "DCA Desativado - Clique para ativar"}
                        >
                          <Target className="w-3 h-3" /> {account.dcaEnabled ? 'DCA ON' : 'DCA OFF'}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Exibição de Saldo */}
                  <div className="mt-4 space-y-2">
                    <div className="p-3 rounded-xl bg-[#151515] border border-[#222222]">
                      <div className="flex-1 text-center py-2">
                        <p className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold mb-1">
                          {account.type === 'cripto' ? 'Total (USDC)' : 'Saldo Atual'}
                        </p>
                        <p className="text-xl font-extrabold text-gray-900 dark:text-white font-mono break-all">
                          {formatCurrency(displayBalanceNative, account.type === 'cripto' ? 'USDC' : account.currency, privacyMode)}
                        </p>
                        {isDifferentCurr && (
                          <p className="text-xs text-gray-500 font-medium mt-1">
                            ≈ {formatCurrency(convertedVal, baseCurrency, privacyMode)}
                          </p>
                        )}
                      </div>

                      {account.type === 'cripto' && account.cryptoBalances && (
                        <div className="w-full mt-3 pt-3 border-t border-gray-100 dark:border-gray-800 grid grid-cols-4 gap-2 text-center">
                          {(() => {
                            const native = ['BTC', 'ETH', 'SOL', 'USDC'];
                            const customTokens = customCryptos.filter(c => !native.includes(c.symbol)).map(c => c.symbol);
                            const allSymbols = [...native, ...customTokens];

                            return allSymbols.map((symbol, idx) => {
                              const cst = customCryptos.find(c => c.symbol === symbol);
                              const bal = account.cryptoBalances ? ((account.cryptoBalances as any)[symbol] || 0) : 0;
                              const isUSDC = symbol === 'USDC';
                              const decimals = isUSDC || symbol === 'SOL' ? 2 : 4;
                              
                              return (
                                <React.Fragment key={symbol}>
                                  <div>
                                    <div className="flex justify-center items-center gap-1 mb-0.5">
                                      {cst?.svgIcon ? (
                                        cst.svgIcon.startsWith('data:image') ? (
                                          <img src={cst.svgIcon} alt={symbol} className="w-3 h-3 object-contain" />
                                        ) : (
                                          <div className="w-3 h-3 flex items-center justify-center [&>svg]:w-full [&>svg]:h-full" dangerouslySetInnerHTML={{ __html: cst.svgIcon }} />
                                        )
                                      ) : null}
                                      <p className="text-[9px] text-gray-400 font-bold">{symbol}</p>
                                    </div>
                                    <p className="text-[10px] text-gray-700 dark:text-gray-300 font-mono">{privacyMode ? '***' : bal.toFixed(decimals)}</p>
                                  </div>
                                  
                                  {(idx + 1) % 4 === 0 && idx !== allSymbols.length - 1 && (
                                    <div className="col-span-4 h-[1px] bg-[#222222] my-1 w-full" />
                                  )}
                                </React.Fragment>
                              );
                            });
                          })()}
                        </div>
                      )}
                    </div>

                    {hasDelegation && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="p-2.5 rounded-xl bg-[#151515] border border-[#222222]">
                          <p className="text-[9px] uppercase tracking-wider font-bold text-amber-600 dark:text-amber-500 mb-1">
                            Reservado (Caixinha)
                          </p>
                          <p className="text-sm font-bold text-amber-700 dark:text-amber-400 font-mono">
                            {formatCurrency(totalDelegatedNative, account.currency, privacyMode)}
                          </p>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[#151515] border border-[#222222]">
                          <p className="text-[9px] uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-500 mb-1">
                            Livre p/ Uso
                          </p>
                          <p className="text-sm font-bold text-emerald-700 dark:text-emerald-400 font-mono">
                            {formatCurrency(freeBalanceNative, account.currency, privacyMode)}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Ações da Conta */}
                <div className="mt-auto flex items-center justify-end gap-2 pt-4 border-t border-gray-200/40 dark:border-gray-800/50 opacity-90 sm:opacity-70 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleOpenAdjust(account)}
                    className="p-1.5 text-amber-500 hover:text-white rounded-lg hover:bg-amber-500 transition-colors flex items-center gap-1 text-xs font-semibold px-2"
                    title="Ajustar Saldo Manualmente"
                  >
                    <SlidersHorizontal className="w-3.5 h-3.5" /> Ajustar
                  </button>
                  {account.type === 'cripto' && (
                    <button
                      onClick={() => handleOpenSwap(account.id!)}
                      className="p-1.5 text-purple-500 hover:text-white rounded-lg hover:bg-purple-500 transition-colors flex items-center gap-1 text-xs font-semibold px-2"
                      title="Realizar Swap/Conversão"
                    >
                      <ArrowRightLeft className="w-3.5 h-3.5" /> Swap
                    </button>
                  )}
                  <button
                    onClick={() => handleOpenDelegate(account.id!)}
                    className="p-1.5 text-blue-500 hover:text-white rounded-lg hover:bg-blue-500 transition-colors flex items-center gap-1 text-xs font-semibold px-2"
                    title="Delegar Saldo para uma Caixinha"
                  >
                    <Vault className="w-3.5 h-3.5" /> Delegar
                  </button>
                  <button
                    onClick={() => handleDelete(account.id!)}
                    className="p-1.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors flex items-center gap-1 text-xs font-semibold px-2"
                    title="Remover Conta do Sistema"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Apagar
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Ferramenta Interativa: Conversor Cambial Multimodal */}
      <Card
        title={
          <span className="flex items-center gap-2 font-bold text-base text-amber-500">
            <ArrowRightLeft className="w-5 h-5 text-amber-500" />
            Conversor Cambial e Cripto (Taxas em Tempo Real)
          </span>
        }
        subtitle="Simule conversões instantâneas entre moedas fiduciárias e criptoativos monitorados"
        className="bg-gradient-to-r from-gray-900/40 via-gray-800/20 to-transparent border-amber-500/20"
      >
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mt-2 items-center">
          <div className="lg:col-span-1 space-y-3">
            <Input
              label="Valor a Converter"
              value={calcAmount}
              onChange={(e) => setCalcAmount(e.target.value)}
              placeholder="Ex: 100"
              type="number"
            />
            <Select
              label="Moeda de Origem"
              value={calcFrom}
              onChange={(e) => setCalcFrom(e.target.value as Currency)}
              options={[
                { value: 'BRL', label: 'BRL - Real Brasileiro' },
                { value: 'USD', label: 'USD - Dólar Americano' },
                { value: 'USDC', label: 'USDC - USD Coin Stablecoin' },
                { value: 'EUR', label: 'EUR - Euro Europeu' },
                { value: 'BTC', label: 'BTC - Bitcoin' },
                { value: 'ETH', label: 'ETH - Ethereum' },
                { value: 'SOL', label: 'SOL - Solana' },
                ...customCryptos.map(c => ({ value: c.symbol, label: `${c.symbol} - ${c.name}` }))
              ]}
            />
          </div>

          <div className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {['BRL', 'USD', 'EUR', 'BTC', 'ETH', 'SOL', 'USDC', ...customCryptos.map(c => c.symbol)].filter(c => c !== calcFrom).map((targetCurr) => {
              const valNum = parseFloat(calcAmount || '0');
              const res = convertCurrency(valNum, calcFrom as Currency, targetCurr as Currency, quotes);
              return (
                <div key={targetCurr} className="p-3.5 rounded-xl bg-white/70 dark:bg-dark-card border border-gray-200 dark:border-dark-border shadow-sm flex flex-col justify-between">
                  <span className="text-xs font-bold text-gray-500 dark:text-gray-400">Em {targetCurr}:</span>
                  <span className="text-base font-extrabold text-gray-900 dark:text-white font-mono mt-1">
                    {['BTC', 'ETH', 'SOL', ...customCryptos.map(c => c.symbol)].includes(targetCurr)
                      ? res.toFixed(6)
                      : res.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                  <span className="text-[10px] text-emerald-500 font-semibold mt-1">Taxa ao vivo</span>
                </div>
              );
            })}
          </div>
        </div>
      </Card>

      {/* Modal de Criação de Conta */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Cadastrar Nova Conta ou Carteira"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input
            label="Nome da Conta / Carteira"
            placeholder="Ex: Nubank, Carteira Metamask, XP Corretora"
            {...register('name')}
            error={errors.name?.message}
          />
          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Tipo de Conta"
              {...register('type')}
              options={[
                { value: 'banco', label: 'Conta Bancária' },
                { value: 'corretora', label: 'Corretora Tradicional' },
                { value: 'cripto', label: 'Carteira Cripto Multimoeda' },
                { value: 'caixinha', label: 'Caixinha Digital' },
                { value: 'dinheiro', label: 'Dinheiro Físico' },
              ]}
              error={errors.type?.message}
            />
            {selectedType !== 'cripto' && (
              <Select
                label="Moeda Principal"
                {...register('currency')}
                options={[
                  { value: 'BRL', label: 'BRL - Real (R$)' },
                  { value: 'USD', label: 'USD - Dólar ($)' },
                  { value: 'EUR', label: 'EUR - Euro (€)' },
                ]}
                error={errors.currency?.message}
              />
            )}
          </div>
          
          {selectedType === 'cripto' ? (
            <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-[#151515] border border-[#222222]">
              <Input label="Saldo BTC" placeholder="0.00" type="text" inputMode="decimal" {...register('balBTC')} />
              <Input label="Saldo ETH" placeholder="0.00" type="text" inputMode="decimal" {...register('balETH')} />
              <Input label="Saldo SOL" placeholder="0.00" type="text" inputMode="decimal" {...register('balSOL')} />
              <Input label="Saldo USDC" placeholder="0.00" type="text" inputMode="decimal" {...register('balUSDC')} />
              {customCryptos.map(c => (
                <Input key={c.id} label={`Saldo ${c.symbol}`} placeholder="0.00" type="text" inputMode="decimal" {...register(`customBalances.${c.symbol}`)} />
              ))}
            </div>
          ) : (
            <Input
              label="Saldo Atual / Inicial"
              type="text"
              inputMode="decimal"
              placeholder="Ex: 5000.00"
              {...register('initialBalance')}
              error={errors.initialBalance?.message}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
              <Select
                label="Cor do Tema da Conta"
                {...register('color')}
                options={[
                  { value: '#3B82F6', label: '🔵 Azul Midas' },
                  { value: '#8B5CF6', label: '🟣 Roxo FinTech' },
                  { value: '#F59E0B', label: '🟡 Dourado Corretora' },
                  { value: '#10B981', label: '🟢 Verde Lucro' },
                  { value: '#F43F5E', label: '🔴 Rosa Moderno' },
                  { value: '#06B6D4', label: 'Ciano Cripto' },
                ]}
              />
            </div>

          <div className="pt-2 border-t border-gray-100 dark:border-gray-800/80">
            <label className="flex items-center gap-3 cursor-pointer">
              <input 
                type="checkbox" 
                {...register('dcaEnabled')}
                className="w-4 h-4 text-brand-primary bg-gray-100 border-gray-300 rounded focus:ring-brand-primary focus:ring-2 dark:bg-gray-700 dark:border-gray-600"
              />
              <div>
                <span className="text-sm font-semibold text-gray-900 dark:text-gray-100 block">Habilitar Gerenciamento DCA</span>
                <span className="text-xs text-gray-500 dark:text-gray-400 block">Permite que esta conta participe da central avançada de gestão de preços DCA.</span>
              </div>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Salvar Conta
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Delegação para Caixinha */}
      <Modal
        isOpen={isDelegateModalOpen}
        onClose={() => setIsDelegateModalOpen(false)}
        title="Delegar Valor para Caixinha"
      >
        <form onSubmit={handleDelegateSubmit} className="space-y-4">
          <Select
            label="Escolha a Caixinha (Objetivo)"
            value={delegateGoalId}
            onChange={(e) => setDelegateGoalId(e.target.value)}
            options={[
              { value: '', label: 'Selecione uma caixinha...' },
              ...goals.map(g => ({ value: g.id!.toString(), label: g.title }))
            ]}
          />
          <Input
            label="Valor a Delegar"
            placeholder="Ex: 500.00"
            type="text"
            inputMode="decimal"
            value={delegateAmount}
            onChange={(e) => setDelegateAmount(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsDelegateModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary">Confirmar</Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Swap Cripto */}
      <Modal
        isOpen={isSwapModalOpen}
        onClose={() => setIsSwapModalOpen(false)}
        title="Swap / Conversão de Criptomoeda"
      >
        <form onSubmit={handleSubSwap(handleSwapSubmit)} className="space-y-4">
          <div className="p-4 rounded-lg bg-[#151515] border border-[#222222]">
            <div className="grid grid-cols-2 gap-4 mb-4">
              <div>
                <Select
                  label="Moeda Vendida"
                  {...regSwap('fromToken')}
                  options={[
                    { value: 'BTC', label: 'BTC' },
                    { value: 'ETH', label: 'ETH' },
                    { value: 'SOL', label: 'SOL' },
                    { value: 'USDC', label: 'USDC' },
                    ...customCryptos.map(c => ({ value: c.symbol, label: c.symbol }))
                  ]}
                  error={errSwap.fromToken?.message}
                />
                {swapAccountId && accounts.find(a => a.id === swapAccountId)?.cryptoBalances && (
                  <p className="text-[10px] text-gray-500 mt-1 font-medium pl-1">
                    Disponível: <span className="font-bold text-gray-700 dark:text-gray-300">
                      {accounts.find(a => a.id === swapAccountId)?.cryptoBalances?.[watchSwap('fromToken')] || 0} {watchSwap('fromToken')}
                    </span>
                  </p>
                )}
              </div>
              <Input
                label="Quantidade Vendida"
                placeholder="Ex: 0.5"
                type="text"
                inputMode="decimal"
                {...regSwap('fromAmount')}
                error={errSwap.fromAmount?.message}
              />
            </div>
            
            <div className="flex justify-center my-2">
              <ArrowRightLeft className="w-5 h-5 text-gray-400 rotate-90 sm:rotate-0" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Select
                  label="Moeda Comprada (Recebida)"
                  {...regSwap('toToken')}
                  options={[
                    { value: 'USDC', label: 'USDC' },
                    { value: 'BTC', label: 'BTC' },
                    { value: 'ETH', label: 'ETH' },
                    { value: 'SOL', label: 'SOL' },
                    ...customCryptos.map(c => ({ value: c.symbol, label: c.symbol }))
                  ]}
                  error={errSwap.toToken?.message}
                />
                {swapAccountId && accounts.find(a => a.id === swapAccountId)?.cryptoBalances && (
                  <p className="text-[10px] text-gray-500 mt-1 font-medium pl-1">
                    Disponível: <span className="font-bold text-gray-700 dark:text-gray-300">
                      {accounts.find(a => a.id === swapAccountId)?.cryptoBalances?.[watchSwap('toToken')] || 0} {watchSwap('toToken')}
                    </span>
                  </p>
                )}
              </div>
              <Input
                label="Quantidade Recebida"
                placeholder="Ex: 35000"
                type="text"
                inputMode="decimal"
                {...regSwap('toAmount')}
                error={errSwap.toAmount?.message}
              />
            </div>
          </div>
          
          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsSwapModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" isLoading={subSwap}>Confirmar Swap</Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Ajuste de Saldo */}
      <Modal
        isOpen={isAdjustModalOpen && !!(adjustAccount || accounts.find(a => String(a.id) === String(adjustAccountId)))}
        onClose={() => {
          setIsAdjustModalOpen(false);
          setAdjustAccount(null);
        }}
        title={`Ajuste Manual de Saldo: ${(adjustAccount || accounts.find(a => String(a.id) === String(adjustAccountId)))?.name || ''}`}
      >
        <form onSubmit={handleSubAdjust(handleAdjustSubmit)} className="space-y-4">
          <p className="text-xs text-gray-500 dark:text-gray-400 mb-3">
            Ajuste o saldo desta conta para refletir a realidade. Uma transação de "Ajuste de Saldo" será criada para manter o histórico de fluxo de caixa correto.
          </p>

          {(() => {
            const currentAcc = adjustAccount || accounts.find(a => String(a.id) === String(adjustAccountId));
            if (!currentAcc) return null;

            if (currentAcc.type === 'cripto') {
              return (
                <div className="space-y-3">
                  <span className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    Saldos em Criptomoedas ({currentAcc.name}):
                  </span>
                  <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#151515] border border-[#222222]">
                    <Input label="Saldo BTC" placeholder="0.00" type="text" inputMode="decimal" {...regAdjust('balBTC')} error={errAdjust.balBTC?.message} />
                    <Input label="Saldo ETH" placeholder="0.00" type="text" inputMode="decimal" {...regAdjust('balETH')} error={errAdjust.balETH?.message} />
                    <Input label="Saldo SOL" placeholder="0.00" type="text" inputMode="decimal" {...regAdjust('balSOL')} error={errAdjust.balSOL?.message} />
                    <Input label="Saldo USDC" placeholder="0.00" type="text" inputMode="decimal" {...regAdjust('balUSDC')} error={errAdjust.balUSDC?.message} />
                    {(customCryptos || []).map(c => (
                      <Input key={c.id} label={`Saldo ${c.symbol}`} placeholder="0.00" type="text" inputMode="decimal" {...regAdjust(`customBalances.${c.symbol}`)} />
                    ))}
                  </div>
                </div>
              );
            }

            return (
              <div className="space-y-2">
                <Input
                  label={`Novo Saldo Atual (${currentAcc.currency || 'BRL'})`}
                  type="text"
                  inputMode="decimal"
                  placeholder="Ex: 5000.00"
                  {...regAdjust('initialBalance')}
                  error={errAdjust.initialBalance?.message}
                />
                <p className="text-[11px] text-gray-500">
                  Conta: <strong className="text-gray-300">{currentAcc.name}</strong> • Moeda: <strong className="text-amber-500">{currentAcc.currency}</strong>
                </p>
              </div>
            );
          })()}
          
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => {
              setIsAdjustModalOpen(false);
              setAdjustAccount(null);
            }}>Cancelar</Button>
            <Button type="submit" variant="primary" isLoading={subAdjust}>Confirmar Ajuste</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
