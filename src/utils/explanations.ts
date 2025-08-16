
export interface MetricExplanation {
  title: string;
  tooltip: string;
  content: string;
  formula?: string;
  example?: string;
}

export const explanations: Record<string, MetricExplanation> = {
  // EconomiaStats
  ofertasHoje: {
    title: "Ofertas Hoje",
    tooltip: "Número de promoções ativas encontradas hoje",
    content: "Este número representa o total de ofertas e promoções que estão ativas hoje em todos os supermercados cadastrados. Essas ofertas são atualizadas constantemente ao longo do dia.",
    example: "Se aparecer '42', significa que existem 42 produtos diferentes em promoção hoje nos supermercados da sua região."
  },
  
  potencialHoje: {
    title: "Potencial de Economia Hoje",
    tooltip: "Valor máximo que você pode economizar hoje",
    content: "Este valor mostra o quanto você pode economizar hoje caso aproveite todas as ofertas disponíveis. É calculado com base nas promoções ativas e no histórico dos produtos que você costuma comprar.",
    formula: "Soma de: (Preço Original - Preço em Oferta) × Quantidade Média Comprada",
    example: "R$ 45 significa que você pode economizar até R$ 45 se comprar os produtos em oferta que costuma usar."
  },
  
  economizado: {
    title: "Total Economizado",
    tooltip: "Valor total que você já economizou usando o app",
    content: "Este valor representa o total de dinheiro que você economizou ao usar nossas ofertas em comparação com os preços regulares. É a diferença entre o que você pagou e o que pagaria sem as promoções.",
    formula: "Soma de: (Preço sem Desconto - Preço Pago) para todos os produtos comprados",
    example: "R$ 180 significa que você já economizou R$ 180 comprando produtos em oferta através do app."
  },
  
  // GastosChart
  gastosMensais: {
    title: "Gráfico de Gastos Mensais",
    tooltip: "Evolução dos seus gastos e economia por mês",
    content: "Este gráfico mostra como seus gastos e economia evoluíram ao longo dos meses. A barra azul representa o total gasto, e a barra verde representa o total economizado em cada mês.",
    example: "Use este gráfico para identificar padrões: em quais meses você mais gastou ou economizou?"
  },
  
  gastosPorCategoria: {
    title: "Gastos por Categoria",
    tooltip: "Distribuição dos seus gastos por tipo de produto",
    content: "Este gráfico circular mostra como seus gastos se distribuem entre as diferentes categorias de produtos (higiene, alimentação, limpeza, etc.). Ajuda a identificar onde você gasta mais.",
    example: "Se 'Alimentação' representa 60% do círculo, significa que 60% dos seus gastos são com comida."
  },
  
  gastosPorSupermercado: {
    title: "Gastos por Supermercado",
    tooltip: "Comparação de gastos entre diferentes supermercados",
    content: "Este gráfico mostra quanto você gastou em cada supermercado. As barras azuis mostram o valor gasto, e as verdes mostram quanto economizou em cada estabelecimento.",
    example: "Use para descobrir qual supermercado oferece melhores preços para seu perfil de compras."
  },
  
  // MetricCard (Admin)
  totalGasto: {
    title: "Total Gasto (Clientes)",
    tooltip: "Soma de todos os gastos dos clientes",
    content: "Este valor representa a soma total de todos os gastos realizados pelos clientes da plataforma. Ajuda a medir o volume financeiro movimentado.",
    formula: "Soma de: Preço × Quantidade de todos os itens comprados por todos os usuários"
  },
  
  totalEconomizado: {
    title: "Total Economizado (Clientes)", 
    tooltip: "Economia total gerada para todos os clientes",
    content: "Este valor mostra o total de economia gerada para todos os clientes da plataforma. É uma métrica importante para demonstrar o valor que o serviço oferece.",
    formula: "Soma de: (Preço Original - Preço Pago) de todos os produtos de todos os usuários"
  },
  
  listasCriadas: {
    title: "Listas Criadas (Clientes)",
    tooltip: "Número total de listas de compras criadas",
    content: "Este número representa quantas listas de compras foram criadas pelos clientes. Indica o nível de engajamento e uso da plataforma.",
    example: "2.450 listas significa alta utilização da funcionalidade de listas de compras."
  }
};
