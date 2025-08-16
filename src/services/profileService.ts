import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { supabase } from '@/integrations/supabase/client';

export interface UserProfile {
  id: string;
  user_id: string;
  display_name?: string; // Nome da pessoa
  email_personalizado?: string; // Email personalizado
  telefone?: string; // Número de telefone
  cpf?: string;
  whatsapp?: string;
  avatar_url?: string;
  created_at: string;
  updated_at: string;
}

export interface UpdateProfileData {
  display_name?: string;
  email_personalizado?: string;
  telefone?: string;
  cpf?: string;
  whatsapp?: string;
  avatar_url?: string;
}

class ProfileService extends ServiceBase {
  
  /**
   * Buscar perfil do usuário atual
   */
  async getCurrentUserProfile(): Promise<ServiceResult<UserProfile | null>> {
    return this.executeQuery(async () => {
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error('Usuário não autenticado');
      }

      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          display_name,
          email_personalizado,
          telefone,
          cpf,
          whatsapp,
          avatar_url,
          created_at,
          updated_at
        `)
        .eq('user_id', user.id)
        .single();

      // Se o perfil não existe (PGRST116), criar um novo
      if (error && error.code === 'PGRST116') {
        const { data: newProfile, error: createError } = await supabase
          .from('profiles')
          .insert({
            user_id: user.id,
            display_name: user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || 'Usuário',
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          })
          .select(`
            id,
            user_id,
            display_name,
            email_personalizado,
            telefone,
            cpf,
            whatsapp,
            avatar_url,
            created_at,
            updated_at
          `)
          .single();

        if (createError) {
          throw createError;
        }

        return newProfile;
      }

      if (error) {
        throw error;
      }

      return data;
    }, 'getCurrentUserProfile');
  }

  /**
   * Buscar perfil por ID de usuário (para admin)
   */
  async getProfileByUserId(userId: string): Promise<ServiceResult<UserProfile | null>> {
    return this.executeQuery(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          display_name,
          email_personalizado,
          telefone,
          cpf,
          whatsapp,
          avatar_url,
          created_at,
          updated_at
        `)
        .eq('user_id', userId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data;
    }, 'getProfileByUserId');
  }

  /**
   * Atualizar perfil do usuário atual
   */
  async updateCurrentUserProfile(profileData: UpdateProfileData): Promise<ServiceResult<UserProfile>> {
    console.log('🎯 ProfileService: INÍCIO updateCurrentUserProfile');
    
    try {
      const result = await this.executeQuery(async () => {
        console.log('🔍 ProfileService: Iniciando updateCurrentUserProfile com dados:', profileData);
        
        console.log('🔐 ProfileService: Obtendo usuário autenticado...');
        const { data: { user } } = await supabase.auth.getUser();
        console.log('👤 ProfileService: Usuário obtido:', user?.id);
        
        if (!user) {
          console.error('❌ ProfileService: Usuário não autenticado');
          throw new Error('Usuário não autenticado');
        }

        // Limpar campos vazios
        const cleanData = Object.fromEntries(
          Object.entries(profileData).filter(([_, value]) => 
            value !== null && value !== undefined && value !== ''
          )
        );
        
        // Tratar CPF - permitir vazio (null) ou válido (11 dígitos)
        if (cleanData.cpf !== undefined) {
          if (!cleanData.cpf || cleanData.cpf.trim() === '') {
            // Campo vazio ou apenas espaços - definir como null (permitido pela constraint)
            cleanData.cpf = null;
            console.log('🔧 ProfileService: CPF vazio - definindo como null');
          } else {
            // Campo tem conteúdo - limpar formatação e validar
            const cpfLimpo = cleanData.cpf.replace(/\D/g, '');
            cleanData.cpf = cpfLimpo.length === 11 ? cpfLimpo : null;
            console.log('🔧 ProfileService: CPF original:', profileData.cpf, '→ CPF limpo:', cleanData.cpf);
          }
        }
        
        console.log('🧹 ProfileService: Dados limpos:', cleanData);

        console.log('🔧 ProfileService: Executando query de atualização...');
        
        const updateData = {
          ...cleanData,
          updated_at: new Date().toISOString()
        };
        console.log('📝 ProfileService: Dados para update:', updateData);
        
        const { data, error } = await supabase
          .from('profiles')
          .update(updateData)
          .eq('user_id', user.id)
          .select()
          .single();
          
        console.log('📋 ProfileService: Query executada. Data:', data, 'Error:', error);

        if (error) {
          console.error('❌ ProfileService: Erro ao atualizar perfil no Supabase:', error);
          throw error;
        }

        console.log('✅ ProfileService: Perfil atualizado com sucesso:', data);
        return data;
      }, 'updateCurrentUserProfile');
      
      console.log('🎯 ProfileService: FIM updateCurrentUserProfile - Resultado:', result);
      return result as ServiceResult<UserProfile>;
    } catch (error) {
      console.error('💥 ProfileService: ERRO CRÍTICO em updateCurrentUserProfile:', error);
      throw error;
    }
  }

  /**
   * Atualizar perfil por ID de usuário (para admin)
   */
  async updateProfileByUserId(userId: string, profileData: UpdateProfileData): Promise<ServiceResult<UserProfile>> {
    return this.executeQuery(async () => {
      // Limpar campos vazios
      const cleanData = Object.fromEntries(
        Object.entries(profileData).filter(([_, value]) => 
          value !== null && value !== undefined && value !== ''
        )
      );
      
      // Tratar CPF - permitir vazio (null) ou válido (11 dígitos)
      if (cleanData.cpf !== undefined) {
        if (!cleanData.cpf || cleanData.cpf.trim() === '') {
          // Campo vazio ou apenas espaços - definir como null (permitido pela constraint)
          cleanData.cpf = null;
        } else {
          // Campo tem conteúdo - limpar formatação e validar
          const cpfLimpo = cleanData.cpf.replace(/\D/g, '');
          cleanData.cpf = cpfLimpo.length === 11 ? cpfLimpo : null;
        }
      }

      const { data, error } = await supabase
        .from('profiles')
        .update({
          ...cleanData,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select(`
          id,
          user_id,
          display_name,
          email_personalizado,
          telefone,
          cpf,
          whatsapp,
          avatar_url,
          created_at,
          updated_at
        `)
        .single();

      if (error) {
        throw error;
      }

      return data;
    }, 'updateProfileByUserId');
  }

  /**
   * Criar ou atualizar perfil (upsert)
   */
  async upsertProfile(userId: string, profileData: Partial<UserProfile>): Promise<ServiceResult<UserProfile>> {
    return this.executeQuery(async () => {
      const { data, error } = await supabase
        .from('profiles')
        .upsert({
          user_id: userId,
          ...profileData,
          updated_at: new Date().toISOString()
        }, {
          onConflict: 'user_id'
        })
        .select(`
          id,
          user_id,
          display_name,
          email_personalizado,
          telefone,
          cpf,
          whatsapp,
          avatar_url,
          created_at,
          updated_at
        `)
        .single();

      if (error) {
        throw error;
      }

      return data;
    }, 'upsertProfile');
  }

  /**
   * Listar todos os perfis (para admin)
   */
  async getAllProfiles(page = 1, pageSize = 20, search = ''): Promise<ServiceResult<{
    profiles: UserProfile[];
    total: number;
    page: number;
    pageSize: number;
  }>> {
    return this.executeQuery(async () => {
      let query = supabase
        .from('profiles')
        .select(`
          id,
          user_id,
          display_name,
          email_personalizado,
          telefone,
          cpf,
          whatsapp,
          avatar_url,
          created_at,
          updated_at
        `, { count: 'exact' });

      // Aplicar filtro de busca se fornecido
      if (search && search.trim() !== '') {
        const searchTerm = `%${search.trim()}%`;
        query = query.or(`display_name.ilike.${searchTerm},email_personalizado.ilike.${searchTerm},cpf.ilike.${searchTerm},whatsapp.ilike.${searchTerm}`);
      }

      // Aplicar paginação
      const from = (page - 1) * pageSize;
      const to = from + pageSize - 1;

      const { data, error, count } = await query
        .range(from, to)
        .order('updated_at', { ascending: false });

      if (error) {
        throw error;
      }

      return {
        profiles: data || [],
        total: count || 0,
        page,
        pageSize
      };
    }, 'getAllProfiles');
  }
}

export const profileService = new ProfileService();
