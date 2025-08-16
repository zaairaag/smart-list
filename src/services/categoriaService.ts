import { supabase } from '@/integrations/supabase/client';
import { ServiceBase, ServiceResult } from '@/utils/serviceBase';
import { BaseEntity, CrudService, ListParams, CreateParams, UpdateParams, DeleteParams } from '@/utils/serviceTypes';

export interface Categoria extends BaseEntity {
  nome: string;
  descricao?: string;
  ativo: boolean;
  ordem: number;
}

class CategoriaService extends ServiceBase implements CrudService<Categoria> {
  async list(params?: ListParams): Promise<Categoria[]> {
    const result = await this.executeQuery<Categoria[]>(
      async () => {
        let query = supabase
          .from('categorias')
          .select('*');

        if (params?.active !== undefined) {
          query = query.eq('ativo', params.active);
        }

        return await query.order('ordem', { ascending: true });
      },
      'buscar categorias'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data || [];
  }

  async getById(id: string): Promise<Categoria | null> {
    const result = await this.executeQuery<Categoria>(
      async () => await supabase
        .from('categorias')
        .select('*')
        .eq('id', id)
        .single(),
      'buscar categoria por id'
    );

    if (result.error) {
      if (result.error.code === 'PGRST116') {
        return null;
      }
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async create(params: CreateParams<Categoria>): Promise<Categoria> {
    const result = await this.executeQuery<Categoria>(
      async () => await supabase
        .from('categorias')
        .insert(params.data)
        .select()
        .single(),
      'criar categoria'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async update(params: UpdateParams<Categoria>): Promise<Categoria> {
    const result = await this.executeQuery<Categoria>(
      async () => await supabase
        .from('categorias')
        .update(params.data)
        .eq('id', params.id)
        .select()
        .single(),
      'atualizar categoria'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async delete(params: DeleteParams): Promise<void> {
    // Verificar se a categoria está em uso
    const checkResult = await this.executeQuery<any[]>(
      async () => {
        const categoria = await supabase
          .from('categorias')
          .select('nome')
          .eq('id', params.id)
          .single();

        if (categoria.error) throw categoria.error;

        return supabase
          .from('produtos')
          .select('id')
          .eq('categoria', categoria.data.nome)
          .limit(1);
      },
      'verificar uso da categoria'
    );

    if (checkResult.error && checkResult.error.code !== 'PGRST116') {
      throw new Error(checkResult.error.message);
    }

    if (checkResult.data && checkResult.data.length > 0) {
      throw new Error('Não é possível excluir uma categoria que está sendo utilizada por produtos');
    }

    const result = await this.executeQuery<void>(
      async () => await supabase
        .from('categorias')
        .delete()
        .eq('id', params.id),
      'excluir categoria'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }
  }

  async reordenar(categorias: { id: string; ordem: number }[]): Promise<void> {
    const promises = categorias.map(({ id, ordem }) =>
      supabase
        .from('categorias')
        .update({ ordem })
        .eq('id', id)
    );

    const results = await Promise.all(promises);
    
    for (const result of results) {
      if (result.error) {
        throw new Error(`Erro ao reordenar categorias: ${result.error.message}`);
      }
    }
  }

  // Legacy methods for backward compatibility
  async buscarCategorias(): Promise<Categoria[]> {
    return this.list({ active: true });
  }

  async buscarTodasCategorias(): Promise<Categoria[]> {
    return this.list();
  }

  async criarCategoria(categoria: Omit<Categoria, 'id' | 'created_at' | 'updated_at'>): Promise<Categoria> {
    return this.create({ data: categoria });
  }

  async atualizarCategoria(id: string, categoria: Partial<Categoria>): Promise<Categoria> {
    return this.update({ id, data: categoria });
  }

  async excluirCategoria(id: string): Promise<void> {
    return this.delete({ id });
  }

  async reordenarCategorias(categorias: { id: string; ordem: number }[]): Promise<void> {
    return this.reordenar(categorias);
  }
}

export const categoriaService = new CategoriaService();