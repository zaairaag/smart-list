import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { calculatePotentialEconomy, calculateUserEconomy, UserEconomyData } from '@/services/economyService';
import { Oferta } from '@/services/produtoService';

// Hook genérico para cálculos de economia de ofertas
export function useOfferEconomyCalculation(ofertas: Oferta[]) {
  const potencialEconomia = useMemo(() => {
    return calculatePotentialEconomy(ofertas);
  }, [ofertas]);
  
  return {
    potencialEconomia
  };
}

// Hook para cálculo de economia de usuários individuais
export function useUserEconomyCalculation(userId: string) {
  const { data: economyData, isLoading } = useQuery({
    queryKey: ['user-economy', userId],
    queryFn: () => calculateUserEconomy(userId),
    enabled: !!userId,
    refetchOnWindowFocus: false,
    staleTime: 2 * 60 * 1000, // 2 minutos
  });

  return {
    economyData,
    isLoading
  };
}

// Hook para cálculo de economia de múltiplos usuários
export function useMultipleUsersEconomyCalculation<T extends { user_id: string }>(
  users: T[]
) {
  const { data: economyData, isLoading } = useQuery({
    queryKey: ['users-economy', users.map(u => u.user_id)],
    queryFn: async () => {
      if (users.length === 0) return [];

      const promises = users.map(async user => {
        const economy = await calculateUserEconomy(user.user_id);
        return {
          user_id: user.user_id,
          economy
        };
      });

      return Promise.all(promises);
    },
    enabled: users.length > 0,
    refetchOnWindowFocus: false,
    staleTime: 2 * 60 * 1000, // 2 minutos
  });

  const usersWithEconomy = useMemo(() => {
    return users.map(user => {
      const userEconomyData = economyData?.find(d => d.user_id === user.user_id);
      
      return {
        ...user,
        economia_calculada: userEconomyData?.economy || {
          economiaReal: 0,
          totalItens: 0,
          valorEstimadoTotal: 0,
          valorRealTotal: 0,
          numeroListas: 0
        } as UserEconomyData
      };
    });
  }, [users, economyData]);

  return {
    usersWithEconomy,
    isLoading: isLoading && users.length > 0
  };
}

// Adicionar o novo hook ao final do arquivo
export { useCombinedEconomyCalculation } from './useCombinedEconomyCalculation';
