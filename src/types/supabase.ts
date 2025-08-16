export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      admin_audit_logs: {
        Row: {
          action: string
          admin_user_id: string
          created_at: string
          details: Json | null
          id: string
          new_values: Json | null
          old_values: Json | null
          target_user_id: string
        }
        Insert: {
          action: string
          admin_user_id: string
          created_at?: string
          details?: Json | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          target_user_id: string
        }
        Update: {
          action?: string
          admin_user_id?: string
          created_at?: string
          details?: Json | null
          id?: string
          new_values?: Json | null
          old_values?: Json | null
          target_user_id?: string
        }
        Relationships: []
      }
      avaliacoes_produtos: {
        Row: {
          avaliacao: number | null
          comentario: string | null
          created_at: string
          data_compra: string | null
          id: string
          nome_produto: string
          preco_pago: number | null
          supermercado: string
          user_id: string
        }
        Insert: {
          avaliacao?: number | null
          comentario?: string | null
          created_at?: string
          data_compra?: string | null
          id?: string
          nome_produto: string
          preco_pago?: number | null
          supermercado: string
          user_id: string
        }
        Update: {
          avaliacao?: number | null
          comentario?: string | null
          created_at?: string
          data_compra?: string | null
          id?: string
          nome_produto?: string
          preco_pago?: number | null
          supermercado?: string
          user_id?: string
        }
        Relationships: []
      }
      categorias: {
        Row: {
          ativo: boolean
          created_at: string
          descricao: string | null
          id: string
          nome: string
          ordem: number | null
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome: string
          ordem?: number | null
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          descricao?: string | null
          id?: string
          nome?: string
          ordem?: number | null
          updated_at?: string
        }
        Relationships: []
      }
      historico_compras: {
        Row: {
          created_at: string
          data_compra: string
          id: string
          lista_id: string
          supermercados_utilizados: string[] | null
          total_economia: number | null
          total_gasto: number | null
          user_id: string
        }
        Insert: {
          created_at?: string
          data_compra?: string
          id?: string
          lista_id: string
          supermercados_utilizados?: string[] | null
          total_economia?: number | null
          total_gasto?: number | null
          user_id: string
        }
        Update: {
          created_at?: string
          data_compra?: string
          id?: string
          lista_id?: string
          supermercados_utilizados?: string[] | null
          total_economia?: number | null
          total_gasto?: number | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "historico_compras_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_compras"
            referencedColumns: ["id"]
          }
        ]
      }
      itens_lista: {
        Row: {
          categoria: string | null
          comprado: boolean | null
          created_at: string
          economia_comparativa: number | null
          economia_historica: number | null
          id: string
          lista_id: string
          nome_produto: string
          observacoes: string | null
          oferta_id: string | null
          preco_estimado: number | null
          preco_oferta: number | null
          preco_original: number | null
          preco_pago: number | null
          quantidade: number | null
          supermercado: string | null
          supermercado_nome: string | null
          unidade: string | null
          updated_at: string
        }
        Insert: {
          categoria?: string | null
          comprado?: boolean | null
          created_at?: string
          economia_comparativa?: number | null
          economia_historica?: number | null
          id?: string
          lista_id: string
          nome_produto: string
          observacoes?: string | null
          oferta_id?: string | null
          preco_estimado?: number | null
          preco_oferta?: number | null
          preco_original?: number | null
          preco_pago?: number | null
          quantidade?: number | null
          supermercado?: string | null
          supermercado_nome?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          categoria?: string | null
          comprado?: boolean | null
          created_at?: string
          economia_comparativa?: number | null
          economia_historica?: number | null
          id?: string
          lista_id?: string
          nome_produto?: string
          observacoes?: string | null
          oferta_id?: string | null
          preco_estimado?: number | null
          preco_oferta?: number | null
          preco_original?: number | null
          preco_pago?: number | null
          quantidade?: number | null
          supermercado?: string | null
          supermercado_nome?: string | null
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "itens_lista_lista_id_fkey"
            columns: ["lista_id"]
            isOneToOne: false
            referencedRelation: "listas_compras"
            referencedColumns: ["id"]
          }
        ]
      }
      listas_compras: {
        Row: {
          codigo_compartilhamento: string | null
          compartilhada: boolean | null
          concluida: boolean | null
          data_compra: string | null
          data_criacao: string
          descricao: string | null
          id: string
          nome: string
          supermercados_utilizados: string[] | null
          total_economia: number | null
          total_estimado: number | null
          total_gasto: number | null
          updated_at: string
          user_id: string
        }
        Insert: {
          codigo_compartilhamento?: string | null
          compartilhada?: boolean | null
          concluida?: boolean | null
          data_compra?: string | null
          data_criacao?: string
          descricao?: string | null
          id?: string
          nome: string
          supermercados_utilizados?: string[] | null
          total_economia?: number | null
          total_estimado?: number | null
          total_gasto?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          codigo_compartilhamento?: string | null
          compartilhada?: boolean | null
          concluida?: boolean | null
          data_compra?: string | null
          data_criacao?: string
          descricao?: string | null
          id?: string
          nome?: string
          supermercados_utilizados?: string[] | null
          total_economia?: number | null
          total_estimado?: number | null
          total_gasto?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      notificacoes: {
        Row: {
          created_at: string
          dados_extra: Json | null
          id: string
          lida: boolean | null
          mensagem: string
          tipo: string
          titulo: string
          user_id: string
        }
        Insert: {
          created_at?: string
          dados_extra?: Json | null
          id?: string
          lida?: boolean | null
          mensagem: string
          tipo: string
          titulo: string
          user_id: string
        }
        Update: {
          created_at?: string
          dados_extra?: Json | null
          id?: string
          lida?: boolean | null
          mensagem?: string
          tipo?: string
          titulo?: string
          user_id?: string
        }
        Relationships: []
      }
      ofertas: {
        Row: {
          ativo: boolean
          created_at: string
          data_fim: string | null
          data_inicio: string
          desconto_percentual: number | null
          destaque: boolean | null
          id: string
          imagem_url: string | null
          preco_oferta: number
          preco_original: number
          produto_id: string
          quantidade_disponivel: number | null
          supermercado_id: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          desconto_percentual?: number | null
          destaque?: boolean | null
          id?: string
          imagem_url?: string | null
          preco_oferta: number
          preco_original: number
          produto_id: string
          quantidade_disponivel?: number | null
          supermercado_id: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          data_fim?: string | null
          data_inicio?: string
          desconto_percentual?: number | null
          destaque?: boolean | null
          id?: string
          imagem_url?: string | null
          preco_oferta?: number
          preco_original?: number
          produto_id?: string
          quantidade_disponivel?: number | null
          supermercado_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "ofertas_produto_id_fkey"
            columns: ["produto_id"]
            isOneToOne: false
            referencedRelation: "produtos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "ofertas_supermercado_id_fkey"
            columns: ["supermercado_id"]
            isOneToOne: false
            referencedRelation: "supermercados"
            referencedColumns: ["id"]
          }
        ]
      }
      produtos: {
        Row: {
          categoria_id: string | null
          created_at: string
          descricao: string | null
          id: string
          imagem_url: string | null
          marca: string | null
          nome: string
          tags: string[] | null
          unidade: string | null
          updated_at: string
        }
        Insert: {
          categoria_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          marca?: string | null
          nome: string
          tags?: string[] | null
          unidade?: string | null
          updated_at?: string
        }
        Update: {
          categoria_id?: string | null
          created_at?: string
          descricao?: string | null
          id?: string
          imagem_url?: string | null
          marca?: string | null
          nome?: string
          tags?: string[] | null
          unidade?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "produtos_categoria_id_fkey"
            columns: ["categoria_id"]
            isOneToOne: false
            referencedRelation: "categorias"
            referencedColumns: ["id"]
          }
        ]
      }
      profiles: {
        Row: {
          account_status: string | null
          avatar_url: string | null
          created_at: string
          display_name: string | null
          email: string
          id: string
          role: string | null
          subscription_status: string | null
          trial_end_date: string | null
          trial_start_date: string | null
          trial_used: boolean | null
          updated_at: string
        }
        Insert: {
          account_status?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email: string
          id: string
          role?: string | null
          subscription_status?: string | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          trial_used?: boolean | null
          updated_at?: string
        }
        Update: {
          account_status?: string | null
          avatar_url?: string | null
          created_at?: string
          display_name?: string | null
          email?: string
          id?: string
          role?: string | null
          subscription_status?: string | null
          trial_end_date?: string | null
          trial_start_date?: string | null
          trial_used?: boolean | null
          updated_at?: string
        }
        Relationships: []
      }
      supermercados: {
        Row: {
          ativo: boolean
          created_at: string
          endereco: string | null
          id: string
          imagem_url: string | null
          nome: string
          updated_at: string
        }
        Insert: {
          ativo?: boolean
          created_at?: string
          endereco?: string | null
          id?: string
          imagem_url?: string | null
          nome: string
          updated_at?: string
        }
        Update: {
          ativo?: boolean
          created_at?: string
          endereco?: string | null
          id?: string
          imagem_url?: string | null
          nome?: string
          updated_at?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          category: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          setting_key: string
          setting_value: string
          updated_at: string
          value_type: string
        }
        Insert: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          setting_key: string
          setting_value: string
          updated_at?: string
          value_type?: string
        }
        Update: {
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          setting_key?: string
          setting_value?: string
          updated_at?: string
          value_type?: string
        }
        Relationships: []
      }
      trial_resource_usage: {
        Row: {
          created_at: string
          current_usage: number
          id: string
          last_reset_at: string | null
          max_allowed: number
          resource_type: string
          updated_at: string
          user_id: string
        }
        Insert: {
          created_at?: string
          current_usage?: number
          id?: string
          last_reset_at?: string | null
          max_allowed: number
          resource_type: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_usage?: number
          id?: string
          last_reset_at?: string | null
          max_allowed?: number
          resource_type?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      unidades: {
        Row: {
          created_at: string
          id: string
          nome: string
          sigla: string
        }
        Insert: {
          created_at?: string
          id?: string
          nome: string
          sigla: string
        }
        Update: {
          created_at?: string
          id?: string
          nome?: string
          sigla?: string
        }
        Relationships: []
      }
    }
    Views: {
      grupos_similaridade: {
        Row: {
          grupo_id: number | null
          membros_grupo: string[] | null
          produto_referencia: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      admin_sync_trial_duration: {
        Args: { new_trial_days: number }
        Returns: {
          user_id: string
          display_name: string
          old_trial_end_date: string
          new_trial_end_date: string
          days_adjusted: number
        }[]
      }
      admin_sync_trial_settings: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      admin_sync_user_avatars: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          display_name: string
          old_avatar_url: string
          new_avatar_url: string
          updated: boolean
        }[]
      }
      calcular_desconto_percentual: {
        Args: { preco_original: number; preco_com_desconto: number }
        Returns: number
      }
      calcular_economia_lista: {
        Args: { lista_id_param: string }
        Returns: number
      }
      can_use_premium_feature: {
        Args: Record<PropertyKey, never>
        Returns: boolean
      }
      check_trial_limits: {
        Args: { user_uuid: string; limit_type: string; current_count?: number }
        Returns: boolean
      }
      decrement_trial_usage: {
        Args: { user_uuid: string; resource: string; amount?: number }
        Returns: undefined
      }
      get_all_users_for_admin: {
        Args: { admin_user_id: string }
        Returns: {
          id: string
          user_id: string
          display_name: string
          avatar_url: string
          subscription_status: string
          account_status: string
          trial_used: boolean
          dados_fiscais_completos: boolean
          cpf: string
          whatsapp: string
          supermercados_preferidos: string[]
          categorias_frequentes: string[]
          created_at: string
          updated_at: string
          role: string
        }[]
      }
      get_similarity_groups: {
        Args: { produto_id_input: string }
        Returns: {
          produto_id: string
          produto_similar_id: string
          similarity_score: number
        }[]
      }
      get_system_setting: {
        Args: { p_key: string }
        Returns: string
      }
      get_trial_config: {
        Args: Record<PropertyKey, never>
        Returns: {
          trial_duration_days: number
          max_trial_lists: number
          max_trial_favorites: number
        }[]
      }
      get_trial_config_with_history: {
        Args: Record<PropertyKey, never>
        Returns: {
          trial_duration_days: number
          max_trial_lists: number
          max_trial_favorites: number
          last_updated: string
        }[]
      }
      get_trial_days_remaining: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_trial_days_remaining_current_config: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_trial_report: {
        Args: Record<PropertyKey, never>
        Returns: {
          total_trial_users: number
          active_trials: number
          expired_trials: number
          converted_to_premium: number
        }[]
      }
      get_trial_resource_usage: {
        Args: { user_uuid: string; resource: string }
        Returns: {
          current_usage: number
          max_allowed: number
          percentage: number
        }[]
      }
      get_users_with_status: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          email: string
          display_name: string
          avatar_url: string
          role: string
          account_status: string
          subscription_status: string
          trial_start_date: string
          trial_end_date: string
          trial_used: boolean
          created_at: string
          status: string
        }[]
      }
      increment_trial_usage: {
        Args: { user_uuid: string; resource: string; amount?: number }
        Returns: undefined
      }
      initialize_trial_resources: {
        Args: { user_uuid: string }
        Returns: undefined
      }
      is_admin: {
        Args: { user_id?: string }
        Returns: boolean
      }
      process_expired_trials: {
        Args: Record<PropertyKey, never>
        Returns: {
          user_id: string
          display_name: string
          action_taken: string
          days_expired: number
        }[]
      }
      recalcular_economia_usuario: {
        Args: { user_id_param: string }
        Returns: undefined
      }
      refresh_grupos_similaridade: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_trial_settings_for_all_users: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      sync_user_avatars: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_expired_trials: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_expired_trials_current_config: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_function_search_paths: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      update_trial_duration_for_user: {
        Args: { user_id: string; new_duration_days?: number }
        Returns: undefined
      }
      validate_cpf: {
        Args: { cpf_input: string }
        Returns: boolean
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
