import { collection, doc, setDoc, addDoc, updateDoc, deleteDoc, getDocs, getDoc, query, where } from 'firebase/firestore';
import { db, auth } from '@/services/firebase';
import type { Account, Transaction, Goal, Investment, DeFiPool, FixedExpense } from '@/types';
import { useAppStore } from '@/store/useAppStore';

const requireAuth = () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Usuário não autenticado.");
  return uid;
};

// Obtém o householdId ativo para leitura/escrita (Conta Pessoal vs Família)
export const getHouseholdId = () => {
  const storeHouseholdId = useAppStore.getState().activeHouseholdId;
  if (storeHouseholdId) return storeHouseholdId;
  return requireAuth();
};

export const syncUserProfile = async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) return;
  
  const userRef = doc(db, 'users', uid);
  const snap = await getDoc(userRef);
  if (!snap.exists()) {
    // Primeiro login: cria o perfil padrão onde a household é ele mesmo
    await setDoc(userRef, {
      activeHouseholdId: uid,
      email: auth.currentUser?.email || '',
      createdAt: new Date().toISOString()
    });
    useAppStore.getState().setActiveHouseholdId(uid);
  } else {
    const data = snap.data();
    useAppStore.getState().setActiveHouseholdId(data.activeHouseholdId || uid);
  }
};

// Helpers para Timeout
const withTimeout = <T>(promise: Promise<T>, ms: number = 8000, contextMsg: string = ""): Promise<T> => {
  const timeout = new Promise<T>((_, reject) =>
    setTimeout(() => reject(new Error(`Falha de comunicação com o servidor (${contextMsg}). Verifique sua internet ou desative os bloqueadores de anúncio (AdBlock).`)), ms)
  );
  return Promise.race([promise, timeout]);
};

// Funções de Escrita Genéricas
export const addData = async (colName: string, data: any) => {
  const hid = getHouseholdId();
  const promise = addDoc(collection(db, `users/${hid}/${colName}`), {
    ...data,
    createdAt: new Date().toISOString(),
  });
  return withTimeout(promise, 8000, "adicionar");
};

export const updateData = async (colName: string, id: string, data: any) => {
  const hid = getHouseholdId();
  const promise = updateDoc(doc(db, `users/${hid}/${colName}`, id), {
    ...data,
    updatedAt: new Date().toISOString(),
  });
  return withTimeout(promise, 8000, "atualizar");
};

export const deleteData = async (colName: string, id: string) => {
  const hid = getHouseholdId();
  const promise = deleteDoc(doc(db, `users/${hid}/${colName}`, id));
  return withTimeout(promise, 8000, "deletar");
};

export const deleteAllUserData = async () => {
  const hid = getHouseholdId();
  if (!hid) return;
  const collections = ['accounts', 'transactions', 'goals', 'investments', 'defiPools', 'fixedExpenses'];
  for (const col of collections) {
    const q = collection(db, `users/${hid}/${col}`);
    const snap = await getDocs(q);
    for (const d of snap.docs) {
      await deleteDoc(d.ref);
    }
  }
};

export const autoInitIfEmpty = async (): Promise<void> => {
  // Com o Firebase, não vamos encher a nuvem de dados mock.
  // Pode ser implementado um botão manual de "Seed" nas configurações se desejado.
};

// Refatoração de processFixedExpenses para o Firebase
// Isso deve ser rodado idealmente via Cloud Functions no futuro, mas por enquanto, fazemos no cliente.
export const processFixedExpenses = async (): Promise<void> => {
  const hid = getHouseholdId();
  if (!hid) return;

  try {
    const expensesRef = collection(db, `users/${hid}/fixedExpenses`);
    const expensesSnap = await getDocs(expensesRef);
    
    // Limpeza automática de transações órfãs (cujos custos fixos foram deletados no passado)
    const validExpenseIds = new Set(expensesSnap.docs.map(d => d.id));
    const txRef = collection(db, `users/${hid}/transactions`);
    const orphanQuery = query(txRef, where('fixedExpenseId', '>=', ''));
    const txSnap = await getDocs(orphanQuery);
    
    for (const txDoc of txSnap.docs) {
      const txData = txDoc.data() as Transaction;
      if (txData.fixedExpenseId && !validExpenseIds.has(txData.fixedExpenseId)) {
        await deleteDoc(txDoc.ref);
      }
    }

    if (expensesSnap.empty) return;

    const currentDate = new Date();
    const currentMonthStr = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;

    for (const expDoc of expensesSnap.docs) {
      const exp = expDoc.data() as FixedExpense;
      const expId = expDoc.id;

      const [startYear, startMonth] = exp.startDate.split('-');
      const startMonthStr = `${startYear}-${startMonth.padStart(2, '0')}`;
      
      let currentIterMonth = exp.lastProcessedMonth 
        ? getNextMonthStr(exp.lastProcessedMonth) 
        : startMonthStr;

      let endMonthStr = '9999-12';
      if (exp.endDate) {
        const [endYear, endMonth] = exp.endDate.split('-');
        endMonthStr = `${endYear}-${endMonth.padStart(2, '0')}`;
      }

      let totalAmountToDeduct = 0;
      let lastProcessedInLoop = exp.lastProcessedMonth;

      while (currentIterMonth <= currentMonthStr && currentIterMonth <= endMonthStr) {
        const txDate = `${currentIterMonth}-01`; 
        
        // Verifica se já existe transação
        const txRef = collection(db, `users/${hid}/transactions`);
        const q = query(txRef, where('fixedExpenseId', '==', expId));
        const txSnap = await getDocs(q);
        const existing = txSnap.docs.some(d => d.data().date.startsWith(currentIterMonth));

        if (!existing) {
          await addData('transactions', {
            type: 'expense',
            accountId: exp.accountId,
            amount: exp.amount,
            category: exp.category || 'Gasto Fixo',
            description: `${exp.name} (Ref: ${currentIterMonth})`,
            date: txDate,
            fixedExpenseId: expId
          });
          totalAmountToDeduct += exp.amount;
        }
        
        lastProcessedInLoop = currentIterMonth;
        currentIterMonth = getNextMonthStr(currentIterMonth);
      }

      if (totalAmountToDeduct > 0) {
        const accDocRef = doc(db, `users/${hid}/accounts`, exp.accountId);
        const accDoc = await getDoc(accDocRef);
        if (accDoc.exists()) {
          const accData = accDoc.data() as Account;
          await updateDoc(accDocRef, {
            initialBalance: accData.initialBalance - totalAmountToDeduct
          });
        }

        await updateDoc(doc(db, `users/${hid}/fixedExpenses`, expId), {
          lastProcessedMonth: lastProcessedInLoop
        });
      }
    }
  } catch (error) {
    console.error('Erro ao processar despesas fixas no Firebase:', error);
  }
};

function getNextMonthStr(monthStr: string): string {
  const [y, m] = monthStr.split('-').map(Number);
  if (m === 12) return `${y + 1}-01`;
  return `${y}-${String(m + 1).padStart(2, '0')}`;
}

export const deleteFixedExpenseCascade = async (fixedExpenseId: string): Promise<void> => {
  const hid = getHouseholdId();
  if (!hid) return;

  // 1. Apaga a despesa fixa
  await deleteDoc(doc(db, `users/${hid}/fixedExpenses`, fixedExpenseId));

  // 2. Busca as transações filhas
  const txRef = collection(db, `users/${hid}/transactions`);
  const q = query(txRef, where('fixedExpenseId', '==', fixedExpenseId));
  const txSnap = await getDocs(q);

  // 3. Apaga a transação sem reverter o saldo
  for (const txDoc of txSnap.docs) {
    await deleteDoc(txDoc.ref);
  }
};
