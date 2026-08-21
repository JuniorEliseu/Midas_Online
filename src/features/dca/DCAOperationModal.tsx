import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { Account, DCARegion } from '@/types';
import { formatCurrency } from '@/utils/formatters';

const operationSchema = z.object({
  type: z.enum(['buy', 'sell']),
  accountId: z.string().min(1, 'Selecione uma conta'),
  amountAsset: z.string().min(1, 'Informe o volume transacionado'),
  executedPrice: z.string().min(1, 'Informe o preço executado'),
  notes: z.string().optional()
});

type OperationFormValues = z.infer<typeof operationSchema>;

interface DCAOperationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: OperationFormValues, region: DCARegion) => Promise<void>;
  region: DCARegion | null;
  dcaAccounts: Account[];
  livePrice: number;
  suggestion?: { accountId: string; amount: number; actionType: string } | null;
}

export const DCAOperationModal: React.FC<DCAOperationModalProps> = ({ 
  isOpen, onClose, onSubmit, region, dcaAccounts, livePrice, suggestion 
}) => {
  const { register, handleSubmit, formState: { errors, isSubmitting }, reset, setValue, watch } = useForm<OperationFormValues>({
    resolver: zodResolver(operationSchema),
    defaultValues: {
      type: (suggestion?.actionType as 'buy' | 'sell') || 'sell',
      executedPrice: livePrice > 0 ? livePrice.toString() : '',
      accountId: suggestion?.accountId || '',
      amountAsset: suggestion?.amount ? suggestion.amount.toFixed(6).toString() : '',
    }
  });

  const type = watch('type');

  React.useEffect(() => {
    if (isOpen) {
      setValue('executedPrice', livePrice > 0 ? livePrice.toString() : '');
      if (suggestion) {
        setValue('type', suggestion.actionType as 'buy' | 'sell');
        setValue('accountId', suggestion.accountId);
        setValue('amountAsset', suggestion.amount.toFixed(6).toString());
      }
    }
  }, [isOpen, livePrice, suggestion, setValue]);

  const handleFormSubmit = async (data: OperationFormValues) => {
    if (region) {
      await onSubmit(data, region);
      reset();
    }
  };

  if (!region) return null;

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={`Registrar Operação DCA`}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <Select
          label="Ação de Balanceamento"
          {...register('type')}
          options={[
            { value: 'sell', label: '🔴 Vender (Liquidação) ➔' },
            { value: 'buy', label: '🟢 ⬅ Comprar (Recompra)' }
          ]}
          error={errors.type?.message}
        />
        <div className="mb-2 p-3 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 text-sm text-indigo-800 dark:text-indigo-300">
          <p className="mb-2">Operação atrelada ao alvo de <strong>{region.percentage}%</strong> na faixa de <strong>{formatCurrency(region.minPrice, 'USD', false)} — {formatCurrency(region.maxPrice, 'USD', false)}</strong>.</p>
          <p className="font-semibold text-xs opacity-80 mt-2">
          {type === 'sell' 
            ? `🟢 Venda: O volume em ${region.asset} digitado abaixo sairá da sua conta cripto, e o valor em USDC entrará como saldo livre.`
            : `🟣 Compra: O valor equivalente em USDC será descontado da sua conta cripto, e o volume digitado abaixo entrará no seu saldo de ${region.asset}.`
          }
          </p>
        </div>
        <Select
          label="Conta/Carteira de Origem"
          {...register('accountId')}
          options={dcaAccounts.map(a => ({ value: a.id!, label: a.name }))}
          error={errors.accountId?.message}
        />

        <div className="grid grid-cols-2 gap-4">
          <Input
            label={`Volume (${region.asset})`}
            placeholder="Ex: 0.15"
            type="number"
            step="any"
            {...register('amountAsset')}
            error={errors.amountAsset?.message}
          />
          <Input
            label="Preço Executado ($)"
            placeholder="Ex: 85000"
            type="number"
            step="any"
            {...register('executedPrice')}
            error={errors.executedPrice?.message}
          />
        </div>

        <Input
          label="Anotações / Tx Hash (Opcional)"
          placeholder="Ex: Swap na Binance"
          {...register('notes')}
          error={errors.notes?.message}
        />

        <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Confirmar Operação
          </Button>
        </div>
      </form>
    </Modal>
  );
};
