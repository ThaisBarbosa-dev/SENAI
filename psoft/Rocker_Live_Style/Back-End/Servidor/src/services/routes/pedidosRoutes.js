"use strict";

const express = require("express");
const { pool } = require("../config/database");
const { autenticar } = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem que o cliente esteja conectado.
router.use(autenticar);

const FORMAS_PAGAMENTO = new Set(["pix", "cartao-credito", "cartao-debito"]);

const PARCELAS_PERMITIDAS = new Set([1, 2, 3, 6, 12]);
const TIPO_ENTREGA = "A combinar";

// Retira tudo que não for número do CEP.
function limparCep(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}

// Arredonda os valores para duas casas decimais.
function arredondarMoeda(valor) {
  return Math.round((Number(valor) + Number.EPSILON) * 100) / 100;
}

// Os cupons ainda não possuem tabela no banco.
function validarCupom(codigoCupom, res) {
  if (codigoCupom) {
    res.status(422).json({
      mensagem:
        "Cupons ainda não estão disponíveis. Remova o cupom para continuar.",
    });

    return false;
  }

  return true;
}

// Busca os produtos que pertencem ao carrinho do cliente.
async function buscarItensCarrinho(conexao, idCliente, bloquear = false) {
  const sql = `
    SELECT
      c.id_carrinho,
      p.id_produto AS id,
      p.id_produto,
      p.nome_produto AS nome,
      p.preco,
      p.estoque,
      c.quantidade,
      cat.nome_categoria AS categoria
    FROM carrinho c
    INNER JOIN produtos p
      ON p.id_produto = c.id_produto
    INNER JOIN categorias cat
      ON cat.id_categoria = p.id_categoria
    WHERE c.id_cliente = ?
    ORDER BY c.adicionado_em ASC, c.id_carrinho ASC
    ${bloquear ? "FOR UPDATE" : ""}
  `;

  const [itens] = await conexao.execute(sql, [idCliente]);

  return itens;
}

// Calcula os valores usando os preços salvos no MySQL.
function montarResumo(itens, cep) {
  const subtotal = arredondarMoeda(
    itens.reduce((total, item) => {
      return total + Number(item.preco) * Number(item.quantidade);
    }, 0),
  );

  // O frete ainda será combinado.
  // O sistema de cupons ainda não foi implementado.
  const desconto = 0;
  const frete = 0;

  const totalSemFrete = arredondarMoeda(subtotal - desconto);

  const total = arredondarMoeda(totalSemFrete + frete);

  return {
    subtotal,
    desconto,
    frete,
    totalSemFrete,
    total,
    cep,
    itens,
  };
}

// Confere se existe quantidade suficiente no estoque.
function verificarEstoque(itens) {
  for (const item of itens) {
    const quantidade = Number(item.quantidade);
    const estoque = Number(item.estoque);

    if (!Number.isInteger(quantidade) || quantidade < 1) {
      return `A quantidade do produto ${item.nome} é inválida.`;
    }

    if (quantidade > estoque) {
      return (
        `Estoque insuficiente para ${item.nome}. ` +
        `Disponível: ${estoque} unidade(s).`
      );
    }
  }

  return null;
}

// =====================================================
// POST /api/pedidos/resumo
// Consulta os valores do carrinho para a tela de pagamento.
// =====================================================

router.post("/resumo", async (req, res, next) => {
  try {
    const cep = limparCep(req.body.cep);

    const codigoCupom = String(req.body.codigoCupom || "")
      .trim()
      .toUpperCase();

    if (cep && cep.length !== 8) {
      return res.status(400).json({
        mensagem: "Informe um CEP válido com 8 números.",
      });
    }

    if (!validarCupom(codigoCupom, res)) {
      return;
    }

    const itens = await buscarItensCarrinho(pool, req.cliente.id_cliente);

    const erroEstoque = verificarEstoque(itens);

    if (erroEstoque) {
      return res.status(409).json({
        mensagem: erroEstoque,
      });
    }

    return res.status(200).json({
      resumo: montarResumo(itens, cep),
    });
  } catch (erro) {
    return next(erro);
  }
});

// =====================================================
// POST /api/pedidos
// Registra a venda e seus produtos no banco.
// =====================================================

router.post("/", async (req, res, next) => {
  let conexao;
  let transacaoAtiva = false;

  try {
    const formaPagamento = String(req.body.formaPagamento || "").trim();

    const parcelasInformadas = Number(req.body.parcelas || 1);

    const parcelas =
      formaPagamento === "cartao-credito" ? parcelasInformadas : 1;

    const cep = limparCep(req.body.cep);

    const codigoCupom = String(req.body.codigoCupom || "")
      .trim()
      .toUpperCase();

    // Verifica a forma de pagamento.
    if (!FORMAS_PAGAMENTO.has(formaPagamento)) {
      return res.status(400).json({
        mensagem: "Selecione uma forma de pagamento válida.",
      });
    }

    // Verifica as parcelas do cartão de crédito.
    if (
      formaPagamento === "cartao-credito" &&
      !PARCELAS_PERMITIDAS.has(parcelas)
    ) {
      return res.status(400).json({
        mensagem: "Escolha uma quantidade de parcelas válida.",
      });
    }

    // Verifica o CEP.
    if (cep.length !== 8) {
      return res.status(400).json({
        mensagem: "Informe um CEP válido com 8 números.",
      });
    }

    if (!validarCupom(codigoCupom, res)) {
      return;
    }

    // Inicia a conexão e a transação.
    conexao = await pool.getConnection();

    await conexao.beginTransaction();

    transacaoAtiva = true;

    // Busca os produtos e bloqueia os registros
    // enquanto o pedido está sendo registrado.
    const itens = await buscarItensCarrinho(
      conexao,
      req.cliente.id_cliente,
      true,
    );

    if (itens.length === 0) {
      await conexao.rollback();
      transacaoAtiva = false;

      return res.status(400).json({
        mensagem: "Seu carrinho está vazio.",
      });
    }

    // Confere o estoque de todos os produtos.
    const erroEstoque = verificarEstoque(itens);

    if (erroEstoque) {
      await conexao.rollback();
      transacaoAtiva = false;

      return res.status(409).json({
        mensagem: erroEstoque,
      });
    }

    // Calcula o resumo usando os valores do banco.
    const resumo = montarResumo(itens, cep);

    // Procura uma modalidade de entrega.
    const [logisticas] = await conexao.execute(
      `SELECT id_logistica
       FROM logistica
       WHERE tipo_entrega = ?
       ORDER BY id_logistica ASC
       LIMIT 1
       FOR UPDATE`,
      [TIPO_ENTREGA],
    );

    let idLogistica;

    if (logisticas.length > 0) {
      idLogistica = logisticas[0].id_logistica;
    } else {
      // Cria a modalidade caso ainda não exista.
      const [novaLogistica] = await conexao.execute(
        `INSERT INTO logistica
          (tipo_entrega, valor_frete)
         VALUES (?, 0.00)`,
        [TIPO_ENTREGA],
      );

      idLogistica = novaLogistica.insertId;
    }

    // Registra o pedido na tabela vendas.
    const [resultadoVenda] = await conexao.execute(
      `INSERT INTO vendas
        (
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
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        req.cliente.id_cliente,
        idLogistica,
        formaPagamento,
        cep,
        parcelas,
        resumo.subtotal,
        resumo.desconto,
        resumo.frete,
        resumo.total,
        "aguardando_pagamento",
      ],
    );

    const idVenda = resultadoVenda.insertId;

    // Registra cada produto na tabela itens_venda.
    for (const item of itens) {
      await conexao.execute(
        `INSERT INTO itens_venda
          (
            id_venda,
            id_produto,
            quantidade,
            preco_unitario
          )
         VALUES (?, ?, ?, ?)`,
        [idVenda, item.id_produto, Number(item.quantidade), Number(item.preco)],
      );
    }

    // Limpa o carrinho do cliente após registrar o pedido.
    await conexao.execute(
      `DELETE FROM carrinho
       WHERE id_cliente = ?`,
      [req.cliente.id_cliente],
    );

    // Confirma todas as operações no banco.
    await conexao.commit();

    transacaoAtiva = false;

    return res.status(201).json({
      mensagem: "Pedido registrado com sucesso.",

      pedido: {
        id_venda: idVenda,
        forma_pagamento: formaPagamento,
        parcelas,
        cep_entrega: cep,
        subtotal: resumo.subtotal,
        desconto: resumo.desconto,
        frete: resumo.frete,
        total: resumo.total,
        status: "aguardando_pagamento",

        itens: itens.map((item) => ({
          id_produto: item.id_produto,
          nome: item.nome,
          quantidade: Number(item.quantidade),
          preco_unitario: Number(item.preco),
        })),
      },
    });
  } catch (erro) {
    // Se ocorrer algum erro, desfaz as operações.
    if (conexao && transacaoAtiva) {
      await conexao.rollback().catch(() => {});
    }

    return next(erro);
  } finally {
    // Libera a conexão com o banco.
    if (conexao) {
      conexao.release();
    }
  }
});

module.exports = router;
