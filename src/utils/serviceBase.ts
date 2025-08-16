import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface ServiceResponse<T> {
  data: T;
  error: null;
}

export interface ServiceError {
  data: null;
  error: {
    message: string;
    code?: string;
    details?: any;
  };
}

export type ServiceResult<T> = ServiceResponse<T> | ServiceError;

export class ServiceBase {
  protected handleError(error: any, operation: string): ServiceError {
    const errorMessage = error?.message || 'Erro desconhecido';
    const errorCode = error?.code || 'UNKNOWN_ERROR';
    
    logger.error(`Erro em ${operation}:`, {
      message: errorMessage,
      code: errorCode,
      details: error
    });

    return {
      data: null,
      error: {
        message: errorMessage,
        code: errorCode,
        details: error
      }
    };
  }

  protected success<T>(data: T): ServiceResponse<T> {
    return {
      data,
      error: null
    };
  }

  protected async executeQuery<T>(
    queryFn: () => Promise<any>,
    operation: string
  ): Promise<ServiceResult<T>> {
    try {
      console.log(`🚀 ServiceBase: Iniciando executeQuery para operação: ${operation}`);
      
      const result = await queryFn();
      console.log(`📊 ServiceBase: Resultado da query ${operation}:`, result);
      
      // Verificar se result existe e tem propriedade error
      if (result && result.error) {
        console.error(`❌ ServiceBase: Erro encontrado na operação ${operation}:`, result.error);
        return this.handleError(result.error, operation);
      }

      // Para funções RPC que retornam dados diretamente (sem wrapper .data)
      // Detectamos isso verificando se result não tem propriedade 'data' mas tem outras propriedades
      const hasDataProperty = result && 'data' in result;
      const hasOtherProperties = result && typeof result === 'object' && Object.keys(result).length > 0;
      
      if (!hasDataProperty && hasOtherProperties) {
        // RPC retornou dados diretamente
        console.log(`✅ ServiceBase: Retornando dados diretos da RPC para ${operation}:`, result);
        return this.success(result as T);
      }
      
      // Para operações normais do Supabase que retornam {data: ..., error: ...}
      const finalResult = result?.data ?? (undefined as T);
      console.log(`✅ ServiceBase: Retornando dados finais para ${operation}:`, finalResult);
      return this.success(finalResult);
    } catch (error) {
      console.error(`❌ ServiceBase: Exceção capturada na operação ${operation}:`, error);
      return this.handleError(error, operation);
    }
  }
}

// Utility functions for common operations
export const serviceUtils = {
  // Padroniza queries de listagem com filtros
  applyFilters: (query: any, filters: Record<string, any>) => {
    Object.entries(filters).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        query = query.eq(key, value);
      }
    });
    return query;
  },

  // Padroniza ordenação
  applyOrdering: (query: any, orderBy?: string, ascending = true) => {
    if (orderBy) {
      query = query.order(orderBy, { ascending });
    }
    return query;
  },

  // Padroniza paginação
  applyPagination: (query: any, page?: number, limit?: number) => {
    if (page !== undefined && limit !== undefined) {
      const from = page * limit;
      const to = from + limit - 1;
      query = query.range(from, to);
    }
    return query;
  }
};