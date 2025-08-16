import { useState, useEffect } from 'react';
import { useAuth } from '@/providers/AuthProvider';
import { profileService, UserProfile, UpdateProfileData } from '@/services/profileService';
import { supabase } from '@/integrations/supabase/client';

export interface UseProfileReturn {
  profile: UserProfile | null;
  isLoading: boolean;
  error: string | null;
  updateProfile: (data: UpdateProfileData) => Promise<boolean>;
  refreshProfile: () => Promise<void>;
}

export function useProfile(): UseProfileReturn {
  const { user } = useAuth();
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Carregar perfil inicial
  const loadProfile = async () => {
    if (!user) {
      setProfile(null);
      setIsLoading(false);
      return;
    }

    try {
      setIsLoading(true);
      setError(null);
      
      const result = await profileService.getCurrentUserProfile();
      
      if (result.error) {
        console.error('Erro no profileService:', result.error);
        setError(result.error.message || 'Erro ao carregar perfil');
      } else {
        setProfile(result.data);
      }
    } catch (err) {
      console.error('Erro ao carregar perfil:', err);
      setError('Erro inesperado ao carregar perfil');
    } finally {
      setIsLoading(false);
    }
  };

  // Atualizar perfil
  const updateProfile = async (data: UpdateProfileData): Promise<boolean> => {
    console.log('🔄 useProfile: INÍCIO updateProfile:', data);
    
    try {
      setError(null);
      console.log('📞 useProfile: Chamando profileService.updateCurrentUserProfile...');
      
      const result = await profileService.updateCurrentUserProfile(data);
      console.log('📋 useProfile: Resultado recebido:', result);
      
      if (result.error) {
        console.error('❌ useProfile: Erro no resultado:', result.error);
        setError(result.error.message || 'Erro ao atualizar perfil');
        return false;
      } else {
        console.log('✅ useProfile: Atualizando estado local com:', result.data);
        setProfile(result.data);
        console.log('✅ useProfile: Perfil atualizado com sucesso:', result.data);
        return true;
      }
    } catch (err) {
      console.error('💥 useProfile: ERRO CRÍTICO em updateProfile:', err);
      setError('Erro inesperado ao atualizar perfil');
      return false;
    } finally {
      console.log('🔄 useProfile: FIM updateProfile');
    }
  };

  // Refresh manual do perfil
  const refreshProfile = async () => {
    await loadProfile();
  };

  // Carregar perfil quando usuário mudar
  useEffect(() => {
    loadProfile();
  }, [user?.id]);

  // Listener de realtime para sincronização automática
  useEffect(() => {
    if (!user?.id) return;

    const channel = supabase
      .channel('profile-changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'profiles',
          filter: `user_id=eq.${user.id}`
        },
        (payload) => {
          // Atualizar o estado local com os novos dados
          if (payload.new) {
            const newProfile = payload.new as UserProfile;
            setProfile(newProfile);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user?.id]); // Removido loadProfile das dependências e simplificado a lógica

  return {
    profile,
    isLoading,
    error,
    updateProfile,
    refreshProfile
  };
}
