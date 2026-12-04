-- Modalidades de entrega
ALTER TABLE logistica
ADD COLUMN descricao VARCHAR(150),
ADD COLUMN ativo BOOLEAN NOT NULL DEFAULT TRUE;

-- Situação da venda e da entrega
ALTER TABLE vendas
ADD COLUMN status_venda ENUM(
    'AGUARDANDO_PAGAMENTO',
    'CONFIRMADA',
    'EM_PREPARACAO',
    'ENVIADA',
    'CONCLUIDA',
    'CANCELADA'
) NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',

ADD COLUMN status_entrega ENUM(
    'AGUARDANDO',
    'EM_PREPARACAO',
    'EM_TRANSITO',
    'DISPONIVEL_RETIRADA',
    'ENTREGUE',
    'CANCELADA'
) NOT NULL DEFAULT 'AGUARDANDO';

-- Cotações calculadas pelo serviço de frete
CREATE TABLE cotacoes_frete (
    id_cotacao INT PRIMARY KEY AUTO_INCREMENT,
    id_venda INT NOT NULL,

    transportadora VARCHAR(100) NOT NULL,
    servico VARCHAR(100) NOT NULL,
    codigo_servico VARCHAR(100),

    valor_frete DECIMAL(10,2) NOT NULL,
    prazo_dias INT NOT NULL,

    selecionada BOOLEAN NOT NULL DEFAULT FALSE,
    codigo_cotacao VARCHAR(150),
    validade DATETIME,

    data_cotacao DATETIME DEFAULT CURRENT_TIMESTAMP,

    FOREIGN KEY (id_venda)
        REFERENCES vendas(id_venda)
        ON DELETE CASCADE,

    CHECK (valor_frete >= 0),
    CHECK (prazo_dias >= 0)
);