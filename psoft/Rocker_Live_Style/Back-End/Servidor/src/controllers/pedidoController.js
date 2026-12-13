//finalização e acomanhamento do pedido, como o status de andamento e a os atributos de finalização como frete e entrega
const { pool } = require("../config/database");

const FORMAS = {
  pix: "PIX",
  "cartao-credito": "CARTAO_CREDITO",
  "cartao-debito": "CARTAO_DEBITO",
  boleto: "BOLETO",
  "dinheiro-retirada": "DINHEIRO_RETIRADA"
};

const PARCELAS = new Set([1, 2, 3, 6, 12]);

function cepLimpo(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function moeda(valor) {
  return Math.round((Number(valor) + Number.EPSILON) * 100) / 100;
}

async function itensCarrinho(conexao, idCliente, bloquear = false) {
  const [resultado] = await conexao.execute(
    `SELECT c.id_carrinho, p.id_produto, p.nome_produto,
            p.preco, p.estoque, c.quantidade, cat.nome_categoria
     FROM carrinho c
     INNER JOIN produtos p ON p.id_produto = c.id_produto
     INNER JOIN categorias cat ON cat.id_categoria = p.id_categoria
     WHERE c.id_cliente = ?
     ORDER BY c.id_carrinho ${bloquear ? "FOR UPDATE" : ""}`,
    [idCliente]
  );

  return resultado;
}

async function calcularDesconto(conexao, codigo, subtotal) {
  if (!codigo) return 0;

  const [resultado] = await conexao.execute(
    `SELECT percentual_desconto, valor_desconto
     FROM cupons
     WHERE codigo = ?
       AND ativo = 1
       AND (inicio_em IS NULL OR inicio_em <= NOW())
       AND (fim_em IS NULL OR fim_em >= NOW())`,
    [codigo]
  );

  if (!resultado.length) {
    throw Object.assign(
      new Error("Cupom inválido, inativo ou fora do período."),
      { status: 422 }
    );
  }

  const cupom = resultado[0];

  const desconto =
    Number(cupom.percentual_desconto) > 0
      ? subtotal * Number(cupom.percentual_desconto) / 100
      : Number(cupom.valor_desconto);

  return Math.min(moeda(desconto), subtotal);
}

const PedidoController = {
  async resumo(req, res, next) {
    let conexao;

    try {
      const cep = cepLimpo(req.body.cep);

      if (cep && cep.length !== 8)
        return res.status(400).json({
          mensagem: "CEP deve conter 8 números."
        });

      conexao = await pool.getConnection();

      const itens = await itensCarrinho(
        conexao,
        req.cliente.id_cliente
      );

      if (!itens.length)
        return res.status(400).json({ mensagem: "Carrinho vazio." });

      for (const item of itens) {
        if (Number(item.quantidade) > Number(item.estoque)) {
          return res.status(409).json({
            mensagem: `Estoque insuficiente para ${item.nome_produto}.`
          });
        }
      }

      const subtotal = moeda(
        itens.reduce(
          (soma, item) => soma + Number(item.preco) * Number(item.quantidade),
          0
        )
      );

      const codigo = String(req.body.codigoCupom || "")
        .trim()
        .toUpperCase();

      const desconto = await calcularDesconto(
        conexao,
        codigo,
        subtotal
      );

      return res.json({
        resumo: {
          itens,
          subtotal,
          desconto,
          frete: null,
          total: moeda(subtotal - desconto),
          observacao: "O frete depende da modalidade de entrega selecionada."
        }
      });
    } catch (e) {
      if (e.status)
        return res.status(e.status).json({ mensagem: e.message });

      return next(e);
    } finally {
      if (conexao) conexao.release();
    }
  },

  async criar(req, res, next) {
    let conexao;
    let transacao = false;

    try {
      const formaFront = String(req.body.formaPagamento || "").trim();

      const forma =
        FORMAS[formaFront] ||
        String(req.body.formaPagamento || "").toUpperCase();

      const formasValidas = new Set(Object.values(FORMAS));

      if (!formasValidas.has(forma))
        return res.status(400).json({
          mensagem: "Forma de pagamento inválida."
        });

      const parcelas =
        forma === "CARTAO_CREDITO"
          ? Number(req.body.parcelas || 1)
          : 1;

      if (!Number.isInteger(parcelas) || !PARCELAS.has(parcelas))
        return res.status(400).json({
          mensagem: "Parcelamento inválido."
        });

      const cep = cepLimpo(req.body.cep);

      if (cep.length !== 8)
        return res.status(400).json({
          mensagem: "Informe um CEP válido com 8 números."
        });

      const idLogistica = Number(req.body.id_logistica);

      if (!Number.isInteger(idLogistica) || idLogistica < 1)
        return res.status(400).json({
          mensagem: "Selecione uma modalidade de entrega válida."
        });

      conexao = await pool.getConnection();

      await conexao.beginTransaction();
      transacao = true;

      const [logisticas] = await conexao.execute(
        `SELECT id_logistica, tipo_entrega, valor_frete
         FROM logistica
         WHERE id_logistica = ?
         FOR UPDATE`,
        [idLogistica]
      );

      if (!logisticas.length) {
        await conexao.rollback();
        transacao = false;

        return res.status(400).json({
          mensagem: "Modalidade de entrega não encontrada."
        });
      }

      const itens = await itensCarrinho(
        conexao,
        req.cliente.id_cliente,
        true
      );

      if (!itens.length) {
        await conexao.rollback();
        transacao = false;

        return res.status(400).json({
          mensagem: "Seu carrinho está vazio."
        });
      }

      for (const item of itens) {
        if (
          !Number.isInteger(Number(item.quantidade)) ||
          Number(item.quantidade) < 1 ||
          Number(item.quantidade) > Number(item.estoque)
        ) {
          await conexao.rollback();
          transacao = false;

          return res.status(409).json({
            mensagem: `Estoque insuficiente para ${item.nome_produto}.`
          });
        }
      }

      const subtotal = moeda(
        itens.reduce(
          (soma, item) => soma + Number(item.preco) * Number(item.quantidade),
          0
        )
      );

      const codigo = String(req.body.codigoCupom || "")
        .trim()
        .toUpperCase();

      const desconto = await calcularDesconto(
        conexao,
        codigo,
        subtotal
      );

      const frete = Number(logisticas[0].valor_frete);
      const total = moeda(subtotal - desconto + frete);

      if (
        forma === "DINHEIRO_RETIRADA" &&
        logisticas[0].tipo_entrega !== "RETIRADA_LOJA"
      ) {
        await conexao.rollback();
        transacao = false;

        return res.status(400).json({
          mensagem: "Pagamento em dinheiro só está disponível para retirada na loja."
        });
      }

      const [venda] = await conexao.execute(
        `INSERT INTO vendas
         (id_cliente, id_logistica, forma_pagamento, cep_entrega,
          parcelas, subtotal, desconto, frete, total, status_pedido)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          req.cliente.id_cliente,
          idLogistica,
          formaFront || forma.toLowerCase(),
          logisticas[0].tipo_entrega === "RETIRADA_LOJA" ? null : cep,
          parcelas,
          subtotal,
          desconto,
          frete,
          total,
          "aguardando_pagamento"
        ]
      );

      const idVenda = venda.insertId;

      for (const item of itens) {
        await conexao.execute(
          `INSERT INTO itens_venda
           (id_venda, id_produto, quantidade, preco_unitario)
           VALUES (?, ?, ?, ?)`,
          [
            idVenda,
            item.id_produto,
            Number(item.quantidade),
            Number(item.preco)
          ]
        );
      }

      const [pagamento] = await conexao.execute(
        `INSERT INTO pagamentos
         (id_venda, forma_pagamento, valor_total, status_pagamento)
         VALUES (?, ?, ?, 'PENDENTE')`,
        [idVenda, forma, total]
      );

      await conexao.execute(
        "DELETE FROM carrinho WHERE id_cliente = ?",
        [req.cliente.id_cliente]
      );

      await conexao.commit();
      transacao = false;

      return res.status(201).json({
        mensagem: "Pedido criado. O pagamento está pendente de confirmação pelo meio de pagamento.",
        pedido: {
          id_venda: idVenda,
          id_pagamento: pagamento.insertId,
          forma_pagamento: formaFront || forma,
          parcelas,
          subtotal,
          desconto,
          frete,
          total,
          status_pedido: "aguardando_pagamento",
          status_pagamento: "PENDENTE",
          itens: itens.map(item => ({
            id_produto: item.id_produto,
            nome_produto: item.nome_produto,
            quantidade: Number(item.quantidade),
            preco_unitario: Number(item.preco)
          }))
        }
      });
    } catch (e) {
      if (conexao && transacao)
        await conexao.rollback().catch(() => {});

      if (e.status)
        return res.status(e.status).json({ mensagem: e.message });

      return next(e);
    } finally {
      if (conexao) conexao.release();
    }
  },

  async minhasCompras(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_venda, forma_pagamento, data_venda, data_entrega,
                cep_entrega, parcelas, subtotal, desconto, frete,
                total, status_pedido
         FROM vendas
         WHERE id_cliente = ?
         ORDER BY data_venda DESC`,
        [req.cliente.id_cliente]
      );

      return res.json(resultado);
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = PedidoController;
