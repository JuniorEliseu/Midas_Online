import React, { useState } from 'react';
import { useFirestoreCollection } from '@/hooks/useFirestoreCollection';
import { addData, deleteData, getHouseholdId } from '@/services/db';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Select } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { Tags, Plus, Trash2, ArrowUpRight, ArrowDownRight, Tag } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import type { Category } from '@/types';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '@/services/firebase';

const categorySchema = z.object({
  name: z.string().min(2, 'Nome deve ter ao menos 2 caracteres'),
  type: z.enum(['income', 'expense', 'both']),
});

type CategoryFormValues = z.infer<typeof categorySchema>;

const COLORS = ['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899'];

export const CategoriesView: React.FC = () => {
  const { data: categoriesData } = useFirestoreCollection<Category>('categories');
  const categories = categoriesData || [];

  const [isModalOpen, setIsModalOpen] = useState(false);

  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<CategoryFormValues>({
    resolver: zodResolver(categorySchema),
    defaultValues: { type: 'expense' }
  });

  const openNewModal = () => {
    reset({ type: 'expense', name: '' });
    setIsModalOpen(true);
  };

  const onSubmit = async (data: CategoryFormValues) => {
    // Generate a random color from the predefined list
    const randomColor = COLORS[Math.floor(Math.random() * COLORS.length)];
    const payload = {
      name: data.name.trim(),
      type: data.type,
      color: randomColor,
      icon: 'Tag', // Generic icon
    };

    await addData('categories', payload);
    setIsModalOpen(false);
  };

  const checkCategoryUsage = async (catName: string): Promise<boolean> => {
    const hid = getHouseholdId();
    if (!hid) return false;

    try {
      // Check transactions
      const txRef = collection(db, `users/${hid}/transactions`);
      const txSnap = await getDocs(query(txRef, where('category', '==', catName)));
      if (!txSnap.empty) return true;

      // Check fixed expenses
      const feRef = collection(db, `users/${hid}/fixedExpenses`);
      const feSnap = await getDocs(query(feRef, where('category', '==', catName)));
      if (!feSnap.empty) return true;

      return false;
    } catch (e) {
      console.error(e);
      return false; // Safely return false if querying fails
    }
  };

  const handleDelete = async (cat: Category) => {
    if (!cat.id) return;
    
    const isUsed = await checkCategoryUsage(cat.name);

    if (isUsed) {
      const confirmUsed = window.confirm(`ATENÇÃO: A categoria "${cat.name}" já foi utilizada em lançamentos ou gastos fixos!\n\nSe você apagá-la, os relatórios antigos continuarão exibindo esse nome (o histórico não será quebrado), mas você não poderá mais usá-la em novos registros.\n\nDeseja realmente excluir esta categoria global?`);
      if (!confirmUsed) return;
    } else {
      const confirmNormal = window.confirm(`Tem certeza que deseja apagar a categoria "${cat.name}"?`);
      if (!confirmNormal) return;
    }

    await deleteData('categories', cat.id);
  };

  const incomes = categories.filter(c => c.type === 'income' || c.type === 'both');
  const expenses = categories.filter(c => c.type === 'expense' || c.type === 'both');

  const renderCategoryList = (list: Category[], title: string, icon: React.ReactNode) => (
    <Card className="p-6">
      <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
        {icon} {title} ({list.length})
      </h3>
      {list.length === 0 ? (
        <p className="text-sm text-gray-500 text-center py-6">Nenhuma categoria cadastrada.</p>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {list.map(cat => (
            <div key={cat.id} className="flex items-center justify-between p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-800 group hover:border-gray-300 dark:hover:border-gray-600 transition-colors">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center text-white font-bold shadow-sm" style={{ backgroundColor: cat.color }}>
                  {cat.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p className="text-sm font-semibold text-gray-900 dark:text-gray-100">{cat.name}</p>
                </div>
              </div>
              <button 
                onClick={() => handleDelete(cat)}
                className="p-1.5 text-gray-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-900/20 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                title="Apagar Categoria"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  );

  return (
    <div className="space-y-8 pb-12 animate-in fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Tags className="w-7 h-7 text-indigo-500" />
            Categorias Globais
          </h2>
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            Gerencie as categorias de despesas e receitas usadas em toda a aplicação.
          </p>
        </div>
        <Button onClick={openNewModal} variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
          Nova Categoria
        </Button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        {renderCategoryList(expenses, "Categorias de Saída (Despesas)", <ArrowDownRight className="w-5 h-5 text-rose-500" />)}
        {renderCategoryList(incomes, "Categorias de Entrada (Receitas)", <ArrowUpRight className="w-5 h-5 text-emerald-500" />)}
      </div>

      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Nova Categoria">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <Input 
            label="Nome da Categoria" 
            placeholder="Ex: Moradia, Salário..." 
            {...register('name')} 
            error={errors.name?.message} 
          />
          
          <Select 
            label="Tipo de Categoria" 
            options={[
              { value: 'expense', label: 'Saída (Despesa / Gasto)' },
              { value: 'income', label: 'Entrada (Receita)' },
              { value: 'both', label: 'Ambos (Entrada e Saída)' },
            ]} 
            {...register('type')} 
            error={errors.type?.message} 
          />
          
          <div className="pt-4 flex justify-end gap-3">
            <Button type="button" variant="ghost" onClick={() => setIsModalOpen(false)}>Cancelar</Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting}>Criar Categoria</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
