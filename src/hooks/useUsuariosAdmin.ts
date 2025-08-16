import { useQuery, useQueryClient } from '@tanstack/react-query';
import { usuariosService } from '@/services/usuariosService';
import { supabase } from '@/integrations/supabase/client';
import { useEffect } from 'react';

interface UseUsuariosAdminParams {
  busca?: string;
  status?: string;
}

export function useUsuariosAdmin(params: UseUsuariosAdminParams = {}) {
  const queryClient = useQueryClient();

  // Listener de realtime para sincronização automática
  useEffect(() => {
    const channel = supabase
      .channel('admin-profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles'
        },
        (payload) => {
          console.log('🔄 Perfil de usuário atualizado (Admin):', payload);
          // Invalidar cache para recarregar dados atualizados
          queryClient.invalidateQueries({ queryKey: ['usuarios-admin'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery({
    queryKey: ['usuarios-admin', params],
    queryFn: () => usuariosService.listarUsuarios(params),
    refetchOnWindowFocus: false,
    staleTime: 0, // Forçar refetch para garantir dados atualizados
    gcTime: 0, // Não manter cache
    retry: 3, // Tentar novamente se falhar
  });
}