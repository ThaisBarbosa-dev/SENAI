USE loja_rockstyle;

CREATE TABLE movimentacoes_estoque (
    id_movimentacao INT PRIMARY KEY AUTO_INCREMENT,

    id_produto INT NOT NULL,
    id_venda INT,

    tipo_movimentacao ENUM(
        'ENTRADA',
        'SAIDA_VENDA',
        'DEVOLUCAO',
        'AJUSTE'
    ) NOT NULL,

    quantidade INT NOT NULL,
    descricao VARCHAR(200),

    data_movimentacao DATETIME
        DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto),

    FOREIGN KEY (id_venda)
        REFERENCES vendas(id_venda),

    CHECK (quantidade > 0)
);