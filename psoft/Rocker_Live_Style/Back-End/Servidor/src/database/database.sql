DROP DATABASE IF EXISTS loja_rockstyle;
CREATE DATABASE loja_rockstyle CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE loja_rockstyle;

-- 1. CATEGORIAS
CREATE TABLE categorias (
    id_categoria INT PRIMARY KEY AUTO_INCREMENT,
    nome_categoria VARCHAR(50) NOT NULL UNIQUE
);

-- 2. ESTILOS DE MODA (Para roupas)
CREATE TABLE estilos_moda (
    id_moda INT PRIMARY KEY AUTO_INCREMENT,
    descricao_moda VARCHAR(100) NOT NULL,
    genero ENUM('Masculino', 'Feminino', 'Unissex') NOT NULL
);

-- 3. PRODUTOS (Tabela central de tudo que é vendido)
CREATE TABLE produtos (
    id_produto INT PRIMARY KEY AUTO_INCREMENT,
    id_categoria INT NOT NULL,
    nome_produto VARCHAR(100) NOT NULL,
    preco DECIMAL(10, 2) NOT NULL,
    estoque INT NOT NULL DEFAULT 0,
    FOREIGN KEY (id_categoria) REFERENCES categorias(id_categoria)
);

-- 4. DETALHES DE ROUPAS (Relacionamento 1:1 com produtos)
CREATE TABLE detalhes_roupas (
    id_produto INT PRIMARY KEY,
    id_moda INT,
    tamanho VARCHAR(10) NOT NULL,
    FOREIGN KEY (id_produto) REFERENCES produtos(id_produto) ON DELETE CASCADE,
    FOREIGN KEY (id_moda) REFERENCES estilos_moda(id_moda)
);

-- 5. DETALHES DE INSTRUMENTOS E KITS (Relacionamento 1:1 com produtos)
CREATE TABLE detalhes_instrumentos (
    id_produto INT PRIMARY KEY,
    personalizacao VARCHAR(150) NOT NULL,
    eh_kit BOOLEAN NOT NULL DEFAULT FALSE,
    FOREIGN KEY (id_produto) REFERENCES produtos(id_produto) ON DELETE CASCADE
);

-- 6. CLIENTES
CREATE TABLE clientes (
    id_cliente INT PRIMARY KEY AUTO_INCREMENT,
    nome_cliente VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    telefone VARCHAR(15),
    endereco VARCHAR(255) NOT NULL
);

-- 7. LOGÍSTICA / MODALIDADE DE ENTREGA
CREATE TABLE logistica (
    id_logistica INT PRIMARY KEY AUTO_INCREMENT,
    tipo_entrega VARCHAR(50) NOT NULL, -- Ex: 'Retirada Presencial', 'Delivery'
    valor_frete DECIMAL(10, 2) NOT NULL DEFAULT 0.00
);

-- 8. CARRINHO (Itens antes de fechar a compra)
CREATE TABLE carrinho (
    id_carrinho INT PRIMARY KEY AUTO_INCREMENT,
    id_cliente INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL DEFAULT 1,
    adicionado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente) ON DELETE CASCADE,
    FOREIGN KEY (id_produto) REFERENCES produtos(id_produto) ON DELETE CASCADE
);

-- 9. VENDAS (Cabeçalho do pedido finalizado)
CREATE TABLE vendas (
    id_venda INT PRIMARY KEY AUTO_INCREMENT,
    id_cliente INT NOT NULL,
    id_logistica INT NOT NULL,
    forma_pagamento VARCHAR(30) NOT NULL,
    data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_entrega DATETIME,
    FOREIGN KEY (id_cliente) REFERENCES clientes(id_cliente),
    FOREIGN KEY (id_logistica) REFERENCES logistica(id_logistica)
);

-- 10. ITENS DA VENDA (Tabela associativa N:N entre vendas e produtos)
CREATE TABLE itens_venda (
    id_item INT PRIMARY KEY AUTO_INCREMENT,
    id_venda INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,
    FOREIGN KEY (id_venda) REFERENCES vendas(id_venda) ON DELETE CASCADE,
    FOREIGN KEY (id_produto) REFERENCES produtos(id_produto)
);