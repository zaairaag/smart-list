-- Add indexes for better query performance on ofertas table
CREATE INDEX IF NOT EXISTS idx_ofertas_ativo ON ofertas(ativo);
CREATE INDEX IF NOT EXISTS idx_ofertas_destaque ON ofertas(destaque);
CREATE INDEX IF NOT EXISTS idx_ofertas_desconto ON ofertas(desconto_percentual);
CREATE INDEX IF NOT EXISTS idx_ofertas_preco ON ofertas(preco_oferta);
CREATE INDEX IF NOT EXISTS idx_ofertas_data_fim ON ofertas(data_fim);
CREATE INDEX IF NOT EXISTS idx_ofertas_produto_id ON ofertas(produto_id);
CREATE INDEX IF NOT EXISTS idx_ofertas_supermercado_id ON ofertas(supermercado_id);

-- Add indexes for products table
CREATE INDEX IF NOT EXISTS idx_produtos_categoria ON produtos(categoria);
CREATE INDEX IF NOT EXISTS idx_produtos_nome ON produtos USING gin(nome gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_produtos_ativo ON produtos(ativo);

-- Add indexes for supermercados table
CREATE INDEX IF NOT EXISTS idx_supermercados_nome ON supermercados USING gin(nome gin_trgm_ops);
CREATE INDEX IF NOT EXISTS idx_supermercados_ativo ON supermercados(ativo);

-- Add indexes for user-specific tables
CREATE INDEX IF NOT EXISTS idx_produtos_favoritos_user_id ON produtos_favoritos(user_id);
CREATE INDEX IF NOT EXISTS idx_produtos_favoritos_nome ON produtos_favoritos(nome_produto);

CREATE INDEX IF NOT EXISTS idx_listas_compras_user_id ON listas_compras(user_id);
CREATE INDEX IF NOT EXISTS idx_listas_compras_concluida ON listas_compras(concluida);

CREATE INDEX IF NOT EXISTS idx_itens_lista_lista_id ON itens_lista(lista_id);
CREATE INDEX IF NOT EXISTS idx_itens_lista_comprado ON itens_lista(comprado);

CREATE INDEX IF NOT EXISTS idx_historico_compras_user_id ON historico_compras(user_id);
CREATE INDEX IF NOT EXISTS idx_historico_compras_data ON historico_compras(data_compra);

-- Enable pg_trgm extension for text search (if not already enabled)
CREATE EXTENSION IF NOT EXISTS pg_trgm;