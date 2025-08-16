import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { CreditCard, Clock, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";
import { planService } from '@/services/planService';
import type { SubscriptionPlan } from '@/services/planService';

interface ReativarContaModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (tipo: 'premium' | 'trial_extension', dados: any) => void;
  loading?: boolean;
  usuarioNome?: string;
}

export function ReativarContaModal({ 
  open, 
  onClose, 
  onConfirm, 
  loading = false,
  usuarioNome = "este usuário"
}: ReativarContaModalProps) {
  const [tipoReativacao, setTipoReativacao] = useState<'premium' | 'trial_extension'>('trial_extension');
  const [diasAdicionais, setDiasAdicionais] = useState('7');
  const [planoSelecionado, setPlanoSelecionado] = useState('');
  const [planos, setPlanos] = useState<SubscriptionPlan[]>([]);
  const [carregandoPlanos, setCarregandoPlanos] = useState(false);

  // Buscar planos ativos do backend
  useEffect(() => {
    const carregarPlanos = async () => {
      if (!open) return;
      
      setCarregandoPlanos(true);
      try {
        const result = await planService.getActivePlans();
        if (result.data) {
          setPlanos(result.data);
          // Selecionar o primeiro plano como padrão
          if (result.data.length > 0 && !planoSelecionado) {
            setPlanoSelecionado(result.data[0].id);
          }
        }
      } catch (error) {
        console.error('Erro ao carregar planos:', error);
      } finally {
        setCarregandoPlanos(false);
      }
    };

    carregarPlanos();
  }, [open, planoSelecionado]);

  const handleConfirm = () => {
    if (tipoReativacao === 'premium') {
      onConfirm('premium', { 
        plan_name: planoSelecionado,
        subscription_status: 'premium',
        account_status: 'active'
      });
    } else {
      onConfirm('trial_extension', { 
        dias_adicionais: parseInt(diasAdicionais),
        account_status: 'active'
      });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Reativar Conta</DialogTitle>
          <DialogDescription>
            Escolha como deseja reativar a conta de {usuarioNome}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <RadioGroup value={tipoReativacao} onValueChange={(value: any) => setTipoReativacao(value)}>
            <div className="space-y-3">
              {/* Opção de Extensão de Trial */}
              <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                   onClick={() => setTipoReativacao('trial_extension')}>
                <RadioGroupItem value="trial_extension" id="trial_extension" />
                <div className="flex-1">
                  <Label htmlFor="trial_extension" className="flex items-center gap-2 cursor-pointer">
                    <Clock className="h-4 w-4" />
                    <span className="font-medium">Conceder dias adicionais de trial</span>
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Adiciona dias extras ao período de teste do usuário
                  </p>
                  
                  {tipoReativacao === 'trial_extension' && (
                    <div className="mt-3">
                      <Label htmlFor="dias" className="text-sm">Dias a adicionar</Label>
                      <Select value={diasAdicionais} onValueChange={setDiasAdicionais}>
                        <SelectTrigger id="dias" className="w-full mt-1">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="7">7 dias</SelectItem>
                          <SelectItem value="15">15 dias</SelectItem>
                          <SelectItem value="30">30 dias</SelectItem>
                          <SelectItem value="60">60 dias</SelectItem>
                          <SelectItem value="90">90 dias</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>

              {/* Opção de Plano Pago */}
              <div className="flex items-start space-x-3 p-3 border rounded-lg hover:bg-muted/50 cursor-pointer"
                   onClick={() => setTipoReativacao('premium')}>
                <RadioGroupItem value="premium" id="premium" />
                <div className="flex-1">
                  <Label htmlFor="premium" className="flex items-center gap-2 cursor-pointer">
                    <CreditCard className="h-4 w-4" />
                    <span className="font-medium">Migrar para plano pago</span>
                  </Label>
                  <p className="text-sm text-muted-foreground mt-1">
                    Ativa uma assinatura premium para o usuário
                  </p>
                  
                  {tipoReativacao === 'premium' && (
                    <div className="mt-3">
                      <Label htmlFor="plano" className="text-sm">Selecione o plano</Label>
                      <Select 
                        value={planoSelecionado} 
                        onValueChange={setPlanoSelecionado}
                        disabled={carregandoPlanos || planos.length === 0}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder={carregandoPlanos ? "Carregando planos..." : "Escolha um plano"} />
                        </SelectTrigger>
                        <SelectContent>
                          {planos.map(plano => (
                            <SelectItem key={plano.id} value={plano.id}>
                              <div className="flex justify-between items-center w-full">
                                <span>{plano.name}</span>
                                <span className="text-sm text-muted-foreground ml-2">
                                  R$ {plano.price.toFixed(2).replace('.', ',')}/{plano.interval === 'year' ? 'ano' : 'mês'}
                                </span>
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {planos.length === 0 && !carregandoPlanos && (
                        <p className="text-sm text-yellow-600 mt-2">
                          Nenhum plano ativo disponível. Configure os planos em Gestão de Planos.
                        </p>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </RadioGroup>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              Esta ação irá reativar imediatamente a conta do usuário e será registrada nos logs de auditoria.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            onClick={handleConfirm} 
            disabled={loading || carregandoPlanos || (tipoReativacao === 'premium' && !planoSelecionado)}
          >
            {loading ? 'Processando...' : 'Confirmar Reativação'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
