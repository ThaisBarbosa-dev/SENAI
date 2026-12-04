USE loja_rockstyle;

INSERT INTO logistica
(tipo_entrega, descricao, valor_frete)
VALUES
(
    'RETIRADA_LOJA',
    'Cliente busca o pedido presencialmente na loja',
    0.00
),
(
    'ENTREGA_PADRAO',
    'Entrega no endereço informado pelo cliente',
    25.00
),
(
    'ENTREGA_EXPRESSA',
    'Entrega com prioridade',
    45.00
),
(
    'CORREIOS',
    'Envio por serviço postal',
    0.00
),
(
    'TRANSPORTADORA',
    'Envio por transportadora parceira',
    0.00
);