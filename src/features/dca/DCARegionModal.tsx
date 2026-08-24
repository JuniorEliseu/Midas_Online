import React from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '@/components/ui/Modal';
import { Input, Select } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import type { DCARegion } from '@/types';
import { useAppStore } from '@/store/useAppStore';

const regionSchema = z.object({
  asset: z.string().min(1, 'Selecione o ativo'),
  minPrice: z.string().min(1, 'Informe o preço mínimo'),
  maxPrice: z.string().min(1, 'Informe o preço máximo'),
  percentage: z.string().optional(),
});

type RegionFormValues = z.infer<typeof regionSchema>;

interface DCARegionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: RegionFormValues) => Promise<void>;
  defaultAsset?: string;
  regionToEdit?: DCARegion | null;
}

export const DCARegionModal: React.FC<DCARegionModalProps> = ({ isOpen, onClose, onSubmit, defaultAsset = 'BTC', regionToEdit }) => {
  const { customCryptos } = useAppStore();
  const { register, handleSubmit, formState: { errors, isSubmitting }, watch, reset } = useForm<RegionFormValues>({
    resolver: zodResolver(regionSchema),
    defaultValues: {
      asset: regionToEdit?.asset || defaultAsset,
      percentage: regionToEdit?.percentage?.toString() || '10',
      minPrice: regionToEdit?.minPrice?.toString() || '',
      maxPrice: regionToEdit?.maxPrice?.toString() || '',
    }
  });

  React.useEffect(() => {
    if (isOpen) {
      if (regionToEdit) {
        reset({
          asset: regionToEdit.asset,
          minPrice: regionToEdit.minPrice.toString(),
          maxPrice: regionToEdit.maxPrice.toString(),
          percentage: regionToEdit.percentage?.toString() || '0'
        });
      } else {
        reset({
          asset: defaultAsset,
          minPrice: '',
          maxPrice: '',
          percentage: '10'
        });
      }
    }
  }, [isOpen, regionToEdit, defaultAsset, reset]);

  const handleFormSubmit = async (data: RegionFormValues) => {
    await onSubmit(data);
    reset();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title={regionToEdit ? "Editar Região de DCA" : "Configurar Região de DCA"}>
      <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <Select
            label="Ativo Monitorado"
            {...register('asset')}
            options={[
              { value: 'BTC', label: 'BTC - Bitcoin' },
              { value: 'ETH', label: 'ETH - Ethereum' },
              { value: 'SOL', label: 'SOL - Solana' },
              ...customCryptos.filter(c => !['BTC', 'ETH', 'SOL', 'USDC'].includes(c.symbol)).map(c => ({ value: c.symbol, label: `${c.symbol} - ${c.name}` }))
            ]}
            error={errors.asset?.message}
          />
          <Input
            label="Alvo de Caixa (USDC) nesta região (%)"
            placeholder="Ex: 20"
            type="number"
            step="any"
            {...register('percentage')}
            error={errors.percentage?.message}
            helperText="Quantos % da conta deverá ser convertido/mantido em USDC caso o preço atinja esta região."
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Input
            label="Preço Mínimo ($)"
            placeholder="Ex: 80000"
            type="number"
            step="any"
            {...register('minPrice')}
            error={errors.minPrice?.message}
          />
          <Input
            label="Preço Máximo ($)"
            placeholder="Ex: 90000"
            type="number"
            step="any"
            {...register('maxPrice')}
            error={errors.maxPrice?.message}
          />
        </div>


        <div className="flex justify-end gap-3 pt-4 mt-6 border-t border-gray-200 dark:border-gray-800">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" variant="primary" isLoading={isSubmitting}>
            Salvar Região
          </Button>
        </div>
      </form>
    </Modal>
  );
};
