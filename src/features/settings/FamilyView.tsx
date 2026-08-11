import React, { useState } from 'react';
import { collection, query, where } from 'firebase/firestore';
import { useCollection } from 'react-firebase-hooks/firestore';
import { db, auth } from '@/services/firebase';
import { useAppStore } from '@/store/useAppStore';
import { createFamilyInvite, acceptFamilyInvite, leaveFamily, closeFamily } from '@/services/invites';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Users, Mail, Key, LogOut, CheckCircle2, UserPlus, ShieldAlert } from 'lucide-react';

export const FamilyView: React.FC = () => {
  const { activeHouseholdId } = useAppStore();
  const uid = auth.currentUser?.uid;
  const isGuest = activeHouseholdId && activeHouseholdId !== uid;

  // Estados de convite
  const [inviteEmail, setInviteEmail] = useState('');
  const [generatedInvite, setGeneratedInvite] = useState<{ id: string, pin: string } | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

  // Estados de aceite
  const [acceptId, setAcceptId] = useState('');
  const [acceptPin, setAcceptPin] = useState('');
  const [isAccepting, setIsAccepting] = useState(false);
  const [acceptError, setAcceptError] = useState('');

  const [isLeaving, setIsLeaving] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  // Monitorar se o Admin (anfitrião) tem convidados ativos
  const invitesRef = collection(db, 'invites');
  const q = uid ? query(invitesRef, where('creatorId', '==', uid), where('status', '==', 'accepted')) : null;
  const [activeInvitesSnap] = useCollection(q);
  
  const activeMembersCount = activeInvitesSnap?.docs.length || 0;
  const isHostActive = !isGuest && activeMembersCount > 0;

  const handleCreateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail) return;
    setIsGenerating(true);
    try {
      const res = await createFamilyInvite(inviteEmail);
      setGeneratedInvite({ id: res.inviteId, pin: res.pin });
      setInviteEmail('');
    } catch (err: any) {
      alert("Erro ao criar convite: " + err.message);
    } finally {
      setIsGenerating(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!acceptId || !acceptPin) return;
    setIsAccepting(true);
    setAcceptError('');
    try {
      await acceptFamilyInvite(acceptId, acceptPin);
      alert('Bem-vindo à nova Família! Seus dados foram sincronizados com sucesso.');
      window.location.reload(); // Recarrega para forçar novos listeners
    } catch (err: any) {
      setAcceptError(err.message || 'Falha ao aceitar convite.');
    } finally {
      setIsAccepting(false);
    }
  };

  const handleLeaveFamily = async () => {
    if (window.confirm("Atenção: Ao sair do grupo familiar, você deixará de ver os dados compartilhados e voltará para sua conta individual vazia ou anterior. Deseja continuar?")) {
      setIsLeaving(true);
      try {
        await leaveFamily();
        alert('Você saiu do grupo familiar com sucesso.');
        window.location.reload();
      } catch (err: any) {
        alert("Erro ao sair: " + err.message);
      } finally {
        setIsLeaving(false);
      }
    }
  };

  const handleCloseFamily = async () => {
    if (window.confirm("Atenção: Você tem certeza que deseja encerrar o compartilhamento? Isso irá desconectar todos os convidados atuais da sua conta.")) {
      setIsClosing(true);
      try {
        await closeFamily();
        alert('Compartilhamento familiar encerrado. Os membros foram desconectados.');
      } catch (err: any) {
        alert("Erro ao encerrar: " + err.message);
      } finally {
        setIsClosing(false);
      }
    }
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300 max-w-5xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Users className="w-7 h-7 text-indigo-500" />
            Compartilhamento Familiar
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Convide cônjuge ou parceiros para gerenciar as finanças e caixinhas da família de forma sincronizada.
          </p>
        </div>
        
        <div className={`px-4 py-2 border rounded-xl flex items-center gap-2 ${
          isGuest 
            ? 'bg-amber-50 dark:bg-amber-900/20 border-amber-100 dark:border-amber-800/30' 
            : isHostActive 
              ? 'bg-emerald-50 dark:bg-emerald-900/20 border-emerald-100 dark:border-emerald-800/30'
              : 'bg-indigo-50 dark:bg-indigo-900/20 border-indigo-100 dark:border-indigo-800/30'
        }`}>
          <CheckCircle2 className={`w-4 h-4 ${
            isGuest ? 'text-amber-500' : isHostActive ? 'text-emerald-500' : 'text-indigo-500'
          }`} />
          <span className="text-xs font-bold text-gray-700 dark:text-gray-300">
            Status: {isGuest ? 'Membro Convidado' : isHostActive ? 'Modo Família Ativo' : 'Modo Solo'}
          </span>
        </div>
      </div>

      {isHostActive && (
        <Card 
          glow 
          className="bg-gradient-to-r from-emerald-500/10 via-teal-500/5 to-transparent border-emerald-500/30 mb-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-500/20 rounded-full flex-shrink-0">
                <Users className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-tight">Compartilhamento Ativo</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                  Sua conta está sendo acessada por {activeMembersCount} membro(s) convidado(s).
                </p>
              </div>
            </div>
            
            <Button
              variant="danger"
              onClick={handleCloseFamily}
              isLoading={isClosing}
              leftIcon={<LogOut className="w-4 h-4" />}
              className="w-full sm:w-auto flex-shrink-0"
            >
              Encerrar Compartilhamento
            </Button>
          </div>
        </Card>
      )}

      {isGuest ? (
        <Card 
          glow 
          className="bg-gradient-to-r from-amber-500/10 via-yellow-500/5 to-transparent border-amber-500/30 flex flex-col items-center justify-center py-12 text-center"
        >
          <Users className="w-16 h-16 text-amber-500 mb-4 opacity-80" />
          <h3 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Você faz parte de um grupo familiar</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400 max-w-md mx-auto mb-8">
            Você está atualmente visualizando e gerenciando a conta conjunta vinculada ao convite aceito. Seus dados privados não estão sendo exibidos.
          </p>
          <Button
            variant="danger"
            onClick={handleLeaveFamily}
            isLoading={isLeaving}
            leftIcon={<LogOut className="w-4 h-4" />}
            className="px-8"
          >
            Sair do Grupo Familiar
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* CARTÃO 1: GERAR CONVITE */}
          <Card title={
            <span className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
              <UserPlus className="w-5 h-5 text-indigo-500" /> Convidar Membro
            </span>
          } subtitle="Envie um código seguro para unificar as contas" className="flex flex-col justify-between border-t-4 border-t-indigo-500">
            
            {!generatedInvite ? (
              <form onSubmit={handleCreateInvite} className="space-y-4">
                <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-4">
                  O convidado precisará de uma conta no Midas Wb. Informe o e-mail dele para gerarmos um código de segurança (PIN) único.
                </p>

                <div className="p-3 mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-700/30 text-amber-800 dark:text-amber-400 text-[11px] font-medium flex gap-2">
                  <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                  <p>
                    <strong>Atenção:</strong> Se o convite não gerar, desative bloqueadores de anúncios (AdBlock) ou o "Brave Shields". Eles podem bloquear a conexão com o servidor na nuvem (Firestore).
                  </p>
                </div>
                
                <div className="space-y-3">
                  <Input
                    label="E-mail do Convidado"
                    type="email"
                    placeholder="cônjuge@email.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  variant="primary"
                  isLoading={isGenerating}
                  leftIcon={<Mail className="w-4 h-4" />}
                  className="mt-6 w-full font-bold py-3 bg-indigo-600 hover:bg-indigo-700"
                >
                  Gerar Convite de Acesso
                </Button>
              </form>
            ) : (
              <div className="space-y-6 text-center py-4">
                <div className="inline-flex items-center justify-center p-3 bg-emerald-100 dark:bg-emerald-900/30 rounded-full mb-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </div>
                <div>
                  <h4 className="font-bold text-gray-900 dark:text-white">Convite Gerado com Sucesso!</h4>
                  <p className="text-xs text-gray-500 mt-1">Envie estes dados para o convidado acessar pelo app dele:</p>
                </div>
                
                <div className="bg-gray-50 dark:bg-gray-900 p-4 rounded-xl border border-gray-200 dark:border-gray-800 text-left space-y-3">
                  <div>
                    <span className="text-[10px] uppercase text-gray-400 font-bold">ID do Convite</span>
                    <p className="font-mono text-sm font-medium text-gray-800 dark:text-gray-200 select-all">{generatedInvite.id}</p>
                  </div>
                  <div>
                    <span className="text-[10px] uppercase text-gray-400 font-bold">PIN de Segurança (6 dígitos)</span>
                    <p className="font-mono text-2xl font-extrabold tracking-widest text-indigo-600 dark:text-indigo-400 select-all">{generatedInvite.pin}</p>
                  </div>
                </div>

                <Button variant="outline" onClick={() => setGeneratedInvite(null)} className="w-full">
                  Criar outro convite
                </Button>
              </div>
            )}
          </Card>

          {/* CARTÃO 2: ACEITAR CONVITE */}
          <Card title={
            <span className="flex items-center gap-2 text-base font-bold text-gray-900 dark:text-white">
              <Key className="w-5 h-5 text-emerald-500" /> Recebeu um convite?
            </span>
          } subtitle="Insira o ID e o PIN para sincronizar sua dash" className="flex flex-col justify-between border-t-4 border-t-emerald-500">
            <form onSubmit={handleAcceptInvite} className="space-y-4">
              <p className="text-xs text-gray-600 dark:text-gray-300 leading-relaxed mb-2">
                Atenção: Ao aceitar um convite, sua Dashboard passará a espelhar a conta de quem o convidou. Seus dados anteriores individuais não serão perdidos, mas ficarão ocultos até que você saia da família.
              </p>

              <div className="p-3 mb-4 rounded-xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200/50 dark:border-amber-700/30 text-amber-800 dark:text-amber-400 text-[11px] font-medium flex gap-2">
                <ShieldAlert className="w-5 h-5 flex-shrink-0" />
                <p>
                  <strong>Atenção:</strong> Mantenha bloqueadores de anúncios (AdBlock) e o "Brave Shields" desativados nesta página. Eles bloqueiam a conexão com o banco de dados.
                </p>
              </div>

              <div className="space-y-3">
                <Input
                  label="ID do Convite"
                  type="text"
                  placeholder="Cole aqui o código longo do convite..."
                  value={acceptId}
                  onChange={(e) => setAcceptId(e.target.value)}
                  required
                />
                
                <Input
                  label="PIN de Segurança"
                  type="text"
                  maxLength={6}
                  placeholder="123456"
                  className="font-mono tracking-widest text-lg"
                  value={acceptPin}
                  onChange={(e) => setAcceptPin(e.target.value.replace(/\D/g, ''))}
                  required
                />
              </div>

              {acceptError && (
                <div className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/30 text-rose-400 text-xs flex items-start gap-2">
                  <ShieldAlert className="w-4 h-4 flex-shrink-0 mt-0.5" />
                  <span>{acceptError}</span>
                </div>
              )}

              <Button
                type="submit"
                variant="primary"
                isLoading={isAccepting}
                leftIcon={<Key className="w-4 h-4" />}
                className="mt-6 w-full font-bold py-3 bg-emerald-600 hover:bg-emerald-700"
              >
                Validar PIN e Unificar Contas
              </Button>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
};
