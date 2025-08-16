import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { AlertTriangle, Package, Store } from "lucide-react";

interface ConfirmacaoMudancasModalProps {
  open: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  mudancasProduto: Array<{ campo: string; valorOriginal: any; valorNovo: any }>;
  outrasOfertas: Array<{ id: string; supermercados: { nome: string } }>;
  getFieldLabel: (campo: string) => string;
}

export function ConfirmacaoMudancasModal({
  open,
  onConfirm,
  onCancel,
  mudancasProduto,
  outrasOfertas,
  getFieldLabel
}: ConfirmacaoMudancasModalProps) {
  return (
    <AlertDialog open={open}>
      <AlertDialogContent className="max-w-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-warning" />
            Confirmar Alterações no Produto
          </AlertDialogTitle>
          <AlertDialogDescription>
            Você está alterando dados do produto. Essa mudança afetará todas as ofertas existentes deste produto.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-4">
          {/* Mudanças detectadas */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Package className="h-4 w-4" />
                Alterações Detectadas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {mudancasProduto.map(({ campo, valorOriginal, valorNovo }) => (
                <div key={campo} className="grid grid-cols-3 gap-2 text-sm">
                  <div className="font-medium">{getFieldLabel(campo)}:</div>
                  <div className="text-muted-foreground">
                    {valorOriginal || <em>vazio</em>}
                  </div>
                  <div className="font-medium text-foreground">
                    → {valorNovo || <em>vazio</em>}
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Outras ofertas afetadas */}
          {outrasOfertas.length > 0 && (
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Store className="h-4 w-4" />
                  Outras Ofertas Afetadas ({outrasOfertas.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex flex-wrap gap-2">
                  {outrasOfertas.slice(0, 5).map((oferta) => (
                    <Badge key={oferta.id} variant="secondary">
                      {oferta.supermercados?.nome || 'Supermercado'}
                    </Badge>
                  ))}
                  {outrasOfertas.length > 5 && (
                    <Badge variant="outline">
                      +{outrasOfertas.length - 5} mais
                    </Badge>
                  )}
                </div>
                <p className="text-xs text-muted-foreground mt-2">
                  Todas essas ofertas serão atualizadas com as novas informações do produto.
                </p>
              </CardContent>
            </Card>
          )}

          <div className="bg-muted/50 p-3 rounded-lg">
            <p className="text-sm text-muted-foreground">
              <strong>Atenção:</strong> Esta ação irá atualizar o produto e depois a oferta. 
              As mudanças são permanentes e afetarão todas as ofertas vinculadas a este produto.
            </p>
          </div>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel onClick={onCancel}>
            Cancelar
          </AlertDialogCancel>
          <AlertDialogAction onClick={onConfirm}>
            Confirmar Alterações
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}