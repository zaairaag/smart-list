
import { formatCurrency, formatDate } from './formatters';

interface ProdutoWhatsApp {
  nome: string;
  preco: number;
  precoOriginal?: number;
  quantidade: number;
  categoria: string;
  supermercado?: string;
}

interface ListaWhatsApp {
  nome: string;
  data: string;
  produtos: ProdutoWhatsApp[];
}

// Emojis temáticos por categoria
const emojiCategoria: Record<string, string> = {
  'Açougue': '🥩',
  'Carnes': '🥩',
  'Mercearia': '📦',
  'Frutas': '🍎',
  'Frutas e Verduras': '🍎',
  'Legumes': '🥕',
  'Verduras': '🥕',
  'Laticínios': '🥛',
  'Bebidas': '🥤',
  'Limpeza': '🧽',
  'Higiene': '🧴',
  'Padaria': '🍞',
  'Congelados': '🧊',
  'Doces': '🍬',
  'Cereais': '🌾',
  'Condimentos': '🧂',
  'Outros': '📦'
};

function obterEmojiCategoria(categoria: string): string {
  return emojiCategoria[categoria] || '📦';
}

function formatarUnidade(quantidade: number): string {
  if (quantidade === 1) return '1 un.';
  if (quantidade < 1) return `${quantidade}kg`;
  return `${quantidade} un.`;
}

export function gerarMensagemWhatsAppCompleta(lista: ListaWhatsApp): string {
  const hoje = new Date();
  const dataFormatada = formatDate(lista.data || hoje.toISOString());
  
  // Calcular totais
  let totalOriginal = 0;
  let totalComDesconto = 0;
  let totalEconomia = 0;
  
  lista.produtos.forEach(produto => {
    const precoOriginal = produto.precoOriginal || produto.preco;
    const precoOferta = produto.preco;
    const quantidade = produto.quantidade;
    
    totalOriginal += precoOriginal * quantidade;
    totalComDesconto += precoOferta * quantidade;
    totalEconomia += (precoOriginal - precoOferta) * quantidade;
  });
  
  const percentualEconomia = totalOriginal > 0 ? (totalEconomia / totalOriginal) * 100 : 0;
  
  // Cabeçalho
  let mensagem = `🛒 *PromoJUINA – Sua Lista de Economia*\n`;
  mensagem += `🗓️ ${dataFormatada}\n\n`;
  
  mensagem += `💸 Total sem comparar: ~${formatCurrency(totalOriginal)}~\n`;
  mensagem += `✅ Com PromoJUINA: ${formatCurrency(totalComDesconto)}\n`;
  mensagem += `🎉 *Você economizou ${formatCurrency(totalEconomia)}!* (${percentualEconomia.toFixed(0)}%)\n\n`;
  
  mensagem += `🔎 Confira as maiores economias por produto:\n\n`;
  
  // Agrupar produtos por supermercado primeiro, depois por categoria
  const supermercados = lista.produtos.reduce((acc, produto) => {
    const supermercado = produto.supermercado || 'Outros Supermercados';
    if (!acc[supermercado]) acc[supermercado] = {};
    
    const categoria = produto.categoria || 'Outros';
    if (!acc[supermercado][categoria]) acc[supermercado][categoria] = [];
    acc[supermercado][categoria].push(produto);
    
    return acc;
  }, {} as Record<string, Record<string, ProdutoWhatsApp[]>>);
  
  // Gerar lista de produtos por supermercado e categoria
  Object.entries(supermercados).forEach(([supermercado, categorias]) => {
    mensagem += `🏪 *${supermercado}*\n\n`;
    
    Object.entries(categorias).forEach(([categoria, produtos]) => {
      const emojiCat = obterEmojiCategoria(categoria);
      mensagem += `${emojiCat} *${categoria}*\n`;
      
      produtos.forEach(produto => {
        const precoOriginal = produto.precoOriginal || produto.preco;
        const precoOferta = produto.preco;
        const quantidade = produto.quantidade;
        const economiaUnitaria = precoOriginal - precoOferta;
        const economiaTotal = economiaUnitaria * quantidade;
        
        // Formato: • Nome do produto (quantidade): ~preço antigo~ → preço atual
        mensagem += `• ${produto.nome} (${formatarUnidade(quantidade)}): ~${formatCurrency(precoOriginal)}~ → ${formatCurrency(precoOferta)}\n`;
        
        if (economiaUnitaria > 0) {
          if (quantidade === 1) {
            mensagem += `  💰 *Economia: ${formatCurrency(economiaUnitaria)}*\n`;
          } else {
            mensagem += `  💰 *Economia: ${formatCurrency(economiaUnitaria)} por un. (${formatCurrency(economiaTotal)} no total)*\n`;
          }
        }
      });
      
      mensagem += '\n';
    });
  });
  
  // Resumo final
  mensagem += `📊 *Resumo Final:*\n`;
  mensagem += `💸 Antes: ~${formatCurrency(totalOriginal)}~\n`;
  mensagem += `✅ Agora: ${formatCurrency(totalComDesconto)}\n`;
  mensagem += `🎯 *Economia total: ${formatCurrency(totalEconomia)}* 😍😍\n\n`;
  
  mensagem += `🚀 *Use o PromoJUINA antes de fazer compras!*\n`;
  mensagem += `📱 Comparador inteligente que te mostra onde está mais barato 🛍️`;
  
  return mensagem;
}

export function enviarWhatsApp(mensagem: string) {
  const phoneNumber = '556631913606';
  const mensagemEncoded = encodeURIComponent(mensagem);
  window.open(`https://wa.me/${phoneNumber}?text=${mensagemEncoded}`, '_blank');
}
