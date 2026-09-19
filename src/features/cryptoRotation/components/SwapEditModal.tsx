import React, { useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import type { RotationSwap } from '../types';
import type { Account } from '@/types';

interface SwapEditModalProps {
  isOpen: boolean;
  onClose: () => void;
  swap?: RotationSwap | null;
  accounts: Account[];
  onConfirmEdit: (updatedSwap: Partial<RotationSwap>) => Promise<void>;
}

export const SwapEditModal: React.FC<SwapEditModalProps> = ({
  isOpen,
  onClose,
  swap,
  accounts,
  onConfirmEdit,
}) => {
  const [fromAsset, setFromAsset] = useState(swap?.fromAsset ?? '');
  const [toAsset, setToAsset] = useState(swap?.toAsset ?? '');
  const [amountSent, setAmountSent] = useState(swap?.amountSent?.toString() ?? '');
  const [amountReceived, setAmountReceived] = useState(swap?.amountReceived?.toString() ?? '');
  const [feeUSD, setFeeUSD] = useState(swap?.feeUSD?.toString() ?? '0');
  const [slippagePercent, setSlippagePercent] = useState(swap?.slippagePercent?.toString() ?? '0');
  const [notes, setNotes] = useState(swap?.notes ?? '');
  const [destinationAccountId, setDestinationAccountId] = useState(swap?.destinationAccountId ?? '');

  // Sync form fields whenever the selected swap changes
  React.useEffect(() => {
    if (swap) {
      setFromAsset(swap.fromAsset ?? '');
      setToAsset(swap.toAsset ?? '');
      setAmountSent(swap.amountSent?.toString() ?? '');
      setAmountReceived(swap.amountReceived?.toString() ?? '');
      setFeeUSD(swap.feeUSD?.toString() ?? '0');
      setSlippagePercent(swap.slippagePercent?.toString() ?? '0');
      setNotes(swap.notes ?? '');
      setDestinationAccountId(swap.destinationAccountId ?? '');
    }
  }, [swap]);

  // Do not render anything when modal is closed or no swap is selected
  if (!isOpen || !swap) return null;

  const cryptoAccounts = accounts.filter((a) => a.type === 'cripto' && a.cryptoBalances);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const updated: Partial<RotationSwap> = {
      fromAsset,
      toAsset,
      amountSent: parseFloat(amountSent),
      amountReceived: parseFloat(amountReceived),
      feeUSD: parseFloat(feeUSD),
      slippagePercent: parseFloat(slippagePercent),
      notes,
      destinationAccountId: destinationAccountId || undefined,
    };
    await onConfirmEdit(updated);
    onClose();
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Editar Swap">
      <form onSubmit={handleSubmit} className="space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
        <div>
          <label className="block font-bold mb-1">From Asset</label>
          <Input value={fromAsset} onChange={(e) => setFromAsset(e.target.value)} required />
        </div>
        <div>
          <label className="block font-bold mb-1">To Asset</label>
          <Input value={toAsset} onChange={(e) => setToAsset(e.target.value)} required />
        </div>
        <div>
          <label className="block font-bold mb-1">Amount Sent</label>
          <Input type="number" step="any" value={amountSent} onChange={(e) => setAmountSent(e.target.value)} required />
        </div>
        <div>
          <label className="block font-bold mb-1">Amount Received</label>
          <Input type="number" step="any" value={amountReceived} onChange={(e) => setAmountReceived(e.target.value)} required />
        </div>
        <div>
          <label className="block font-bold mb-1">Fee (USD)</label>
          <Input type="number" step="any" value={feeUSD} onChange={(e) => setFeeUSD(e.target.value)} />
        </div>
        <div>
          <label className="block font-bold mb-1">Slippage %</label>
          <Input type="number" step="any" value={slippagePercent} onChange={(e) => setSlippagePercent(e.target.value)} />
        </div>
        <div>
          <label className="block font-bold mb-1">Notes</label>
          <Input value={notes} onChange={(e) => setNotes(e.target.value)} />
        </div>
        <div>
          <label className="block font-bold mb-1">Destination Account (optional)</label>
          <Select
            value={destinationAccountId}
            onChange={(e) => setDestinationAccountId(e.target.value)}
            options={cryptoAccounts.map((acc) => ({ value: acc.id!, label: acc.name }))}
            placeholder="Selecione conta"
          />
        </div>
        <div className="flex justify-end gap-2 pt-3 border-t border-gray-100 dark:border-gray-800">
          <Button type="button" variant="outline" onClick={onClose}>Cancelar</Button>
          <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white font-bold">Salvar Alterações</Button>
        </div>
      </form>
    </Modal>
  );
};
