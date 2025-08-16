import { supabase } from '@/integrations/supabase/client';
import { ServiceBase } from '@/utils/serviceBase';
import { BaseEntity, CrudService, ListParams, CreateParams, UpdateParams, DeleteParams } from '@/utils/serviceTypes';

export interface Unidade extends BaseEntity {
  nome: string;
  sigla: string;
  descricao?: string;
  ativo: boolean;
  ordem: number;
}

class UnidadeService extends ServiceBase implements CrudService<Unidade> {
  async list(params?: ListParams): Promise<Unidade[]> {
    const result = await this.executeQuery<Unidade[]>(
      async () => {
        let query = supabase
          .from('unidades')
          .select('*');

        if (params?.active !== undefined) {
          query = query.eq('ativo', params.active);
        }

        return await query.order('ordem', { ascending: true });
      },
      'buscar unidades'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data || [];
  }

  async getById(id: string): Promise<Unidade | null> {
    const result = await this.executeQuery<Unidade>(
      async () => await supabase
        .from('unidades')
        .select('*')
        .eq('id', id)
        .single(),
      'buscar unidade por id'
    );

    if (result.error) {
      if (result.error.code === 'PGRST116') {
        return null;
      }
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async create(params: CreateParams<Unidade>): Promise<Unidade> {
    const result = await this.executeQuery<Unidade>(
      async () => await supabase
        .from('unidades')
        .insert(params.data)
        .select()
        .single(),
      'criar unidade'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async update(params: UpdateParams<Unidade>): Promise<Unidade> {
    const result = await this.executeQuery<Unidade>(
      async () => await supabase
        .from('unidades')
        .update(params.data)
        .eq('id', params.id)
        .select()
        .single(),
      'atualizar unidade'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async delete(params: DeleteParams): Promise<void> {
    // Verificar se a unidade está em uso
    const checkResult = await this.executeQuery<any[]>(
      async () => {
        const unidade = await supabase
          .from('unidades')
          .select('sigla')
          .eq('id', params.id)
          .single();

        if (unidade.error) throw unidade.error;

        return supabase
          .from('produtos')
          .select('id')
          .eq('unidade', unidade.data.sigla)
          .limit(1);
      },
      'verificar uso da unidade'
    );

    if (checkResult.error && checkResult.error.code !== 'PGRST116') {
      throw new Error(checkResult.error.message);
    }

    if (checkResult.data && checkResult.data.length > 0) {
      throw new Error('Não é possível excluir uma unidade que está sendo utilizada por produtos');
    }

    const result = await this.executeQuery<void>(
      async () => await supabase
        .from('unidades')
        .delete()
        .eq('id', params.id),
      'excluir unidade'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }
  }

  async reordenar(unidades: { id: string; ordem: number }[]): Promise<void> {
    const promises = unidades.map(({ id, ordem }) =>
      supabase
        .from('unidades')
        .update({ ordem })
        .eq('id', id)
    );

    const results = await Promise.all(promises);
    
    for (const result of results) {
      if (result.error) {
        throw new Error(`Erro ao reordenar unidades: ${result.error.message}`);
      }
    }
  }

  // Legacy methods for backward compatibility
  async buscarUnidades(): Promise<Unidade[]> {
    return this.list({ active: true });
  }

  async buscarTodasUnidades(): Promise<Unidade[]> {
    return this.list();
  }

  async criarUnidade(unidade: Omit<Unidade, 'id' | 'created_at' | 'updated_at'>): Promise<Unidade> {
    return this.create({ data: unidade });
  }

  async atualizarUnidade(id: string, unidade: Partial<Unidade>): Promise<Unidade> {
    return this.update({ id, data: unidade });
  }

  async excluirUnidade(id: string): Promise<void> {
    return this.delete({ id });
  }

  async reordenarUnidades(unidades: { id: string; ordem: number }[]): Promise<void> {
    return this.reordenar(unidades);
  }
}

export const unidadeService = new UnidadeService();