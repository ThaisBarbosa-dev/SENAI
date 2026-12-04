-- Categorias
INSERT INTO categorias (nome_categoria) VALUES 
('Acessórios'),
('Roupas'),
('Instrumentos'),
('Kits');

-- Estilos de Moda
INSERT INTO estilos_moda (descricao_moda, genero) VALUES
('Camisa, calças e calçados Rock anos 80-90', 'Masculino'),
('Camisa, calças e calçados Rock anos 90', 'Feminino'),
('Camisa, calças e calçados Rock anos 60-70', 'Masculino'),
('Camisa, calças e calçados Rock anos 70', 'Feminino'),
('Camisa, calças e calçados Rock anos 2000', 'Masculino'),
('Camisa, calças e calçados Rock anos 2000', 'Feminino');

-- Logística
INSERT INTO logistica (tipo_entrega, valor_frete) VALUES
('Retirada Presencial', 0.00),
('Delivery Padrão', 25.00),
('Delivery Expresso', 45.00);

-- Clientes
INSERT INTO clientes (nome_cliente, cpf, email, telefone, endereco) VALUES
('Fulano da Silva', '123.456.789-00', 'fulano@gmail.com', '123456789', 'Rua A, 123'),
('Ciclano da Silva', '987.654.321-00', 'ciclano@gmail.com', '987654321', 'Rua B, 456'),
('Deltrano da Silva', '789.123.456-00', 'deltrano@gmail.com', '789123456', 'Rua C, 567');

-- Produtos: Acessórios (Categoria 1)
INSERT INTO produtos (id_categoria, nome_produto, preco, estoque) VALUES
(1, 'Cinto com detalhes customizados', 150.00, 10),
(1, 'Colar de caveira', 300.00, 5),
(1, 'Bandana Rock', 80.00, 8),
(1, 'Corset Customizado', 250.00, 8);

-- Produtos: Roupas (Categoria 2) -> IDs 5, 6, 7
INSERT INTO produtos (id_categoria, nome_produto, preco, estoque) VALUES
(2, 'Moletom RockLifeStyle', 189.90, 15),
(2, 'Camisa RockLifeStyle', 89.90, 20),
(2, 'Calça RockLifeStyle', 159.90, 12);

INSERT INTO detalhes_roupas (id_produto, id_moda, tamanho) VALUES
(5, 1, 'G'),
(6, 2, 'M'),
(7, 5, '42');

-- Produtos: Instrumentos (Categoria 3) e Kits (Categoria 4) -> IDs 8 a 13
INSERT INTO produtos (id_categoria, nome_produto, preco, estoque) VALUES
(3, 'Guitarra Estrela Custom', 3500.00, 3),
(3, 'Bateria Gengar Edition', 5200.00, 2),
(3, 'Baixo Asas de Anjo', 2900.00, 4),
(4, 'Kit Guitarra Estrela + Amplificador', 4200.00, 2),
(4, 'Kit Bateria Artistas do Rock', 6000.00, 1),
(4, 'Kit Baixo Logos de Bandas', 3400.00, 3);

INSERT INTO detalhes_instrumentos (id_produto, personalizacao, eh_kit) VALUES
(8, 'Guitarra com formato de estrela', FALSE),
(9, 'Bateria com estampa Gengar e baquetas/detalhes roxos', FALSE),
(10, 'Baixo preto e amarelo com asas de anjo', FALSE),
(11, 'Guitarra em formato de estrela completa', TRUE),
(12, 'Bateria com figuras de artistas', TRUE),
(13, 'Baixo com logos de bandas', TRUE);

-- Exemplo de Venda completa (Fulano comprando 1 Guitarra e 2 Camisas)
INSERT INTO vendas (id_cliente, id_logistica, forma_pagamento) VALUES
(1, 2, 'Cartão de Crédito');

INSERT INTO itens_venda (id_venda, id_produto, quantidade, preco_unitario) VALUES
(1, 8, 1, 3500.00),
(1, 6, 2, 89.90);