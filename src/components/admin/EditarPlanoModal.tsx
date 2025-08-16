import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { toast } from 'sonner';
import { Package, DollarSign, Loader2 } from 'lucide-react';
import { SubscriptionPlan, CreateSubscriptionPlan, UpdateSubscriptionPlan } from '@/services/planService';

interface EditarPlanoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: CreateSubscriptionPlan | UpdateSubscriptionPlan) => Promise<void>;
  plano?: SubscriptionPlan | null;
}

export function EditarPlanoModal({ isOpen, onClose, onSave, plano }: EditarPlanoModalProps) {
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Salvando...');
  
  // Dados básicos
  const [nome, setNome] = useState('');
  const [preco, setPreco] = useState('');
  
  // Destacado e flags
  const [isPopular, setIsPopular] = useState(false);
  const [posicao, setPosicao] = useState('0');
  const [ativo, setAtivo] = useState(true);

  useEffect(() => {
    if (plano) {
      setNome(plano.name || '');
      setPreco(plano.price?.toString() || '');
      setIsPopular(plano.is_popular || false);
      setPosicao(plano.position?.toString() || '0');
      setAtivo(plano.active ?? true);
    } else {
      // Reset para novo plano
      setNome('');
      setPreco('');
      setIsPopular(false);
      setPosicao('0');
      setAtivo(true);
    }
  }, [plano]);

  const handleSave = async () => {
    if (!nome || !preco) {
      toast.error('Nome e preço são obrigatórios');
      return;
    }

    const precoNum = parseFloat(preco);
    if (isNaN(precoNum) || precoNum <= 0) {
      toast.error('Preço deve ser um número válido maior que zero');
      return;
    }

    setLoading(true);
    try {
      // Não enviar 'id' no payload de atualização/criação; o ID é passado separadamente quando necessário
      const dadosPlano = {
        name: nome,
        price: precoNum,
        is_popular: isPopular,
        position: parseInt(posicao) || 0,
        active: ativo,
      } as Partial<SubscriptionPlan>;
      setLoadingMessage('Salvando...');

      // Delegar salvamento para o onSave (página usa o hook useSubscriptionPlans)
      await onSave(dadosPlano as CreateSubscriptionPlan | UpdateSubscriptionPlan);

      toast.success(plano ? 'Plano atualizado com sucesso!' : 'Plano criado com sucesso!');
      onClose();
    } catch (error) {
      console.error('Erro ao salvar plano:', error);
      const errorMessage = error instanceof Error ? error.message : 'Erro ao salvar plano';
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Modal simplificado não usa rótulos de intervalo/recorrência

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5" />
              {plano ? 'Editar Plano' : 'Criar Novo Plano'}
            </div>
          </DialogTitle>
          <DialogDescription>
            Defina os campos básicos do plano de assinatura
          </DialogDescription>
        </DialogHeader>

        <div className="w-full space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="nome">Nome do Plano *</Label>
              <Input
                id="nome"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder="Ex: Plano Premium"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="preco">Preço (R$) *</Label>
              <div className="relative">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="preco"
                  type="number"
                  step="0.01"
                  value={preco}
                  onChange={(e) => setPreco(e.target.value)}
                  placeholder="29.90"
                  className="pl-10"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between p-4 border rounded-lg">
            <div className="space-y-0.5">
              <Label htmlFor="popular">Marcar como Popular</Label>
              <p className="text-sm text-muted-foreground">
                Destaca o plano com uma badge especial
              </p>
            </div>
            <Switch
              id="popular"
              checked={isPopular}
              onCheckedChange={setIsPopular}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="posicao">Ordem de Exibição</Label>
              <Input
                id="posicao"
                type="number"
                min="0"
                value={posicao}
                onChange={(e) => setPosicao(e.target.value)}
                placeholder="0"
              />
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <Label htmlFor="ativo">Plano Ativo</Label>
              <Switch
                id="ativo"
                checked={ativo}
                onCheckedChange={setAtivo}
              />
            </div>
          </div>
        </div>

        <DialogFooter className="flex justify-between">
          <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button onClick={handleSave} disabled={loading}>
            {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            {loading ? loadingMessage : plano ? 'Salvar Alterações' : 'Criar Plano'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
