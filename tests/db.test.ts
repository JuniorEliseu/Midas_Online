import './setup-globals.mjs';
import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';

const storeState: Record<string, Map<string, any>> = {};
const mockAuth: { currentUser: { uid: string; email?: string } | null } = {
  currentUser: { uid: 'user-1', email: 'user1@test.com' },
};

function ensureCol(colPath: string) {
  if (!storeState[colPath]) storeState[colPath] = new Map();
  return storeState[colPath];
}

let idCounter = 0;

mock.module('@/services/firebase', {
  namedExports: {
    db: { __isMockDb: true },
    auth: mockAuth,
  },
});

mock.module('firebase/firestore', {
  namedExports: {
    collection: (_db: any, path: string) => ({ __type: 'collection', path }),
    doc: (_db: any, path: string, id?: string) => ({
      __type: 'doc',
      path: id ? `${path}/${id}` : path,
      colPath: id ? path : path.split('/').slice(0, -1).join('/'),
      id: id || path.split('/').pop(),
    }),
    query: (colRef: any, ...filters: any[]) => ({ ...colRef, filters }),
    where: (field: string, op: string, value: any) => ({ field, op, value }),
    getDoc: async (docRef: any) => {
      const col = ensureCol(docRef.colPath);
      const data = col.get(docRef.id);
      return {
        id: docRef.id,
        ref: docRef,
        exists: () => data !== undefined,
        data: () => (data ? { ...data } : undefined),
      };
    },
    setDoc: async (docRef: any, data: any) => {
      ensureCol(docRef.colPath).set(docRef.id, { ...data });
    },
    addDoc: async (colRef: any, data: any) => {
      const id = `doc-${++idCounter}`;
      ensureCol(colRef.path).set(id, { ...data });
      return { id };
    },
    updateDoc: async (docRef: any, data: any) => {
      const col = ensureCol(docRef.colPath);
      const existing = col.get(docRef.id) || {};
      col.set(docRef.id, { ...existing, ...data });
    },
    deleteDoc: async (docRef: any) => {
      ensureCol(docRef.colPath).delete(docRef.id);
    },
    getDocs: async (queryOrCol: any) => {
      const col = ensureCol(queryOrCol.path);
      let entries = Array.from(col.entries());
      if (queryOrCol.filters) {
        for (const f of queryOrCol.filters) {
          entries = entries.filter(([, val]) => {
            if (f.op === '==') return val[f.field] === f.value;
            if (f.op === '>=') return val[f.field] !== undefined && String(val[f.field]) >= String(f.value);
            return true;
          });
        }
      }
      const docs = entries.map(([id, data]) => ({
        id,
        ref: { __type: 'doc', colPath: queryOrCol.path, id, path: `${queryOrCol.path}/${id}` },
        data: () => ({ ...data }),
      }));
      return { empty: docs.length === 0, docs };
    },
  },
});

const { useAppStore } = await import('@/store/useAppStore');
const {
  getHouseholdId,
  syncUserProfile,
  addData,
  updateData,
  deleteData,
  deleteAllUserData,
  autoInitIfEmpty,
  processFixedExpenses,
  deleteFixedExpenseCascade,
} = await import('@/services/db');

describe('services/db', () => {
  beforeEach(() => {
    for (const k of Object.keys(storeState)) delete storeState[k];
    idCounter = 0;
    mockAuth.currentUser = { uid: 'user-1', email: 'user1@test.com' };
    useAppStore.getState().setActiveHouseholdId(null);
  });

  it('resolves householdId from store or falls back to auth uid', () => {
    assert.equal(getHouseholdId(), 'user-1');
    useAppStore.getState().setActiveHouseholdId('family-1');
    assert.equal(getHouseholdId(), 'family-1');

    useAppStore.getState().setActiveHouseholdId(null);
    mockAuth.currentUser = null;
    assert.throws(() => getHouseholdId(), /Usuário não autenticado/);
  });

  it('syncs new and existing user profiles', async () => {
    await syncUserProfile();
    assert.equal(useAppStore.getState().activeHouseholdId, 'user-1');
    const created = storeState['users']?.get('user-1');
    assert.equal(created.email, 'user1@test.com');

    storeState['users'].set('user-1', { activeHouseholdId: 'shared-hid' });
    await syncUserProfile();
    assert.equal(useAppStore.getState().activeHouseholdId, 'shared-hid');

    mockAuth.currentUser = null;
    await syncUserProfile(); // early return without throwing
  });

  it('performs CRUD operations and deleteAllUserData', async () => {
    const added = await addData('accounts', { name: 'Nubank', initialBalance: 100 });
    assert.ok(added.id);
    assert.equal(storeState['users/user-1/accounts'].get(added.id).name, 'Nubank');

    await updateData('accounts', added.id, { initialBalance: 250 });
    assert.equal(storeState['users/user-1/accounts'].get(added.id).initialBalance, 250);

    await deleteData('accounts', added.id);
    assert.equal(storeState['users/user-1/accounts'].has(added.id), false);

    await addData('transactions', { description: 'Teste' });
    await addData('goals', { title: 'Meta' });
    await deleteAllUserData();
    assert.equal(storeState['users/user-1/transactions'].size, 0);
    assert.equal(storeState['users/user-1/goals'].size, 0);

    await autoInitIfEmpty();
  });

  it('processes fixed expenses, cleans orphan transactions, and cascades deletion', async () => {
    const now = new Date();
    const currentMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    const startDate = `${currentMonth}-05`;

    ensureCol('users/user-1/accounts').set('acc-1', { name: 'Conta', initialBalance: 1000 });
    ensureCol('users/user-1/fixedExpenses').set('fe-1', {
      name: 'Internet',
      amount: 120,
      accountId: 'acc-1',
      category: 'Moradia',
      isRecurring: true,
      startDate,
      endDate: `${currentMonth}-28`,
    });
    ensureCol('users/user-1/transactions').set('tx-orphan', {
      description: 'Órfã',
      fixedExpenseId: 'fe-deleted',
      date: startDate,
    });

    await processFixedExpenses();

    // Orphan deleted
    assert.equal(storeState['users/user-1/transactions'].has('tx-orphan'), false);
    // New transaction generated
    const txs = Array.from(storeState['users/user-1/transactions'].values());
    assert.equal(txs.length, 1);
    assert.equal(txs[0].fixedExpenseId, 'fe-1');
    assert.equal(txs[0].amount, 120);
    // Account balance deducted
    assert.equal(storeState['users/user-1/accounts'].get('acc-1').initialBalance, 880);
    // lastProcessedMonth updated
    assert.equal(storeState['users/user-1/fixedExpenses'].get('fe-1').lastProcessedMonth, currentMonth);

    // Running again should not duplicate
    await processFixedExpenses();
    assert.equal(storeState['users/user-1/transactions'].size, 1);

    // Cascade delete removes fixedExpense and child transactions
    await deleteFixedExpenseCascade('fe-1');
    assert.equal(storeState['users/user-1/fixedExpenses'].has('fe-1'), false);
    assert.equal(storeState['users/user-1/transactions'].size, 0);
  });
});
