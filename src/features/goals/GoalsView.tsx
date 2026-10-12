import React, { useState, useMemo } from 'react';
import { addData, updateData, deleteData } from '@/services/db';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { useAppStore } from '@/store/useAppStore';
import type { Currency, Goal } from '@/types';
import { convertCurrency } from '@/services/api';
import { formatCurrency, formatDate, formatPercentage, getLocalDateString } from '@/utils/formatters';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Vault, Plus, Trophy, Trash2, Calendar, Target, ArrowUpRight, ShieldCheck, Plane, Coins, Pencil, Lightbulb, CheckCircle2, ArrowDownLeft, AlertCircle, Sparkles } from 'lucide-react';

const goalSchema = z.object({
  title: z.string().min(3, 'O título deve ter pelo menos 3 caracteres'),
  targetAmount: z.string().min(1, 'Informe a meta financeira do objetivo'),
  currentAmount: z.string().min(1, 'Informe quanto já existe reservado na caixinha'),
  currency: z.enum(['BRL', 'USD', 'USDC', 'EUR', 'BTC', 'ETH', 'SOL']),
  accountId: z.string().optional(),
  deadline: z.string().min(1, 'Informe a data limite estimada'),
  color: z.string(),
  category: z.string().min(2, 'Informe a categoria da caixinha')
});

type GoalFormValues = z.infer<typeof goalSchema>;

const goalIdeaSchema = z.object({
  title: z.string().min(3, 'O título deve ter pelo menos 3 caracteres'),
  description: z.string().max(100, 'A descrição deve ter no máximo 100 caracteres').optional(),
  category: z.string().min(2, 'Informe a categoria da ideia'),
  color: z.string(),
});

type GoalIdeaFormValues = z.infer<typeof goalIdeaSchema>;

export const GoalsView: React.FC = () => {
  const { baseCurrency, quotes, privacyMode } = useAppStore();
  const { data: goalsData } = useFirestoreCollection<any>('goals');
  const { data: accountsData } = useFirestoreCollection<any>('accounts');
  const { data: categoriesData } = useFirestoreCollection<any>('categories');
  const goals = goalsData || [];
  const accounts = accountsData || [];
  const categories = categoriesData || [];

  const [isNewModalOpen, setIsNewModalOpen] = useState(false);
  const [selectedGoalForAction, setSelectedGoalForAction] = useState<Goal | null>(null);
  const [actionType, setActionType] = useState<'aporte' | 'resgate' | null>(null);
  const [actionAccountId, setActionAccountId] = useState<string>('');
  const [actionAmount, setActionAmount] = useState('');
  
  const categoryOptions = categories.map((c: any) => ({ value: c.name, label: c.name }));
  if (categoryOptions.length === 0) {
    categoryOptions.push({ value: 'Geral', label: 'Geral (Nenhuma cadastrada)' });
  }

  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);
  const [newDeadline, setNewDeadline] = useState<string>('');
  const [newTargetAmount, setNewTargetAmount] = useState<string>('');

  const [isIdeaModalOpen, setIsIdeaModalOpen] = useState(false);
  const [transformingIdeaId, setTransformingIdeaId] = useState<string | null>(null);

  const traditionalGoals = goals.filter((g: Goal) => !g.isIdea);
  const completedGoals = traditionalGoals.filter((g: Goal) => g.targetAmount > 0 && g.currentAmount >= g.targetAmount);
  const openGoals = traditionalGoals.filter((g: Goal) => g.targetAmount === 0 || g.currentAmount < g.targetAmount);
  const ideaGoals = goals.filter((g: Goal) => g.isIdea);

  const [finalizingGoal, setFinalizingGoal] = useState<Goal | null>(null);
  const [finalizeSpentAmount, setFinalizeSpentAmount] = useState<string>('');
  const [finalizeCategory, setFinalizeCategory] = useState<string>('');
  const [finalizeDescription, setFinalizeDescription] = useState<string>('');
  const [finalizeDate, setFinalizeDate] = useState<string>(getLocalDateString());
  const [finalizeOriginAccountId, setFinalizeOriginAccountId] = useState<string>('');
  const [finalizeLeftoverAccountId, setFinalizeLeftoverAccountId] = useState<string>('');
  const [isFinalizingLoading, setIsFinalizingLoading] = useState<boolean>(false);

  const expenseCategories = useMemo(() => {
    const list = categories.filter((c: any) => c.type === 'expense' || c.type === 'both');
    const opts = list.map((c: any) => ({ value: c.name, label: c.name }));
    if (opts.length === 0) {
      opts.push({ value: 'Outros', label: 'Outros' });
    }
    return opts;
  }, [categories]);

  const handleOpenFinalizeModal = (goal: Goal) => {
    setFinalizingGoal(goal);
    setFinalizeSpentAmount(goal.currentAmount.toString());
    setFinalizeCategory(goal.category || (expenseCategories[0]?.value ?? 'Outros'));
    setFinalizeDescription(`Finalização da Caixinha: ${goal.title}`);
    setFinalizeDate(getLocalDateString());

    let defaultAcc = goal.accountId || '';
    if (!defaultAcc && goal.allocations && goal.allocations.length > 0) {
      const positive = goal.allocations.find((a: any) => a.amount > 0 && a.accountId);
      if (positive) defaultAcc = positive.accountId;
    }
    if (!defaultAcc && accounts.length > 0) {
      defaultAcc = accounts[0].id ? accounts[0].id.toString() : '';
    }
    setFinalizeOriginAccountId(defaultAcc);
    setFinalizeLeftoverAccountId(defaultAcc);
  };

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<GoalFormValues>({
    resolver: zodResolver(goalSchema),
    defaultValues: {
      title: '',
      targetAmount: '',
      currentAmount: '0',
      currency: 'BRL',
      accountId: '',
      deadline: '2027-12-31',
      color: '#10B981',
      category: 'Segurança Financeira'
    }
  });

  const { register: registerIdea, handleSubmit: handleSubmitIdea, reset: resetIdea, formState: { errors: errorsIdea, isSubmitting: isSubmittingIdea } } = useForm<GoalIdeaFormValues>({
    resolver: zodResolver(goalIdeaSchema),
    defaultValues: {
      title: '',
      description: '',
      category: 'Segurança Financeira',
      color: '#10B981'
    }
  });

  const onSubmitNew = async (data: GoalFormValues) => {
    const target = parseFloat(data.targetAmount.replace(',', '.'));
    const current = parseFloat(data.currentAmount.replace(',', '.'));
    const accId = data.accountId;
    const allocations = (accId && !isNaN(current) && current > 0)
      ? [{ accountId: accId, amount: current }]
      : [];

    const goalData = {
      title: data.title,
      targetAmount: isNaN(target) ? 1000 : target,
      currentAmount: isNaN(current) ? 0 : current,
      currency: data.currency as Currency,
      accountId: accId || null,
      allocations,
      deadline: data.deadline,
      color: data.color,
      icon: data.category.includes('Lazer') ? 'plane' : data.currency === 'BTC' ? 'coins' : 'shield',
      category: data.category,
      isIdea: false,
      description: ''
    };

    if (transformingIdeaId) {
      await updateData('goals', transformingIdeaId, goalData);
      setTransformingIdeaId(null);
    } else {
      await addData('goals', goalData);
    }
    
    reset();
    setIsNewModalOpen(false);
  };

  const onSubmitIdea = async (data: GoalIdeaFormValues) => {
    await addData('goals', {
      title: data.title,
      targetAmount: 0,
      currentAmount: 0,
      currency: 'BRL',
      deadline: new Date().toISOString().split('T')[0],
      color: data.color,
      icon: 'lightbulb',
      category: data.category,
      isIdea: true,
      description: data.description
    });
    resetIdea();
    setIsIdeaModalOpen(false);
  };

  const handleOpenActionModal = (goal: Goal, type: 'aporte' | 'resgate') => {
    setSelectedGoalForAction(goal);
    setActionType(type);
    setActionAmount('');

    let defaultAcc = '';
    if (type === 'resgate') {
      // Procura alocações com saldo positivo nesta caixinha
      const positiveAllocs = (goal.allocations || []).filter((a: any) => (a.amount || 0) > 0 && a.accountId);
      if (positiveAllocs.length > 0) {
        // Seleciona a conta com maior saldo guardado
        const sorted = [...positiveAllocs].sort((a: any, b: any) => (b.amount || 0) - (a.amount || 0));
        defaultAcc = String(sorted[0].accountId);
      } else if (goal.accountId) {
        defaultAcc = String(goal.accountId);
      } else if (accounts.length > 0) {
        defaultAcc = accounts[0].id ? String(accounts[0].id) : '';
      }
    } else {
      // Aporte
      if (goal.accountId) {
        defaultAcc = String(goal.accountId);
      } else if (goal.allocations && goal.allocations.length > 0) {
        defaultAcc = String(goal.allocations[0].accountId);
      } else if (accounts.length > 0) {
        defaultAcc = accounts[0].id ? String(accounts[0].id) : '';
      }
    }
    setActionAccountId(defaultAcc);
  };

  const handleGoalAction = async () => {
    if (!selectedGoalForAction || !selectedGoalForAction.id) return;
    if (!actionAccountId) {
      alert(actionType === 'resgate'
        ? 'Por favor, selecione para qual conta você deseja devolver o saldo do saque.'
        : 'Por favor, selecione a conta de onde sairá o aporte.');
      return;
    }

    const val = parseFloat(actionAmount.replace(',', '.'));
    if (isNaN(val) || val <= 0) {
      alert('Digite um valor numérico válido maior que zero!');
      return;
    }
    const accId = String(actionAccountId);
    const account = accounts.find(a => String(a.id) === accId);
    if (!account) {
      alert('Conta selecionada não encontrada.');
      return;
    }

    let updatedAllocations = selectedGoalForAction.allocations 
      ? selectedGoalForAction.allocations.map((a: any) => ({ accountId: String(a.accountId), amount: Number(a.amount || 0) }))
      : [];

    if (actionType === 'resgate') {
      if (val > selectedGoalForAction.currentAmount + 0.001) {
        alert(`O valor do saque não pode ser maior que o saldo total da caixinha (${formatCurrency(selectedGoalForAction.currentAmount, selectedGoalForAction.currency, false)}).`);
        return;
      }

      // Se a caixinha tem saldo mas não possui allocations salvas, inicializa com a conta de origem
      if (updatedAllocations.length === 0 && selectedGoalForAction.currentAmount > 0) {
        const originId = selectedGoalForAction.accountId ? String(selectedGoalForAction.accountId) : accId;
        updatedAllocations = [{ accountId: originId, amount: selectedGoalForAction.currentAmount }];
      }

      // 1. Deduzir primeiro da conta selecionada
      let allocIndex = updatedAllocations.findIndex((a: any) => String(a.accountId) === accId);
      let toDeduct = val;

      if (allocIndex !== -1 && updatedAllocations[allocIndex].amount > 0) {
        const deductFromSelected = Math.min(toDeduct, updatedAllocations[allocIndex].amount);
        updatedAllocations[allocIndex].amount = Number((updatedAllocations[allocIndex].amount - deductFromSelected).toFixed(2));
        toDeduct = Number((toDeduct - deductFromSelected).toFixed(2));
      }

      // 2. Se o valor sacado for maior que o saldo individual da conta selecionada,
      // deduz o restante proporcionalmente/em sequência das outras contas que guardam saldo nesta caixinha
      if (toDeduct > 0.0001) {
        for (let i = 0; i < updatedAllocations.length; i++) {
          if (i === allocIndex) continue;
          if (updatedAllocations[i].amount > 0) {
            const deductThis = Math.min(toDeduct, updatedAllocations[i].amount);
            updatedAllocations[i].amount = Number((updatedAllocations[i].amount - deductThis).toFixed(2));
            toDeduct = Number((toDeduct - deductThis).toFixed(2));
            if (toDeduct <= 0.0001) break;
          }
        }
      }

      const newTotal = Math.max(0, Number((selectedGoalForAction.currentAmount - val).toFixed(2)));

      await updateData('goals', selectedGoalForAction.id, {
        allocations: updatedAllocations,
        currentAmount: newTotal
      });
    } else {
      // Aporte
      const totalDelegated = goals.reduce((sum, g) => {
        if (g.allocations) {
          const alloc = g.allocations.find((a: any) => String(a.accountId) === accId);
          if (alloc) {
            return sum + convertCurrency(alloc.amount, g.currency, account.currency, quotes);
          }
        } else if (String(g.accountId) === accId) {
          return sum + convertCurrency(g.currentAmount, g.currency, account.currency, quotes);
        }
        return sum;
      }, 0);
      
      const availableBalance = account.initialBalance - totalDelegated;
      if (val > availableBalance) {
        alert(`A conta selecionada não possui saldo livre suficiente.\nSaldo livre: ${formatCurrency(availableBalance, account.currency, false)}`);
        return;
      }

      let allocIndex = updatedAllocations.findIndex((a: any) => String(a.accountId) === accId);
      if (allocIndex !== -1) {
        updatedAllocations[allocIndex].amount = Number((updatedAllocations[allocIndex].amount + val).toFixed(2));
      } else {
        updatedAllocations.push({ accountId: accId, amount: Number(val.toFixed(2)) });
      }
      await updateData('goals', selectedGoalForAction.id, {
        allocations: updatedAllocations,
        currentAmount: Number((selectedGoalForAction.currentAmount + val).toFixed(2))
      });
    }

    setSelectedGoalForAction(null);
    setActionType(null);
    setActionAmount('');
    setActionAccountId('');
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    if (window.confirm('Tem certeza que deseja apagar este objetivo (caixinha) do seu planejamento na nuvem?')) {
      await deleteData('goals', id);
    }
  };

  const handleUpdateGoal = async () => {
    if (!editingGoal || !editingGoal.id) return;
    const updates: any = {};
    if (newDeadline) updates.deadline = newDeadline;
    
    const target = parseFloat(newTargetAmount.replace(',', '.'));
    if (!isNaN(target) && target > 0) {
      updates.targetAmount = target;
    }

    if (Object.keys(updates).length > 0) {
      await updateData('goals', editingGoal.id, updates);
    }
    
    setEditingGoal(null);
    setNewDeadline('');
    setNewTargetAmount('');
  };

  const handleConfirmFinalize = async () => {
    if (!finalizingGoal || !finalizingGoal.id) return;
    const spent = parseFloat(finalizeSpentAmount.replace(',', '.'));
    if (isNaN(spent) || spent <= 0) {
      alert('Por favor, informe um valor de gasto válido maior que zero.');
      return;
    }
    if (spent > finalizingGoal.currentAmount + 0.001) {
      alert(`O valor gasto não pode exceder o saldo acumulado na caixinha (${formatCurrency(finalizingGoal.currentAmount, finalizingGoal.currency, false)}).`);
      return;
    }

    const totalVal = finalizingGoal.currentAmount;
    const sobra = Math.max(0, totalVal - spent);
    if (sobra > 0.0001 && !finalizeLeftoverAccountId) {
      alert('Por favor, selecione qual conta receberá a sobra do saldo não utilizado.');
      return;
    }

    setIsFinalizingLoading(true);

    try {
      // 1. Obter alocações de onde vieram os fundos da caixinha
      let positiveAllocs: { accountId: string; amount: number }[] = [];
      if (finalizingGoal.allocations && finalizingGoal.allocations.length > 0) {
        positiveAllocs = finalizingGoal.allocations
          .filter((a: any) => a.amount > 0 && a.accountId)
          .map((a: any) => ({ accountId: String(a.accountId), amount: Number(a.amount) }));
      }

      // Se a caixinha não tiver allocations válidas salvas, usa a conta de origem selecionada
      if (positiveAllocs.length === 0) {
        const chosenId = finalizeOriginAccountId || finalizingGoal.accountId || finalizeLeftoverAccountId || accounts[0]?.id;
        if (!chosenId) {
          throw new Error('Nenhuma conta foi identificada para debitar o gasto da caixinha.');
        }
        positiveAllocs = [{ accountId: String(chosenId), amount: totalVal }];
      } else if (positiveAllocs.length === 1 && finalizeOriginAccountId && String(positiveAllocs[0].accountId) !== String(finalizeOriginAccountId)) {
        // Se tinha 1 conta e o usuário trocou manualmente a conta de débito no modal
        positiveAllocs = [{ accountId: String(finalizeOriginAccountId), amount: totalVal }];
      }

      const spentRatio = totalVal > 0 ? spent / totalVal : 1;

      for (const alloc of positiveAllocs) {
        let acc = accounts.find((a: any) => String(a.id) === String(alloc.accountId));
        if (!acc && finalizeOriginAccountId) {
          acc = accounts.find((a: any) => String(a.id) === String(finalizeOriginAccountId));
        }
        if (!acc && accounts.length > 0) {
          acc = accounts[0];
        }
        if (!acc) {
          throw new Error(`Não foi possível localizar a conta identificada como ${alloc.accountId}`);
        }

        const allocSpent = alloc.amount * spentRatio;
        const allocLeftover = alloc.amount - allocSpent;

        // Converter valor gasto para a moeda da conta debitada
        const spentInAccCurrency = convertCurrency(allocSpent, finalizingGoal.currency, acc.currency, quotes);
        const safeSpent = isNaN(spentInAccCurrency) ? 0 : spentInAccCurrency;

        // 1. Débito do valor gasto da conta de origem (Saldo Real / initialBalance)
        if (acc.type === 'cripto' && acc.cryptoBalances) {
          const token = (finalizingGoal.currency in acc.cryptoBalances) ? finalizingGoal.currency : 'USDC';
          const newB = { ...acc.cryptoBalances };
          newB[token] = Math.max(0, (Number(newB[token]) || 0) - safeSpent);

          const btcRate = quotes?.BTC || 1;
          const ethRate = quotes?.ETH || 1;
          const solRate = quotes?.SOL || 1;
          const usdcRate = quotes?.USDC || 1;

          const newUSDC = ((Number(newB.BTC) || 0) * (btcRate / usdcRate)) +
                          ((Number(newB.ETH) || 0) * (ethRate / usdcRate)) +
                          ((Number(newB.SOL) || 0) * (solRate / usdcRate)) +
                          (Number(newB.USDC) || 0);

          await updateData('accounts', String(acc.id), { 
            cryptoBalances: newB, 
            initialBalance: Number(newUSDC.toFixed(2)) 
          });
        } else {
          const currentBal = Number(acc.initialBalance || 0);
          const newBal = Number((currentBal - safeSpent).toFixed(2));
          await updateData('accounts', String(acc.id), {
            initialBalance: newBal
          });
        }

        // 2. Registrar Transação de Despesa para esta conta específica nos Lançamentos
        const txPayload: any = {
          type: 'expense',
          accountId: String(acc.id),
          amount: Number(safeSpent.toFixed(2)),
          category: finalizeCategory || finalizingGoal.category || 'Geral',
          description: finalizeDescription 
            ? `${finalizeDescription} (Caixinha: ${finalizingGoal.title})`
            : `Gasto Caixinha: ${finalizingGoal.title}`,
          date: finalizeDate || getLocalDateString()
        };
        if (acc.type === 'cripto') {
          txPayload.cryptoToken = (finalizingGoal.currency in (acc.cryptoBalances || {})) ? finalizingGoal.currency : 'USDC';
        }
        await addData('transactions', txPayload);

        // 3. Se houver sobra desta conta e ela deve ir para outra conta de destino
        if (allocLeftover > 0.0001 && finalizeLeftoverAccountId && String(finalizeLeftoverAccountId) !== String(acc.id)) {
          const destAcc = accounts.find((a: any) => String(a.id) === String(finalizeLeftoverAccountId));
          if (destAcc) {
            const leftoverInOrigCurrency = convertCurrency(allocLeftover, finalizingGoal.currency, acc.currency, quotes);
            const leftoverInDestCurrency = convertCurrency(allocLeftover, finalizingGoal.currency, destAcc.currency, quotes);
            const safeLeftoverOrig = isNaN(leftoverInOrigCurrency) ? 0 : leftoverInOrigCurrency;
            const safeLeftoverDest = isNaN(leftoverInDestCurrency) ? 0 : leftoverInDestCurrency;

            // Debitar sobra da conta de origem
            if (acc.type === 'cripto' && acc.cryptoBalances) {
              const token = (finalizingGoal.currency in acc.cryptoBalances) ? finalizingGoal.currency : 'USDC';
              const newB = { ...acc.cryptoBalances };
              newB[token] = Math.max(0, (Number(newB[token]) || 0) - safeLeftoverOrig);

              const btcRate = quotes?.BTC || 1;
              const ethRate = quotes?.ETH || 1;
              const solRate = quotes?.SOL || 1;
              const usdcRate = quotes?.USDC || 1;

              const newUSDC = ((Number(newB.BTC) || 0) * (btcRate / usdcRate)) +
                              ((Number(newB.ETH) || 0) * (ethRate / usdcRate)) +
                              ((Number(newB.SOL) || 0) * (solRate / usdcRate)) +
                              (Number(newB.USDC) || 0);

              await updateData('accounts', String(acc.id), { cryptoBalances: newB, initialBalance: Number(newUSDC.toFixed(2)) });
            } else {
              const currentBal = Number(acc.initialBalance || 0);
              await updateData('accounts', String(acc.id), {
                initialBalance: Number((currentBal - safeLeftoverOrig).toFixed(2))
              });
            }

            // Creditar sobra na conta de destino
            if (destAcc.type === 'cripto' && destAcc.cryptoBalances) {
              const token = (destAcc.currency in destAcc.cryptoBalances) ? destAcc.currency : 'USDC';
              const newB = { ...destAcc.cryptoBalances };
              newB[token] = (Number(newB[token]) || 0) + safeLeftoverDest;

              const btcRate = quotes?.BTC || 1;
              const ethRate = quotes?.ETH || 1;
              const solRate = quotes?.SOL || 1;
              const usdcRate = quotes?.USDC || 1;

              const newUSDC = ((Number(newB.BTC) || 0) * (btcRate / usdcRate)) +
                              ((Number(newB.ETH) || 0) * (ethRate / usdcRate)) +
                              ((Number(newB.SOL) || 0) * (solRate / usdcRate)) +
                              (Number(newB.USDC) || 0);

              await updateData('accounts', String(destAcc.id), { cryptoBalances: newB, initialBalance: Number(newUSDC.toFixed(2)) });
            } else {
              const currentBalDest = Number(destAcc.initialBalance || 0);
              await updateData('accounts', String(destAcc.id), {
                initialBalance: Number((currentBalDest + safeLeftoverDest).toFixed(2))
              });
            }

            // Registrar transferência da sobra
            await addData('transactions', {
              type: 'transfer',
              accountId: String(acc.id),
              destinationAccountId: String(destAcc.id),
              amount: Number(safeLeftoverOrig.toFixed(2)),
              destinationAmount: Number(safeLeftoverDest.toFixed(2)),
              category: 'Transferência',
              description: `Sobra Não Utilizada (Caixinha: ${finalizingGoal.title})`,
              date: finalizeDate || getLocalDateString()
            });
          }
        }
      }

      // 4. Remover caixinha finalizada do Firestore
      await deleteData('goals', finalizingGoal.id);
      setFinalizingGoal(null);
    } catch (err: any) {
      console.error('Erro ao finalizar caixinha:', err);
      alert('Erro ao finalizar caixinha: ' + (err?.message || 'Falha na comunicação com o banco de dados.'));
    } finally {
      setIsFinalizingLoading(false);
    }
  };

  // Cálculo Geral Consolidado de Caixinhas
  let totalReservedBase = 0;
  let totalTargetBase = 0;
  traditionalGoals.forEach((g: Goal) => {
    totalReservedBase += convertCurrency(g.currentAmount, g.currency, baseCurrency, quotes);
    totalTargetBase += convertCurrency(g.targetAmount, g.currency, baseCurrency, quotes);
  });
  const overallPct = totalTargetBase > 0 ? (totalReservedBase / totalTargetBase) * 100 : 0;

  const getIcon = (icon?: string) => {
    if (icon === 'plane') return <Plane className="w-5 h-5 text-rose-500" />;
    if (icon === 'coins') return <Coins className="w-5 h-5 text-amber-500" />;
    if (icon === 'lightbulb') return <Lightbulb className="w-5 h-5 text-yellow-500" />;
    return <ShieldCheck className="w-5 h-5 text-emerald-500" />;
  };

  const accountOptions = accounts.map(a => ({
    value: a.id ? a.id.toString() : '',
    label: `${a.name} (${a.currency})`
  }));

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Vault className="w-7 h-7 text-amber-500" />
            Caixinhas & Objetivos Patrimoniais
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Alocação virtual de saldos reservados dentro de contas bancárias ou carteiras de cripto sem bloquear liquidez.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
          <Button 
            onClick={() => setIsIdeaModalOpen(true)}
            variant="outline" 
            className="w-full sm:w-auto justify-center"
            leftIcon={<Lightbulb className="w-4 h-4" />}
          >
            Nova Ideia
          </Button>
          <Button 
            onClick={() => {
              setTransformingIdeaId(null);
              reset();
              setIsNewModalOpen(true);
            }}
            variant="gold" 
            className="w-full sm:w-auto justify-center"
            leftIcon={<Plus className="w-4 h-4" />}
          >
            Nova Caixinha
          </Button>
        </div>
      </div>

      {/* Barra de Resumo das Caixinhas */}
      <Card glow className="bg-gradient-to-r from-gray-900/50 via-amber-950/15 to-transparent border-amber-500/30">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-6">
          <div className="space-y-1">
            <span className="text-xs font-bold text-amber-500 uppercase tracking-wider">
              Total Reservado Nas Caixinhas ({baseCurrency})
            </span>
            <p className="text-3xl font-extrabold text-gray-900 dark:text-white font-mono">
              {formatCurrency(totalReservedBase, baseCurrency, privacyMode)}
            </p>
            <p className="text-xs text-gray-400">
              Meta somada do portfólio de objetivos: <strong>{formatCurrency(totalTargetBase, baseCurrency, privacyMode)}</strong>
            </p>
          </div>
          <div className="w-full md:w-64 space-y-2">
            <div className="flex justify-between text-xs font-semibold">
              <span className="text-gray-400">Progresso Geral do Planejamento</span>
              <span className="text-amber-400 font-bold">{formatPercentage(overallPct)}</span>
            </div>
            <div className="w-full h-3 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden p-0.5">
              <div 
                className="h-full bg-gradient-to-r from-amber-500 to-yellow-400 rounded-full transition-all duration-500 shadow-sm"
                style={{ width: `${Math.min(100, overallPct)}%` }}
              ></div>
            </div>
          </div>
        </div>
      </Card>

      {/* 1. SEÇÃO DE CAIXINHAS CONCLUÍDAS (CARDS VERDES COMPACTOS) */}
      {completedGoals.length > 0 && (
        <div className="space-y-4 animate-in fade-in duration-300">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-emerald-500" />
              Caixinhas Concluídas (Metas Atingidas)
              <Badge variant="success" className="font-bold text-xs">{completedGoals.length}</Badge>
            </h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {completedGoals.map((goal: Goal) => {
              return (
                <div 
                  key={goal.id} 
                  className="p-4 rounded-2xl bg-gradient-to-br from-emerald-400 via-emerald-400 to-green-500 border-2 border-emerald-600/30 shadow-lg shadow-emerald-500/10 flex flex-col justify-between gap-3.5 transition-all duration-300 hover:scale-[1.01]"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="p-2 rounded-xl bg-black/10 text-gray-950 shrink-0">
                        <Trophy className="w-5 h-5 text-gray-950 fill-gray-950/20" />
                      </div>
                      <div className="min-w-0">
                        <h4 className="font-black text-gray-950 text-sm leading-tight truncate" title={goal.title}>
                          {goal.title}
                        </h4>
                        <span className="text-[11px] text-gray-900 font-bold flex items-center gap-1 mt-0.5 opacity-80">
                          {goal.category || 'Objetivo Concluído'}
                        </span>
                      </div>
                    </div>
                    <span className="shrink-0 text-[10px] font-black uppercase tracking-wider bg-black/15 text-gray-950 px-2 py-0.5 rounded-full border border-black/10 flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3 text-gray-950" /> 100%
                    </span>
                  </div>

                  <div className="py-2 border-t border-b border-black/10 flex items-baseline justify-between">
                    <div>
                      <span className="text-[10px] font-black uppercase text-gray-900/70 tracking-wider">Saldo Acumulado</span>
                      <p className="text-2xl font-black text-gray-950 font-mono tracking-tight">
                        {formatCurrency(goal.currentAmount, goal.currency, privacyMode)}
                      </p>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-gray-900/70">Meta Alvo</span>
                      <p className="text-xs font-black text-gray-950 font-mono">
                        {formatCurrency(goal.targetAmount, goal.currency, privacyMode)}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 text-gray-950/60 hover:text-gray-950 hover:bg-black/10 rounded-lg transition-colors cursor-pointer"
                      title="Excluir Caixinha"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleOpenActionModal(goal, 'resgate')}
                        className="text-[11px] font-black px-3 py-1.5 rounded-lg border-2 border-gray-950/40 text-gray-950 hover:bg-black/10 transition-colors flex items-center gap-1 cursor-pointer"
                        title="Sacar valor da caixinha (se o saldo diminuir da meta, voltará para a área de abertas)"
                      >
                        <ArrowDownLeft className="w-3.5 h-3.5 text-gray-950" /> Sacar
                      </button>
                      <button
                        onClick={() => handleOpenFinalizeModal(goal)}
                        className="text-[11px] font-black px-3 py-1.5 rounded-lg bg-gray-950 hover:bg-black text-emerald-400 shadow-md transition-all flex items-center gap-1.5 cursor-pointer active:scale-95"
                        title="Finalizar caixinha e registrar gasto"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-emerald-400" /> Finalizar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. SEÇÃO DE CAIXINHAS ABERTAS (EM ANDAMENTO) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-blue-500" />
            Caixinhas Abertas (Em Andamento)
            <Badge variant="default" className="font-bold text-xs">{openGoals.length}</Badge>
          </h3>
        </div>

        {openGoals.length === 0 ? (
          <Card className="text-center py-8 text-gray-500">
            {completedGoals.length > 0 
              ? 'Todas as suas caixinhas ativas atingiram a meta! Elas estão disponíveis na seção de concluídas acima.' 
              : 'Nenhuma caixinha criada no momento. Clique no botão dourado para planejar sua reserva ou viagem!'}
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {openGoals.map((goal: Goal) => {
              const acc = accounts.find(a => a.id === goal.accountId);
              const progress = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;

              return (
                <Card 
                  key={goal.id} 
                  hoverEffect 
                  className="flex flex-col justify-between relative overflow-hidden border-t-4"
                  style={{ borderTopColor: goal.color || '#10B981' }}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2 mb-3">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-xl bg-[#151515] border border-[#222222]">
                          {getIcon(goal.icon)}
                        </div>
                        <div>
                          <h4 className="text-base font-bold text-gray-900 dark:text-white leading-snug">
                            {goal.title}
                          </h4>
                          <span className="text-[11px] text-gray-400 font-medium flex items-center gap-1 mt-0.5">
                            {goal.category || 'Objetivo Geral'}
                          </span>
                        </div>
                      </div>
                      <Badge variant="default">{goal.currency}</Badge>
                    </div>

                    {/* Informações da Conta Reservada & Prazos */}
                    <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 py-2 border-t border-b border-gray-200/50 dark:border-gray-800/60 my-3">
                      <span className="flex items-center gap-1">
                        <Target className="w-3.5 h-3.5 text-blue-500" />
                        Conta: <strong className="text-gray-700 dark:text-gray-300">{acc ? acc.name : 'Virtual Livre'}</strong>
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-rose-500" />
                        Prazo: {formatDate(goal.deadline)}
                        <button 
                          onClick={() => {
                            setEditingGoal(goal);
                            setNewDeadline(goal.deadline);
                            setNewTargetAmount(goal.targetAmount.toString());
                          }}
                          className="ml-1 p-1 text-gray-400 hover:text-amber-500 hover:bg-amber-500/10 rounded transition-colors"
                          title="Editar Caixinha (Prazo e Valor Alvo)"
                        >
                          <Pencil className="w-3 h-3" />
                        </button>
                      </span>
                    </div>

                    {/* Saldo da Caixinha */}
                    <div className="mt-3 p-4 rounded-xl bg-[#151515] border border-[#222222] space-y-2">
                      <div className="flex justify-between items-baseline">
                        <span className="text-xs text-gray-400 font-semibold">Acumulado:</span>
                        <span className="text-xl font-extrabold text-gray-900 dark:text-white font-mono">
                          {formatCurrency(goal.currentAmount, goal.currency, privacyMode)}
                        </span>
                      </div>
                      <div className="flex justify-between items-baseline text-xs text-gray-500">
                        <span>Meta Alvo:</span>
                        <span className="font-bold text-gray-700 dark:text-gray-300">
                          {formatCurrency(goal.targetAmount, goal.currency, privacyMode)}
                        </span>
                      </div>

                      {/* Barra de Progresso Individual */}
                      <div className="pt-2">
                        <div className="flex justify-between text-[11px] font-bold mb-1">
                          <span className="text-gray-400">Progresso da Meta</span>
                          <span className="text-emerald-500">{progress.toFixed(1)}%</span>
                        </div>
                        <div className="w-full h-2.5 bg-gray-200 dark:bg-gray-800 rounded-full overflow-hidden">
                          <div 
                            className="h-full bg-emerald-500 rounded-full transition-all duration-300"
                            style={{ width: `${Math.min(100, progress)}%`, backgroundColor: goal.color || '#10B981' }}
                          ></div>
                        </div>
                      </div>

                      {/* Origem dos Fundos (Alocações) */}
                      <div className="pt-3 border-t border-gray-200/50 dark:border-gray-800/60 mt-2">
                        <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Origem dos Fundos</p>
                        {goal.allocations && goal.allocations.length > 0 ? goal.allocations.filter((a: any) => a.amount > 0).map((alloc: any) => {
                          const allocAcc = accounts.find((a: any) => String(a.id) === String(alloc.accountId));
                          return (
                            <div key={alloc.accountId} className="flex justify-between items-center text-xs text-gray-600 dark:text-gray-400 py-0.5">
                              <span className="truncate">{allocAcc?.name || 'Conta Removida'}</span>
                              <span className="font-semibold text-gray-800 dark:text-gray-200">{formatCurrency(alloc.amount, goal.currency, privacyMode)}</span>
                            </div>
                          );
                        }) : (
                          <p className="text-[11px] text-gray-400">Nenhum fundo alocado</p>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Controles do Cartão */}
                  <div className="flex items-center justify-between gap-2 pt-4 mt-4 border-t border-gray-200/40 dark:border-gray-800/50">
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
                      title="Excluir Objetivo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-[11px] px-2.5 py-1 text-gray-600 dark:text-gray-300 border-gray-300 dark:border-gray-700"
                        onClick={() => handleOpenActionModal(goal, 'resgate')}
                      >
                        Resgatar
                      </Button>
                      <Button
                        size="sm"
                        variant="primary"
                        className="text-[11px] px-2.5 py-1 bg-emerald-500 hover:bg-emerald-600 border-none text-white shadow-emerald-500/20"
                        onClick={() => handleOpenActionModal(goal, 'aporte')}
                      >
                        + Aportar
                      </Button>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Seção de Ideias e Objetivos Futuros */}
      {ideaGoals.length > 0 && (
        <div className="mt-8 space-y-4">
          <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Lightbulb className="w-5 h-5 text-amber-500" />
            Ideias e Objetivos Futuros
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ideaGoals.map((goal: Goal) => (
              <Card key={goal.id} className="p-4 border-l-4 flex flex-col justify-between gap-3" style={{ borderLeftColor: goal.color || '#10B981' }}>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white text-sm">{goal.title}</h4>
                  {goal.description && <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">{goal.description}</p>}
                </div>
                <div className="flex justify-between items-center mt-2 border-t border-gray-200/50 dark:border-gray-800/60 pt-3">
                  <span className="text-[10px] text-gray-400 font-medium">Sem valor estipulado</span>
                  <div className="flex gap-2">
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => {
                        setTransformingIdeaId(goal.id || null);
                        reset({
                          title: goal.title,
                          targetAmount: '',
                          currentAmount: '0',
                          currency: 'BRL',
                          accountId: '',
                          deadline: new Date().toISOString().split('T')[0],
                          color: goal.color,
                          category: goal.category || 'Geral'
                        });
                        setIsNewModalOpen(true);
                      }}
                      className="text-[11px] px-2.5 py-1"
                    >
                      Definir Valor
                    </Button>
                    <button
                      onClick={() => handleDelete(goal.id)}
                      className="p-1.5 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-500/10 transition-colors"
                      title="Excluir Ideia"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Modal para Adicionar Aporte/Resgate na Caixinha */}
      <Modal
        isOpen={!!selectedGoalForAction}
        onClose={() => { setSelectedGoalForAction(null); setActionType(null); }}
        title={selectedGoalForAction ? `${actionType === 'aporte' ? 'Aportar em' : 'Sacar de'}: ${selectedGoalForAction.title}` : 'Ação'}
      >
        {selectedGoalForAction && (() => {
          const allocMap = new Map<string, number>();
          (selectedGoalForAction.allocations || []).forEach((al: any) => {
            allocMap.set(String(al.accountId), (allocMap.get(String(al.accountId)) || 0) + Number(al.amount || 0));
          });
          if (allocMap.size === 0 && selectedGoalForAction.accountId && selectedGoalForAction.currentAmount > 0) {
            allocMap.set(String(selectedGoalForAction.accountId), selectedGoalForAction.currentAmount);
          }
          const selectedAlloc = allocMap.get(String(actionAccountId)) || 0;
          const isCompletedGoal = selectedGoalForAction.targetAmount > 0 && selectedGoalForAction.currentAmount >= selectedGoalForAction.targetAmount;

          return (
            <div className="space-y-4">
              {/* Informações da Caixinha */}
              <div className="p-3 rounded-xl bg-[#151515] border border-[#222222] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Saldo Atual na Caixinha:</span>
                  <span className="text-sm font-black text-gray-900 dark:text-white font-mono">
                    {formatCurrency(selectedGoalForAction.currentAmount, selectedGoalForAction.currency, false)}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">Meta do Objetivo:</span>
                  <span className="text-xs font-bold text-gray-700 dark:text-gray-300 font-mono">
                    {formatCurrency(selectedGoalForAction.targetAmount, selectedGoalForAction.currency, false)}
                  </span>
                </div>

                {actionType === 'resgate' && isCompletedGoal && (
                  <div className="pt-2 border-t border-emerald-500/20 text-[11px] text-emerald-700 dark:text-emerald-400 flex items-start gap-1.5 leading-relaxed bg-emerald-500/5 -mx-3 -mb-3 p-2.5 rounded-b-xl">
                    <Sparkles className="w-3.5 h-3.5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
                    <span>
                      <strong>Caixinha Concluída:</strong> Se o saque reduzir o saldo acumulado para menos de {formatCurrency(selectedGoalForAction.targetAmount, selectedGoalForAction.currency, false)}, ela retornará automaticamente para a seção de <strong>Caixinhas Abertas</strong>.
                    </span>
                  </div>
                )}
              </div>

              <p className="text-xs text-gray-500 dark:text-gray-400">
                {actionType === 'aporte' 
                  ? `Selecione a conta de onde você deseja debitar os fundos para guardar nesta caixinha:`
                  : `Selecione a conta que receberá a liberação dos fundos resgatados:`}
              </p>

              <div>
                <Select
                  label={actionType === 'aporte' ? 'Conta de Origem' : 'Conta de Devolução do Saldo'}
                  value={actionAccountId}
                  onChange={(e) => setActionAccountId(e.target.value)}
                  options={[
                    { value: '', label: 'Selecione uma conta...' },
                    ...accounts.map(a => {
                      const idStr = String(a.id);
                      const allocated = allocMap.get(idStr) || 0;
                      if (actionType === 'resgate') {
                        return {
                          value: idStr,
                          label: allocated > 0
                            ? `${a.name} • (R$ ${allocated.toFixed(2)} guardados)`
                            : a.name
                        };
                      } else {
                        return {
                          value: idStr,
                          label: a.name
                        };
                      }
                    })
                  ]}
                />
                {actionType === 'resgate' && actionAccountId && (
                  <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500 dark:text-gray-400">
                    <span>
                      Saldo guardado nesta conta: <strong className="text-gray-800 dark:text-gray-200">{formatCurrency(selectedAlloc, selectedGoalForAction.currency, false)}</strong>
                    </span>
                    <span>
                      Saldo total: <strong className="text-gray-800 dark:text-gray-200">{formatCurrency(selectedGoalForAction.currentAmount, selectedGoalForAction.currency, false)}</strong>
                    </span>
                  </div>
                )}
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-gray-700 dark:text-gray-300">
                    {actionType === 'aporte' ? 'Valor do Aporte' : 'Valor do Saque'}
                  </label>
                  {actionType === 'resgate' && selectedGoalForAction.currentAmount > 0 && (
                    <button
                      type="button"
                      onClick={() => setActionAmount(selectedGoalForAction.currentAmount.toString())}
                      className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer flex items-center gap-1"
                    >
                      Sacar Tudo ({formatCurrency(selectedGoalForAction.currentAmount, selectedGoalForAction.currency, false)})
                    </button>
                  )}
                </div>
                <Input
                  placeholder="0.00"
                  type="number"
                  step="any"
                  value={actionAmount}
                  onChange={(e) => setActionAmount(e.target.value)}
                />
              </div>

              {/* Atalhos de Porcentagem para Saque */}
              {actionType === 'resgate' && selectedGoalForAction.currentAmount > 0 && (
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[10px] text-gray-400 uppercase font-bold tracking-wider">Atalhos:</span>
                  {[0.25, 0.5, 0.75].map((pct) => {
                    const shortcutVal = (selectedGoalForAction.currentAmount * pct).toFixed(2);
                    return (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setActionAmount(shortcutVal)}
                        className="text-[11px] font-semibold px-2.5 py-1 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-emerald-500 hover:text-white transition-colors cursor-pointer"
                      >
                        {pct * 100}%
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() => setActionAmount(selectedGoalForAction.currentAmount.toString())}
                    className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500 hover:text-white transition-colors cursor-pointer"
                  >
                    100% (Total)
                  </button>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-800">
                <Button variant="outline" onClick={() => { setSelectedGoalForAction(null); setActionType(null); }}>
                  Cancelar
                </Button>
                <Button variant="primary" onClick={handleGoalAction}>
                  {actionType === 'resgate' ? 'Confirmar Saque' : 'Confirmar Aporte'}
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* Modal para Editar Caixinha */}
      <Modal
        isOpen={!!editingGoal}
        onClose={() => setEditingGoal(null)}
        title={`Editar Caixinha: ${editingGoal?.title}`}
      >
        <div className="space-y-4">
          <p className="text-sm text-gray-600 dark:text-gray-300">
            Altere as propriedades da sua caixinha:
          </p>

          <Input
            label="Nova Meta Alvo"
            type="text"
            inputMode="decimal"
            placeholder="Ex: 10000.00"
            value={newTargetAmount}
            onChange={(e) => setNewTargetAmount(e.target.value)}
          />

          <Input
            label="Nova Data Limite"
            type="date"
            value={newDeadline}
            onChange={(e) => setNewDeadline(e.target.value)}
          />

          <div className="flex justify-end gap-3 pt-4 mt-4 border-t border-gray-200 dark:border-gray-800">
            <Button variant="outline" onClick={() => setEditingGoal(null)}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleUpdateGoal}>
              Salvar Alterações
            </Button>
          </div>
        </div>
      </Modal>

      {/* Modal de Criação de Nova Caixinha */}
      <Modal 
        isOpen={isNewModalOpen} 
        onClose={() => setIsNewModalOpen(false)} 
        title={transformingIdeaId ? "Transformar Ideia em Caixinha" : "Planejar Novo Objetivo Patrimonial (Caixinha)"}
      >
        <form onSubmit={handleSubmit(onSubmitNew)} className="space-y-4">
          <Input
            label="Título do Objetivo / Meta"
            placeholder="Ex: Reserva de Emergência ou Viagem Japão"
            {...register('title')}
            error={errors.title?.message}
          />

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Meta Alvo (Target)"
              placeholder="Ex: 30000 ou 1.0 (BTC)"
              type="number"
              step="any"
              {...register('targetAmount')}
              error={errors.targetAmount?.message}
            />
            <Input
              label="Saldo Já Reservado (Inicial)"
              placeholder="Ex: 5000"
              type="number"
              step="any"
              {...register('currentAmount')}
              error={errors.currentAmount?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Moeda da Caixinha"
              {...register('currency')}
              error={errors.currency?.message}
              options={[
                { value: 'BRL', label: 'BRL - Real (R$)' },
                { value: 'USD', label: 'USD - Dólar ($)' },
                { value: 'USDC', label: 'USDC - Stablecoin' },
                { value: 'EUR', label: 'EUR - Euro (€)' },
                { value: 'BTC', label: 'BTC - Bitcoin (₿)' },
                { value: 'ETH', label: 'ETH - Ethereum (Ξ)' },
                { value: 'SOL', label: 'SOL - Solana (◎)' },
              ]}
            />
            <Select
              label="Vincular à Conta Existente"
              {...register('accountId')}
              options={[
                { value: '', label: '-- Sem vínculo específico (Livre) --' },
                ...accountOptions
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Prazo Estimado de Realização"
              type="date"
              {...register('deadline')}
              error={errors.deadline?.message}
            />
            <Select
              label="Cor e Categoria"
              {...register('color')}
              options={[
                { value: '#10B981', label: '🟢 Verde - Segurança' },
                { value: '#F43F5E', label: '🔴 Rosa - Lazer & Viagem' },
                { value: '#F59E0B', label: '🟡 Dourado - Cripto Meta' },
                { value: '#3B82F6', label: '🔵 Azul - Bem-Estar & Veículo' },
                { value: '#8B5CF6', label: '🟣 Roxo - Liberdade Financeira' },
              ]}
            />
          </div>
          <Select
            label="Categoria Descritiva"
            {...register('category')}
            error={errors.category?.message}
            options={categoryOptions}
          />

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsNewModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="gold" isLoading={isSubmitting}>
              {transformingIdeaId ? "Salvar Caixinha" : "Cadastrar Caixinha"}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Criação de Ideia */}
      <Modal 
        isOpen={isIdeaModalOpen} 
        onClose={() => setIsIdeaModalOpen(false)} 
        title="Adicionar Ideia de Objetivo"
      >
        <form onSubmit={handleSubmitIdea(onSubmitIdea)} className="space-y-4">
          <Input
            label="Título da Ideia"
            placeholder="Ex: Trocar de Carro, Viagem..."
            {...registerIdea('title')}
            error={errorsIdea.title?.message}
          />

          <Input
            label="Descrição (Opcional, até 2 linhas)"
            placeholder="Detalhes sobre a ideia..."
            {...registerIdea('description')}
            error={errorsIdea.description?.message}
          />

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Cor de Destaque"
              {...registerIdea('color')}
              options={[
                { value: '#10B981', label: '🟢 Verde' },
                { value: '#F43F5E', label: '🔴 Rosa' },
                { value: '#F59E0B', label: '🟡 Dourado' },
                { value: '#3B82F6', label: '🔵 Azul' },
                { value: '#8B5CF6', label: '🟣 Roxo' },
              ]}
            />
            <Select
              label="Categoria"
              {...registerIdea('category')}
              error={errorsIdea.category?.message}
              options={categoryOptions}
            />
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={() => setIsIdeaModalOpen(false)}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmittingIdea}>
              Salvar Ideia
            </Button>
          </div>
        </form>
      </Modal>

      {/* Modal de Finalização de Caixinha Concluída */}
      <Modal
        isOpen={!!finalizingGoal}
        onClose={() => setFinalizingGoal(null)}
        title={finalizingGoal ? `Finalizar Caixinha: ${finalizingGoal.title}` : 'Finalizar Caixinha'}
      >
        {finalizingGoal && (() => {
          const totalVal = finalizingGoal.currentAmount;
          const spentVal = parseFloat(finalizeSpentAmount.replace(',', '.')) || 0;
          const sobraVal = Math.max(0, totalVal - spentVal);
          const hasSobra = sobraVal > 0.0001;

          return (
            <div className="space-y-4">
              {/* Card Resumo do Saldo da Caixinha */}
              <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex justify-between items-center">
                <div>
                  <span className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Saldo Total Acumulado</span>
                  <p className="text-2xl font-black font-mono text-emerald-600 dark:text-emerald-400">
                    {formatCurrency(totalVal, finalizingGoal.currency, privacyMode)}
                  </p>
                </div>
                <div className="text-right">
                  <Badge variant="success" className="font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Meta Atingida
                  </Badge>
                  <p className="text-xs text-gray-500 mt-1">{finalizingGoal.category}</p>
                </div>
              </div>

              {/* Origem dos Recursos (Contas Alocadas) */}
              <div className="p-3.5 rounded-xl bg-[#151515] border border-[#222222] space-y-2.5">
                <p className="text-xs font-bold text-gray-700 dark:text-gray-300 flex items-center gap-1.5">
                  <Vault className="w-3.5 h-3.5 text-blue-500" /> Origem dos Fundos da Caixinha:
                </p>
                {finalizingGoal.allocations && finalizingGoal.allocations.filter((a: any) => a.amount > 0).length > 1 ? (
                  <div className="space-y-1.5 text-xs bg-black/5 dark:bg-black/20 p-2.5 rounded-lg border border-black/5 dark:border-white/5">
                    <p className="text-[11px] text-gray-500 mb-1 font-medium">Rateio proporcional entre as contas alocadas:</p>
                    {finalizingGoal.allocations.filter((a: any) => a.amount > 0).map((alloc: any) => {
                      const acc = accounts.find((a: any) => String(a.id) === String(alloc.accountId));
                      return (
                        <div key={alloc.accountId} className="flex justify-between text-gray-600 dark:text-gray-400">
                          <span>{acc?.name || 'Conta Vinculada'}</span>
                          <span className="font-semibold text-gray-800 dark:text-gray-200 font-mono">
                            {formatCurrency(alloc.amount, finalizingGoal.currency, privacyMode)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <Select
                    label="Conta de Origem para Debitar o Gasto"
                    value={finalizeOriginAccountId}
                    onChange={(e) => setFinalizeOriginAccountId(e.target.value)}
                    options={[
                      { value: '', label: 'Selecione a conta de onde o dinheiro sairá...' },
                      ...accounts.map(a => ({
                        value: String(a.id),
                        label: `${a.name} (${a.currency}) - Saldo: ${formatCurrency(a.initialBalance, a.currency, privacyMode)}`
                      }))
                    ]}
                  />
                )}
              </div>

              {/* Input: Valor Gasto */}
              <Input
                label={`Valor Efetivamente Gasto (${finalizingGoal.currency})`}
                type="number"
                step="any"
                value={finalizeSpentAmount}
                onChange={(e) => setFinalizeSpentAmount(e.target.value)}
                placeholder="Ex: 1000.00"
                helperText="Informe quanto foi efetivamente gasto para realizar o objetivo. Se gastou menos, selecione abaixo a conta para onde o restante retornará."
              />

              {/* Informação / Destino da Sobra */}
              {hasSobra && (
                <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-3 animate-in fade-in">
                  <div className="flex justify-between items-center text-xs">
                    <span className="font-bold text-amber-600 dark:text-amber-400 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" /> Sobra de Saldo Não Utilizado:
                    </span>
                    <span className="font-extrabold font-mono text-amber-600 dark:text-amber-400 text-sm">
                      {formatCurrency(sobraVal, finalizingGoal.currency, privacyMode)}
                    </span>
                  </div>

                  <Select
                    label="Conta de Destino para a Sobra"
                    value={finalizeLeftoverAccountId}
                    onChange={(e) => setFinalizeLeftoverAccountId(e.target.value)}
                    options={[
                      { value: '', label: 'Selecione a conta que receberá o saldo...' },
                      ...accounts.map(a => ({ value: a.id!.toString(), label: `${a.name} (${a.currency})` }))
                    ]}
                  />
                </div>
              )}

              {/* Campos do Registro de Despesa */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Categoria da Despesa"
                  value={finalizeCategory}
                  onChange={(e) => setFinalizeCategory(e.target.value)}
                  options={expenseCategories}
                />
                <Input
                  label="Data do Lançamento"
                  type="date"
                  value={finalizeDate}
                  onChange={(e) => setFinalizeDate(e.target.value)}
                />
              </div>

              <Input
                label="Descrição / Motivo do Gasto"
                value={finalizeDescription}
                onChange={(e) => setFinalizeDescription(e.target.value)}
                placeholder="Ex: Compra de passagens e hospedagem"
              />

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200 dark:border-gray-800">
                <Button variant="outline" onClick={() => setFinalizingGoal(null)}>
                  Cancelar
                </Button>
                <Button 
                  variant="primary" 
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold"
                  onClick={handleConfirmFinalize}
                  isLoading={isFinalizingLoading}
                >
                  Confirmar e Registrar Gasto
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
