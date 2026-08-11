import { collection, doc, setDoc, getDoc, updateDoc, getDocs, query, where } from 'firebase/firestore';
import { db, auth } from '@/services/firebase';
import { useAppStore } from '@/store/useAppStore';

// Gera um PIN numérico de 6 dígitos
const generatePin = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

export const createFamilyInvite = async (emailToInvite: string) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Usuário não autenticado");

  const pin = generatePin();
  const inviteId = `${uid}_${Date.now()}`; // Um ID único simples

  const inviteRef = doc(db, 'invites', inviteId);
  const inviteData = {
    creatorId: uid,
    creatorEmail: auth.currentUser?.email || '',
    invitedEmail: emailToInvite,
    pin: pin,
    createdAt: new Date().toISOString(),
    status: 'pending'
  };

  // Usar Promise.race para evitar loop infinito de carregamento (Firebase pendente)
  const timeoutPromise = new Promise((_, reject) => 
    setTimeout(() => reject(new Error("O servidor do Firebase demorou muito para responder. Verifique sua conexão com a internet ou se o banco Firestore está devidamente ativado no console.")), 8000)
  );

  await Promise.race([
    setDoc(inviteRef, inviteData),
    timeoutPromise
  ]);

  // Em um ambiente de produção real com backend ou Firebase Extensions, 
  // este PIN seria disparado via SendGrid/EmailJS para o `emailToInvite`.
  // Como estamos testando o plano gratuito sem backend, vamos retornar o PIN para exibir em tela.
  return { inviteId, pin };
};

export const acceptFamilyInvite = async (inviteId: string, enteredPin: string) => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Usuário não autenticado");

  const inviteRef = doc(db, 'invites', inviteId);

  const timeoutPromise = new Promise<any>((_, reject) => 
    setTimeout(() => reject(new Error("O servidor do Firebase demorou muito para responder (Time out).")), 8000)
  );

  const snap = await Promise.race([
    getDoc(inviteRef),
    timeoutPromise
  ]);

  if (!snap.exists()) {
    throw new Error("Convite não encontrado.");
  }

  const data = snap.data();
  if (data.status !== 'pending') {
    throw new Error("Este convite já foi aceito ou expirou.");
  }

  if (data.pin !== enteredPin) {
    throw new Error("PIN incorreto. Verifique o código enviado.");
  }

  // Se o PIN estiver correto, atualizamos o household do usuário logado
  const userRef = doc(db, 'users', uid);
  await updateDoc(userRef, {
    activeHouseholdId: data.creatorId,
    acceptedInviteId: inviteId
  });

  // Atualiza o store local para sincronizar na hora
  useAppStore.getState().setActiveHouseholdId(data.creatorId);

  // Marca o convite como aceito
  await updateDoc(inviteRef, {
    status: 'accepted',
    acceptedBy: uid,
    acceptedAt: new Date().toISOString()
  });

  return data.creatorId;
};

export const leaveFamily = async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Usuário não autenticado");

  const userRef = doc(db, 'users', uid);
  const userSnap = await getDoc(userRef);
  
  if (userSnap.exists()) {
    const userData = userSnap.data();
    if (userData.acceptedInviteId) {
      const inviteRef = doc(db, 'invites', userData.acceptedInviteId);
      await updateDoc(inviteRef, { status: 'left' }).catch(() => {});
    } else {
      // Fallback: se o acceptedInviteId não estiver salvo no perfil (usuário antigo)
      // Procurar todos os convites aceitos por este UID
      const invitesRef = collection(db, 'invites');
      const q = query(invitesRef, where('acceptedBy', '==', uid), where('status', '==', 'accepted'));
      const snap = await getDocs(q);
      snap.forEach(async (inviteDoc) => {
        await updateDoc(inviteDoc.ref, { status: 'left' }).catch(() => {});
      });
    }
  }

  await updateDoc(userRef, {
    activeHouseholdId: uid,
    acceptedInviteId: null
  });

  useAppStore.getState().setActiveHouseholdId(uid);
};

export const closeFamily = async () => {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Usuário não autenticado");

  // O administrador encerra todos os convites ativos que ele criou
  const invitesRef = collection(db, 'invites');
  const q = query(invitesRef, where('creatorId', '==', uid), where('status', '==', 'accepted'));
  const snap = await getDocs(q);
  
  const promises = snap.docs.map(inviteDoc => 
    updateDoc(inviteDoc.ref, { status: 'revoked' }).catch(() => {})
  );
  
  await Promise.all(promises);
};
