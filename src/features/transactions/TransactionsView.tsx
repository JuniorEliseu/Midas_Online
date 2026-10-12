import React, { useState, useMemo, useEffect } from 'react';
import { addData, updateData, deleteData } from '@/services/db';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { useAppStore } from '@/store/useAppStore';
import type { Transaction, TransactionType, Currency } from '@/types';
import { formatCurrency, formatDate, getLocalDateString, isYieldTransaction } from '@/utils/formatters';
import { convertCurrency } from '@/services/api';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import {
  useReactTable,
  getCoreRowModel,
  getSortedRowModel,
  getFilteredRowModel,
  getPaginationRowModel,
  type ColumnDef,
  flexRender,
  type SortingState
} from '@tanstack/react-table';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeftRight, Plus, Search, Trash2, ArrowUpRight, ArrowDownRight, ArrowDownLeft, ChevronLeft, ChevronRight, ArrowUpDown, Download, TrendingUp, TrendingDown, Edit2, Sparkles } from 'lucide-react';

const transactionSchema = z.object({
  type: z.enum(['income', 'expense', 'transfer']),
  accountId: z.string().min(1, 'Selecione uma conta de origem'),
  destinationAccountId: z.string().optional(),
  amount: z.string().min(1, 'Informe um valor'),
  destinationAmount: z.string().optional(),
  cryptoToken: z.string().optional(),
  destinationCryptoToken: z.string().optional(),
  category: z.string().min(2, 'Informe ou selecione a categoria'),
  description: z.string().min(3, 'A descrição deve ter ao menos 3 letras'),
  date: z.string().min(1, 'Informe a data')
});

type TxFormValues = z.infer<typeof transactionSchema>;

export const TransactionsView: React.FC = () => {
  const { privacyMode, quotes } = useAppStore();
  
  const { data: accountsData } = useFirestoreCollection<any>('accounts');
  const { data: txData } = useFirestoreCollection<any>('transactions', 'date');
  const { data: goalsData } = useFirestoreCollection<any>('goals');
  const { data: categoriesData } = useFirestoreCollection<any>('categories');
  
  const accounts = accountsData || [];
  const transactions = txData || [];
  const allGoals = goalsData || [];
  const categories = categoriesData || [];

  const [sorting, setSorting] = useState<SortingState>([]);
  const [globalFilter, setGlobalFilter] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  const [filterType, setFilterType] = useState<string>('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterAccount, setFilterAccount] = useState<string>('');

  const [isEditCategoryModalOpen, setIsEditCategoryModalOpen] = useState(false);
  const [txToEdit, setTxToEdit] = useState<any>(null);
  const [newCategory, setNewCategory] = useState('');

  const handleEditCategoryClick = (tx: any) => {
    setTxToEdit(tx);
    setNewCategory(tx.category);
    setIsEditCategoryModalOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!txToEdit || !newCategory.trim()) return;
    try {
      const isYield = isYieldTransaction({ category: newCategory.trim() });
      const updatePayload: any = { category: newCategory.trim() };
      // Se transformou em Rendimento de Pool e era expense/transfer, ajusta tipo para income
      if (isYield && txToEdit.type !== 'income') {
        updatePayload.type = 'income';
      }
      await updateData('transactions', txToEdit.id, updatePayload);
      setIsEditCategoryModalOpen(false);
      setTxToEdit(null);
    } catch (err) {
      console.error(err);
      alert('Erro ao atualizar categoria');
    }
  };

  // Migração e garantia automática de categorias de coletas passadas
  useEffect(() => {
    if (!transactions.length) return;
    transactions.forEach(async (tx: any) => {
      const desc = (tx.description || '').toLowerCase();
      const isLegacyHarvest = (desc.includes('harvest') || desc.includes('colheita') || desc.includes('coleta de pool')) &&
        tx.category !== 'Rendimentos';
      
      if (isLegacyHarvest) {
        try {
          await updateData('transactions', tx.id, { 
            category: 'Rendimentos',
            type: 'income'
          });
        } catch (err) {
          console.error('Erro ao atualizar categoria de coleta legada:', err);
        }
      }
    });
  }, [transactions]);

  const sortedTransactions = useMemo(() => {
    return [...transactions].sort((a: any, b: any) => {
      const dateA = a.date || '';
      const dateB = b.date || '';
      const dateCmp = dateB.localeCompare(dateA);
      if (dateCmp !== 0) return dateCmp;
      const createdA = a.createdAt || '';
      const createdB = b.createdAt || '';
      return createdB.localeCompare(createdA);
    });
  }, [transactions]);

  const filteredTransactions = useMemo(() => {
    return sortedTransactions.filter((tx: any) => {
      let matchType = true;
      if (filterType === 'yield') {
        matchType = isYieldTransaction(tx);
      } else if (filterType === 'withdrawal') {
        matchType = tx.category === 'Saque de Investimento';
      } else if (filterType === 'income') {
        matchType = tx.type === 'income' && !isYieldTransaction(tx) && tx.category !== 'Saque de Investimento';
      } else if (filterType) {
        matchType = tx.type === filterType;
      }

      const matchCategory = filterCategory ? tx.category === filterCategory : true;
      const matchAccount = filterAccount 
        ? (String(tx.accountId) === filterAccount || String(tx.destinationAccountId) === filterAccount)
        : true;
      return matchType && matchCategory && matchAccount;
    });
  }, [sortedTransactions, filterType, filterCategory, filterAccount]);

  const { register, handleSubmit, reset, control, setValue, formState: { errors, isSubmitting } } = useForm<TxFormValues>({
    resolver: zodResolver(transactionSchema),
    defaultValues: {
      type: 'expense',
      accountId: '',
      destinationAccountId: '',
      amount: '',
      destinationAmount: '',
      cryptoToken: 'USDC',
      destinationCryptoToken: 'USDC',
      category: 'Mercado',
      description: '',
      date: getLocalDateString()
    }
  });

  const selectedType = useWatch({ control, name: 'type' });
  const selectedAccountId = useWatch({ control, name: 'accountId' });
  const selectedDestId = useWatch({ control, name: 'destinationAccountId' });
  const enteredAmount = useWatch({ control, name: 'amount' });
  const selectedCryptoToken = useWatch({ control, name: 'cryptoToken' });
  const selectedDestCryptoToken = useWatch({ control, name: 'destinationCryptoToken' });

  const sourceAccount = accounts.find(a => a.id === selectedAccountId);
  const destAccount = accounts.find(a => a.id === selectedDestId);

  const needsConversion = selectedType === 'transfer' && sourceAccount && destAccount && sourceAccount.currency !== destAccount.currency;

  const categoryOptions = useMemo(() => {
    if (selectedType === 'transfer') {
      return [{ value: 'Transferência', label: 'Transferência' }];
    }
    const filtered = categories.filter((c: any) => c.type === selectedType || c.type === 'both');
    const opts = filtered.map((c: any) => ({ value: c.name, label: c.name }));
    if (selectedType === 'income') {
      opts.push({ value: 'Rendimentos', label: 'Rendimentos (Dividendos, Pools e Ganhos)' });
      opts.push({ value: 'Saque de Investimento', label: 'Saque de Investimento (Retorno de Principal)' });
    } else if (selectedType === 'expense') {
      opts.push({ value: 'Investimentos', label: 'Investimentos (Aporte)' });
    }
    const uniqueOpts = Array.from(new Map(opts.map(item => [item.value, item])).values());
    return uniqueOpts.length > 0 
      ? uniqueOpts
      : [{ value: 'Outros', label: 'Outros (Cadastre em Categorias)' }];
  }, [categories, selectedType]);

  const editCategoryOptions = useMemo(() => {
    if (!txToEdit) return [];
    if (txToEdit.type === 'transfer') {
      return [{ value: 'Transferência', label: 'Transferência' }];
    }
    const filtered = categories.filter((c: any) => c.type === txToEdit.type || c.type === 'both');
    const opts = filtered.map((c: any) => ({ value: c.name, label: c.name }));
    opts.push({ value: 'Rendimentos', label: 'Rendimentos (Dividendos, Pools e Ganhos)' });
    opts.push({ value: 'Investimentos', label: 'Investimentos (Aporte)' });
    opts.push({ value: 'Saque de Investimento', label: 'Saque de Investimento (Retorno de Principal)' });
    
    // Remover duplicatas
    const uniqueOpts = Array.from(new Map(opts.map(item => [item.value, item])).values());
    return uniqueOpts.length > 0 ? uniqueOpts : [{ value: 'Outros', label: 'Outros' }];
  }, [categories, txToEdit]);

  const onSubmit = async (data: TxFormValues) => {
    const accId = data.accountId;
    const amountNum = parseFloat(data.amount.replace(',', '.'));
    if (isNaN(amountNum) || !accId) return;

    const destAccId = data.destinationAccountId;
    const destAccountSubmit = destAccId ? accounts.find((a: any) => a.id === destAccId) : undefined;

    // Checagem prévia de impacto nas caixinhas (Goals)
    const orig = accounts.find((a: any) => a.id === accId);
    if (!orig) return;

    let shortfall = 0;
    const accountGoals = allGoals.filter((g: any) => 
      (g.allocations && g.allocations.some((a: any) => a.accountId === accId)) || 
      (!g.allocations && g.accountId === accId)
    );

    if (data.type === 'expense' || data.type === 'transfer') {
      const totalGoalsAmount = accountGoals.reduce((sum: number, g: any) => {
        if (g.allocations) {
           const alloc = g.allocations.find((a: any) => a.accountId === accId);
           return sum + (alloc ? alloc.amount : 0);
        }
        return sum + g.currentAmount;
      }, 0);

      // 2. Simulador de impacto no saldo origem (permitir saldo negativo)
      const newBalance = orig.initialBalance - amountNum;

      if (newBalance < totalGoalsAmount) {
        shortfall = totalGoalsAmount - newBalance;
        const msg = `ATENÇÃO: O saldo final da conta (${formatCurrency(newBalance, orig.currency, false)}) ficará menor que o total reservado em suas caixinhas vinculadas (${formatCurrency(totalGoalsAmount, orig.currency, false)}).\n\nIsso deduzirá automaticamente ${formatCurrency(shortfall, orig.currency, false)} das suas caixinhas para cobrir o déficit.\n\nDeseja continuar?`;
        if (!window.confirm(msg)) {
          return;
        }
      }
    }

      const destAmountParsed = data.destinationAmount ? parseFloat(data.destinationAmount.replace(',', '.')) : amountNum;
      
      await addData('transactions', {
        type: data.type as TransactionType,
        accountId: accId,
        destinationAccountId: destAccId || null,
        amount: amountNum,
        destinationAmount: destAccId ? destAmountParsed : null,
        cryptoToken: (orig.type === 'cripto' && data.cryptoToken) ? data.cryptoToken : null,
        destinationCryptoToken: (destAccId && destAccount?.type === 'cripto' && data.destinationCryptoToken) ? data.destinationCryptoToken : null,
        category: data.category,
        description: data.description,
        date: data.date
      });

      const applyBalanceChange = (acc: any, amt: number, token?: string) => {
        if (acc.type === 'cripto' && token && acc.cryptoBalances) {
          const newB = { ...acc.cryptoBalances };
          newB[token] = (newB[token] || 0) + amt;
          // recalculate total initialBalance in USDC just for safety
          const newUSDC = (newB.BTC * (quotes.BTC / quotes.USDC)) +
                          (newB.ETH * (quotes.ETH / quotes.USDC)) +
                          (newB.SOL * (quotes.SOL / quotes.USDC)) +
                          newB.USDC;
          return { cryptoBalances: newB, initialBalance: newUSDC };
        } else {
          return { initialBalance: acc.initialBalance + amt };
        }
      };

      if (data.type === 'income') {
        await updateData('accounts', accId, applyBalanceChange(orig, amountNum, data.cryptoToken));
      } else if (data.type === 'expense' || data.type === 'transfer') {
        await updateData('accounts', accId, applyBalanceChange(orig, -amountNum, data.cryptoToken));
        
        if (shortfall > 0) {
          let remainingShortfall = shortfall;
          for (const goal of accountGoals) {
            if (remainingShortfall <= 0) break;
            
            if (goal.allocations) {
              const allocIndex = goal.allocations.findIndex((a: any) => a.accountId === accId);
              if (allocIndex !== -1) {
                const alloc = goal.allocations[allocIndex];
                if (alloc.amount > 0) {
                  const deduction = Math.min(alloc.amount, remainingShortfall);
                  goal.allocations[allocIndex].amount -= deduction;
                  goal.currentAmount -= deduction;
                  await updateData('goals', goal.id, { 
                    allocations: goal.allocations, 
                    currentAmount: goal.currentAmount 
                  });
                  remainingShortfall -= deduction;
                }
              }
            } else if (goal.currentAmount > 0) {
              const deduction = Math.min(goal.currentAmount, remainingShortfall);
              await updateData('goals', goal.id, { currentAmount: goal.currentAmount - deduction });
              remainingShortfall -= deduction;
            }
          }
        }
      }

      if (data.type === 'transfer' && destAccId && destAccountSubmit) {
        const destAmountParsed = data.destinationAmount ? parseFloat(data.destinationAmount.replace(',', '.')) : amountNum;
        await updateData('accounts', destAccId, applyBalanceChange(destAccountSubmit, destAmountParsed, data.destinationCryptoToken));
      }

    reset();
    setIsModalOpen(false);
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (window.confirm('Tem certeza que deseja apagar esta transação do histórico na nuvem?')) {
      const tx = transactions.find((t: any) => t.id === id);
      if (tx) {
        try {
          await deleteData('transactions', id as string);
          
          const acc = accounts.find((a: any) => a.id === tx.accountId);
          const applyRevert = (acc: any, amt: number, token?: string) => {
            if (acc.type === 'cripto' && token && acc.cryptoBalances) {
              const newB = { ...acc.cryptoBalances };
              newB[token] = (newB[token] || 0) + amt;
              const newUSDC = (newB.BTC * (quotes.BTC / quotes.USDC)) +
                              (newB.ETH * (quotes.ETH / quotes.USDC)) +
                              (newB.SOL * (quotes.SOL / quotes.USDC)) +
                              newB.USDC;
              return { cryptoBalances: newB, initialBalance: newUSDC };
            } else {
              return { initialBalance: acc.initialBalance + amt };
            }
          };

          if (acc) {
            let revertAmount = tx.amount;
            if (tx.type === 'income') revertAmount = -tx.amount;
            else if (tx.type === 'expense' || tx.type === 'transfer') revertAmount = tx.amount;
            
            await updateData('accounts', tx.accountId, applyRevert(acc, revertAmount, tx.cryptoToken));
          }

          if (tx.type === 'transfer' && tx.destinationAccountId) {
            const destAcc = accounts.find((a: any) => a.id === tx.destinationAccountId);
            if (destAcc) {
              const amountToRevert = -(tx.destinationAmount || tx.amount);
              await updateData('accounts', tx.destinationAccountId, applyRevert(destAcc, amountToRevert, tx.destinationCryptoToken));
            }
          }
        } catch (err) {
          console.error("Erro ao deletar transação", err);
        }
      }
    }
  };

  const exportToCSV = () => {
    if (transactions.length === 0) {
      alert('Não há registros para exportar.');
      return;
    }
    
    const headers = ['Data', 'Tipo', 'Categoria', 'Conta_Origem', 'Conta_Destino', 'Descricao', 'Valor'];
    
    const rows = transactions.map(tx => {
      const acc = accounts.find(a => a.id === tx.accountId);
      const destAcc = tx.destinationAccountId ? accounts.find(a => a.id === tx.destinationAccountId) : null;
      
      const tipoStr = tx.type === 'income' ? 'Entrada' : tx.type === 'expense' ? 'Saida' : 'Transferencia';
      const valorStr = tx.amount.toFixed(2);
      
      return [
        tx.date,
        tipoStr,
        `"${tx.category}"`,
        `"${acc ? acc.name : ''}"`,
        `"${destAcc ? destAcc.name : ''}"`,
        `"${tx.description}"`,
        valorStr
      ].join(',');
    });
    
    const csvContent = [headers.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `midas_relatorio_transacoes_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const columns = useMemo<ColumnDef<Transaction, any>[]>(() => [
    {
      accessorKey: 'date',
      sortingFn: (rowA: any, rowB: any) => {
        const dateA = rowA.original.date || '';
        const dateB = rowB.original.date || '';
        const dateCmp = dateA.localeCompare(dateB);
        if (dateCmp !== 0) return dateCmp;
        const createdA = rowA.original.createdAt || '';
        const createdB = rowB.original.createdAt || '';
        return createdA.localeCompare(createdB);
      },
      header: ({ column }: any) => (
        <button
          className="flex items-center gap-1 font-semibold text-xs text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
          onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
        >
          Data <ArrowUpDown className="w-3 h-3" />
        </button>
      ),
      cell: ({ getValue }: any) => <span className="text-xs text-gray-400 font-medium">{formatDate(getValue() as string)}</span>,
    },
    {
      accessorKey: 'type',
      header: 'Tipo',
      cell: ({ row, getValue }: any) => {
        const t = getValue() as TransactionType;
        const tx = row.original;
        const isDeFiYield = isYieldTransaction(tx);
        const isInvestment = t === 'expense' && tx.category === 'Investimentos';
        const isPrincipalWithdrawal = tx.category === 'Saque de Investimento';
        if (isDeFiYield) {
          const isNegative = tx.amount < 0;
          return (
            <Badge variant={isNegative ? 'danger' : 'purple'} className="flex gap-1.5 items-center font-bold px-2.5 py-1 text-xs">
              <Sparkles className="w-3.5 h-3.5 text-purple-500 dark:text-purple-400 animate-pulse" /> {isNegative ? 'Rendimento Negativo' : 'Rendimento'}
            </Badge>
          );
        }
        if (isPrincipalWithdrawal) {
          return (
            <Badge variant="info" className="flex gap-1 items-center font-bold px-2.5 py-1 text-xs">
              <ArrowDownLeft className="w-3.5 h-3.5 text-blue-500" /> Resgate
            </Badge>
          );
        }
        if (t === 'income') return <Badge variant="success" className="flex gap-1 items-center"><ArrowUpRight className="w-3 h-3" /> Entrada</Badge>;
        if (t === 'transfer') return <Badge variant="info">Transferência</Badge>;
        if (isInvestment) return <Badge variant="warning" className="flex gap-1 items-center"><TrendingUp className="w-3 h-3" /> Investimento</Badge>;
        return <Badge variant="danger" className="flex gap-1 items-center"><ArrowDownRight className="w-3 h-3" /> Saída</Badge>;
      }
    },
    {
      accessorKey: 'description',
      header: 'Descrição & Conta',
      cell: ({ row }: any) => {
        const tx = row.original;
        const acc = accounts.find(a => String(a.id) === String(tx.accountId));
        const destAcc = tx.destinationAccountId ? accounts.find(a => String(a.id) === String(tx.destinationAccountId)) : undefined;
        return (
          <div>
            <p className="font-bold text-gray-900 dark:text-gray-100 text-sm">{tx.description}</p>
            <p className="text-xs text-gray-400">
              {acc ? acc.name : 'Conta excluída'}
              {destAcc && <span className="text-blue-500 font-semibold"> ➔ {destAcc.name}</span>}
            </p>
          </div>
        );
      }
    },
    {
      accessorKey: 'category',
      header: 'Categoria',
      cell: ({ row, getValue }: any) => {
        const cat = getValue() as string;
        const isDeFiYield = isYieldTransaction(row.original);
        const isPrincipalWithdrawal = row.original.category === 'Saque de Investimento';
        if (isDeFiYield) {
          return (
            <Badge variant="purple" className="font-semibold px-2.5 py-1">
              {cat}
            </Badge>
          );
        }
        if (isPrincipalWithdrawal) {
          return (
            <Badge variant="info" className="font-semibold px-2.5 py-1">
              {cat}
            </Badge>
          );
        }
        return <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border border-gray-200/60 dark:border-gray-700">{cat}</span>;
      }
    },
    {
      accessorKey: 'amount',
      header: ({ column }: any) => (
        <div className="text-right">
          <button
            className="inline-flex items-center gap-1 font-semibold text-xs text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors"
            onClick={() => column.toggleSorting(column.getIsSorted() === 'asc')}
          >
            Valor <ArrowUpDown className="w-3 h-3" />
          </button>
        </div>
      ),
      cell: ({ row }: any) => {
        const tx = row.original;
        const acc = accounts.find(a => String(a.id) === String(tx.accountId));
        const curr = (tx.cryptoToken as Currency) || (acc ? acc.currency : 'BRL');
        const isDeFiYield = isYieldTransaction(tx);
        const isPrincipalWithdrawal = tx.category === 'Saque de Investimento';
        const isInc = tx.type === 'income' || isDeFiYield;
        const isTrans = tx.type === 'transfer';
        const isInvestment = tx.type === 'expense' && tx.category === 'Investimentos';
        const isNegative = tx.amount < 0;
        const absAmount = Math.abs(tx.amount);

        return (
          <div className="text-right font-extrabold font-mono text-sm">
            <span className={
              isDeFiYield 
                ? (isNegative ? 'text-rose-500 font-extrabold' : 'text-purple-600 dark:text-purple-400 font-extrabold drop-shadow-sm') 
                : isPrincipalWithdrawal
                ? 'text-sky-600 dark:text-sky-400 font-extrabold'
                : isInc 
                ? (isNegative ? 'text-rose-500' : 'text-emerald-500') 
                : isTrans ? 'text-blue-500' 
                : isInvestment ? 'text-amber-500' 
                : 'text-gray-900 dark:text-gray-100'
            }>
              {isNegative ? '- ' : (isInc || isPrincipalWithdrawal) ? '+ ' : isTrans ? '≈ ' : '- '}{formatCurrency(absAmount, curr, privacyMode)}
            </span>
          </div>
        );
      }
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }: any) => (
        <div className="text-right flex justify-end">
          <button
            onClick={() => handleEditCategoryClick(row.original)}
            className="p-1 text-gray-400 hover:text-blue-500 rounded-lg hover:bg-blue-500/10 transition-colors mr-1"
            title="Alterar Categoria / Transformar em Investimento"
          >
            <Edit2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => handleDelete(row.original.id)}
            className="p-1 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
            title="Excluir Lançamento"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )
    }
  ], [accounts, privacyMode]);

  const table = useReactTable({
    data: filteredTransactions,
    columns,
    state: { sorting, globalFilter },
    onSortingChange: setSorting,
    onGlobalFilterChange: setGlobalFilter,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    autoResetPageIndex: false,
    initialState: {
      pagination: { pageIndex: 0, pageSize: 15 }
    }
  });

  const accountOptions = accounts.map(a => ({
    value: a.id ? a.id.toString() : '',
    label: `${a.name} (${a.currency})`
  }));

  return (
    <div className="space-y-6 pb-12 animate-in fade-in duration-300">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <ArrowLeftRight className="w-7 h-7 text-blue-500" />
            Registros, Entradas & Lançamentos
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Histórico completo de fluxo de caixa operado com paginação e filtros dinâmicos via TanStack Table.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button 
            onClick={exportToCSV} 
            variant="outline" 
            className="w-full sm:w-auto justify-center"
            leftIcon={<Download className="w-4 h-4" />}
          >
            Relatório CSV
          </Button>
          <Button 
            onClick={() => {
              if (accounts.length === 0) {
                alert('Cadastre pelo menos uma conta ou carteira para realizar transações!');
                return;
              }
              setIsModalOpen(true);
            }} 
            variant="primary" 
            className="w-full sm:w-auto justify-center"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Novo Lançamento
          </Button>
        </div>
      </div>

      {/* TanStack Table Container */}
      <Card className="p-3.5 sm:p-6">
        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="w-full sm:w-72">
              <Input
                placeholder="Buscar por descrição ou categoria..."
                value={globalFilter}
                onChange={(e) => setGlobalFilter(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
              />
            </div>
            <div className="text-xs text-gray-500 font-medium">
              Mostrando <strong>{table.getRowModel().rows.length}</strong> de <strong>{filteredTransactions.length}</strong> registros
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-4">
            <Select
              label=""
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              options={[
                { value: '', label: 'Todos os Tipos' },
                { value: 'yield', label: 'Rendimentos' },
                { value: 'withdrawal', label: 'Resgates (Investimento)' },
                { value: 'income', label: 'Entradas (Receitas Gerais)' },
                { value: 'expense', label: 'Saídas' },
                { value: 'transfer', label: 'Transferências' }
              ]}
            />
            <Select
              label=""
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              options={[
                { value: '', label: 'Todas as Categorias' },
                ...Array.from(new Set(transactions.map((t: any) => t.category))).filter(Boolean).map(c => ({ value: c as string, label: c as string }))
              ]}
            />
            <Select
              label=""
              value={filterAccount}
              onChange={(e) => setFilterAccount(e.target.value)}
              options={[
                { value: '', label: 'Todas as Contas' },
                ...accountOptions
              ]}
            />
          </div>
        </div>

        {/* Visualização Mobile em Cards Touch (sm:hidden) */}
        <div className="sm:hidden min-h-[300px]">
          {table.getRowModel().rows.length === 0 ? (
            <div className="py-12 text-center text-gray-500 text-sm">
              Nenhum registro encontrado correspondente ao filtro.
            </div>
          ) : (
            <div className="divide-y divide-gray-200/50 dark:divide-gray-800/60">
              {table.getRowModel().rows.map((row: any) => {
                const tx = row.original;
                const isDeFiYield = isYieldTransaction(tx);
                const isPrincipalWithdrawal = tx.category === 'Saque de Investimento';
                const isInc = tx.type === 'income' || isDeFiYield;
                const isTrans = tx.type === 'transfer';
                const isInvestment = tx.type === 'expense' && tx.category === 'Investimentos';
                const isNegative = tx.amount < 0;
                const absAmount = Math.abs(tx.amount);
                const acc = accounts.find((a: any) => String(a.id) === String(tx.accountId));
                const destAcc = tx.destinationAccountId ? accounts.find((a: any) => String(a.id) === String(tx.destinationAccountId)) : undefined;
                const curr = (tx.cryptoToken as Currency) || (acc ? acc.currency : 'BRL');

                return (
                  <div key={row.id} className="py-3.5 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {isDeFiYield ? (
                          <Badge variant={isNegative ? 'danger' : 'purple'} className="text-[10px] py-0.5 px-2">
                            <Sparkles className="w-3 h-3 mr-1" /> {isNegative ? 'Rendimento Negativo' : 'Rendimento'}
                          </Badge>
                        ) : isPrincipalWithdrawal ? (
                          <Badge variant="info" className="text-[10px] py-0.5 px-2">
                            <ArrowDownLeft className="w-3 h-3 mr-1" /> Resgate
                          </Badge>
                        ) : tx.type === 'income' ? (
                          <Badge variant="success" className="text-[10px] py-0.5 px-2">
                            <ArrowUpRight className="w-3 h-3 mr-1" /> Entrada
                          </Badge>
                        ) : tx.type === 'transfer' ? (
                          <Badge variant="info" className="text-[10px] py-0.5 px-2">
                            Transferência
                          </Badge>
                        ) : isInvestment ? (
                          <Badge variant="warning" className="text-[10px] py-0.5 px-2">
                            <TrendingUp className="w-3 h-3 mr-1" /> Investimento
                          </Badge>
                        ) : (
                          <Badge variant="danger" className="text-[10px] py-0.5 px-2">
                            <ArrowDownRight className="w-3 h-3 mr-1" /> Saída
                          </Badge>
                        )}
                        <span className="text-[11px] text-gray-400 font-medium">{formatDate(tx.date)}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => handleEditCategoryClick(tx)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-amber-500 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                          title="Alterar Categoria"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(tx.id)}
                          className="p-1.5 rounded-lg text-gray-400 hover:text-rose-500 hover:bg-rose-500/10 transition-colors"
                          title="Excluir Lançamento"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 dark:text-gray-100 text-sm truncate">
                          {tx.description}
                        </p>
                        <p className="text-xs text-gray-400 truncate">
                          {acc ? acc.name : 'Conta excluída'}
                          {destAcc && <span className="text-blue-500 font-semibold"> ➔ {destAcc.name}</span>}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-sm font-extrabold ${
                          isDeFiYield
                            ? (isNegative ? 'text-rose-500' : 'text-purple-400')
                            : isPrincipalWithdrawal
                            ? 'text-sky-500'
                            : isInc
                            ? 'text-emerald-500'
                            : isTrans
                            ? 'text-blue-500'
                            : isInvestment
                            ? 'text-amber-500'
                            : 'text-gray-800 dark:text-gray-200'
                        }`}>
                          {isDeFiYield
                            ? (isNegative ? '- ' : '+ ')
                            : (isInc || isPrincipalWithdrawal)
                            ? '+ '
                            : isTrans
                            ? ''
                            : '- '}
                          {formatCurrency(absAmount, curr, privacyMode)}
                        </p>
                        <span className="inline-block text-[10px] font-medium px-2 py-0.5 rounded bg-gray-100 dark:bg-gray-800 text-gray-400 border border-gray-200/50 dark:border-gray-700 mt-0.5">
                          {tx.category}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Visualização Desktop em Tabela Completa (hidden sm:block) */}
        <div className="hidden sm:block overflow-x-auto min-h-[360px]">
          <table className="w-full text-left border-collapse">
            <thead>
              {table.getHeaderGroups().map((headerGroup: any) => (
                <tr key={headerGroup.id} className="border-b border-gray-200/80 dark:border-gray-800 text-gray-500 text-xs">
                  {headerGroup.headers.map((header: any) => (
                    <th key={header.id} className="pb-3 pr-4 font-semibold uppercase tracking-wider">
                      {flexRender(header.column.columnDef.header, header.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody className="divide-y divide-gray-200/40 dark:divide-gray-800/50">
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="py-12 text-center text-gray-500">
                    Nenhum registro encontrado correspondente ao filtro.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row: any) => (
                  <tr key={row.id} className="hover:bg-gray-50/60 dark:hover:bg-gray-800/30 transition-colors">
                    {row.getVisibleCells().map((cell: any) => (
                      <td key={cell.id} className="py-3.5 pr-4">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Controles de Paginação TanStack Table */}
        <div className="flex items-center justify-between pt-6 mt-6 border-t border-gray-200/60 dark:border-gray-800 text-xs">
          <div className="text-gray-500">
            Página <span className="font-bold text-gray-900 dark:text-white">{table.getState().pagination.pageIndex + 1}</span> de{' '}
            <span className="font-bold text-gray-900 dark:text-white">{table.getPageCount() || 1}</span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
              leftIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Anterior
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
              rightIcon={<ChevronRight className="w-4 h-4" />}
            >
              Próxima
            </Button>
          </div>
        </div>
      </Card>

      {/* Modal de Cadastro de Lançamento */}
      <Modal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        title="Registrar Novo Lançamento Contábil"
      >
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Tipo de Lançamento"
              {...register('type')}
              error={errors.type?.message}
              options={[
                { value: 'expense', label: '🔴 Saída (Despesa)' },
                { value: 'income', label: '🟢 Entrada (Receita)' },
                { value: 'transfer', label: '🔵 Transferência Entre Contas' },
              ]}
            />
            <Select
              label="Conta de Origem"
              {...register('accountId')}
              error={errors.accountId?.message}
              options={[
                { value: '', label: '-- Selecione a conta --' },
                ...accountOptions
              ]}
            />
          </div>

          {sourceAccount?.type === 'cripto' && (
            <Select
              label="Moeda de Origem (Token Cripto)"
              {...register('cryptoToken')}
              error={errors.cryptoToken?.message}
              options={[
                { value: 'USDC', label: 'USDC' },
                { value: 'BTC', label: 'BTC' },
                { value: 'ETH', label: 'ETH' },
                { value: 'SOL', label: 'SOL' },
              ]}
            />
          )}

          {selectedType === 'transfer' && (
            <Select
              label="Conta de Destino (Transferência)"
              {...register('destinationAccountId')}
              error={errors.destinationAccountId?.message}
              options={[
                { value: '', label: '-- Selecione a conta de destino --' },
                ...accountOptions
              ]}
            />
          )}

          {selectedType === 'transfer' && destAccount?.type === 'cripto' && (
            <Select
              label="Moeda de Destino (Token Cripto)"
              {...register('destinationCryptoToken')}
              error={errors.destinationCryptoToken?.message}
              options={[
                { value: 'USDC', label: 'USDC' },
                { value: 'BTC', label: 'BTC' },
                { value: 'ETH', label: 'ETH' },
                { value: 'SOL', label: 'SOL' },
              ]}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label={needsConversion ? `Valor (em ${sourceAccount?.currency})` : "Valor"}
              placeholder="Ex: 150.00"
              type="number"
              step="any"
              {...register('amount')}
              error={errors.amount?.message}
            />
            {needsConversion ? (
              <Input
                label={`Valor Recebido (em ${destAccount?.currency})`}
                placeholder="Valor após conversão/taxas"
                type="number"
                step="any"
                {...register('destinationAmount')}
                error={errors.destinationAmount?.message}
                rightIcon={
                  <button 
                    type="button"
                    title="Calcular cotação atual"
                    className="p-1 hover:bg-gray-100 rounded text-brand-primary"
                    onClick={() => {
                      if (!enteredAmount || isNaN(Number(enteredAmount))) return;
                      const converted = convertCurrency(Number(enteredAmount), sourceAccount.currency, destAccount.currency, quotes);
                      setValue('destinationAmount', converted.toFixed(6).replace(/\.?0+$/, ''));
                    }}
                  >
                    <ArrowLeftRight className="w-4 h-4" />
                  </button>
                }
              />
            ) : (
              <Input
                label="Data"
                type="date"
                {...register('date')}
                error={errors.date?.message}
              />
            )}
          </div>
          
          {needsConversion && (
            <div className="grid grid-cols-1">
              <Input
                label="Data"
                type="date"
                {...register('date')}
                error={errors.date?.message}
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Descrição do Lançamento"
              placeholder="Ex: Pagamento de Energia ou Depósito Cripto"
              {...register('description')}
              error={errors.description?.message}
            />
            <Select
              label="Categoria"
              {...register('category')}
              error={errors.category?.message}
              options={categoryOptions}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>
              Registrar no IndexedDB
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Edição de Categoria */}
      <Modal isOpen={isEditCategoryModalOpen} onClose={() => setIsEditCategoryModalOpen(false)} title="Alterar Categoria">
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Selecione a nova categoria para este lançamento. Para transformá-lo em rendimento (pool, dividendo ou ganho), escolha <strong>Rendimentos</strong>. Para transformá-lo em aporte, escolha <strong>Investimentos</strong>.
          </p>
          <Select 
            label="Categoria"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value)}
            options={editCategoryOptions}
          />
          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsEditCategoryModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary">Salvar Categoria</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
