USE loja_rockstyle;

-- CARRINHOS
CREATE TABLE carrinhos (
    id_carrinho INT PRIMARY KEY AUTO_INCREMENT,
    id_cliente INT NOT NULL,

    status_carrinho ENUM(
        'ATIVO',
        'SALVO',
        'FINALIZADO',
        'ABANDONADO'
    ) NOT NULL DEFAULT 'ATIVO',

    data_criacao DATETIME DEFAULT CURRENT_TIMESTAMP,
    data_atualizacao DATETIME
        DEFAULT CURRENT_TIMESTAMP
        ON UPDATE CURRENT_TIMESTAMP,

    FOREIGN KEY (id_cliente)
        REFERENCES clientes(id_cliente)
);

-- ITENS DO CARRINHO
CREATE TABLE itens_carrinho (
    id_item_carrinho INT PRIMARY KEY AUTO_INCREMENT,
    id_carrinho INT NOT NULL,
    id_produto INT NOT NULL,

    quantidade INT NOT NULL DEFAULT 1,
    preco_unitario DECIMAL(10,2) NOT NULL,

    data_adicao DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_carrinho)
        REFERENCES carrinhos(id_carrinho)
        ON DELETE CASCADE,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto),

    UNIQUE (id_carrinho, id_produto),

    CHECK (quantidade > 0),
    CHECK (preco_unitario >= 0)
);

INSERT INTO itens_carrinho (
    id_carrinho,
    id_produto,
    quantidade,
    preco_unitario
)
VALUES (1, 8, 1, 3500.00)
ON DUPLICATE KEY UPDATE
    quantidade = quantidade + 1;

   UPDATE itens_carrinho
SET quantidade = 3
WHERE id_item_carrinho = 1;

DELETE FROM itens_carrinho
WHERE id_item_carrinho = 1;

DELETE FROM itens_carrinho
WHERE id_carrinho = 1;

