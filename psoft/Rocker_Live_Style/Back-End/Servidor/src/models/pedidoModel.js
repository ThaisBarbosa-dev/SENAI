"use strict";

const { pool } = require("../config/database");

const PedidoModel = {
  // =====================================================
  // BUSCAR PEDIDO PELO ID
  // =====================================================

  async buscarPorId(idPedido, executor = pool) {
    const [pedidos] = await executor.execute(
      `
                SELECT
                    v.id_venda AS id_pedido,
                    v.id_cliente,
                    c.nome_cliente,
                    v.id_logistica,
                    l.tipo_entrega,
                    l.valor_frete,
                    v.forma_pagamento,
                    v.data_venda,
                    v.data_entrega,
                    v.cep_entrega,
                    v.parcelas,
                    v.subtotal,
                    v.desconto,
                    v.frete,
                    v.total,
                    v.status_pedido

                FROM vendas AS v

                INNER JOIN clientes AS c
                    ON c.id_cliente = v.id_cliente

                INNER JOIN logistica AS l
                    ON l.id_logistica = v.id_logistica

                WHERE v.id_venda = ?

                LIMIT 1
            `,
      [idPedido],
    );

    return pedidos[0] || null;
  },

  // =====================================================
  // LISTAR PEDIDOS DE UM CLIENTE
  // =====================================================

  async listarPorCliente(idCliente, executor = pool) {
    const [pedidos] = await executor.execute(
      `
                SELECT
                    v.id_venda AS id_pedido,
                    v.id_cliente,
                    c.nome_cliente,
                    v.id_logistica,
                    l.tipo_entrega,
                    v.forma_pagamento,
                    v.data_venda,
                    v.data_entrega,
                    v.cep_entrega,
                    v.parcelas,
                    v.subtotal,
                    v.desconto,
                    v.frete,
                    v.total,
                    v.status_pedido

                FROM vendas AS v

                INNER JOIN clientes AS c
                    ON c.id_cliente = v.id_cliente

                INNER JOIN logistica AS l
                    ON l.id_logistica = v.id_logistica

                WHERE v.id_cliente = ?

                ORDER BY v.data_venda DESC
            `,
      [idCliente],
    );

    return pedidos;
  },

  // =====================================================
  // LISTAR TODOS OS PEDIDOS
  // =====================================================

  async listarTodos(executor = pool) {
    const [pedidos] = await executor.execute(
      `
                SELECT
                    v.id_venda AS id_pedido,
                    v.id_cliente,
                    c.nome_cliente,
                    v.id_logistica,
                    l.tipo_entrega,
                    v.forma_pagamento,
                    v.data_venda,
                    v.data_entrega,
                    v.cep_entrega,
                    v.parcelas,
                    v.subtotal,
                    v.desconto,
                    v.frete,
                    v.total,
                    v.status_pedido

                FROM vendas AS v

                INNER JOIN clientes AS c
                    ON c.id_cliente = v.id_cliente

                INNER JOIN logistica AS l
                    ON l.id_logistica = v.id_logistica

                ORDER BY v.data_venda DESC
            `,
    );

    return pedidos;
  },

  // =====================================================
  // LISTAR ITENS DO CARRINHO
  // =====================================================

  async listarItensCarrinho(idCliente, executor = pool, bloquear = false) {
    const bloqueio = bloquear ? "FOR UPDATE" : "";

    const [itens] = await executor.execute(
      `
                SELECT
                    c.id_carrinho,
                    c.id_cliente,
                    c.id_produto,
                    p.nome_produto,
                    p.preco,
                    p.estoque,
                    c.quantidade,
                    cat.nome_categoria

                FROM carrinho AS c

                INNER JOIN produtos AS p
                    ON p.id_produto = c.id_produto

                INNER JOIN categorias AS cat
                    ON cat.id_categoria = p.id_categoria

                WHERE c.id_cliente = ?

                ORDER BY c.id_carrinho

                ${bloqueio}
            `,
      [idCliente],
    );

    return itens;
  },

  // =====================================================
  // BUSCAR CUPOM VÁLIDO
  // =====================================================

  async buscarCupomValido(codigo, executor = pool, bloquear = false) {
    const bloqueio = bloquear ? "FOR UPDATE" : "";

    const [cupons] = await executor.execute(
      `
                SELECT
                    id_cupom,
                    codigo,
                    percentual_desconto,
                    valor_desconto,
                    limite_global,
                    limite_por_cliente,
                    inicio_em,
                    fim_em,
                    ativo

                FROM cupons

                WHERE codigo = ?

                    AND ativo = 1

                    AND (
                        inicio_em IS NULL
                        OR inicio_em <= NOW()
                    )

                    AND (
                        fim_em IS NULL
                        OR fim_em >= NOW()
                    )

                LIMIT 1

                ${bloqueio}
            `,
      [String(codigo).trim().toUpperCase()],
    );

    return cupons[0] || null;
  },

  // =====================================================
  // CONTAR UTILIZAÇÕES GLOBAIS DO CUPOM
  // =====================================================

  async contarUtilizacoesCupom(idCupom, executor = pool) {
    const [resultado] = await executor.execute(
      `
                SELECT
                    COUNT(*) AS total

                FROM utilizacoes_cupons

                WHERE id_cupom = ?
            `,
      [idCupom],
    );

    return Number(resultado[0].total);
  },

  // =====================================================
  // CONTAR UTILIZAÇÕES POR CLIENTE
  // =====================================================

  async contarUtilizacoesCliente(idCupom, idCliente, executor = pool) {
    const [resultado] = await executor.execute(
      `
                SELECT
                    COUNT(*) AS total

                FROM utilizacoes_cupons

                WHERE id_cupom = ?
                  AND id_cliente = ?
            `,
      [idCupom, idCliente],
    );

    return Number(resultado[0].total);
  },

  // =====================================================
  // REGISTRAR UTILIZAÇÃO DO CUPOM
  // =====================================================

  async registrarUtilizacaoCupom(idCupom, idCliente, idVenda, executor = pool) {
    const [resultado] = await executor.execute(
      `
                INSERT INTO utilizacoes_cupons (
                    id_cupom,
                    id_cliente,
                    id_venda
                )

                VALUES (?, ?, ?)
            `,
      [idCupom, idCliente, idVenda],
    );

    return resultado.insertId;
  },

  // =====================================================
  // BUSCAR MODALIDADE DE ENTREGA
  // =====================================================

  async buscarLogistica(idLogistica, executor = pool, bloquear = false) {
    const bloqueio = bloquear ? "FOR UPDATE" : "";

    const [modalidades] = await executor.execute(
      `
                SELECT
                    id_logistica,
                    tipo_entrega,
                    valor_frete

                FROM logistica

                WHERE id_logistica = ?

                LIMIT 1

                ${bloqueio}
            `,
      [idLogistica],
    );

    return modalidades[0] || null;
  },

  // =====================================================
  // ATUALIZAR ESTOQUE
  // =====================================================

  async atualizarEstoque(idProduto, quantidade, executor = pool) {
    const [resultado] = await executor.execute(
      `
                UPDATE produtos

                SET estoque = estoque - ?

                WHERE id_produto = ?
                  AND estoque >= ?
            `,
      [quantidade, idProduto, quantidade],
    );

    return resultado.affectedRows;
  },

  // =====================================================
  // CRIAR VENDA
  // =====================================================

  async criarVenda(venda, executor = pool) {
    const {
      id_cliente,
      id_logistica,
      forma_pagamento,
      cep_entrega,
      parcelas,
      subtotal,
      desconto,
      frete,
      total,
      status_pedido,
    } = venda;

    const [resultado] = await executor.execute(
      `
                INSERT INTO vendas (
                    id_cliente,
                    id_logistica,
                    forma_pagamento,
                    cep_entrega,
                    parcelas,
                    subtotal,
                    desconto,
                    frete,
                    total,
                    status_pedido
                )

                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
      [
        id_cliente,
        id_logistica,
        forma_pagamento,
        cep_entrega,
        parcelas,
        subtotal,
        desconto,
        frete,
        total,
        status_pedido,
      ],
    );

    return resultado.insertId;
  },

  // =====================================================
  // CRIAR ITEM DA VENDA
  // =====================================================

  async criarItemVenda(item, executor = pool) {
    const { id_venda, id_produto, quantidade, preco_unitario } = item;

    const [resultado] = await executor.execute(
      `
                INSERT INTO itens_venda (
                    id_venda,
                    id_produto,
                    quantidade,
                    preco_unitario
                )

                VALUES (?, ?, ?, ?)
            `,
      [id_venda, id_produto, quantidade, preco_unitario],
    );

    return resultado.insertId;
  },

  // =====================================================
  // LISTAR ITENS DE UMA VENDA
  // =====================================================

  async listarItensVenda(idVenda, executor = pool) {
    const [itens] = await executor.execute(
      `
                SELECT
                    iv.id_item,
                    iv.id_venda,
                    iv.id_produto,
                    p.nome_produto,
                    iv.quantidade,
                    iv.preco_unitario,

                    (
                        iv.quantidade * iv.preco_unitario
                    ) AS subtotal

                FROM itens_venda AS iv

                INNER JOIN produtos AS p
                    ON p.id_produto = iv.id_produto

                WHERE iv.id_venda = ?

                ORDER BY iv.id_item
            `,
      [idVenda],
    );

    return itens;
  },

  // =====================================================
  // CRIAR PAGAMENTO
  // =====================================================

  async criarPagamento(pagamento, executor = pool) {
    const { id_venda, forma_pagamento, valor_total } = pagamento;

    const [resultado] = await executor.execute(
      `
                INSERT INTO pagamentos (
                    id_venda,
                    forma_pagamento,
                    valor_total,
                    status_pagamento
                )

                VALUES (?, ?, ?, 'PENDENTE')
            `,
      [id_venda, forma_pagamento, valor_total],
    );

    return resultado.insertId;
  },

  // =====================================================
  // BUSCAR PAGAMENTO DE UMA VENDA
  // =====================================================

  async buscarPagamentoPorVenda(idVenda, executor = pool) {
    const [pagamentos] = await executor.execute(
      `
                SELECT
                    id_pagamento,
                    id_venda,
                    forma_pagamento,
                    valor_total,
                    status_pagamento,
                    codigo_transacao,
                    data_pagamento

                FROM pagamentos

                WHERE id_venda = ?

                ORDER BY id_pagamento DESC

                LIMIT 1
            `,
      [idVenda],
    );

    return pagamentos[0] || null;
  },

  // =====================================================
  // CRIAR PARCELA DO PAGAMENTO
  // =====================================================

  async criarParcelaPagamento(parcela, executor = pool) {
    const { id_pagamento, numero_parcela, valor_parcela, data_vencimento } =
      parcela;

    const [resultado] = await executor.execute(
      `
                INSERT INTO parcelas_pagamento (
                    id_pagamento,
                    numero_parcela,
                    valor_parcela,
                    data_vencimento,
                    status_parcela
                )

                VALUES (?, ?, ?, ?, 'PENDENTE')
            `,
      [id_pagamento, numero_parcela, valor_parcela, data_vencimento],
    );

    return resultado.insertId;
  },

  // =====================================================
  // LISTAR PARCELAS DE UM PAGAMENTO
  // =====================================================

  async listarParcelasPagamento(idPagamento, executor = pool) {
    const [parcelas] = await executor.execute(
      `
                SELECT
                    id_parcela,
                    id_pagamento,
                    numero_parcela,
                    valor_parcela,
                    data_vencimento,
                    status_parcela,
                    data_pagamento

                FROM parcelas_pagamento

                WHERE id_pagamento = ?

                ORDER BY numero_parcela
            `,
      [idPagamento],
    );

    return parcelas;
  },

  // =====================================================
  // LIMPAR CARRINHO DO CLIENTE
  // =====================================================

  async limparCarrinho(idCliente, executor = pool) {
    const [resultado] = await executor.execute(
      `
                DELETE FROM carrinho

                WHERE id_cliente = ?
            `,
      [idCliente],
    );

    return resultado.affectedRows;
  },
};

module.exports = PedidoModel;
