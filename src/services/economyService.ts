
import { supabase } from '@/integrations/supabase/client';
import { Oferta } from '@/services/produtoService';

// ============= INTERFACES CONSOLIDADAS =============

export interface EconomyResult {
  hasEconomy: boolean;
  amount: number;
  percentage: number;
  originalPrice: number | null;
  offerPrice: number;
}

export interface EconomyInfo {
  type: 'comparative' | 'historical' | 'hybrid' | 'simple_offer' | 'none';
  amount?: number;
  percentage?: number;
  text: string;
  badgeText: string;
  showBadge: boolean;
  historicalAmount?: number;     // Economia histórica (se existir)
  comparativeAmount?: number;    // Economia comparativa (se existir)
  hasHiddenValue?: boolean;      // Flag para indicar economia "escondida"
}

export interface UserEconomyData {
  economiaReal: number;
  totalItens: number;
  valorEstimadoTotal: number;
  valorRealTotal: number;
  numeroListas: number;
}

// Tipos de item para diferentes contextos com nomes corretos
export interface ItemListaService {
  nome_produto: string;
  preco_oferta?: number | null;      // Preço com desconto
  preco_original?: number | null;    // Preço sem desconto
  quantidade: number;
  // Campos deprecated mantidos para compatibilidade
  preco_estimado?: number | null;
  preco_pago?: number | null;
}

export interface ItemListaHook {
  nome: string;
  preco: number;           // Preço da oferta (com desconto)
  precoOriginal?: number;  // Preço original (sem desconto)
  quantidade: number;
}

// ============= CÁLCULOS DE ECONOMIA DE ITENS =============

/**
 * Calcula economia para um item da lista (contexto de serviço/banco)
 * Usa os novos campos com nomes semanticamente corretos
 */
export function calculateItemEconomyFromService(item: any): EconomyResult {
  // Usar novos campos primeiro, fallback para campos antigos
  const offerPrice = item.preco_oferta || item.preco_estimado || 0;
  const originalPrice = item.preco_original || item.preco_pago;
  
  if (originalPrice && originalPrice > offerPrice && offerPrice > 0) {
    const economyAmount = (originalPrice - offerPrice) * (item.quantidade || 1);
    const economyPercentage = ((originalPrice - offerPrice) / originalPrice) * 100;
    
    return {
      hasEconomy: true,
      amount: economyAmount,
      percentage: economyPercentage,
      originalPrice,
      offerPrice
    };
  }
  
  return {
    hasEconomy: false,
    amount: 0,
    percentage: 0,
    originalPrice,
    offerPrice
  };
}

/**
 * Calcula economia para um item da lista (contexto de hook/interface)
 */
export function calculateItemEconomyFromHook(item: ItemListaHook): EconomyResult {
  const offerPrice = item.preco || 0;
  const originalPrice = item.precoOriginal;
  
  if (originalPrice && originalPrice > offerPrice && offerPrice > 0) {
    const economyAmount = (originalPrice - offerPrice) * (item.quantidade || 1);
    const economyPercentage = ((originalPrice - offerPrice) / originalPrice) * 100;
    
    return {
      hasEconomy: true,
      amount: economyAmount,
      percentage: economyPercentage,
      originalPrice,
      offerPrice
    };
  }
  
  return {
    hasEconomy: false,
    amount: 0,
    percentage: 0,
    originalPrice,
    offerPrice
  };
}

// ============= CÁLCULOS DE ECONOMIA TOTAL =============

/**
 * Calcula economia total de uma lista de itens (contexto de serviço)
 */
export function calculateTotalEconomyFromService(itens: any[]): number {
  return itens.reduce((total, item) => {
    const itemEconomy = calculateItemEconomyFromService(item);
    return total + itemEconomy.amount;
  }, 0);
}

/**
 * Calcula economia total de uma lista de itens (contexto de hook)
 */
export function calculateTotalEconomyFromHook(itens: ItemListaHook[]): number {
  return itens.reduce((total, item) => {
    const itemEconomy = calculateItemEconomyFromHook(item);
    return total + itemEconomy.amount;
  }, 0);
}

// ============= CÁLCULOS DE ECONOMIA DE OFERTAS =============

/**
 * Calcula informações de economia para ofertas, sempre priorizando a MAIOR economia disponível
 */
export function calculateOfferEconomyInfo(
  oferta: Oferta, 
  ofertasComparacao: Oferta[] = []
): EconomyInfo {
  const temComparacao = ofertasComparacao.length > 1;
  const temPrecoOriginal = oferta.preco_original > oferta.preco_oferta;
  
  let economiaHistorica = 0;
  let economiaComparativa = 0;
  let percentualHistorico = 0;
  let percentualComparativo = 0;
  
  // Calcular economia histórica se existir
  if (temPrecoOriginal) {
    economiaHistorica = oferta.preco_original - oferta.preco_oferta;
    percentualHistorico = oferta.desconto_percentual || 0;
  }
  
  // Calcular economia comparativa se existir
  if (temComparacao) {
    const precoMaisCaro = Math.max(...ofertasComparacao.map(o => o.preco_oferta));
    const precoMaisBarato = Math.min(...ofertasComparacao.map(o => o.preco_oferta));
    
    if (oferta.preco_oferta === precoMaisBarato && precoMaisCaro > precoMaisBarato) {
      economiaComparativa = precoMaisCaro - precoMaisBarato;
      percentualComparativo = ((precoMaisCaro - precoMaisBarato) / precoMaisCaro) * 100;
    }
  }
  
  // Determinar qual economia é maior e qual usar
  const usarEconomiaComparativa = economiaComparativa > economiaHistorica;
  const economiaFinal = Math.max(economiaComparativa, economiaHistorica);
  const percentualFinal = usarEconomiaComparativa ? percentualComparativo : percentualHistorico;
  
  // Cenário 1: Tem comparação E é a melhor opção entre similares
  if (temComparacao && economiaComparativa > 0) {
    const totalOpcoes = ofertasComparacao.length;
    const temEconomiaEscondida = economiaHistorica > 0 && economiaComparativa !== economiaHistorica;
    
    return {
      type: usarEconomiaComparativa ? 'comparative' : 'hybrid',
      amount: economiaFinal,
      percentage: percentualFinal,
      historicalAmount: economiaHistorica > 0 ? economiaHistorica : undefined,
      comparativeAmount: economiaComparativa > 0 ? economiaComparativa : undefined,
      hasHiddenValue: temEconomiaEscondida,
      text: usarEconomiaComparativa 
        ? `Você economiza até ${economiaFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}` 
        : `Economia: ${economiaFinal.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
      badgeText: usarEconomiaComparativa 
        ? `💎 MELHOR ENTRE ${totalOpcoes}` 
        : `${Math.round(percentualFinal)}% OFF`,
      showBadge: true
    };
  }
  
  // Cenário 2: Tem comparação mas não é a melhor opção
  if (temComparacao && economiaComparativa === 0) {
    if (temPrecoOriginal) {
      return {
        type: 'historical',
        amount: economiaHistorica,
        percentage: percentualHistorico,
        historicalAmount: economiaHistorica,
        text: `Economia: ${economiaHistorica.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
        badgeText: `${Math.round(percentualHistorico)}% OFF`,
        showBadge: true
      };
    }
    
    return {
      type: 'simple_offer',
      text: 'Compare preços similares',
      badgeText: 'VER SIMILARES',
      showBadge: true
    };
  }
  
  // Cenário 3: Produto único com preço original
  if (temPrecoOriginal) {
    return {
      type: 'historical',
      amount: economiaHistorica,
      percentage: percentualHistorico,
      historicalAmount: economiaHistorica,
      text: `Economia: ${economiaHistorica.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}`,
      badgeText: `${Math.round(percentualHistorico)}% OFF`,
      showBadge: true
    };
  }
  
  // Cenário 4: Produto único sem preço original
  return {
    type: 'simple_offer',
    text: 'Produto em oferta',
    badgeText: 'OFERTA',
    showBadge: true
  };
}

// ============= CÁLCULOS DE ECONOMIA DE USUÁRIOS (ADMIN) =============

/**
 * Calcula economia real de um usuário baseada em listas concluídas
 * Atualizado para usar novos campos com nomes corretos
 */
export async function calculateUserEconomy(userId: string): Promise<UserEconomyData> {
  const { data: economiaData } = await supabase
    .from('listas_compras')
    .select(`
      user_id,
      itens_lista(
        quantidade,
        preco_oferta,
        preco_original,
        preco_estimado,
        preco_pago
      )
    `)
    .eq('user_id', userId);

  const listasUsuario = economiaData || [];
  
  let economiaReal = 0;
  let totalItens = 0;
  let valorEstimadoTotal = 0;
  let valorRealTotal = 0;
  const numeroListas = listasUsuario.length;

  // Calcular economia real usando novos campos com fallback
  listasUsuario.forEach(lista => {
    const itens = lista.itens_lista || [];
    
    itens.forEach((item: any) => {
      const quantidade = item.quantidade || 1;
      // Usar novos campos primeiro, fallback para campos antigos
      const precoOferta = item.preco_oferta || item.preco_estimado || 0;
      const precoOriginal = item.preco_original || item.preco_pago;

      totalItens += quantidade;
      valorEstimadoTotal += precoOferta * quantidade;

      // Se tem preço original válido, calcular economia
      if (precoOriginal !== null && precoOriginal !== undefined && precoOriginal > 0) {
        valorRealTotal += precoOriginal * quantidade;
        
        // Economia = preço original - preço oferta (se positivo, economizou)
        if (precoOferta > 0 && precoOriginal > precoOferta) {
          const economiaItem = (precoOriginal - precoOferta) * quantidade;
          economiaReal += economiaItem;
        }
      }
    });
  });

  return {
    economiaReal,
    totalItens,
    valorEstimadoTotal,
    valorRealTotal,
    numeroListas
  };
}

/**
 * Calcula potencial de economia baseado em ofertas disponíveis
 */
export function calculatePotentialEconomy(ofertas: Oferta[]): number {
  let totalEconomia = 0;
  
  ofertas.forEach(oferta => {
    const economyInfo = calculateOfferEconomyInfo(oferta, [oferta]);
    
    // Somar apenas ofertas com economia válida
    if (economyInfo.amount && economyInfo.amount > 0) {
      totalEconomia += economyInfo.amount;
    }
  });
  
  return totalEconomia;
}

// ============= FUNÇÕES DE BANCO DE DADOS =============

/**
 * Calcular economia de uma lista específica via função do banco
 */
export async function calcularEconomiaLista(listaId: string): Promise<number> {
  try {
    const { data, error } = await supabase
      .rpc('calcular_economia_lista', { lista_id_param: listaId });
    
    if (error) throw error;
    return data || 0;
  } catch (error) {
    console.error('❌ Erro ao calcular economia da lista:', error);
    return 0;
  }
}

/**
 * Recalcular economia de todas as listas de um usuário via função do banco
 */
export async function recalcularEconomiaUsuario(userId: string): Promise<void> {
  try {
    const { error } = await supabase
      .rpc('recalcular_economia_usuario', { user_id_param: userId });
    
    if (error) throw error;
  } catch (error) {
    console.error('❌ Erro ao recalcular economia do usuário:', error);
    throw error;
  }
}

/**
 * Recalcular economia de todos os usuários (para uso administrativo)
 */
export async function recalcularEconomiaTodos(): Promise<void> {
  try {
    // Buscar todos os usuários
    const { data: usuarios, error: usuariosError } = await supabase
      .from('profiles')
      .select('user_id');

    if (usuariosError) throw usuariosError;
    if (!usuarios) return;

    // Recalcular para cada usuário
    const promessas = usuarios.map(usuario => 
      recalcularEconomiaUsuario(usuario.user_id)
    );

    await Promise.all(promessas);
  } catch (error) {
    console.error('❌ Erro ao recalcular economia de todos:', error);
    throw error;
  }
}

// ============= UTILITIES DE ESTILO =============

export function getBadgeStyle(economyInfo: EconomyInfo): string {
  switch (economyInfo.type) {
    case 'comparative':
      return "bg-blue-500 text-white shadow-lg shadow-blue-200";
    case 'hybrid':
      // Badge especial para economia híbrida (melhor de ambos os mundos)
      return "bg-gradient-to-r from-purple-500 to-blue-500 text-white shadow-lg shadow-purple-200";
    case 'historical':
      if ((economyInfo.percentage || 0) >= 50) return "bg-red-500 text-white shadow-lg shadow-red-200";
      if ((economyInfo.percentage || 0) >= 30) return "bg-orange-500 text-white shadow-lg shadow-orange-200";
      return "bg-green-500 text-white shadow-lg shadow-green-200";
    case 'simple_offer':
      return "bg-amber-500 text-white shadow-lg shadow-amber-200";
    default:
      return "bg-gray-500 text-white";
  }
}

export function getDiscountGradient(economyInfo: EconomyInfo): string {
  switch (economyInfo.type) {
    case 'comparative':
      return "from-blue-500 to-cyan-500";
    case 'hybrid':
      // Gradiente especial para economia híbrida
      return "from-purple-500 to-blue-500";
    case 'historical':
      const discount = economyInfo.percentage || 0;
      if (discount >= 50) return "from-red-500 to-pink-500";
      if (discount >= 30) return "from-orange-500 to-red-500";
      if (discount >= 15) return "from-yellow-500 to-orange-500";
      return "from-green-500 to-yellow-500";
    case 'simple_offer':
      return "from-amber-500 to-yellow-500";
    default:
      return "from-gray-500 to-gray-600";
  }
}
