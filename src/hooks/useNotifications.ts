import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useSupabaseAuth } from '@/hooks/useSupabaseAuth';

interface NotificationData {
  tipo: 'oferta' | 'validade' | 'preco' | 'lembrete';
  titulo: string;
  mensagem: string;
  dados_extra?: any;
}

export const useNotifications = () => {
  const [unreadCount, setUnreadCount] = useState(0);
  const { user } = useSupabaseAuth();

  useEffect(() => {
    if (user) {
      fetchUnreadCount();
      subscribeToNotifications();
    }
  }, [user]);

  const fetchUnreadCount = async () => {
    if (!user) return;

    try {
      const { count, error } = await supabase
        .from('notificacoes')
        .select('*', { count: 'exact', head: true })
        .eq('user_id', user.id)
        .eq('lida', false);

      if (!error) {
        setUnreadCount(count || 0);
      }
    } catch (error) {
      console.error('Error fetching unread count:', error);
    }
  };

  const subscribeToNotifications = () => {
    if (!user) return;

    const channel = supabase
      .channel('notifications-count')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'notificacoes',
          filter: `user_id=eq.${user.id}`
        },
        () => {
          fetchUnreadCount();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const createNotification = async (notification: NotificationData) => {
    if (!user) return false;

    try {
      const { error } = await supabase
        .from('notificacoes')
        .insert({
          user_id: user.id,
          ...notification
        });

      return !error;
    } catch (error) {
      console.error('Error creating notification:', error);
      return false;
    }
  };

  const createOfferNotification = async (produto: string, preco: number, supermercado: string) => {
    return createNotification({
      tipo: 'oferta',
      titulo: 'Nova oferta disponível!',
      mensagem: `${produto} está em oferta por R$ ${preco.toFixed(2)} no ${supermercado}`,
      dados_extra: { produto, preco, supermercado }
    });
  };

  const createExpiryNotification = async (produto: string, diasRestantes: number) => {
    return createNotification({
      tipo: 'validade',
      titulo: 'Produto próximo ao vencimento',
      mensagem: `${produto} vence em ${diasRestantes} ${diasRestantes === 1 ? 'dia' : 'dias'}`,
      dados_extra: { produto, diasRestantes }
    });
  };

  const createPriceDropNotification = async (produto: string, precoAntigo: number, precoNovo: number) => {
    const economia = precoAntigo - precoNovo;
    return createNotification({
      tipo: 'preco',
      titulo: 'Preço reduzido!',
      mensagem: `${produto} teve seu preço reduzido! Economia de R$ ${economia.toFixed(2)}`,
      dados_extra: { produto, precoAntigo, precoNovo, economia }
    });
  };

  const createReminderNotification = async (titulo: string, mensagem: string) => {
    return createNotification({
      tipo: 'lembrete',
      titulo,
      mensagem,
      dados_extra: { tipo: 'lembrete_customizado' }
    });
  };

  return {
    unreadCount,
    createNotification,
    createOfferNotification,
    createExpiryNotification,
    createPriceDropNotification,
    createReminderNotification,
    refreshUnreadCount: fetchUnreadCount
  };
};