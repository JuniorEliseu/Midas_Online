import React, { useState } from 'react';
import { useSignInWithEmailAndPassword, useCreateUserWithEmailAndPassword, useSignInWithGoogle, useSendPasswordResetEmail } from 'react-firebase-hooks/auth';
import { auth } from '@/services/firebase';
import { Capacitor } from '@capacitor/core';
import { FirebaseAuthentication } from '@capacitor-firebase/authentication';
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Vault, Mail, Lock, LogIn, UserPlus, AlertCircle, Eye, EyeOff } from 'lucide-react';

export const AuthView: React.FC = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [nativeGoogleLoading, setNativeGoogleLoading] = useState(false);
  const [nativeGoogleError, setNativeGoogleError] = useState<any>(null);
  
  const [signInWithEmailAndPassword, user, loading, error] = useSignInWithEmailAndPassword(auth);
  const [createUserWithEmailAndPassword, userReg, loadingReg, errorReg] = useCreateUserWithEmailAndPassword(auth);
  const [signInWithGoogleWeb, userGoogle, loadingGoogle, errorGoogle] = useSignInWithGoogle(auth);
  const [sendPasswordResetEmail, sendingReset, errorReset] = useSendPasswordResetEmail(auth);
  
  const handleGoogleSignIn = async () => {
    setNativeGoogleError(null);
    if (Capacitor.isNativePlatform()) {
      try {
        setNativeGoogleLoading(true);
        const result = await FirebaseAuthentication.signInWithGoogle();
        const idToken = result.credential?.idToken;
        if (idToken) {
          const credential = GoogleAuthProvider.credential(idToken);
          await signInWithCredential(auth, credential);
        }
      } catch (err: any) {
        console.error('Erro no login nativo com o Google:', err);
        setNativeGoogleError(err);
      } finally {
        setNativeGoogleLoading(false);
      }
    } else {
      signInWithGoogleWeb();
    }
  };
  
  const [isResetPassword, setIsResetPassword] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (isLogin) {
      signInWithEmailAndPassword(cleanEmail, password);
    } else {
      createUserWithEmailAndPassword(cleanEmail, password);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim();
    if (!cleanEmail) {
      alert('Por favor, informe seu e-mail para recuperar a senha.');
      return;
    }
    const success = await sendPasswordResetEmail(cleanEmail);
    if (success) {
      setResetSent(true);
    }
  };

  const handleKeyUp = (e: React.KeyboardEvent<HTMLInputElement>) => {
    setCapsLockOn(e.getModifierState('CapsLock'));
  };

  const currentError = error || errorReg || errorGoogle || errorReset || nativeGoogleError;

  const getFriendlyErrorMessage = (err: any) => {
    if (!err) return null;
    const code = err.code || err.message;
    
    if (code.includes('user-not-found')) return 'Conta não encontrada. Verifique o e-mail ou cadastre-se.';
    if (code.includes('invalid-credential') || code.includes('wrong-password')) return 'E-mail ou senha incorretos.';
    if (code.includes('email-already-in-use')) return 'Este e-mail já está sendo usado por outra conta.';
    if (code.includes('weak-password')) return 'Sua senha deve ter pelo menos 6 caracteres.';
    if (code.includes('invalid-email')) return 'O formato do e-mail é inválido.';
    if (code.includes('popup-closed-by-user')) return 'O login com o Google foi cancelado.';
    if (code.includes('configuration-not-found')) return 'O método de login não está ativado no servidor.';
    
    return err.message || err.code || 'Ocorreu um erro inesperado. Tente novamente.';
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-dark-bg flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Decoração de Fundo */}
      <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-amber-500/20 rounded-full blur-3xl" />
      <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-brand-primary/20 rounded-full blur-3xl" />

      <div className="w-full max-w-md z-10">
        <div className="text-center mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="mx-auto w-16 h-16 bg-gradient-to-br from-amber-400 to-amber-600 rounded-2xl flex items-center justify-center shadow-lg shadow-amber-500/30 mb-4">
            <Vault className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white">Projeto Midas</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">Seu patrimônio, sincronizado e seguro na nuvem.</p>
        </div>

        <Card className="animate-in zoom-in-95 duration-500 p-5 sm:p-8 shadow-2xl shadow-gray-900/5 border border-gray-200/50 dark:border-gray-800/50 backdrop-blur-xl bg-white/80 dark:bg-gray-900/80">
          {isResetPassword ? (
            <>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2 text-center">
                Recuperar Senha
              </h2>
              <p className="text-sm text-gray-500 text-center mb-6">
                Enviaremos um link de redefinição para o seu e-mail.
              </p>

              {resetSent ? (
                <div className="text-center animate-in fade-in zoom-in duration-300">
                  <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 rounded-lg mb-6">
                    <p className="text-sm text-emerald-600 dark:text-emerald-400 font-medium">
                      E-mail enviado com sucesso! Verifique sua caixa de entrada (e a pasta de spam).
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="w-full justify-center h-11"
                    onClick={() => {
                      setIsResetPassword(false);
                      setResetSent(false);
                    }}
                  >
                    Voltar para o Login
                  </Button>
                </div>
              ) : (
                <form onSubmit={handleResetPassword} className="space-y-4">
                  <Input
                    label="E-mail cadastrado"
                    type="email"
                    placeholder="seu@email.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    leftIcon={<Mail className="w-4 h-4" />}
                    required
                  />

                  {currentError && (
                    <div className="flex items-start gap-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-sm text-rose-500 animate-in fade-in zoom-in-95 duration-300">
                      <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-bold">Ops, não foi possível enviar</p>
                        <p className="text-rose-500/80 mt-0.5 font-medium">{getFriendlyErrorMessage(currentError)}</p>
                      </div>
                    </div>
                  )}

                  <Button
                    type="submit"
                    variant="gold"
                    className="w-full justify-center h-11 shadow-amber-500/25"
                    isLoading={sendingReset}
                  >
                    Enviar Link de Recuperação
                  </Button>

                  <button
                    type="button"
                    onClick={() => setIsResetPassword(false)}
                    className="w-full text-center text-sm text-gray-500 hover:text-brand-primary mt-4 transition-colors"
                  >
                    Cancelar e voltar
                  </button>
                </form>
              )}
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-6 text-center">
                {isLogin ? 'Acesse sua conta' : 'Crie sua conta'}
              </h2>

              <form onSubmit={handleSubmit} className="space-y-4">
                <Input
                  label="E-mail"
                  type="email"
                  placeholder="seu@email.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  leftIcon={<Mail className="w-4 h-4" />}
                  required
                />
            <div>
              <Input
                label="Senha"
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyUp={handleKeyUp}
                leftIcon={<Lock className="w-4 h-4" />}
                rightIcon={
                  <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)}
                    className="p-1 hover:text-amber-500 transition-colors focus:outline-none"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                }
                required
              />
              {capsLockOn && (
                <p className="text-xs text-amber-500 font-medium mt-1.5 flex items-center gap-1 animate-in fade-in zoom-in-95 duration-200">
                  <AlertCircle className="w-3.5 h-3.5" /> 
                  Caps Lock está ativado
                </p>
              )}
            </div>

              {currentError && (
                <div className="flex items-start gap-2 p-3 bg-rose-500/10 border border-rose-500/20 rounded-lg text-sm text-rose-500 animate-in fade-in zoom-in-95 duration-300">
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">Ops, não foi possível entrar</p>
                    <p className="text-rose-500/80 mt-0.5 font-medium">{getFriendlyErrorMessage(currentError)}</p>
                  </div>
                </div>
              )}

              {isLogin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => setIsResetPassword(true)}
                    className="text-xs text-brand-primary hover:text-brand-secondary font-medium transition-colors"
                  >
                    Esqueceu a senha?
                  </button>
                </div>
              )}

              <Button
              type="submit"
              variant="gold"
              className="w-full justify-center h-11 text-sm shadow-amber-500/25"
              isLoading={loading || loadingReg}
              leftIcon={isLogin ? <LogIn className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
            >
              {isLogin ? 'Entrar no Sistema' : 'Criar Conta Gratuita'}
            </Button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-800">
            <Button
              type="button"
              variant="outline"
              className="w-full justify-center h-11 text-sm bg-white dark:bg-gray-800"
              onClick={handleGoogleSignIn}
              isLoading={loadingGoogle || nativeGoogleLoading}
              leftIcon={
                <svg className="w-5 h-5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                  <path fill="none" d="M1 1h22v22H1z" />
                </svg>
              }
            >
              Entrar com o Google
            </Button>
          </div>

              <p className="mt-6 text-center text-xs text-gray-500">
                {isLogin ? 'Ainda não tem uma conta online?' : 'Já possui conta?'}
                <button
                  type="button"
                  onClick={() => setIsLogin(!isLogin)}
                  className="ml-1 text-brand-primary hover:text-brand-secondary font-semibold transition-colors"
                >
                  {isLogin ? 'Cadastre-se' : 'Faça login'}
                </button>
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
};
