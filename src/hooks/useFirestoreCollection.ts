import { useMemo } from 'react';
import { collection, query, orderBy } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import { db, auth } from '@/services/firebase';
import { useAppStore } from '@/store/useAppStore';

export function useFirestoreCollection<T = any>(colName: string, orderField?: string) {
  const user = auth.currentUser;
  const householdId = useAppStore(state => state.activeHouseholdId) || user?.uid;
  
  if (!user || !householdId) {
    return { data: undefined, loading: false, error: new Error('User or household not loaded') };
  }

  let colRef: any = collection(db, `users/${householdId}/${colName}`);
  
  if (orderField) {
    colRef = query(colRef, orderBy(orderField, 'desc'));
  }

  const [snapshot, loading, error] = useCollection(colRef);

  const data = useMemo(() => {
    return snapshot?.docs.map(doc => ({
      ...doc.data(),
      id: doc.id
    })) as T[] | undefined;
  }, [snapshot]);

  return { data, loading, error };
}
