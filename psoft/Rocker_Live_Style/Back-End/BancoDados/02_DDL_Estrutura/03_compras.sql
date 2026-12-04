USE loja_rockstyle;

-- 1. CARRINHO
CREATE TABLE carrinho (
    id_carrinho INT PRIMARY KEY AUTO_INCREMENT,
    id_cliente INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL DEFAULT 1,
    adicionado_em DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente)
        ON DELETE CASCADE,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto)
        ON DELETE CASCADE
);

-- 2. VENDAS
CREATE TABLE vendas (
    id_venda INT PRIMARY KEY AUTO_INCREMENT,
    id_cliente INT NOT NULL,
    id_logistica INT NOT NULL,

    endereco_entrega VARCHAR(255),
    valor_frete DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    valor_total DECIMAL(10,2) NOT NULL,

    status_venda ENUM(
        'AGUARDANDO_PAGAMENTO',
        'CONFIRMADA',
        'EM_PREPARACAO',
        'ENVIADA',
        'CONCLUIDA',
        'CANCELADA'
    ) NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',

    status_entrega ENUM(
        'AGUARDANDO',
        'EM_PREPARACAO',
        'EM_TRANSITO',
        'DISPONIVEL_RETIRADA',
        'ENTREGUE',
        'CANCELADA'
    ) NOT NULL DEFAULT 'AGUARDANDO',

    codigo_rastreio VARCHAR(100),
    data_venda DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_entrega DATETIME,

    FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente),

    FOREIGN KEY (id_logistica)
        REFERENCES logistica(id_logistica),

    CHECK (valor_frete >= 0),
    CHECK (valor_total >= 0)
);

-- 3. ITENS DA VENDA
CREATE TABLE itens_venda (
    id_item INT PRIMARY KEY AUTO_INCREMENT,
    id_venda INT NOT NULL,
    id_produto INT NOT NULL,
    quantidade INT NOT NULL,
    preco_unitario DECIMAL(10, 2) NOT NULL,

    FOREIGN KEY (id_venda)
        REFERENCES vendas(id_venda)
        ON DELETE CASCADE,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto)
);

USE loja_rockstyle;

CREATE TABLE logistica (
    id_logistica INT PRIMARY KEY AUTO_INCREMENT,
    tipo_entrega VARCHAR(50) NOT NULL UNIQUE,
    descricao VARCHAR(150),
    valor_frete DECIMAL(10,2) NOT NULL DEFAULT 0.00,
    ativo BOOLEAN NOT NULL DEFAULT TRUE,

    CHECK (valor_frete >= 0)
);

DECLARE v_total_vendas INT DEFAULT 0; --revisar da confirmar -venda