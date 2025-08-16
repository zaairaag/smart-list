
import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/providers/AuthProvider';
import { toast } from 'sonner';

export interface PaymentMethod {
  id: string;
  user_id: string;
  mercadopago_card_id: string | null;
  last_four_digits: string;
  card_brand: string;
  expiration_month: number;
  expiration_year: number;
  cardholder_name: string;
  is_default: boolean;
  created_at: string;
  updated_at: string;
}

export function usePaymentMethods() {
  const { user } = useAuth();
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) {
      fetchPaymentMethods();
    }
  }, [user]);

  const fetchPaymentMethods = async () => {
    if (!user) return;

    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from('payment_methods')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching payment methods:', error);
        toast.error('Erro ao carregar métodos de pagamento');
        return;
      }

      if (data && Array.isArray(data)) {
        setPaymentMethods(data);
      } else {
        setPaymentMethods([]);
      }
    } catch (error) {
      console.error('Error fetching payment methods:', error);
      toast.error('Erro ao carregar métodos de pagamento');
    } finally {
      setIsLoading(false);
    }
  };

  const addPaymentMethod = async (method: Omit<PaymentMethod, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('payment_methods')
        .insert({
          ...method,
          user_id: user.id,
        })
        .select()
        .single();

      if (error) {
        console.error('Error adding payment method:', error);
        toast.error('Erro ao adicionar método de pagamento');
        return;
      }

      if (data && typeof data === 'object' && 'id' in data) {
        setPaymentMethods(prev => [data as PaymentMethod, ...prev]);
      }
      toast.success('Método de pagamento adicionado com sucesso');
      return data;
    } catch (error) {
      console.error('Error adding payment method:', error);
      toast.error('Erro ao adicionar método de pagamento');
    }
  };

  const removePaymentMethod = async (id: string) => {
    if (!user) return;

    try {
      const { error } = await supabase
        .from('payment_methods')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error removing payment method:', error);
        toast.error('Erro ao remover método de pagamento');
        return;
      }

      setPaymentMethods(prev => prev.filter(method => method.id !== id));
      toast.success('Método de pagamento removido com sucesso');
    } catch (error) {
      console.error('Error removing payment method:', error);
      toast.error('Erro ao remover método de pagamento');
    }
  };

  const setDefaultPaymentMethod = async (id: string) => {
    if (!user) return;

    try {
      // Primeiro, remove o padrão de todos os métodos
      await supabase
        .from('payment_methods')
        .update({ is_default: false })
        .eq('user_id', user.id);

      // Depois, define o novo padrão
      const { error } = await supabase
        .from('payment_methods')
        .update({ is_default: true })
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) {
        console.error('Error setting default payment method:', error);
        toast.error('Erro ao definir método padrão');
        return;
      }

      setPaymentMethods(prev => 
        prev.map(method => ({
          ...method,
          is_default: method.id === id
        }))
      );
      toast.success('Método padrão definido com sucesso');
    } catch (error) {
      console.error('Error setting default payment method:', error);
      toast.error('Erro ao definir método padrão');
    }
  };

  return {
    paymentMethods,
    isLoading,
    addPaymentMethod,
    removePaymentMethod,
    setDefaultPaymentMethod,
    refreshPaymentMethods: fetchPaymentMethods,
  };
}
