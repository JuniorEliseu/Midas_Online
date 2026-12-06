import './setup-globals.mjs';
import { describe, it, beforeEach, mock } from 'node:test';
import assert from 'node:assert/strict';

const storeState: Record<string, Map<string, any>> = {};
const mockAuth: { currentUser: { uid: string; email?: string } | null } = {
  currentUser: { uid: 'creator-1', email: 'creator@test.com' },
};

function ensureCol(colPath: string) {
  if (!storeState[colPath]) storeState[colPath] = new Map();
  return storeState[colPath];
}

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
    updateDoc: async (docRef: any, data: any) => {
      const col = ensureCol(docRef.colPath);
      const existing = col.get(docRef.id) || {};
      col.set(docRef.id, { ...existing, ...data });
    },
    getDocs: async (queryOrCol: any) => {
      const col = ensureCol(queryOrCol.path);
      let entries = Array.from(col.entries());
      if (queryOrCol.filters) {
        for (const f of queryOrCol.filters) {
          entries = entries.filter(([, val]) => {
            if (f.op === '==') return val[f.field] === f.value;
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
  createFamilyInvite,
  acceptFamilyInvite,
  leaveFamily,
  closeFamily,
} = await import('@/services/invites');

describe('services/invites', () => {
  beforeEach(() => {
    for (const k of Object.keys(storeState)) delete storeState[k];
    mockAuth.currentUser = { uid: 'creator-1', email: 'creator@test.com' };
    useAppStore.getState().setActiveHouseholdId(null);
  });

  it('creates an invite with 6-digit PIN and accepts it with valid PIN', async () => {
    const { inviteId, pin } = await createFamilyInvite('partner@test.com');
    assert.match(pin, /^\d{6}$/);
    assert.equal(storeState['invites'].get(inviteId).status, 'pending');

    // Switch to partner user
    mockAuth.currentUser = { uid: 'partner-1', email: 'partner@test.com' };
    ensureCol('users').set('partner-1', { activeHouseholdId: 'partner-1' });

    // Wrong PIN fails
    await assert.rejects(() => acceptFamilyInvite(inviteId, '000000'), /PIN incorreto/);

    // Non-existent invite fails
    await assert.rejects(() => acceptFamilyInvite('missing-id', pin), /Convite não encontrado/);

    // Correct PIN succeeds
    const hid = await acceptFamilyInvite(inviteId, pin);
    assert.equal(hid, 'creator-1');
    assert.equal(useAppStore.getState().activeHouseholdId, 'creator-1');
    assert.equal(storeState['invites'].get(inviteId).status, 'accepted');

    // Already accepted invite fails
    await assert.rejects(() => acceptFamilyInvite(inviteId, pin), /já foi aceito/);

    // Partner leaves family
    await leaveFamily();
    assert.equal(useAppStore.getState().activeHouseholdId, 'partner-1');
    assert.equal(storeState['invites'].get(inviteId).status, 'left');
  });

  it('revokes accepted invites on closeFamily and handles unauthenticated calls', async () => {
    ensureCol('invites').set('inv-1', {
      creatorId: 'creator-1',
      status: 'accepted',
      acceptedBy: 'partner-2',
    });

    await closeFamily();
    assert.equal(storeState['invites'].get('inv-1').status, 'revoked');

    mockAuth.currentUser = null;
    await assert.rejects(() => createFamilyInvite('a@b.com'), /não autenticado/);
    await assert.rejects(() => acceptFamilyInvite('inv-1', '123456'), /não autenticado/);
    await assert.rejects(() => leaveFamily(), /não autenticado/);
    await assert.rejects(() => closeFamily(), /não autenticado/);
  });
});
