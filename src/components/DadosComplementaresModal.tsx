import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

interface DadosComplementaresModalProps {
  open: boolean;
  onClose: () => void;
  onComplete: () => void;
}

export function DadosComplementaresModal({ open, onClose, onComplete }: DadosComplementaresModalProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState({
    cpf: '',
    telefone: '',
    endereco: {
      cep: '',
      logradouro: '',
      numero: '',
      complemento: '',
      bairro: '',
      cidade: '',
      estado: ''
    }
  });
  const { toast } = useToast();
  const { updateProfile } = useSupabaseAuth();

  const formatCPF = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    return numbers.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
  };

  const formatTelefone = (value: string) => {
    const numbers = value.replace(/\D/g, '');
    if (numbers.length <= 10) {
      return numbers.replace(/(\d{2})(\d{4})(\d{4})/, '($1) $2-$3');
    }
    return numbers.replace(/(\d{2})(\d{5})(\d{4})/, '($1) $2-$3');
  };

  const handleInputChange = (field: string, value: string) => {
    if (field === 'cpf') {
      setFormData(prev => ({ ...prev, cpf: formatCPF(value) }));
    } else if (field === 'telefone') {
      setFormData(prev => ({ ...prev, telefone: formatTelefone(value) }));
    } else if (field.startsWith('endereco.')) {
      const enderecoField = field.split('.')[1];
      setFormData(prev => ({
        ...prev,
        endereco: { ...prev.endereco, [enderecoField]: value }
      }));
    } else {
      setFormData(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const result = await updateProfile({
        cpf: formData.cpf.replace(/\D/g, ''),
        whatsapp: formData.telefone.replace(/\D/g, ''),
        endereco_completo: formData.endereco
      });

      if (result) {
        toast({
          title: "Dados atualizados com sucesso!",
          description: "Agora você pode prosseguir com a assinatura."
        });
        onComplete();
      } else {
        throw new Error('Erro ao atualizar dados');
      }
    } catch (error: any) {
      toast({
        title: "Erro ao salvar dados",
        description: error.message || "Tente novamente.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Dados para Assinatura</DialogTitle>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cpf">CPF *</Label>
            <Input
              id="cpf"
              value={formData.cpf}
              onChange={(e) => handleInputChange('cpf', e.target.value)}
              placeholder="000.000.000-00"
              maxLength={14}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="telefone">Telefone</Label>
            <Input
              id="telefone"
              value={formData.telefone}
              onChange={(e) => handleInputChange('telefone', e.target.value)}
              placeholder="(11) 99999-9999"
              maxLength={15}
            />
          </div>

          <div className="space-y-3">
            <Label>Endereço</Label>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="CEP"
                value={formData.endereco.cep}
                onChange={(e) => handleInputChange('endereco.cep', e.target.value)}
              />
              <Input
                placeholder="Estado"
                value={formData.endereco.estado}
                onChange={(e) => handleInputChange('endereco.estado', e.target.value)}
              />
            </div>
            <Input
              placeholder="Cidade"
              value={formData.endereco.cidade}
              onChange={(e) => handleInputChange('endereco.cidade', e.target.value)}
            />
            <div className="grid grid-cols-3 gap-3">
              <Input
                placeholder="Logradouro"
                value={formData.endereco.logradouro}
                onChange={(e) => handleInputChange('endereco.logradouro', e.target.value)}
                className="col-span-2"
              />
              <Input
                placeholder="Número"
                value={formData.endereco.numero}
                onChange={(e) => handleInputChange('endereco.numero', e.target.value)}
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input
                placeholder="Bairro"
                value={formData.endereco.bairro}
                onChange={(e) => handleInputChange('endereco.bairro', e.target.value)}
              />
              <Input
                placeholder="Complemento"
                value={formData.endereco.complemento}
                onChange={(e) => handleInputChange('endereco.complemento', e.target.value)}
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isLoading}>
              {isLoading ? 'Salvando...' : 'Continuar'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}