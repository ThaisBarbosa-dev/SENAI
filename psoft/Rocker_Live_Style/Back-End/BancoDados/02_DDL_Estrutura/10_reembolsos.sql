USE loja_rockstyle;

CREATE TABLE reembolsos (
    id_reembolso INT PRIMARY KEY AUTO_INCREMENT,
    id_pagamento INT NOT NULL,

    motivo VARCHAR(255) NOT NULL,

    status_reembolso ENUM(
        'SOLICITADO',
        'EM_ANALISE',
        'APROVADO',
        'RECUSADO',
        'CONCLUIDO'
    ) NOT NULL DEFAULT 'SOLICITADO',

    valor_reembolso DECIMAL(10,2) NOT NULL,

    data_solicitacao DATETIME
        DEFAULT CURRENT_TIMESTAMP,

    data_conclusao DATETIME,

    FOREIGN KEY (id_pagamento)
        REFERENCES pagamentos(id_pagamento),

    CHECK (valor_reembolso > 0)
);