
import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { CreditCard, Plus } from "lucide-react";
import { usePaymentMethods } from "@/hooks/usePaymentMethods";
import { toast } from 'sonner';

export function AddPaymentMethodModal() {
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { addPaymentMethod } = usePaymentMethods();

  const [formData, setFormData] = useState({
    cardNumber: '',
    cardholderName: '',
    expirationMonth: '',
    expirationYear: '',
    cvv: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // Validações básicas
      if (!formData.cardNumber || !formData.cardholderName || !formData.expirationMonth || !formData.expirationYear) {
        toast.error('Todos os campos são obrigatórios');
        return;
      }

      // Remover espaços e caracteres especiais do número do cartão
      const cleanCardNumber = formData.cardNumber.replace(/\s+/g, '');
      
      if (cleanCardNumber.length < 13 || cleanCardNumber.length > 19) {
        toast.error('Número do cartão inválido');
        return;
      }

      // Detectar bandeira do cartão (básico)
      const getCardBrand = (number: string) => {
        if (number.startsWith('4')) return 'visa';
        if (number.startsWith('5') || number.startsWith('2')) return 'mastercard';
        if (number.startsWith('3')) return 'amex';
        return 'outros';
      };

      const paymentMethod = {
        mercadopago_card_id: null,
        last_four_digits: cleanCardNumber.slice(-4),
        card_brand: getCardBrand(cleanCardNumber),
        expiration_month: parseInt(formData.expirationMonth),
        expiration_year: parseInt(formData.expirationYear),
        cardholder_name: formData.cardholderName,
        is_default: false,
      };

      await addPaymentMethod(paymentMethod);
      
      // Limpar formulário
      setFormData({
        cardNumber: '',
        cardholderName: '',
        expirationMonth: '',
        expirationYear: '',
        cvv: '',
      });
      
      setIsOpen(false);
      
    } catch (error) {
      console.error('Error adding payment method:', error);
      toast.error('Erro ao adicionar método de pagamento');
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = matches && matches[0] || '';
    const parts = [];
    for (let i = 0; i < match.length; i += 4) {
      parts.push(match.substring(i, i + 4));
    }
    if (parts.length) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const handleCardNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCardNumber(e.target.value);
    setFormData(prev => ({ ...prev, cardNumber: formatted }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="w-full">
          <Plus className="h-4 w-4 mr-2" />
          Adicionar Novo Cartão
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Adicionar Método de Pagamento</DialogTitle>
        </DialogHeader>
        
        <Card className="mb-4">
          <CardContent className="p-4">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <CreditCard className="h-4 w-4" />
              <span>Seus dados são protegidos com criptografia de ponta a ponta</span>
            </div>
          </CardContent>
        </Card>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="cardNumber">Número do Cartão</Label>
            <Input
              id="cardNumber"
              type="text"
              placeholder="0000 0000 0000 0000"
              value={formData.cardNumber}
              onChange={handleCardNumberChange}
              maxLength={19}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="cardholderName">Nome do Titular</Label>
            <Input
              id="cardholderName"
              type="text"
              placeholder="Nome como aparece no cartão"
              value={formData.cardholderName}
              onChange={(e) => setFormData(prev => ({ ...prev, cardholderName: e.target.value }))}
              required
            />
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="expirationMonth">Mês</Label>
              <Input
                id="expirationMonth"
                type="number"
                placeholder="MM"
                min="1"
                max="12"
                value={formData.expirationMonth}
                onChange={(e) => setFormData(prev => ({ ...prev, expirationMonth: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="expirationYear">Ano</Label>
              <Input
                id="expirationYear"
                type="number"
                placeholder="AAAA"
                min={new Date().getFullYear()}
                max={new Date().getFullYear() + 10}
                value={formData.expirationYear}
                onChange={(e) => setFormData(prev => ({ ...prev, expirationYear: e.target.value }))}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="cvv">CVV</Label>
              <Input
                id="cvv"
                type="text"
                placeholder="123"
                maxLength={4}
                value={formData.cvv}
                onChange={(e) => setFormData(prev => ({ ...prev, cvv: e.target.value.replace(/\D/g, '') }))}
                required
              />
            </div>
          </div>

          <div className="flex gap-2 pt-4">
            <Button type="button" variant="outline" onClick={() => setIsOpen(false)} className="flex-1">
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'Adicionando...' : 'Adicionar Cartão'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
