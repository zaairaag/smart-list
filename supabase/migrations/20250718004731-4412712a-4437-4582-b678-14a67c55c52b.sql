-- Limpeza dos dados mockados existentes
DELETE FROM ofertas;
DELETE FROM produtos;
DELETE FROM supermercados;
DELETE FROM categorias;
DELETE FROM unidades;

-- Inserir unidades brasileiras
INSERT INTO unidades (nome, sigla, descricao, ordem) VALUES
('Quilograma', 'kg', 'Unidade de massa', 1),
('Grama', 'g', 'Unidade de massa', 2),
('Litro', 'L', 'Unidade de volume', 3),
('Mililitro', 'ml', 'Unidade de volume', 4),
('Unidade', 'un', 'Unidade individual', 5),
('Pacote', 'pct', 'Embalagem em pacote', 6),
('Caixa', 'cx', 'Embalagem em caixa', 7),
('Lata', 'lata', 'Embalagem em lata', 8),
('Garrafa', 'garrafa', 'Embalagem em garrafa', 9),
('Dúzia', 'dz', 'Conjunto de 12 unidades', 10);

-- Inserir categorias brasileiras
INSERT INTO categorias (nome, descricao, ordem) VALUES
('Açougue e Peixaria', 'Carnes, frango, peixes e frutos do mar', 1),
('Bebidas', 'Refrigerantes, sucos, águas, bebidas alcoólicas', 2),
('Cereais e Grãos', 'Arroz, feijão, lentilha, grão-de-bico', 3),
('Congelados', 'Produtos congelados e sorvetes', 4),
('Doces e Sobremesas', 'Chocolates, balas, biscoitos doces', 5),
('Frios e Laticínios', 'Queijos, iogurtes, leite, presunto', 6),
('Frutas e Verduras', 'Frutas frescas, legumes e verduras', 7),
('Higiene e Beleza', 'Produtos de higiene pessoal e cosméticos', 8),
('Limpeza', 'Produtos de limpeza doméstica', 9),
('Mercearia', 'Produtos secos, temperos, condimentos', 10),
('Padaria', 'Pães, bolos, tortas', 11),
('Pet', 'Produtos para animais de estimação', 12);

-- Inserir supermercados brasileiros
INSERT INTO supermercados (nome, endereco, cidade, telefone, website, horario_abertura, horario_fechamento, latitude, longitude) VALUES
('Pão de Açúcar', 'Av. Paulista, 1000', 'São Paulo', '(11) 3456-7890', 'https://www.paodeacucar.com', '07:00', '23:00', -23.561684, -46.656139),
('Carrefour', 'Av. das Nações Unidas, 22540', 'São Paulo', '(11) 2345-6789', 'https://www.carrefour.com.br', '08:00', '22:00', -23.615415, -46.708206),
('Extra', 'Rua Augusta, 2690', 'São Paulo', '(11) 3234-5678', 'https://www.extra.com.br', '07:00', '23:00', -23.556531, -46.661228),
('Big Bompreço', 'Av. Boa Viagem, 5426', 'Recife', '(81) 3456-7890', 'https://www.bigbompreco.com.br', '07:00', '22:00', -8.126666, -34.904086),
('Atacadão', 'Av. dos Bandeirantes, 2967', 'Brasília', '(61) 3345-6789', 'https://www.atacadao.com.br', '07:00', '22:00', -15.794229, -47.882166),
('SuperMercado BH', 'Av. Afonso Pena, 1500', 'Belo Horizonte', '(31) 3234-5678', 'https://www.supermercadobh.com.br', '07:00', '22:00', -19.921997, -43.945040),
('Zaffari', 'Rua Mostardeiro, 120', 'Porto Alegre', '(51) 3456-7890', 'https://www.zaffari.com.br', '08:00', '22:00', -30.027704, -51.207183);

-- Inserir produtos brasileiros
INSERT INTO produtos (nome, categoria, unidade, marca, codigo_barras, descricao) VALUES
-- Cereais e Grãos
('Arroz Branco Tipo 1', 'Cereais e Grãos', 'kg', 'Tio João', '7891000100127', 'Arroz branco longo fino tipo 1'),
('Feijão Preto', 'Cereais e Grãos', 'kg', 'Camil', '7891000315507', 'Feijão preto especial'),
('Feijão Carioca', 'Cereais e Grãos', 'kg', 'Kicaldo', '7891000053607', 'Feijão carioca tipo 1'),
('Macarrão Espaguete', 'Mercearia', 'pct', 'Barilla', '8076809513463', 'Massa de trigo espaguete 500g'),

-- Frios e Laticínios
('Leite Integral', 'Frios e Laticínios', 'L', 'Parmalat', '7891000100011', 'Leite integral UHT'),
('Iogurte Natural', 'Frios e Laticínios', 'un', 'Danone', '7622210951205', 'Iogurte natural 170g'),
('Queijo Mussarela Fatiado', 'Frios e Laticínios', 'pct', 'Tirolez', '7891095005925', 'Queijo mussarela fatiado 200g'),
('Presunto Cozido Fatiado', 'Frios e Laticínios', 'pct', 'Sadia', '7891079011539', 'Presunto cozido fatiado 200g'),

-- Bebidas
('Refrigerante Coca-Cola', 'Bebidas', 'L', 'Coca-Cola', '7894900011517', 'Refrigerante sabor cola 2L'),
('Suco de Laranja', 'Bebidas', 'L', 'Del Valle', '7894900530018', 'Suco de laranja 1L'),
('Água Mineral', 'Bebidas', 'L', 'Crystal', '7891098040507', 'Água mineral natural 1,5L'),

-- Higiene e Beleza
('Shampoo Anticaspa', 'Higiene e Beleza', 'ml', 'Head & Shoulders', '7500435126984', 'Shampoo anticaspa 400ml'),
('Sabonete em Barra', 'Higiene e Beleza', 'un', 'Dove', '7891150056503', 'Sabonete hidratante 90g'),
('Pasta de Dente', 'Higiene e Beleza', 'un', 'Colgate', '7891024130123', 'Creme dental total 12 90g'),

-- Limpeza
('Detergente Líquido', 'Limpeza', 'ml', 'Ypê', '7896098100844', 'Detergente concentrado limão 500ml'),
('Amaciante de Roupas', 'Limpeza', 'L', 'Comfort', '7891150056787', 'Amaciante concentrado 2L'),

-- Açougue e Peixaria
('Filé de Frango', 'Açougue e Peixaria', 'kg', 'Seara', '7891079005118', 'Filé de peito de frango'),
('Carne Bovina Patinho', 'Açougue e Peixaria', 'kg', 'Friboi', '7891000315514', 'Carne bovina patinho'),

-- Frutas e Verduras
('Banana Prata', 'Frutas e Verduras', 'kg', '', '', 'Banana prata fresca'),
('Tomate Salada', 'Frutas e Verduras', 'kg', '', '', 'Tomate salada fresco'),
('Cebola Roxa', 'Frutas e Verduras', 'kg', '', '', 'Cebola roxa fresca'),

-- Padaria
('Pão Francês', 'Padaria', 'un', '', '', 'Pão francês tradicional'),
('Pão de Forma', 'Padaria', 'un', 'Wickbold', '7891177100127', 'Pão de forma tradicional');

-- Inserir ofertas realistas brasileiras
INSERT INTO ofertas (produto_id, supermercado_id, preco_original, preco_oferta, data_inicio, data_fim, destaque, quantidade_disponivel) 
SELECT 
    p.id as produto_id,
    s.id as supermercado_id,
    CASE 
        WHEN p.nome LIKE '%Arroz%' THEN 8.99
        WHEN p.nome LIKE '%Feijão Preto%' THEN 12.50
        WHEN p.nome LIKE '%Feijão Carioca%' THEN 11.80
        WHEN p.nome LIKE '%Macarrão%' THEN 4.99
        WHEN p.nome LIKE '%Leite%' THEN 5.49
        WHEN p.nome LIKE '%Iogurte%' THEN 3.89
        WHEN p.nome LIKE '%Queijo%' THEN 16.90
        WHEN p.nome LIKE '%Presunto%' THEN 14.50
        WHEN p.nome LIKE '%Coca-Cola%' THEN 8.99
        WHEN p.nome LIKE '%Suco%' THEN 7.49
        WHEN p.nome LIKE '%Água%' THEN 2.99
        WHEN p.nome LIKE '%Shampoo%' THEN 18.90
        WHEN p.nome LIKE '%Sabonete%' THEN 4.50
        WHEN p.nome LIKE '%Pasta%' THEN 6.99
        WHEN p.nome LIKE '%Detergente%' THEN 3.99
        WHEN p.nome LIKE '%Amaciante%' THEN 12.99
        WHEN p.nome LIKE '%Frango%' THEN 12.90
        WHEN p.nome LIKE '%Patinho%' THEN 32.90
        WHEN p.nome LIKE '%Banana%' THEN 4.99
        WHEN p.nome LIKE '%Tomate%' THEN 6.50
        WHEN p.nome LIKE '%Cebola%' THEN 3.99
        WHEN p.nome LIKE '%Pão Francês%' THEN 0.60
        WHEN p.nome LIKE '%Pão de Forma%' THEN 8.99
        ELSE 10.00
    END as preco_original,
    CASE 
        WHEN p.nome LIKE '%Arroz%' THEN 6.99
        WHEN p.nome LIKE '%Feijão Preto%' THEN 9.90
        WHEN p.nome LIKE '%Feijão Carioca%' THEN 8.90
        WHEN p.nome LIKE '%Macarrão%' THEN 3.49
        WHEN p.nome LIKE '%Leite%' THEN 4.19
        WHEN p.nome LIKE '%Iogurte%' THEN 2.99
        WHEN p.nome LIKE '%Queijo%' THEN 12.90
        WHEN p.nome LIKE '%Presunto%' THEN 10.90
        WHEN p.nome LIKE '%Coca-Cola%' THEN 6.99
        WHEN p.nome LIKE '%Suco%' THEN 5.99
        WHEN p.nome LIKE '%Água%' THEN 1.99
        WHEN p.nome LIKE '%Shampoo%' THEN 14.90
        WHEN p.nome LIKE '%Sabonete%' THEN 3.50
        WHEN p.nome LIKE '%Pasta%' THEN 4.99
        WHEN p.nome LIKE '%Detergente%' THEN 2.99
        WHEN p.nome LIKE '%Amaciante%' THEN 9.99
        WHEN p.nome LIKE '%Frango%' THEN 9.90
        WHEN p.nome LIKE '%Patinho%' THEN 24.90
        WHEN p.nome LIKE '%Banana%' THEN 3.99
        WHEN p.nome LIKE '%Tomate%' THEN 4.90
        WHEN p.nome LIKE '%Cebola%' THEN 2.99
        WHEN p.nome LIKE '%Pão Francês%' THEN 0.50
        WHEN p.nome LIKE '%Pão de Forma%' THEN 6.99
        ELSE 7.50
    END as preco_oferta,
    now() as data_inicio,
    now() + interval '7 days' as data_fim,
    CASE WHEN random() > 0.7 THEN true ELSE false END as destaque,
    floor(random() * 100 + 10)::int as quantidade_disponivel
FROM produtos p
CROSS JOIN supermercados s
WHERE random() > 0.3 -- Nem todos os produtos em todos os supermercados
LIMIT 150; -- Limitar para evitar muitas ofertas