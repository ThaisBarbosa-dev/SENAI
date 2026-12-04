USE loja_rockstyle;

-- CATEGORIAS
INSERT INTO categorias (nome_categoria) VALUES
('Acessórios'),
('Roupas'),
('Instrumentos'),
('Kits');

-- ESTILOS DE MODA
INSERT INTO estilos_moda (descricao_moda, genero) VALUES
('Camisa, calças e calçados Rock anos 80-90', 'Masculino'),
('Camisa, calças e calçados Rock anos 90', 'Feminino'),
('Camisa, calças e calçados Rock anos 60-70', 'Masculino'),
('Camisa, calças e calçados Rock anos 70', 'Feminino'),
('Camisa, calças e calçados Rock anos 2000', 'Masculino'),
('Camisa, calças e calçados Rock anos 2000', 'Feminino');

-- LOGÍSTICA
INSERT INTO logistica (tipo_entrega, valor_frete) VALUES
('Retirada Presencial', 0.00),
('Delivery Padrão', 25.00),
('Delivery Expresso', 45.00);

-- CLIENTES
INSERT INTO clientes
(nome_cliente, cpf, email, telefone, endereco) VALUES
('Fulano da Silva', '123.456.789-00',
 'fulano@gmail.com', '123456789', 'Rua A, 123'),

('Ciclano da Silva', '987.654.321-00',
 'ciclano@gmail.com', '987654321', 'Rua B, 456'),

('Deltrano da Silva', '789.123.456-00',
 'deltrano@gmail.com', '789123456', 'Rua C, 567');