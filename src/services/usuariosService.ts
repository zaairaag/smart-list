import { supabase } from '@/integrations/supabase/client';
import { ServiceBase } from '@/utils/serviceBase';
import type { UserWithClassification } from '@/types';
import { trialService } from './trialService';
import { logger } from '@/utils/logger';

export interface UsuarioAdmin {
  user_id: string;
  user_email: string;
  display_name: string | null;
  email_personalizado: string | null;
  telefone: string | null;
  avatar_url: string | null;
  subscription_status: string;
  account_status: string;
  trial_used: boolean;
  trial_start_date?: string | null;
  trial_end_date?: string | null;
  subscription_end_date?: string | null;
  plan_name?: string | null;
  cpf: string | null;
  whatsapp: string | null;
  created_at: string;
  user_classification: string;
  classification_display: string;
  total_listas?: number;
  total_favoritos?: number;
  total_avaliacoes?: number;
  dias_teste_restantes?: number;
  economia_total_acumulada?: number;
  valor_estimado_total?: number;
  role?: string;
}

class UsuariosService extends ServiceBase {
  // Listar todos os usuários (admin)
  async listarUsuarios(filtros?: {
    busca?: string;
    status?: string;
  }) {
    try {

      
      // Verificar se o usuário atual é admin
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Usuário não autenticado');
      }


      
      // Chamar a nova função RPC com classificação unificada e email
      const { data, error: profilesError } = await supabase.rpc('get_users_with_email_for_admin');
      const profiles = data as (UserWithClassification & { user_email: string })[];

      if (profilesError) {
        console.error('❌ Erro ao chamar RPC public_get_all_users:', profilesError);
        throw new Error(`Erro ao carregar usuários: ${profilesError.message}`);
      }



      // Para cada perfil, buscar estatísticas adicionais
      const usuariosCompletos = await Promise.all(
        (profiles || []).map(async (profile) => {
          try {

            
            // Calcular dias restantes para teste gratuito usando configuração dinâmica
            let diasRestantes = 0;
            if (profile.subscription_status === 'trial') {
              try {
                // Buscar configuração atual do trial
                const trialConfigResult = await trialService.getTrialConfig();
                const trialDays = trialConfigResult.data?.trial_days || 15; // fallback para 15 dias
                
                // Calcular baseado na data de criação + configuração atual
                const createdAt = new Date(profile.created_at);
                const trialEndDate = new Date(createdAt.getTime() + (trialDays * 24 * 60 * 60 * 1000));
                const now = new Date();
                diasRestantes = Math.max(0, Math.ceil((trialEndDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));
              } catch (error) {
                console.error('Erro ao calcular dias restantes do trial:', error);
                diasRestantes = 0;
              }
            }

            // Buscar estatísticas do usuário com queries separadas e mais detalhadas
            const [listasResult, favoritosResult, avaliacoesResult] = await Promise.all([
              // Total de listas com detalhes - usando data_criacao que é o campo correto
              supabase
                .from('listas_compras')
                .select('id, nome, concluida, total_estimado, total_economia, data_criacao')
                .eq('user_id', profile.user_id),
              
              // Total de favoritos
              supabase
                .from('produtos_favoritos')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', profile.user_id),
              
              // Total de avaliações
              supabase
                .from('avaliacoes_produtos')
                .select('id', { count: 'exact', head: true })
                .eq('user_id', profile.user_id)
            ]);

            // Log dos resultados das queries
            console.log(`📋 Listas para ${profile.user_id}:`, {
              count: listasResult.data?.length || 0,
              error: listasResult.error?.message,
              sample: listasResult.data?.slice(0, 5) // Amostra das primeiras 5 listas
            });

            console.log(`❤️ Favoritos para ${profile.user_id}:`, {
              count: favoritosResult.count || 0,
              error: favoritosResult.error?.message
            });

            console.log(`⭐ Avaliações para ${profile.user_id}:`, {
              count: avaliacoesResult.count || 0,
              error: avaliacoesResult.error?.message
            });

            // Calcular economia total das listas - com verificação de erro
            const listas = listasResult.error ? [] : (listasResult.data || []);
            const economiaTotal = listas.reduce((total, lista) => {
              const economia = parseFloat(lista.total_economia?.toString() || '0') || 0;
              return total + economia;
            }, 0);

            // Calcular valor estimado total - com verificação de erro
            const valorEstimadoTotal = listas.reduce((total, lista) => {
              const estimado = parseFloat(lista.total_estimado?.toString() || '0') || 0;
              return total + estimado;
            }, 0);

            console.log(`💰 Cálculos para ${profile.user_id}:`, {
              totalListas: listas.length,
              economiaTotal,
              valorEstimadoTotal,
              listasComEconomia: listas.filter(l => l.total_economia && l.total_economia > 0).length,
              listasError: listasResult.error?.message
            });

            const resultado = {
              ...profile,
              // user_email já vem correto da função RPC get_users_with_email_for_admin
              total_listas: listas.length,
              total_favoritos: favoritosResult.count || 0,
              total_avaliacoes: avaliacoesResult.count || 0,
              dias_teste_restantes: profile.subscription_status === 'trial' ? diasRestantes : undefined,
              economia_total_acumulada: economiaTotal,
              valor_estimado_total: valorEstimadoTotal,
            } as UsuarioAdmin;

            return resultado;
          } catch (error) {
            console.error(`❌ Erro ao buscar estatísticas do usuário ${profile.user_id}:`, error);
            return {
              ...profile,
              // Mantém o user_email correto que vem da função RPC
              total_listas: 0,
              total_favoritos: 0,
              total_avaliacoes: 0,
              dias_teste_restantes: undefined,
              economia_total_acumulada: 0,
              valor_estimado_total: 0,
            } as UsuarioAdmin;
          }
        })
      );

      // Aplicar filtro de busca se fornecido
      let usuariosFiltrados = usuariosCompletos;
      if (filtros?.busca) {
        const busca = filtros.busca.toLowerCase();
        usuariosFiltrados = usuariosCompletos.filter(usuario => 
          usuario.display_name?.toLowerCase().includes(busca) ||
          usuario.user_email?.toLowerCase().includes(busca)
        );
      }
      

      return usuariosFiltrados;
    } catch (error) {
      console.error('❌ Erro no usuariosService.listarUsuarios:', error);
      throw error;
    }
  }

  // Buscar usuário por ID
  async buscarUsuario(userId: string) {
    try {
      const { data: profile, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (error) throw error;

      // Buscar estatísticas
      const [listas, favoritos, avaliacoes] = await Promise.all([
        supabase
          .from('listas_compras')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId),
        
        supabase
          .from('produtos_favoritos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId),
        
        supabase
          .from('avaliacoes_produtos')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', userId)
      ]);

      return {
        ...profile,
        total_listas: listas.count || 0,
        total_favoritos: favoritos.count || 0,
        total_avaliacoes: avaliacoes.count || 0,
      } as UsuarioAdmin;
    } catch (error) {
      console.error('❌ Erro ao buscar usuário:', error);
      throw error;
    }
  }

  // Estatísticas gerais dos usuários
  async obterEstatisticas() {
    try {
      const { data: profiles, error } = await supabase
        .from('profiles')
        .select('subscription_status');

      if (error) throw error;

      const total = profiles?.length || 0;
      const premium = profiles?.filter(p => p.subscription_status === 'premium').length || 0;
      const trial = profiles?.filter(p => p.subscription_status === 'trial').length || 0;

      return {
        total,
        premium,
        trial
      };
    } catch (error) {
      console.error('❌ Erro ao obter estatísticas de usuários:', error);
      throw error;
    }
  }

  // Alterar status de assinatura
  async alterarStatusAssinatura(userId: string, novoStatus: string, adminUserId: string) {
    try {
      logger.database.query('Alterando status de assinatura', { userId, novoStatus, adminUserId });

      // Verificar se o admin atual tem permissão
      const { data: adminUser } = await supabase.auth.getUser();

      // Buscar dados atuais para auditoria
      const { data: perfilAtual, error: perfilError } = await supabase
        .from('profiles')
        .select('subscription_status')
        .eq('user_id', userId)
        .single();

      if (perfilError) {
        console.error('❌ Erro ao buscar perfil atual:', perfilError);
        throw perfilError;
      }

      logger.database.query('Perfil atual encontrado', { userId, currentStatus: perfilAtual.subscription_status });

      // Atualizar status de assinatura
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          subscription_status: novoStatus,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) {
        console.error('❌ Erro ao atualizar perfil:', error);
        throw error;
      }

      logger.database.query('Perfil atualizado com sucesso', { userId, newStatus: novoStatus });

      // Registrar auditoria
      try {
        await this.registrarAuditoria(adminUserId, userId, 'subscription_status_change', {
          campo: 'subscription_status',
          valor_anterior: perfilAtual.subscription_status,
          valor_novo: novoStatus
        });
        logger.database.query('Auditoria registrada com sucesso');
      } catch (auditError) {
        console.error('⚠️ Erro ao registrar auditoria (não crítico):', auditError);
      }

      logger.database.query('Status de assinatura alterado com sucesso');
      return data;
    } catch (error) {
      console.error('❌ Erro ao alterar status de assinatura:', error);
      throw error;
    }
  }

  // Atualizar perfil do usuário
  async atualizarPerfilUsuario(userId: string, dadosAtualizados: Partial<UsuarioAdmin>, adminUserId: string) {
    try {
      logger.database.query('Atualizando perfil do usuário', { userId, updates: Object.keys(dadosAtualizados) });

      // Buscar dados atuais para auditoria
      const { data: perfilAtual, error: perfilError } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', userId)
        .single();

      if (perfilError) throw perfilError;

      // Preparar dados para atualização (remover campos não editáveis)
      const { user_id, created_at, total_listas, total_favoritos, total_avaliacoes, ...dadosLimpos } = dadosAtualizados;
      
      // Tratar CPF - permitir vazio (null) ou válido (11 dígitos)
      if (dadosLimpos.cpf !== undefined) {
        if (!dadosLimpos.cpf || dadosLimpos.cpf.trim() === '') {
          // Campo vazio ou apenas espaços - definir como null (permitido pela constraint)
          dadosLimpos.cpf = null;
          console.log('🔧 CPF vazio - definindo como null');
        } else {
          // Campo tem conteúdo - limpar formatação e validar
          const cpfLimpo = dadosLimpos.cpf.replace(/\D/g, '');
          dadosLimpos.cpf = cpfLimpo.length === 11 ? cpfLimpo : null;
          console.log('🔧 CPF original:', dadosAtualizados.cpf, '→ CPF limpo:', dadosLimpos.cpf);
        }
      }
      
      // Atualizar perfil
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          ...dadosLimpos,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Registrar auditoria das mudanças
      const mudancas = Object.keys(dadosLimpos).filter(key => 
        perfilAtual[key] !== dadosLimpos[key]
      );

      if (mudancas.length > 0) {
        await this.registrarAuditoria(adminUserId, userId, 'profile_update', {
          campos_alterados: mudancas,
          valores_anteriores: mudancas.reduce((acc, key) => ({
            ...acc,
            [key]: perfilAtual[key]
          }), {}),
          valores_novos: mudancas.reduce((acc, key) => ({
            ...acc,
            [key]: dadosLimpos[key]
          }), {})
        });
      }

      
      return data;
    } catch (error) {
      console.error('❌ Erro ao atualizar perfil:', error);
      throw error;
    }
  }

  // Estender período de trial
  async estenderTrial(userId: string, diasAdicionais: number, adminUserId: string) {
    try {
      logger.database.query('Estendendo trial do usuário', { userId, diasAdicionais });

      // Buscar dados atuais
      const { data: perfilAtual, error: perfilError } = await supabase
        .from('profiles')
        .select('trial_end_date, subscription_status')
        .eq('user_id', userId)
        .single();

      if (perfilError) throw perfilError;

      // Calcular nova data de expiração
      let novaDataExpiracao: Date;
      if (perfilAtual.trial_end_date) {
        // Se já tem trial_end_date, adicionar dias a partir dessa data
        novaDataExpiracao = new Date(perfilAtual.trial_end_date);
        novaDataExpiracao.setDate(novaDataExpiracao.getDate() + diasAdicionais);
      } else {
        // Se não tem trial_end_date, adicionar dias a partir de hoje
        novaDataExpiracao = new Date();
        novaDataExpiracao.setDate(novaDataExpiracao.getDate() + diasAdicionais);
      }

      // Atualizar perfil
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          trial_end_date: novaDataExpiracao.toISOString(),
          subscription_status: 'trial',
          account_status: 'active',
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Registrar auditoria
      await this.registrarAuditoria(adminUserId, userId, 'trial_extension', {
        dias_adicionais: diasAdicionais,
        data_anterior: perfilAtual.trial_end_date,
        data_nova: novaDataExpiracao.toISOString()
      });

      // Registrar no histórico do usuário
      await supabase
        .from('user_action_history')
        .insert({
          user_id: userId,
          action_type: 'trial_extension',
          action_data: {
            dias_adicionais: diasAdicionais,
            admin_user_id: adminUserId,
            data_expiracao_anterior: perfilAtual.trial_end_date,
            data_expiracao_nova: novaDataExpiracao.toISOString()
          },
          created_at: new Date().toISOString()
        });

      logger.database.query('Trial estendido com sucesso');
      return data;
    } catch (error) {
      console.error('❌ Erro ao estender trial:', error);
      throw error;
    }
  }

  // Suspender/Reativar conta
  async alterarStatusConta(userId: string, novoStatus: 'active' | 'suspended' | 'banned', adminUserId: string, motivo?: string) {
    try {
      logger.database.query('Alterando status da conta', { userId, novoStatus, motivo });

      // Buscar dados atuais
      const { data: perfilAtual, error: perfilError } = await supabase
        .from('profiles')
        .select('account_status')
        .eq('user_id', userId)
        .single();

      if (perfilError) throw perfilError;

      // Atualizar status da conta
      const { data, error } = await supabase
        .from('profiles')
        .update({ 
          account_status: novoStatus,
          updated_at: new Date().toISOString()
        })
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      // Registrar auditoria
      await this.registrarAuditoria(adminUserId, userId, 'account_status_change', {
        campo: 'account_status',
        valor_anterior: perfilAtual.account_status,
        valor_novo: novoStatus,
        motivo: motivo || 'Não informado'
      });

      
      return data;
    } catch (error) {
      console.error('❌ Erro ao alterar status da conta:', error);
      throw error;
    }
  }

  // Registrar auditoria
  private async registrarAuditoria(
    adminUserId: string,
    targetUserId: string,
    acao: string,
    detalhes: Record<string, unknown>
  ) {
    const result = await this.executeQuery(
      async () => await supabase
        .from('admin_audit_logs')
        .insert({
          admin_user_id: adminUserId,
          target_user_id: targetUserId,
          action: acao,
          details: detalhes
        }),
      'registrar auditoria'
    );

    if (result.error) {
      // Log error but don't throw as audit failures shouldn't block operations
      console.warn('Falha ao registrar auditoria:', result.error.message);
    }
  }

  // Buscar logs de auditoria
  async buscarLogsAuditoria(userId?: string, limite: number = 50) {
    const result = await this.executeQuery(
      async () => {
        let query = supabase
          .from('admin_audit_logs')
          .select(`id, admin_user_id, target_user_id, action, details, created_at`)
          .order('created_at', { ascending: false })
          .limit(limite);

        if (userId) {
          query = query.eq('target_user_id', userId);
        }

        return await query;
      },
      'buscar logs de auditoria'
    );

    if (result.error) {
      // Propagar erro com detalhes para UI e remover uso de any
      const code = (result.error as { code?: string } | null)?.code;
      const message = result.error.message || 'Falha ao buscar logs de auditoria';
      console.error('Erro em buscar logs de auditoria:', { message, code });
      throw new Error(code ? `${message} (código: ${code})` : message);
    }

    return result.data || [];
  }
}

export const usuariosService = new UsuariosService();

// Legacy function exports for backward compatibility
export const listarUsuarios = usuariosService.listarUsuarios.bind(usuariosService);
export const buscarUsuario = usuariosService.buscarUsuario.bind(usuariosService);
export const obterEstatisticas = usuariosService.obterEstatisticas.bind(usuariosService);
export const alterarStatusAssinatura = usuariosService.alterarStatusAssinatura.bind(usuariosService);
export const atualizarPerfilUsuario = usuariosService.atualizarPerfilUsuario.bind(usuariosService);
export const alterarStatusConta = usuariosService.alterarStatusConta.bind(usuariosService);
export const buscarLogsAuditoria = usuariosService.buscarLogsAuditoria.bind(usuariosService);
