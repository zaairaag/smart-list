
import { supermercadoService } from './supermercadoService';
import { ItemLista } from '@/hooks/useListaCompras';
import { logger } from '@/utils/logger';

export interface SupermercadoRota {
  id: string;
  nome: string;
  endereco?: string;
  latitude: number;
  longitude: number;
  produtos: ItemLista[];
  totalItens: number;
  valorTotal: number;
}

export interface RotaOtimizada {
  supermercados: SupermercadoRota[];
  totalSupermercados: number;
  valorTotalRota: number;
  googleMapsUrl: string;
}

class RotaService {
  /**
   * Agrupa itens da lista por supermercado
   */
  private agruparItensPorSupermercado(itens: ItemLista[]): Map<string, ItemLista[]> {
    const grupos = new Map<string, ItemLista[]>();
    
    itens.forEach(item => {
      if (!item.supermercado) {
        logger.debug('Item sem supermercado:', { item: item.nome });
        return;
      }
      
      const supermercado = item.supermercado.trim();
      if (!grupos.has(supermercado)) {
        grupos.set(supermercado, []);
      }
      grupos.get(supermercado)?.push(item);
    });
    
    logger.debug('Itens agrupados por supermercado:', { 
      grupos: Array.from(grupos.keys()),
      totalGrupos: grupos.size
    });
    return grupos;
  }

  /**
   * Busca supermercado por nome (busca flexível)
   */
  private buscarSupermercadoPorNome(nome: string, supermercados: any[]): any | null {
    const nomeNormalizado = nome.toLowerCase().trim();
    
    logger.debug('Buscando supermercado:', { 
      nomeBuscado: nomeNormalizado,
      supermercadosDisponiveis: supermercados.map(s => s.nome.toLowerCase().trim())
    });
    
    // Busca exata primeiro
    let encontrado = supermercados.find(s => 
      s.nome.toLowerCase().trim() === nomeNormalizado
    );
    
    if (encontrado) {
      logger.debug('Supermercado encontrado (busca exata):', { nome: encontrado.nome });
      return encontrado;
    }
    
    // Busca parcial se não encontrar exata
    encontrado = supermercados.find(s => 
      s.nome.toLowerCase().trim().includes(nomeNormalizado) || 
      nomeNormalizado.includes(s.nome.toLowerCase().trim())
    );
    
    if (encontrado) {
      logger.debug('Supermercado encontrado (busca parcial):', { nome: encontrado.nome });
    } else {
      logger.warn('Supermercado não encontrado:', { 
        nomeBuscado: nomeNormalizado,
        opcoes: supermercados.map(s => s.nome)
      });
    }
    
    return encontrado;
  }

  /**
   * Valida se as coordenadas são válidas
   */
  private validarCoordenadas(latitude: any, longitude: any): boolean {
    const lat = Number(latitude);
    const lng = Number(longitude);
    
    const isValid = !isNaN(lat) && !isNaN(lng) && 
                   lat >= -90 && lat <= 90 && 
                   lng >= -180 && lng <= 180 &&
                   lat !== 0 && lng !== 0;
    
    logger.debug('Validação de coordenadas:', { 
      latitude: lat, 
      longitude: lng, 
      isValid 
    });
    
    return isValid;
  }

  /**
   * Gera rota otimizada com base nos itens da lista
   */
  async gerarRotaOtimizada(itens: ItemLista[]): Promise<RotaOtimizada | null> {
    try {
      logger.info('=== INICIANDO GERAÇÃO DE ROTA ===');
      logger.info('Total de itens na lista:', itens.length);
      
      // Agrupar itens por supermercado
      const grupos = this.agruparItensPorSupermercado(itens);
      
      if (grupos.size === 0) {
        logger.warn('Nenhum item com supermercado definido');
        return null;
      }
      
      logger.info(`Encontrados ${grupos.size} supermercados únicos:`, Array.from(grupos.keys()));
      
      // Buscar dados completos dos supermercados
      const todosSupermercados = await supermercadoService.getAll();
      logger.info('Supermercados cadastrados no sistema:', {
        total: todosSupermercados.length,
        nomes: todosSupermercados.map(s => s.nome),
        comCoordenadas: todosSupermercados.filter(s => 
          this.validarCoordenadas(s.latitude, s.longitude)
        ).length
      });
      
      const supermercadosRota: SupermercadoRota[] = [];
      
      for (const [nomeSupermercado, produtosGrupo] of grupos) {
        logger.info(`--- Processando supermercado: ${nomeSupermercado} ---`);
        
        const supermercado = this.buscarSupermercadoPorNome(nomeSupermercado, todosSupermercados);
        
        if (!supermercado) {
          logger.warn(`Supermercado '${nomeSupermercado}' não encontrado no cadastro`);
          continue;
        }
        
        logger.info('Supermercado encontrado:', {
          id: supermercado.id,
          nome: supermercado.nome,
          endereco: supermercado.endereco,
          latitude: supermercado.latitude,
          longitude: supermercado.longitude
        });
        
        // Verificar se tem coordenadas válidas
        if (!this.validarCoordenadas(supermercado.latitude, supermercado.longitude)) {
          logger.warn(`Supermercado '${supermercado.nome}' sem coordenadas válidas`, {
            latitude: supermercado.latitude,
            longitude: supermercado.longitude
          });
          continue;
        }
        
        const valorTotal = produtosGrupo.reduce((total, item) => 
          total + (item.preco * item.quantidade), 0
        );
        
        supermercadosRota.push({
          id: supermercado.id,
          nome: supermercado.nome,
          endereco: supermercado.endereco || undefined,
          latitude: Number(supermercado.latitude),
          longitude: Number(supermercado.longitude),
          produtos: produtosGrupo,
          totalItens: produtosGrupo.reduce((total, item) => total + item.quantidade, 0),
          valorTotal
        });
        
        logger.info(`Supermercado '${supermercado.nome}' adicionado à rota com sucesso`);
      }
      
      logger.info('=== RESULTADO FINAL ===');
      logger.info(`Supermercados válidos para rota: ${supermercadosRota.length}`);
      
      if (supermercadosRota.length === 0) {
        logger.warn('Nenhum supermercado válido encontrado para rota');
        return null;
      }
      
      // Gerar URL do Google Maps
      const googleMapsUrl = this.gerarUrlGoogleMaps(supermercadosRota);
      
      const rotaOtimizada: RotaOtimizada = {
        supermercados: supermercadosRota,
        totalSupermercados: supermercadosRota.length,
        valorTotalRota: supermercadosRota.reduce((total, s) => total + s.valorTotal, 0),
        googleMapsUrl
      };
      
      logger.info('Rota otimizada gerada com sucesso:', {
        totalSupermercados: rotaOtimizada.totalSupermercados,
        valorTotal: rotaOtimizada.valorTotalRota,
        url: googleMapsUrl
      });
      
      return rotaOtimizada;
      
    } catch (error) {
      logger.error('Erro ao gerar rota otimizada:', error);
      return null;
    }
  }

  /**
   * Gera URL do Google Maps com waypoints otimizados
   */
  private gerarUrlGoogleMaps(supermercados: SupermercadoRota[]): string {
    if (supermercados.length === 0) return '';
    
    const baseUrl = 'https://www.google.com/maps/dir/?api=1';
    
    if (supermercados.length === 1) {
      // Se há apenas um supermercado, criar rota simples
      const destino = supermercados[0];
      return `${baseUrl}&destination=${destino.latitude},${destino.longitude}`;
    }
    
    // Para múltiplos supermercados, usar waypoints
    const origem = supermercados[0];
    const destino = supermercados[supermercados.length - 1];
    
    const waypoints = supermercados.slice(1, -1)
      .map(s => `${s.latitude},${s.longitude}`)
      .join('|');
    
    let url = `${baseUrl}&origin=${origem.latitude},${origem.longitude}&destination=${destino.latitude},${destino.longitude}`;
    
    if (waypoints) {
      url += `&waypoints=optimize:true|${waypoints}`;
    }
    
    return url;
  }

  /**
   * Verifica se é possível gerar rota para os itens
   */
  async podeGerarRota(itens: ItemLista[]): Promise<boolean> {
    try {
      logger.info('=== VERIFICANDO POSSIBILIDADE DE ROTA ===');
      logger.info('Total de itens:', itens.length);
      
      if (itens.length === 0) {
        logger.info('Lista vazia, não pode gerar rota');
        return false;
      }
      
      const grupos = this.agruparItensPorSupermercado(itens);
      
      if (grupos.size === 0) {
        logger.info('Nenhum item com supermercado definido');
        return false;
      }
      
      logger.info(`Supermercados únicos encontrados: ${grupos.size}`);
      
      const todosSupermercados = await supermercadoService.getAll();
      logger.info('Total de supermercados cadastrados:', todosSupermercados.length);
      
      let supermercadosComCoordenadas = 0;
      
      for (const [nomeSupermercado] of grupos) {
        logger.info(`Verificando: ${nomeSupermercado}`);
        
        const supermercado = this.buscarSupermercadoPorNome(nomeSupermercado, todosSupermercados);
        
        if (!supermercado) {
          logger.warn(`Supermercado '${nomeSupermercado}' não encontrado`);
          continue;
        }
        
        if (this.validarCoordenadas(supermercado.latitude, supermercado.longitude)) {
          supermercadosComCoordenadas++;
          logger.info(`✓ ${supermercado.nome} tem coordenadas válidas`);
        } else {
          logger.warn(`✗ ${supermercado.nome} não tem coordenadas válidas`);
        }
      }
      
      const podeGerar = supermercadosComCoordenadas >= 1;
      
      logger.info('=== RESULTADO VERIFICAÇÃO ===');
      logger.info(`Supermercados com coordenadas: ${supermercadosComCoordenadas}`);
      logger.info(`Pode gerar rota: ${podeGerar}`);
      
      return podeGerar;
      
    } catch (error) {
      logger.error('Erro ao verificar possibilidade de rota:', error);
      return false;
    }
  }
}

export const rotaService = new RotaService();
