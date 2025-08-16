import { Oferta } from '@/services/produtoService';

/**
 * Utilitários para gerenciar similaridade entre produtos
 */

/**
 * Gera um identificador de grupo de comparação sugerido baseado no produto
 */
export function gerarGrupoComparacao(nome: string, categoria: string, unidade: string): string {
  // Remove acentos e caracteres especiais
  const normalizar = (str: string) => str
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '');

  const nomeNormalizado = normalizar(nome);
  const categoriaNormalizada = normalizar(categoria);
  const unidadeNormalizada = normalizar(unidade);

  return `${categoriaNormalizada}_${nomeNormalizado}_${unidadeNormalizada}`;
}

/**
 * Busca produtos similares baseado em nome e categoria
 */
export function buscarProdutosSimilares(
  produto: { nome: string; categoria: string; unidade: string },
  listaProdutos: any[]
): any[] {
  const palavrasChave = produto.nome.toLowerCase().split(' ');
  
  return listaProdutos.filter(p => {
    if (p.categoria !== produto.categoria || p.unidade !== produto.unidade) {
      return false;
    }
    
    const nomeComparacao = p.nome.toLowerCase();
    const palavrasComuns = palavrasChave.filter(palavra => 
      palavra.length > 2 && nomeComparacao.includes(palavra)
    );
    
    // Considera similar se tem pelo menos 2 palavras em comum
    return palavrasComuns.length >= 2;
  });
}

/**
 * Verifica se duas ofertas pertencem ao mesmo grupo de comparação
 */
export function saoOfertasSimilares(oferta1: Oferta, oferta2: Oferta): boolean {
  // Se ambos têm grupo_comparacao e são iguais
  if (oferta1.produtos.grupo_comparacao && 
      oferta2.produtos.grupo_comparacao && 
      oferta1.produtos.grupo_comparacao === oferta2.produtos.grupo_comparacao) {
    return true;
  }
  
  // Se são o mesmo produto (mesmo ID)
  if (oferta1.produto_id === oferta2.produto_id) {
    return true;
  }
  
  return false;
}

/**
 * Agrupa ofertas por similaridade
 */
export function agruparOfertasPorSimilaridade(ofertas: Oferta[]): Map<string, Oferta[]> {
  const grupos = new Map<string, Oferta[]>();
  
  ofertas.forEach(oferta => {
    // Use grupo_comparacao se disponível e permitido, senão usa produto_id
    const chaveGrupo = (oferta.produtos.grupo_comparacao && oferta.produtos.permite_comparacao)
      ? oferta.produtos.grupo_comparacao 
      : oferta.produto_id;
    
    if (!grupos.has(chaveGrupo)) {
      grupos.set(chaveGrupo, []);
    }
    grupos.get(chaveGrupo)!.push(oferta);
  });
  
  return grupos;
}

/**
 * Valida se um grupo de comparação é válido
 */
export function validarGrupoComparacao(grupo: string): { valido: boolean; mensagem?: string } {
  if (!grupo || grupo.trim().length === 0) {
    return { valido: false, mensagem: "Grupo não pode estar vazio" };
  }
  
  if (grupo.length < 3) {
    return { valido: false, mensagem: "Grupo deve ter pelo menos 3 caracteres" };
  }
  
  if (!/^[a-z0-9_]+$/.test(grupo)) {
    return { valido: false, mensagem: "Use apenas letras minúsculas, números e underscore" };
  }
  
  return { valido: true };
}

/**
 * Sugere grupos de comparação baseado em produtos existentes
 */
export function sugerirGruposComparacao(
  categoria: string, 
  unidade: string, 
  produtosExistentes: any[]
): string[] {
  const produtosMesmaCategoria = produtosExistentes.filter(p => 
    p.categoria === categoria && p.unidade === unidade && p.grupo_comparacao
  );
  
  const gruposExistentes = new Set(
    produtosMesmaCategoria
      .map(p => p.grupo_comparacao)
      .filter(Boolean)
  );
  
  return Array.from(gruposExistentes).slice(0, 5); // Máximo 5 sugestões
}