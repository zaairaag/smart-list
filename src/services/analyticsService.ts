
import { supabase } from '@/integrations/supabase/client';
import { ServiceBase } from '@/utils/serviceBase';

export interface OfertaMetrics {
  totalOfertas: number;
  ofertasAtivas: number;
  ofertasDestaque: number;
  ofertasExpiradas: number;
  descontoMedio: number;
  economiaTotal: number;
}

export interface UsuarioMetrics {
  totalUsuarios: number;
  usuariosAtivos: number;
  listasCreated: number;
  gastoTotal: number;
  economiaTotal: number;
}

export interface SupermercadoMetrics {
  id: string;
  nome: string;
  totalOfertas: number;
  ofertasAtivas: number;
  descontoMedio: number;
  economia_gerada: number;
}

export interface CategoriaMetrics {
  categoria: string;
  totalOfertas: number;
  descontoMedio: number;
  popularidade: number;
}

export interface TimeSeriesData {
  periodo: string;
  ofertas: number;
  usuarios: number;
  economia: number;
}

export interface DashboardStats {
  ofertas: OfertaMetrics;
  usuarios: UsuarioMetrics;
  supermercados: SupermercadoMetrics[];
  categorias: CategoriaMetrics[];
  timeline: TimeSeriesData[];
}

class AnalyticsService extends ServiceBase {
  async getDashboardStats(): Promise<DashboardStats> {

    
    try {
      const [ofertas, usuarios, supermercados, categorias, timeline] = await Promise.all([
        this.getOfertaMetrics(),
        this.getUsuarioMetrics(),
        this.getSupermercadoMetrics(),
        this.getCategoriaMetrics(),
        this.getTimelineData()
      ]);

      const stats = {
        ofertas,
        usuarios,
        supermercados,
        categorias,
        timeline
      };



      
      return stats;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao carregar estatísticas do dashboard:', error);
      throw error;
    }
  }

  async getOfertaMetrics(): Promise<OfertaMetrics> {
    try {

      
      // Buscar todas as ofertas
      const { data: ofertas, error: ofertasError } = await supabase
        .from('ofertas')
        .select('*');

      if (ofertasError) {
        console.error('❌ [DEBUG] Erro ao buscar ofertas:', ofertasError);
        throw ofertasError;
      }



      const now = new Date();
      const todasOfertas = ofertas || [];
      const ofertasAtivas = todasOfertas.filter(o => 
        o.ativo === true && (!o.data_fim || new Date(o.data_fim) > now)
      );
      const ofertasExpiradas = todasOfertas.filter(o => 
        o.data_fim && new Date(o.data_fim) <= now
      );
      const ofertasDestaque = todasOfertas.filter(o => o.destaque === true);

      // Calcular desconto médio
      const descontoMedio = todasOfertas.length > 0 ? 
        todasOfertas.reduce((sum, o) => sum + (Number(o.desconto_percentual) || 0), 0) / todasOfertas.length : 0;

      // Calcular economia total baseada nas ofertas
      const economiaTotal = todasOfertas.reduce((sum, o) => {
        const precoOriginal = Number(o.preco_original) || 0;
        const precoOferta = Number(o.preco_oferta) || 0;
        return sum + Math.max(0, precoOriginal - precoOferta);
      }, 0);

      const result = {
        totalOfertas: todasOfertas.length,
        ofertasAtivas: ofertasAtivas.length,
        ofertasDestaque: ofertasDestaque.length,
        ofertasExpiradas: ofertasExpiradas.length,
        descontoMedio: Math.round(descontoMedio * 100) / 100,
        economiaTotal: Math.round(economiaTotal * 100) / 100
      };


      return result;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao buscar métricas de ofertas:', error);
      return {
        totalOfertas: 0,
        ofertasAtivas: 0,
        ofertasDestaque: 0,
        ofertasExpiradas: 0,
        descontoMedio: 0,
        economiaTotal: 0
      };
    }
  }

  async getUsuarioMetrics(): Promise<UsuarioMetrics> {
    try {

      
      // Buscar todos os profiles
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('*');

      if (profilesError) {
        console.error('❌ [DEBUG] Erro ao buscar profiles:', profilesError);
        throw profilesError;
      }

      // Buscar TODAS as listas de compras
      const { data: listas, error: listasError } = await supabase
        .from('listas_compras')
        .select('*');

      if (listasError) {
        console.error('❌ [DEBUG] Erro ao buscar listas:', listasError);
        throw listasError;
      }




      const todasListas = listas || [];
      const todosProfiles = profiles || [];

      // Calcular economia total REAL das listas
      const economiaTotal = todasListas.reduce((sum, lista) => {
        const economia = Number(lista.total_economia) || 0;
        return sum + economia;
      }, 0);

      // Calcular gasto total
      const gastoTotal = todasListas.reduce((sum, lista) => {
        const gasto = Number(lista.total_gasto) || 0;
        return sum + gasto;
      }, 0);

      // Calcular usuários ativos (que têm listas)
      const usuariosComListas = new Set();
      todasListas.forEach(l => usuariosComListas.add(l.user_id));

      const result = {
        totalUsuarios: todosProfiles.length,
        usuariosAtivos: usuariosComListas.size,
        listasCreated: todasListas.length,
        gastoTotal: Math.round(gastoTotal * 100) / 100,
        economiaTotal: Math.round(economiaTotal * 100) / 100
      };



      
      return result;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao buscar métricas de usuários:', error);
      return {
        totalUsuarios: 0,
        usuariosAtivos: 0,
        listasCreated: 0,
        gastoTotal: 0,
        economiaTotal: 0
      };
    }
  }

  async getSupermercadoMetrics(): Promise<SupermercadoMetrics[]> {
    try {

      
      // Buscar supermercados ativos
      const { data: supermercados, error: supermercadosError } = await supabase
        .from('supermercados')
        .select('*')
        .eq('ativo', true);

      if (supermercadosError) {
        console.error('❌ [DEBUG] Erro ao buscar supermercados:', supermercadosError);
        throw supermercadosError;
      }

      // Buscar ofertas
      const { data: ofertas, error: ofertasError } = await supabase
        .from('ofertas')
        .select('*');

      if (ofertasError) {
        console.error('❌ [DEBUG] Erro ao buscar ofertas para supermercados:', ofertasError);
      }


      console.log('🏷️ [DEBUG] Ofertas encontradas:', ofertas?.length || 0);

      const now = new Date();
      const todasOfertas = ofertas || [];
      
      const result = supermercados?.map(s => {
        const ofertasSupermercado = todasOfertas.filter(o => o.supermercado_id === s.id);
        const ofertasAtivas = ofertasSupermercado.filter(o => 
          o.ativo === true && (!o.data_fim || new Date(o.data_fim) > now)
        );
        
        const descontoMedio = ofertasSupermercado.length > 0 ? 
          ofertasSupermercado.reduce((sum, o) => sum + (Number(o.desconto_percentual) || 0), 0) / ofertasSupermercado.length : 0;

        const economiaGerada = ofertasSupermercado.reduce((sum, o) => {
          const precoOriginal = Number(o.preco_original) || 0;
          const precoOferta = Number(o.preco_oferta) || 0;
          return sum + Math.max(0, precoOriginal - precoOferta);
        }, 0);

        return {
          id: s.id,
          nome: s.nome,
          totalOfertas: ofertasSupermercado.length,
          ofertasAtivas: ofertasAtivas.length,
          descontoMedio: Math.round(descontoMedio * 100) / 100,
          economia_gerada: Math.round(economiaGerada * 100) / 100
        };
      }) || [];


      return result;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao buscar métricas de supermercados:', error);
      return [];
    }
  }

  async getCategoriaMetrics(): Promise<CategoriaMetrics[]> {
    try {

      
      // Buscar produtos ativos
      const { data: produtos, error: produtosError } = await supabase
        .from('produtos')
        .select('*')
        .eq('ativo', true);

      if (produtosError) {
        console.error('❌ [DEBUG] Erro ao buscar produtos:', produtosError);
        throw produtosError;
      }

      // Buscar ofertas
      const { data: ofertas, error: ofertasError } = await supabase
        .from('ofertas')
        .select('*');

      if (ofertasError) {
        console.error('❌ [DEBUG] Erro ao buscar ofertas para categorias:', ofertasError);
      }


      console.log('🏷️ [DEBUG] Ofertas encontradas:', ofertas?.length || 0);

      const todosProdutos = produtos || [];
      const todasOfertas = ofertas || [];
      const categoriaMap = new Map<string, {ofertas: any[], produtos: number}>();

      // Agrupar produtos por categoria
      todosProdutos.forEach(p => {
        const categoria = p.categoria || 'Sem categoria';
        if (!categoriaMap.has(categoria)) {
          categoriaMap.set(categoria, { ofertas: [], produtos: 0 });
        }
        const cat = categoriaMap.get(categoria)!;
        cat.produtos++;
        
        // Encontrar ofertas deste produto
        const ofertasProduto = todasOfertas.filter(o => o.produto_id === p.id);
        cat.ofertas.push(...ofertasProduto);
      });

      const result = Array.from(categoriaMap.entries()).map(([categoria, data]) => {
        const ofertas = data.ofertas;
        const descontoMedio = ofertas.length > 0 ? 
          ofertas.reduce((sum, o) => sum + (Number(o.desconto_percentual) || 0), 0) / ofertas.length : 0;

        return {
          categoria,
          totalOfertas: ofertas.length,
          descontoMedio: Math.round(descontoMedio * 100) / 100,
          popularidade: data.produtos
        };
      });


      return result;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao buscar métricas de categorias:', error);
      return [];
    }
  }

  async getTimelineData(days: number = 30): Promise<TimeSeriesData[]> {
    try {

      
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(endDate.getDate() - days);

      // Buscar ofertas por data
      const { data: ofertas, error: ofertasError } = await supabase
        .from('ofertas')
        .select('created_at')
        .gte('created_at', startDate.toISOString());

      if (ofertasError) {
        console.error('❌ [DEBUG] Erro ao buscar ofertas timeline:', ofertasError);
      }

      // Buscar usuários por data
      const { data: profiles, error: profilesError } = await supabase
        .from('profiles')
        .select('created_at, user_id')
        .gte('created_at', startDate.toISOString());

      if (profilesError) {
        console.error('❌ [DEBUG] Erro ao buscar profiles timeline:', profilesError);
      }

      // Buscar listas para calcular economia por data
      const { data: listas, error: listasError } = await supabase
        .from('listas_compras')
        .select('data_criacao, user_id, total_economia')
        .gte('data_criacao', startDate.toISOString());

      if (listasError) {
        console.error('❌ [DEBUG] Erro ao buscar listas timeline:', listasError);
      }





      // Criar mapa de datas
      const dateMap = new Map<string, TimeSeriesData>();
      
      for (let i = 0; i < days; i++) {
        const date = new Date(startDate);
        date.setDate(startDate.getDate() + i);
        const dateStr = date.toISOString().split('T')[0];
        
        dateMap.set(dateStr, {
          periodo: dateStr,
          ofertas: 0,
          usuarios: 0,
          economia: 0
        });
      }

      // Contar ofertas por data
      ofertas?.forEach(o => {
        const date = new Date(o.created_at).toISOString().split('T')[0];
        if (dateMap.has(date)) {
          dateMap.get(date)!.ofertas++;
        }
      });

      // Contar usuários por data
      profiles?.forEach(p => {
        const date = new Date(p.created_at).toISOString().split('T')[0];
        if (dateMap.has(date)) {
          dateMap.get(date)!.usuarios++;
        }
      });

      // Calcular economia por data
      listas?.forEach(lista => {
        const date = new Date(lista.data_criacao).toISOString().split('T')[0];
        if (dateMap.has(date)) {
          const economia = Number(lista.total_economia) || 0;
          dateMap.get(date)!.economia += economia;
        }
      });

      const result = Array.from(dateMap.values());

      return result;
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao buscar dados da timeline:', error);
      return [];
    }
  }

  async exportData(format: 'csv' | 'json' = 'json'): Promise<string> {
    try {

      
      const stats = await this.getDashboardStats();
      
      if (format === 'csv') {
        // Converter para CSV
        let csv = 'Tipo,Métrica,Valor\n';
        csv += `Ofertas,Total,${stats.ofertas.totalOfertas}\n`;
        csv += `Ofertas,Ativas,${stats.ofertas.ofertasAtivas}\n`;
        csv += `Ofertas,Destaque,${stats.ofertas.ofertasDestaque}\n`;
        csv += `Ofertas,Expiradas,${stats.ofertas.ofertasExpiradas}\n`;
        csv += `Ofertas,Desconto Médio,${stats.ofertas.descontoMedio.toFixed(2)}%\n`;
        csv += `Usuários,Total,${stats.usuarios.totalUsuarios}\n`;
        csv += `Usuários,Ativos,${stats.usuarios.usuariosAtivos}\n`;
        csv += `Listas,Criadas,${stats.usuarios.listasCreated}\n`;
        csv += `Economia,Total,${stats.usuarios.economiaTotal.toFixed(2)}\n`;
        csv += `Gastos,Total,${stats.usuarios.gastoTotal.toFixed(2)}\n`;
        return csv;
      }
      
      return JSON.stringify(stats, null, 2);
    } catch (error) {
      console.error('❌ [DEBUG] Erro ao exportar dados:', error);
      throw error;
    }
  }
}

export const analyticsService = new AnalyticsService();
