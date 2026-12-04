USE loja_rockstyle;

CREATE TABLE pagamentos (
    id_pagamento INT PRIMARY KEY AUTO_INCREMENT,
    id_venda INT NOT NULL,

    forma_pagamento ENUM(
        'PIX',
        'CARTAO_CREDITO',
        'CARTAO_DEBITO',
        'BOLETO',
        'DINHEIRO_ENTREGA'
    ) NOT NULL,

    valor_total DECIMAL(10,2) NOT NULL,

    status_pagamento ENUM(
        'PENDENTE',
        'APROVADO',
        'RECUSADO',
        'CANCELADO',
        'REEMBOLSADO'
    ) NOT NULL DEFAULT 'PENDENTE',

    codigo_transacao VARCHAR(150),
    data_pagamento DATETIME,

    FOREIGN KEY (id_venda)
        REFERENCES vendas(id_venda),

    CHECK (valor_total >= 0)
);

CREATE TABLE parcelas_pagamento (
    id_parcela INT PRIMARY KEY AUTO_INCREMENT,
    id_pagamento INT NOT NULL,

    numero_parcela INT NOT NULL,
    valor_parcela DECIMAL(10,2) NOT NULL,
    data_vencimento DATE NOT NULL,

    status_parcela ENUM(
        'PENDENTE',
        'PAGA',
        'ATRASADA',
        'CANCELADA'
    ) NOT NULL DEFAULT 'PENDENTE',

    data_pagamento DATETIME,

    FOREIGN KEY (id_pagamento)
        REFERENCES pagamentos(id_pagamento)
        ON DELETE CASCADE,

    UNIQUE (id_pagamento, numero_parcela),

    CHECK (numero_parcela > 0),
    CHECK (valor_parcela > 0)
);

DELIMITER //

CREATE TRIGGER validar_dinheiro_retirada
BEFORE INSERT ON pagamentos
FOR EACH ROW
BEGIN
    IF NEW.forma_pagamento = 'DINHEIRO_RETIRADA'
       AND NOT EXISTS (
           SELECT 1
           FROM vendas v
           INNER JOIN logistica l
               ON v.id_logistica = l.id_logistica
           WHERE v.id_venda = NEW.id_venda
             AND l.tipo_entrega = 'RETIRADA_LOJA'
       )
    THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT =
        'Pagamento em dinheiro permitido somente para retirada na loja.';
    END IF;
END//

DELIMITER ;