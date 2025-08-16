import { supabase } from '@/integrations/supabase/client';
import { ServiceBase } from '@/utils/serviceBase';
import type { Supermercado } from '@/types';

class SupermercadoService extends ServiceBase {
  async listarSupermercados(): Promise<Supermercado[]> {
    const result = await this.executeQuery<Supermercado[]>(
      async () => await supabase
        .from('supermercados')
        .select('*')
        .eq('ativo', true)
        .order('nome'),
      'listar supermercados'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data || [];
  }

  async buscarSupermercado(id: string): Promise<Supermercado | null> {
    const result = await this.executeQuery<Supermercado>(
      async () => await supabase
        .from('supermercados')
        .select('*')
        .eq('id', id)
        .single(),
      'buscar supermercado'
    );

    if (result.error) {
      if (result.error.code === 'PGRST116') {
        return null;
      }
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async getAll(): Promise<Supermercado[]> {
    const result = await this.executeQuery<Supermercado[]>(
      async () => await supabase
        .from('supermercados')
        .select('*')
        .order('nome'),
      'buscar todos supermercados'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data || [];
  }

  async create(supermercado: any): Promise<Supermercado> {
    const result = await this.executeQuery<Supermercado>(
      async () => await supabase
        .from('supermercados')
        .insert([supermercado])
        .select()
        .single(),
      'criar supermercado'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async update(id: string, supermercado: any): Promise<Supermercado> {
    const result = await this.executeQuery<Supermercado>(
      async () => await supabase
        .from('supermercados')
        .update(supermercado)
        .eq('id', id)
        .select()
        .single(),
      'atualizar supermercado'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async toggleAtivo(id: string): Promise<Supermercado> {
    const supermercado = await this.buscarSupermercado(id);
    if (!supermercado) throw new Error('Supermercado não encontrado');
    
    const novoAtivo = !supermercado.ativo;
    
    const result = await this.executeQuery<Supermercado>(
      async () => await supabase
        .from('supermercados')
        .update({ ativo: novoAtivo })
        .eq('id', id)
        .select()
        .single(),
      'alterar status do supermercado'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }

    return result.data;
  }

  async delete(id: string): Promise<void> {
    const result = await this.executeQuery<void>(
      async () => await supabase
        .from('supermercados')
        .delete()
        .eq('id', id),
      'deletar supermercado'
    );

    if (result.error) {
      throw new Error(result.error.message);
    }
  }
}

export const supermercadoService = new SupermercadoService();