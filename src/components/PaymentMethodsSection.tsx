import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CreditCard, Smartphone } from "lucide-react";
import { usePaymentMethods } from "@/hooks/usePaymentMethods";
import { PaymentMethodCard } from "./PaymentMethodCard";
import { AddPaymentMethodModal } from "./AddPaymentMethodModal";
import OptimizedSkeleton from "./OptimizedSkeleton";

export function PaymentMethodsSection() {
  const { paymentMethods, isLoading, removePaymentMethod, setDefaultPaymentMethod } = usePaymentMethods();

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CreditCard className="h-5 w-5" />
            Formas de Pagamento
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <OptimizedSkeleton type="list" count={2} />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <CreditCard className="h-5 w-5" />
          Formas de Pagamento
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Informação sobre PIX */}
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <Smartphone className="h-8 w-8 text-green-600" />
              <div>
                <div className="font-semibold text-green-900">PIX - Método Preferencial</div>
                <div className="text-sm text-green-700">
                  Pagamentos instantâneos e sem taxas adicionais
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Lista de cartões salvos */}
        {paymentMethods.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-medium text-sm text-muted-foreground">CARTÕES SALVOS</h4>
            {paymentMethods.map((method) => (
              <PaymentMethodCard
                key={method.id}
                method={method}
                onRemove={removePaymentMethod}
                onSetDefault={setDefaultPaymentMethod}
              />
            ))}
          </div>
        )}

        {/* Botão para adicionar novo cartão */}
        <div className="pt-2">
          <AddPaymentMethodModal />
        </div>

        {paymentMethods.length === 0 && (
          <div className="text-center py-8 text-muted-foreground">
            <CreditCard className="h-12 w-12 mx-auto mb-3 opacity-50" />
            <p>Nenhum método de pagamento cadastrado</p>
            <p className="text-sm">Adicione um cartão para facilitar futuras compras</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
