import React, { useState } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Coins, Plus, Trash2, Upload, AlertCircle, Sparkles } from 'lucide-react';
import type { CustomCrypto } from '@/types';

const cryptoSchema = z.object({
  symbol: z.string().min(2, 'O símbolo deve ter pelo menos 2 caracteres').toUpperCase(),
  name: z.string().min(2, 'O nome deve ter pelo menos 2 caracteres'),
  network: z.string().min(2, 'Informe a rede principal'),
  initialPrice: z.string().min(1, 'Informe o preço atual em USD'),
});

type CryptoFormValues = z.infer<typeof cryptoSchema>;

export const CustomCryptosView: React.FC = () => {
  const { customCryptos, addCustomCrypto, removeCustomCrypto, updateCustomCrypto, updateManualQuote, manualQuotes } = useAppStore();
  const { data: accountsData } = useFirestoreCollection<any>('accounts');
  const accounts = accountsData || [];
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [cryptoToEdit, setCryptoToEdit] = useState<CustomCrypto | null>(null);
  const [svgContent, setSvgContent] = useState<string>('');
  const [svgError, setSvgError] = useState<string>('');

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CryptoFormValues>({
    resolver: zodResolver(cryptoSchema),
    defaultValues: {
      symbol: '',
      name: '',
      network: 'Ethereum',
      initialPrice: '',
    }
  });

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    setSvgError('');
    setSvgContent('');
    
    if (!file) return;

    if (file.type !== 'image/svg+xml' && !file.name.endsWith('.svg') && file.type !== 'image/png' && !file.name.endsWith('.png')) {
      setSvgError('Por favor, selecione um arquivo SVG ou PNG válido.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (file.type === 'image/png' || file.name.endsWith('.png')) {
        // Para PNG, já recebemos o base64 (data:image/png;base64,...) se usarmos readAsDataURL
        setSvgContent(content);
      } else {
        // Para SVG, lemos como texto
        if (content.includes('<svg')) {
          setSvgContent(content);
        } else {
          setSvgError('Arquivo não parece ser um SVG válido.');
        }
      }
    };
    
    if (file.type === 'image/png' || file.name.endsWith('.png')) {
      reader.readAsDataURL(file);
    } else {
      reader.readAsText(file);
    }
  };

  const handleEdit = (crypto: CustomCrypto) => {
    setCryptoToEdit(crypto);
    const currentPrice = manualQuotes[crypto.symbol] || 0;
    reset({
      symbol: crypto.symbol,
      name: crypto.name,
      network: crypto.network,
      initialPrice: currentPrice.toString(),
    });
    setSvgContent(crypto.svgIcon || '');
    setSvgError('');
    setIsModalOpen(true);
  };

  const onSubmit = (data: CryptoFormValues) => {
    const price = parseFloat(data.initialPrice.replace(',', '.'));
    if (isNaN(price) || price < 0) {
      alert('Preço inválido.');
      return;
    }

    if (cryptoToEdit) {
      const updatedCrypto: CustomCrypto = {
        ...cryptoToEdit,
        name: data.name,
        network: data.network,
        svgIcon: svgContent || undefined,
      };
      updateCustomCrypto(updatedCrypto);
      updateManualQuote(updatedCrypto.symbol, price);
    } else {
      const exists = customCryptos.find(c => c.symbol.toUpperCase() === data.symbol.toUpperCase());
      if (exists) {
        alert('Já existe uma criptomoeda com este símbolo cadastrada.');
        return;
      }

      const newCrypto: CustomCrypto = {
        id: crypto.randomUUID(),
        symbol: data.symbol.toUpperCase(),
        name: data.name,
        network: data.network,
        addedAt: Date.now(),
        svgIcon: svgContent || undefined,
      };

      addCustomCrypto(newCrypto);
      updateManualQuote(newCrypto.symbol, price);
    }

    handleCloseModal();
  };

  const handleCloseModal = () => {
    reset({ symbol: '', name: '', network: 'Ethereum', initialPrice: '' });
    setSvgContent('');
    setCryptoToEdit(null);
    setIsModalOpen(false);
  };

  const handleDelete = (id: string, symbol: string) => {
    // Check if it has balance before deleting
    const hasBalance = checkBalance(symbol);
    if (hasBalance) {
      if (!window.confirm(`Você ainda possui saldo de ${symbol} em alguma carteira. Tem certeza que deseja remover esta moeda? O saldo poderá ficar inacessível ou corromper cálculos.`)) {
        return;
      }
    } else {
      if (!window.confirm('Tem certeza que deseja remover esta moeda customizada?')) {
        return;
      }
    }
    
    removeCustomCrypto(id);
  };

  const checkBalance = (symbol: string) => {
    let hasBalance = false;
    accounts.forEach(acc => {
      if (acc.type === 'cripto' && acc.cryptoBalances && acc.cryptoBalances[symbol] > 0) {
        hasBalance = true;
      }
    });
    return hasBalance;
  };

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300 max-w-6xl mx-auto">
      {/* Cabeçalho */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Coins className="w-7 h-7 text-amber-500" />
            Criptomoedas Personalizadas
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">
            Cadastre novos tokens e memecoins para acompanhamento de portfólio.
          </p>
        </div>
        <Button
          onClick={() => {
            reset({ symbol: '', name: '', network: 'Ethereum', initialPrice: '' });
            setSvgContent('');
            setCryptoToEdit(null);
            setIsModalOpen(true);
          }}
          variant="primary"
          className="bg-amber-500 hover:bg-amber-600 border-none text-white"
          leftIcon={<Plus className="w-4 h-4" />}
        >
          Adicionar Nova Moeda
        </Button>
      </div>

      {customCryptos.length === 0 ? (
        <Card className="text-center py-16 text-gray-500 dark:text-gray-400 bg-white/50 dark:bg-dark-card/50">
          <Coins className="w-12 h-12 mx-auto text-gray-300 dark:text-gray-600 mb-4" />
          <p className="text-lg font-semibold">Nenhuma moeda personalizada cadastrada</p>
          <p className="text-sm mt-1 mb-6">Comece adicionando seus tokens favoritos que não são listados nativamente.</p>
          <Button onClick={() => {
            reset({ symbol: '', name: '', network: 'Ethereum', initialPrice: '' });
            setSvgContent('');
            setCryptoToEdit(null);
            setIsModalOpen(true);
          }} variant="outline" className="border-amber-500 text-amber-500 hover:bg-amber-50 dark:hover:bg-amber-900/20">
            Adicionar Minha Primeira Moeda
          </Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {customCryptos.map(crypto => {
            const hasBalance = checkBalance(crypto.symbol);
            
            return (
              <Card 
                key={crypto.id} 
                hoverEffect 
                className={`relative overflow-hidden ${hasBalance ? 'ring-2 ring-emerald-500 shadow-lg shadow-emerald-500/10' : ''}`}
              >
                {hasBalance && (
                  <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg flex items-center gap-1 shadow-sm">
                    <Sparkles className="w-3 h-3" /> EM USO (COM SALDO)
                  </div>
                )}
                <div className="flex items-start gap-4">
                  <div className="w-14 h-14 rounded-full bg-gray-100 dark:bg-gray-800 flex items-center justify-center overflow-hidden flex-shrink-0 shadow-inner border border-gray-200 dark:border-gray-700">
                    {crypto.svgIcon ? (
                      crypto.svgIcon.startsWith('data:image') ? (
                        <img src={crypto.svgIcon} alt={crypto.symbol} className="w-8 h-8 object-contain" />
                      ) : (
                        <div 
                          className="w-full h-full flex items-center justify-center [&>svg]:w-8 [&>svg]:h-8"
                          dangerouslySetInnerHTML={{ __html: crypto.svgIcon }} 
                        />
                      )
                    ) : (
                      <span className="text-xl font-bold text-gray-400">{crypto.symbol.substring(0, 2)}</span>
                    )}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                      {crypto.name}
                      <Badge variant="default" className="text-xs bg-gray-50 dark:bg-gray-800">{crypto.symbol}</Badge>
                    </h3>
                    <p className="text-xs text-gray-500 mt-0.5">Rede: {crypto.network}</p>
                  </div>
                </div>

                <div className="mt-5 flex justify-end gap-2 border-t border-gray-100 dark:border-gray-800 pt-4">
                  <button
                    onClick={() => handleEdit(crypto)}
                    className="p-2 text-gray-400 hover:text-indigo-500 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-colors flex items-center gap-1 text-xs font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => handleDelete(crypto.id, crypto.symbol)}
                    className="p-2 text-gray-400 hover:text-rose-500 rounded-lg hover:bg-rose-50 dark:hover:bg-rose-900/20 transition-colors flex items-center gap-1 text-xs font-semibold"
                  >
                    <Trash2 className="w-4 h-4" /> Remover
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* Modal de Criação / Edição */}
      <Modal isOpen={isModalOpen} onClose={handleCloseModal} title={cryptoToEdit ? "Editar Moeda Personalizada" : "Nova Moeda Personalizada"}>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <Input
              label="Símbolo / Ticker"
              placeholder="Ex: PEPE, DOGE"
              disabled={!!cryptoToEdit}
              {...register('symbol')}
              error={errors.symbol?.message}
            />
            <Input
              label="Nome da Moeda"
              placeholder="Ex: Pepe Coin"
              {...register('name')}
              error={errors.name?.message}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <Select
              label="Rede Principal"
              {...register('network')}
              options={[
                { value: 'Ethereum', label: 'Ethereum (ERC-20)' },
                { value: 'Solana', label: 'Solana (SPL)' },
                { value: 'BSC', label: 'BNB Smart Chain (BEP-20)' },
                { value: 'Polygon', label: 'Polygon' },
                { value: 'Cardano', label: 'Cardano' },
                { value: 'Outra', label: 'Outra / Desconhecida' },
              ]}
              error={errors.network?.message}
            />
            <Input
              label="Preço Atual (em USD $)"
              type="number"
              step="any"
              placeholder="Ex: 0.00015"
              {...register('initialPrice')}
              error={errors.initialPrice?.message}
            />
          </div>

          <div className="pt-2">
            <label className="block text-sm font-semibold text-gray-700 dark:text-gray-300 mb-2">
              Logo da Criptomoeda (Opcional)
            </label>
            <div className="border-2 border-dashed border-gray-300 dark:border-gray-700 rounded-xl p-4 text-center hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors relative">
              {svgContent ? (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-16 h-16 rounded-full bg-white dark:bg-gray-800 shadow-sm flex items-center justify-center p-2 [&>svg]:w-full [&>svg]:h-full overflow-hidden">
                    {svgContent.startsWith('data:image') ? (
                      <img src={svgContent} alt="Logo" className="w-full h-full object-contain" />
                    ) : (
                      <div dangerouslySetInnerHTML={{ __html: svgContent }} className="w-full h-full" />
                    )}
                  </div>
                  <button type="button" onClick={() => setSvgContent('')} className="text-xs text-rose-500 font-semibold z-10 relative">Remover Logo</button>
                </div>
              ) : (
                <>
                  <Upload className="w-8 h-8 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500 dark:text-gray-400">Clique para selecionar um arquivo SVG ou PNG do seu computador</p>
                  <p className="text-[10px] text-gray-400 mt-1 text-balance">
                    Arquivos .svg ou .png são suportados.<br/>
                    Recomendação: <strong>PNG com fundo transparente</strong>, tamanho ideal de <strong>128x128px</strong>.
                  </p>
                  <input
                    type="file"
                    accept=".svg,.png"
                    onChange={handleFileUpload}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </>
              )}
            </div>
            {svgError && (
              <p className="text-xs text-rose-500 mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> {svgError}
              </p>
            )}
          </div>

          <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-900/10 border border-blue-100 dark:border-blue-800/30">
            <p className="text-xs text-blue-700 dark:text-blue-400 leading-relaxed">
              <strong>Nota:</strong> Moedas personalizadas não possuem atualização automática de cotação via API. Você poderá atualizar o preço dela futuramente na aba <em>Segurança {'>'} Cotações Manuais</em>.
            </p>
          </div>

          <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
            <Button type="button" variant="outline" onClick={handleCloseModal}>
              Cancelar
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} className="bg-amber-500 hover:bg-amber-600 border-none text-white">
              {cryptoToEdit ? "Salvar Alterações" : "Salvar Moeda"}
            </Button>
          </div>
        </form>
      </Modal>

    </div>
  );
};
