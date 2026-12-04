USE loja_rockstyle;

-- PRODUTOS: ACESSÓRIOS
INSERT INTO produtos
(id_categoria, nome_produto, preco, estoque) VALUES
(1, 'Cinto com detalhes customizados', 150.00, 10),
(1, 'Colar de caveira', 300.00, 5),
(1, 'Bandana Rock', 80.00, 8),
(1, 'Corset Customizado', 250.00, 8);

-- PRODUTOS: ROUPAS
INSERT INTO produtos
(id_categoria, nome_produto, preco, estoque) VALUES
(2, 'Moletom RockLifeStyle', 189.90, 15),
(2, 'Camisa RockLifeStyle', 89.90, 20),
(2, 'Calça RockLifeStyle', 159.90, 12);

-- DETALHES DAS ROUPAS
INSERT INTO detalhes_roupas
(id_produto, id_moda, tamanho) VALUES
(5, 1, 'G'),
(6, 2, 'M'),
(7, 5, '42');

-- PRODUTOS: INSTRUMENTOS E KITS
INSERT INTO produtos
(id_categoria, nome_produto, preco, estoque) VALUES
(3, 'Guitarra Estrela Custom', 3500.00, 3),
(3, 'Bateria Gengar Edition', 5200.00, 2),
(3, 'Baixo Asas de Anjo', 2900.00, 4),
(4, 'Kit Guitarra Estrela + Amplificador', 4200.00, 2),
(4, 'Kit Bateria Artistas do Rock', 6000.00, 1),
(4, 'Kit Baixo Logos de Bandas', 3400.00, 3);

-- DETALHES DOS INSTRUMENTOS E KITS
INSERT INTO detalhes_instrumentos
(id_produto, personalizacao, eh_kit) VALUES
(8, 'Guitarra com formato de estrela', FALSE),
(9, 'Bateria com estampa Gengar e baquetas/detalhes roxos', FALSE),
(10, 'Baixo preto e amarelo com asas de anjo', FALSE),
(11, 'Guitarra em formato de estrela completa', TRUE),
(12, 'Bateria com figuras de artistas', TRUE),
(13, 'Baixo com logos de bandas', TRUE);