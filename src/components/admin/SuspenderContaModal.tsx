import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { AlertTriangle, Ban, AlertCircle } from 'lucide-react';
import { Alert, AlertDescription } from "@/components/ui/alert";

interface SuspenderContaModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (tipo: 'suspend' | 'ban', motivo: string) => void;
  tipo: 'suspend' | 'ban';
  loading?: boolean;
  usuarioNome?: string;
}

export function SuspenderContaModal({ 
  open, 
  onClose, 
  onConfirm, 
  tipo,
  loading = false,
  usuarioNome = "este usuário"
}: SuspenderContaModalProps) {
  const [motivo, setMotivo] = useState('');
  const [error, setError] = useState('');

  const isBan = tipo === 'ban';
  const titulo = isBan ? 'Banir Conta' : 'Suspender Conta';
  const acao = isBan ? 'banir' : 'suspender';
  const Icon = isBan ? Ban : AlertTriangle;
  const buttonVariant = isBan ? 'destructive' : 'default';

  const motivosSugeridos = isBan ? [
    'Violação dos termos de uso',
    'Comportamento abusivo',
    'Fraude ou atividade suspeita',
    'Spam ou conteúdo inapropriado',
    'Múltiplas violações de políticas'
  ] : [
    'Pagamento pendente',
    'Revisão de conta',
    'Solicitação do usuário',
    'Verificação de segurança',
    'Manutenção administrativa'
  ];

  const handleConfirm = () => {
    if (!motivo.trim()) {
      setError('Por favor, informe o motivo da ação');
      return;
    }
    
    if (motivo.trim().length < 10) {
      setError('O motivo deve ter pelo menos 10 caracteres');
      return;
    }

    onConfirm(tipo, motivo.trim());
  };

  const handleMotivoSugerido = (motivoSugerido: string) => {
    setMotivo(motivoSugerido);
    setError('');
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[550px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Icon className="h-5 w-5" />
            {titulo}
          </DialogTitle>
          <DialogDescription>
            Você está prestes a {acao} a conta de {usuarioNome}.
            {isBan && ' Esta ação é permanente e impedirá o acesso completo ao sistema.'}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="motivo" className="required">
              Motivo da {isBan ? 'banimento' : 'suspensão'} *
            </Label>
            <Textarea
              id="motivo"
              placeholder={`Descreva o motivo para ${acao} esta conta...`}
              value={motivo}
              onChange={(e) => {
                setMotivo(e.target.value);
                setError('');
              }}
              className={`min-h-[100px] ${error ? 'border-red-500' : ''}`}
            />
            {error && (
              <p className="text-sm text-red-500">{error}</p>
            )}
            
            <div className="mt-3">
              <p className="text-sm text-muted-foreground mb-2">Motivos sugeridos:</p>
              <div className="flex flex-wrap gap-2">
                {motivosSugeridos.map((sugestao) => (
                  <Button
                    key={sugestao}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleMotivoSugerido(sugestao)}
                  >
                    {sugestao}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <Alert variant={isBan ? "destructive" : "default"}>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <div className="space-y-1">
                <p className="font-medium">
                  {isBan ? 'Atenção: Banimento permanente!' : 'Esta ação irá:'}
                </p>
                <ul className="list-disc list-inside text-sm space-y-1">
                  {isBan ? (
                    <>
                      <li>Bloquear permanentemente o acesso do usuário</li>
                      <li>Cancelar qualquer assinatura ativa</li>
                      <li>Impedir novas tentativas de login</li>
                      <li>Registrar a ação nos logs de auditoria</li>
                    </>
                  ) : (
                    <>
                      <li>Suspender temporariamente o acesso do usuário</li>
                      <li>Manter os dados e assinatura (se houver)</li>
                      <li>Permitir reativação futura da conta</li>
                      <li>Registrar a ação nos logs de auditoria</li>
                    </>
                  )}
                </ul>
                <p className="text-sm mt-2">
                  O motivo será registrado e ficará visível no perfil do usuário.
                </p>
              </div>
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={loading}>
            Cancelar
          </Button>
          <Button 
            variant={buttonVariant}
            onClick={handleConfirm} 
            disabled={loading || !motivo.trim()}
          >
            {loading ? `${isBan ? 'Banindo' : 'Suspendendo'}...` : `Confirmar ${isBan ? 'Banimento' : 'Suspensão'}`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
