import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertTriangle, User, Shield, Ban } from "lucide-react";

interface ConfirmacaoAdminModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  titulo: string;
  descricao: string;
  tipo: 'subscription' | 'profile' | 'account_status';
  usuario?: {
    display_name?: string;
    user_email?: string;
  };
  detalhes?: {
    valorAnterior?: string;
    valorNovo?: string;
    motivo?: string;
  };
  loading?: boolean;
}

const getIconByType = (tipo: string) => {
  switch (tipo) {
    case 'subscription':
      return <Shield className="h-5 w-5 text-warning" />;
    case 'account_status':
      return <Ban className="h-5 w-5 text-destructive" />;
    default:
      return <User className="h-5 w-5 text-primary" />;
  }
};

const getAlertVariant = (tipo: string) => {
  switch (tipo) {
    case 'account_status':
      return 'destructive';
    case 'subscription':
      return 'default';
    default:
      return 'default';
  }
};

export function ConfirmacaoAdminModal({ 
  open, 
  onClose, 
  onConfirm, 
  titulo, 
  descricao, 
  tipo,
  usuario,
  detalhes,
  loading = false
}: ConfirmacaoAdminModalProps) {
  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {getIconByType(tipo)}
            {titulo}
          </DialogTitle>
          <DialogDescription>
            {descricao}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {usuario && (
            <div className="bg-muted p-3 rounded-lg">
              <p className="font-medium">{usuario.display_name || 'Nome não disponível'}</p>
              <p className="text-sm text-muted-foreground">{usuario.user_email}</p>
            </div>
          )}

          {detalhes && (
            <div className="space-y-2">
              {detalhes.valorAnterior && (
                <div className="text-sm">
                  <span className="font-medium">De:</span> {detalhes.valorAnterior}
                </div>
              )}
              {detalhes.valorNovo && (
                <div className="text-sm">
                  <span className="font-medium">Para:</span> {detalhes.valorNovo}
                </div>
              )}
              {detalhes.motivo && (
                <div className="text-sm">
                  <span className="font-medium">Motivo:</span> {detalhes.motivo}
                </div>
              )}
            </div>
          )}

          <Alert variant={getAlertVariant(tipo)}>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              Esta ação será registrada nos logs de auditoria e não pode ser desfeita automaticamente.
            </AlertDescription>
          </Alert>
        </div>

        <DialogFooter>
          <Button 
            variant="outline" 
            onClick={onClose}
            disabled={loading}
          >
            Cancelar
          </Button>
          <Button 
            onClick={onConfirm}
            disabled={loading}
            variant={tipo === 'account_status' ? 'destructive' : 'default'}
          >
            {loading ? 'Processando...' : 'Confirmar'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}