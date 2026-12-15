-- =====================================================
-- ROCKLIFE STORE
-- BANCO DE DADOS COMPLETO
-- MariaDB / MySQL
-- =====================================================
CREATE DATABASE IF NOT EXISTS loja_rockstyle CHARACTER
SET
    utf8mb4 COLLATE utf8mb4_unicode_ci;

USE loja_rockstyle;

SET
    FOREIGN_KEY_CHECKS = 0;

-- =====================================================
-- 1. TABELA: CATEGORIAS
-- =====================================================
CREATE TABLE
    categorias (
        id_categoria INT NOT NULL AUTO_INCREMENT,
        nome_categoria VARCHAR(50) NOT NULL,
        PRIMARY KEY (id_categoria),
        UNIQUE KEY uk_nome_categoria (nome_categoria)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO
    categorias (id_categoria, nome_categoria)
VALUES
    (1, 'Guitarra'),
    (2, 'Baixo'),
    (3, 'Bateria'),
    (5, 'Jaquetas'),
    (6, 'Camisetas'),
    (7, 'Acessórios');

-- =====================================================
-- 2. TABELA: CLIENTES
-- =====================================================
CREATE TABLE
    clientes (
        id_cliente INT NOT NULL AUTO_INCREMENT,
        nome_cliente VARCHAR(100) NOT NULL,
        cpf VARCHAR(14) NOT NULL,
        email VARCHAR(100) NOT NULL,
        telefone VARCHAR(15) DEFAULT NULL,
        endereco VARCHAR(255) NOT NULL,
        senha_hash VARCHAR(255) DEFAULT NULL,
        cep VARCHAR(8) DEFAULT NULL,
        tipo_usuario VARCHAR(20) NOT NULL DEFAULT 'cliente',
        PRIMARY KEY (id_cliente),
        UNIQUE KEY uk_clientes_cpf (cpf),
        UNIQUE KEY uk_clientes_email (email)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 3. TABELA: CUPONS
-- =====================================================
CREATE TABLE
    cupons (
        id_cupom INT NOT NULL AUTO_INCREMENT,
        codigo VARCHAR(30) NOT NULL,
        percentual_desconto DECIMAL(5, 2) DEFAULT 0.00,
        valor_desconto DECIMAL(10, 2) DEFAULT 0.00,
        ativo TINYINT (1) DEFAULT 1,
        inicio_em DATETIME DEFAULT NULL,
        fim_em DATETIME DEFAULT NULL,
        PRIMARY KEY (id_cupom),
        UNIQUE KEY uk_codigo_cupom (codigo)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO
    cupons (
        codigo,
        percentual_desconto,
        valor_desconto,
        ativo
    )
VALUES
    ('ROCK10', 10.00, 0.00, 1),
    ('ROCK05', 5.00, 0.00, 1),
    ('ROCK15', 15.00, 0.00, 1),
    ('ROCK20', 20.00, 0.00, 1),
    ('ROCK25', 25.00, 0.00, 1),
    ('ROCK30', 30.00, 0.00, 1);

-- =====================================================
-- 4. TABELA: ESTILOS DE MODA
-- =====================================================
CREATE TABLE
    estilos_moda (
        id_moda INT NOT NULL AUTO_INCREMENT,
        descricao_moda VARCHAR(100) NOT NULL,
        genero ENUM ('Masculino', 'Feminino', 'Unissex') NOT NULL,
        PRIMARY KEY (id_moda)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 5. TABELA: LOGÍSTICA
-- =====================================================
CREATE TABLE
    logistica (
        id_logistica INT NOT NULL AUTO_INCREMENT,
        tipo_entrega VARCHAR(50) NOT NULL,
        valor_frete DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        PRIMARY KEY (id_logistica)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

INSERT INTO
    logistica (id_logistica, tipo_entrega, valor_frete)
VALUES
    (1, 'Entrega estimada (teste local)', 19.90),
    (2, 'RETIRADA_LOJA', 0.00);

-- =====================================================
-- 6. TABELA: PRODUTOS
-- =====================================================
CREATE TABLE
    produtos (
        id_produto INT NOT NULL AUTO_INCREMENT,
        id_categoria INT NOT NULL,
        nome_produto VARCHAR(100) NOT NULL,
        preco DECIMAL(10, 2) NOT NULL,
        estoque INT NOT NULL DEFAULT 0,
        PRIMARY KEY (id_produto),
        KEY idx_produtos_categoria (id_categoria),
        CONSTRAINT fk_produtos_categoria FOREIGN KEY (id_categoria) REFERENCES categorias (id_categoria)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 7. TABELA: DETALHES DOS INSTRUMENTOS
-- =====================================================
CREATE TABLE
    detalhes_instrumentos (
        id_produto INT NOT NULL,
        personalizacao VARCHAR(150) NOT NULL,
        eh_kit TINYINT (1) NOT NULL DEFAULT 0,
        PRIMARY KEY (id_produto),
        CONSTRAINT fk_instrumentos_produto FOREIGN KEY (id_produto) REFERENCES produtos (id_produto) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 8. TABELA: DETALHES DAS ROUPAS
-- =====================================================
CREATE TABLE
    detalhes_roupas (
        id_produto INT NOT NULL,
        id_moda INT DEFAULT NULL,
        tamanho VARCHAR(10) NOT NULL,
        PRIMARY KEY (id_produto),
        KEY idx_roupas_moda (id_moda),
        CONSTRAINT fk_roupas_produto FOREIGN KEY (id_produto) REFERENCES produtos (id_produto) ON DELETE CASCADE,
        CONSTRAINT fk_roupas_moda FOREIGN KEY (id_moda) REFERENCES estilos_moda (id_moda)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 9. TABELA: CARRINHO
-- =====================================================
CREATE TABLE
    carrinho (
        id_carrinho INT NOT NULL AUTO_INCREMENT,
        id_cliente INT NOT NULL,
        id_produto INT NOT NULL,
        quantidade INT NOT NULL DEFAULT 1,
        adicionado_em DATETIME DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_carrinho),
        KEY idx_carrinho_cliente (id_cliente),
        KEY idx_carrinho_produto (id_produto),
        CONSTRAINT fk_carrinho_cliente FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente) ON DELETE CASCADE,
        CONSTRAINT fk_carrinho_produto FOREIGN KEY (id_produto) REFERENCES produtos (id_produto) ON DELETE CASCADE
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 10. TABELA: VENDAS
-- =====================================================
CREATE TABLE
    vendas (
        id_venda INT NOT NULL AUTO_INCREMENT,
        id_cliente INT NOT NULL,
        id_logistica INT NOT NULL,
        forma_pagamento VARCHAR(30) NOT NULL,
        data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
        data_entrega DATETIME DEFAULT NULL,
        cep_entrega VARCHAR(8) DEFAULT NULL,
        parcelas INT NOT NULL DEFAULT 1,
        subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        desconto DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        frete DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        total DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
        status_pedido VARCHAR(30) NOT NULL DEFAULT 'aguardando_pagamento',
        PRIMARY KEY (id_venda),
        KEY idx_vendas_cliente (id_cliente),
        KEY idx_vendas_logistica (id_logistica),
        CONSTRAINT fk_vendas_cliente FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente),
        CONSTRAINT fk_vendas_logistica FOREIGN KEY (id_logistica) REFERENCES logistica (id_logistica)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 11. TABELA: ITENS DA VENDA
-- =====================================================
CREATE TABLE
    itens_venda (
        id_item INT NOT NULL AUTO_INCREMENT,
        id_venda INT NOT NULL,
        id_produto INT NOT NULL,
        quantidade INT NOT NULL,
        preco_unitario DECIMAL(10, 2) NOT NULL,
        PRIMARY KEY (id_item),
        KEY idx_itens_venda (id_venda),
        KEY idx_itens_produto (id_produto),
        CONSTRAINT fk_itens_venda FOREIGN KEY (id_venda) REFERENCES vendas (id_venda) ON DELETE CASCADE,
        CONSTRAINT fk_itens_produto FOREIGN KEY (id_produto) REFERENCES produtos (id_produto)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 12. TABELA: PAGAMENTOS
-- =====================================================
CREATE TABLE
    pagamentos (
        id_pagamento INT NOT NULL AUTO_INCREMENT,
        id_venda INT NOT NULL,
        forma_pagamento ENUM (
            'PIX',
            'CARTAO_CREDITO',
            'CARTAO_DEBITO',
            'BOLETO',
            'DINHEIRO_RETIRADA'
        ) NOT NULL,
        valor_total DECIMAL(10, 2) NOT NULL,
        status_pagamento ENUM (
            'PENDENTE',
            'APROVADO',
            'RECUSADO',
            'CANCELADO',
            'REEMBOLSADO'
        ) NOT NULL DEFAULT 'PENDENTE',
        codigo_transacao VARCHAR(150) DEFAULT NULL,
        data_pagamento DATETIME DEFAULT NULL,
        PRIMARY KEY (id_pagamento),
        KEY idx_pagamentos_venda (id_venda),
        CONSTRAINT fk_pagamentos_venda FOREIGN KEY (id_venda) REFERENCES vendas (id_venda),
        CONSTRAINT chk_pagamento_valor CHECK (valor_total >= 0)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 13. TABELA: PARCELAS DO PAGAMENTO
-- =====================================================
CREATE TABLE
    parcelas_pagamento (
        id_parcela INT NOT NULL AUTO_INCREMENT,
        id_pagamento INT NOT NULL,
        numero_parcela INT NOT NULL,
        valor_parcela DECIMAL(10, 2) NOT NULL,
        data_vencimento DATE NOT NULL,
        status_parcela ENUM ('PENDENTE', 'PAGA', 'ATRASADA', 'CANCELADA') NOT NULL DEFAULT 'PENDENTE',
        data_pagamento DATETIME DEFAULT NULL,
        PRIMARY KEY (id_parcela),
        UNIQUE KEY uk_pagamento_parcela (id_pagamento, numero_parcela),
        CONSTRAINT fk_parcelas_pagamento FOREIGN KEY (id_pagamento) REFERENCES pagamentos (id_pagamento) ON DELETE CASCADE,
        CONSTRAINT chk_numero_parcela CHECK (numero_parcela > 0),
        CONSTRAINT chk_valor_parcela CHECK (valor_parcela > 0)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

-- =====================================================
-- 14. TRIGGER: VALIDAR PAGAMENTO EM DINHEIRO
-- =====================================================
DELIMITER / / CREATE TRIGGER validar_dinheiro_retirada BEFORE INSERT ON pagamentos FOR EACH ROW BEGIN IF NEW.forma_pagamento = 'DINHEIRO_RETIRADA'
AND NOT EXISTS (
    SELECT
        1
    FROM
        vendas v
        INNER JOIN logistica l ON v.id_logistica = l.id_logistica
    WHERE
        v.id_venda = NEW.id_venda
        AND l.tipo_entrega = 'RETIRADA_LOJA'
) THEN SIGNAL SQLSTATE '45000'
SET
    MESSAGE_TEXT = 'Pagamento em dinheiro permitido somente para retirada na loja.';

END IF;

END / / DELIMITER;

-- =====================================================
-- 15. FINALIZAÇÃO
-- =====================================================
SET
    FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 16. CONFERIR AS TABELAS
-- =====================================================
SHOW TABLES;

-- Conferir categorias
SELECT
    *
FROM
    categorias;

-- Conferir cupons
SELECT
    *
FROM
    cupons;

-- Conferir logística
SELECT
    *
FROM
    logistica;

-- Conferir estrutura de pagamentos
DESCRIBE pagamentos;

-- Conferir estrutura de parcelas
DESCRIBE parcelas_pagamento;

-- Adicionar limites à tabela de cupons
ALTER TABLE cupons
ADD COLUMN limite_global INT DEFAULT NULL,
ADD COLUMN limite_por_cliente INT NOT NULL DEFAULT 1;

-- Criar histórico de utilização dos cupons
CREATE TABLE
    utilizacoes_cupons (
        id_utilizacao INT NOT NULL AUTO_INCREMENT,
        id_cupom INT NOT NULL,
        id_cliente INT NOT NULL,
        id_venda INT NOT NULL,
        utilizado_em DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (id_utilizacao),
        UNIQUE KEY uk_utilizacao_venda (id_venda),
        KEY idx_utilizacao_cupom (id_cupom),
        KEY idx_utilizacao_cliente (id_cliente),
        KEY idx_utilizacao_cupom_cliente (id_cupom, id_cliente),
        CONSTRAINT fk_utilizacao_cupom FOREIGN KEY (id_cupom) REFERENCES cupons (id_cupom),
        CONSTRAINT fk_utilizacao_cliente FOREIGN KEY (id_cliente) REFERENCES clientes (id_cliente),
        CONSTRAINT fk_utilizacao_venda FOREIGN KEY (id_venda) REFERENCES vendas (id_venda)
    ) ENGINE = InnoDB DEFAULT CHARSET = utf8mb4;

ALTER TABLE produtos ADD imagens VARCHAR(200);

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Guitarra Elétrica Les Paul Custom Black', 3899.00, 'https://images.unsplash.com/photo-1564186763535-ebb21ef5277f?auto=format&fit=crop&w=500&q=80');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Contrabaixo Precision 4 Cordas Vintage Red', 2790.00, 'https://images.unsplash.com/photo-1525201548942-d8732f6617a0?auto=format&fit=crop&w=500&q=80');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Bateria Acústica Rock Stage Master 5 Peças', 6499.00, 'https://images.unsplash.com/photo-1519892300165-cb5542fb47c7?auto=format&fit=crop&w=500&q=80');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Violão Acústico Deadnought Natural com Cordas de ', 3200.00, 'https://i.pinimg.com/1200x/9f/97/1a/9f971af3aea2a13dbdc1aa3fecc20bf5.jpg');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Jaqueta de Couro Biker Heavy Metal', 899.00, 'https://images.unsplash.com/photo-1521223890158-f9f7c3d5d504?auto=format&fit=crop&w=500&q=80');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Camiseta Vintage Tour Rock Over-Sized', 119,00, 'https://images.unsplash.com/photo-1503342217505-b0a15ec3261c?auto=format&fit=crop&w=500&q=80');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Camisetas Vintage Rock', 49.90, 'https://bandalheira.cdn.magazord.com.br/img/2025/03/produto/15141/2890-1.jpg');

INSERT INTO produtos (nome, preco, imagem) 
VALUES ('Cinto de Couro Munição', 159.00, 'https://cdn.awsli.com.br/1795/1795431/produto/230866735/correia-basso-vt-l-greco-metal-05-couro-sintetico-preto-6cm-para-guitarra-baixo--u19ap9n0dn.jpg');


