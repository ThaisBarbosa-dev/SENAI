"use strict";

const { pool } = require("../config/database");
const PedidoModel = require("../models/pedidoModel");

// =====================================================
// CONFIGURAÇÕES
// =====================================================

const FORMAS_PAGAMENTO = {
  pix: "PIX",
  "cartao-credito": "CARTAO_CREDITO",
  "cartao-debito": "CARTAO_DEBITO",
  boleto: "BOLETO",
  "dinheiro-retirada": "DINHEIRO_RETIRADA",
};

const PARCELAS_PERMITIDAS = new Set([1, 2, 3, 6, 12]);

// =====================================================
// FUNÇÕES AUXILIARES
// =====================================================

function criarErro(status, mensagem) {
  const erro = new Error(mensagem);
  erro.status = status;
  return erro;
}

function obterIdCliente(req) {
  const id = Number(req.cliente?.id_cliente);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function moeda(valor) {
  return Math.round((Number(valor) + Number.EPSILON) * 100) / 100;
}

function cepLimpo(valor) {
  return String(valor || "").replace(/\D/g, "");
}

function validarDinheiro(valor) {
  const numero = Number(valor);

  if (!Number.isFinite(numero) || numero < 0) {
    throw criarErro(400, "Valor monetário inválido.");
  }

  return moeda(numero);
}

// =====================================================
// CALCULAR SUBTOTAL
// =====================================================

function calcularSubtotal(itens) {
  const subtotal = itens.reduce((soma, item) => {
    return soma + Number(item.preco) * Number(item.quantidade);
  }, 0);

  return moeda(subtotal);
}

// =====================================================
// VALIDAR ESTOQUE E PREÇOS
// =====================================================

function validarEstoque(itens) {
  for (const item of itens) {
    const quantidade = Number(item.quantidade);
    const estoque = Number(item.estoque);
    const preco = Number(item.preco);

    if (!Number.isSafeInteger(quantidade) || quantidade < 1) {
      throw criarErro(400, `Quantidade inválida para ${item.nome_produto}.`);
    }

    if (!Number.isSafeInteger(estoque) || estoque < quantidade) {
      throw criarErro(409, `Estoque insuficiente para ${item.nome_produto}.`);
    }

    if (!Number.isFinite(preco) || preco < 0) {
      throw criarErro(400, `Preço inválido para ${item.nome_produto}.`);
    }
  }
}

// =====================================================
// VALIDAR E CALCULAR CUPOM
// =====================================================

async function calcularDesconto(
  conexao,
  codigo,
  subtotal,
  idCliente,
  bloquear = false,
) {
  if (!codigo) {
    return {
      desconto: 0,
      idCupom: null,
    };
  }

  const cupom = await PedidoModel.buscarCupomValido(codigo, conexao, bloquear);

  if (!cupom) {
    throw criarErro(422, "Cupom inválido, inativo ou fora do período.");
  }

  const percentual = Number(cupom.percentual_desconto);
  const valorFixo = Number(cupom.valor_desconto);

  if (
    !Number.isFinite(percentual) ||
    !Number.isFinite(valorFixo) ||
    percentual < 0 ||
    percentual > 100 ||
    valorFixo < 0
  ) {
    throw criarErro(422, "Configuração de desconto do cupom inválida.");
  }

  // Limite global.

  if (cupom.limite_global !== null) {
    const limiteGlobal = Number(cupom.limite_global);

    if (!Number.isSafeInteger(limiteGlobal) || limiteGlobal < 0) {
      throw criarErro(422, "Limite global do cupom inválido.");
    }

    const utilizacoes = await PedidoModel.contarUtilizacoesCupom(
      cupom.id_cupom,
      conexao,
    );

    if (utilizacoes >= limiteGlobal) {
      throw criarErro(422, "O limite de utilização deste cupom foi atingido.");
    }
  }

  // Limite por cliente.

  const limiteCliente = Number(cupom.limite_por_cliente);

  if (!Number.isSafeInteger(limiteCliente) || limiteCliente < 1) {
    throw criarErro(422, "Limite de utilização por cliente inválido.");
  }

  const utilizacoesCliente = await PedidoModel.contarUtilizacoesCliente(
    cupom.id_cupom,
    idCliente,
    conexao,
  );

  if (utilizacoesCliente >= limiteCliente) {
    throw criarErro(422, "Você já atingiu o limite de utilização deste cupom.");
  }

  let desconto = 0;

  if (percentual > 0) {
    desconto = (subtotal * percentual) / 100;
  } else {
    desconto = valorFixo;
  }

  desconto = moeda(Math.min(desconto, subtotal));

  return {
    desconto,
    idCupom: cupom.id_cupom,
  };
}

// =====================================================
// CALCULAR DATA DE VENCIMENTO DAS PARCELAS
// =====================================================

function formatarData(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function adicionarMeses(dataInicial, quantidadeMeses) {
  const data = new Date(dataInicial);

  const diaOriginal = data.getDate();

  data.setDate(1);
  data.setMonth(data.getMonth() + quantidadeMeses);

  const ultimoDia = new Date(
    data.getFullYear(),
    data.getMonth() + 1,
    0,
  ).getDate();

  data.setDate(Math.min(diaOriginal, ultimoDia));

  return data;
}

// =====================================================
// DIVIDIR VALOR EM PARCELAS
// =====================================================

async function registrarParcelas(
  idPagamento,
  total,
  quantidadeParcelas,
  conexao,
) {
  if (quantidadeParcelas <= 0 || total <= 0) {
    return;
  }

  const totalCentavos = Math.round(total * 100);

  const valorBase = Math.floor(totalCentavos / quantidadeParcelas);

  const resto = totalCentavos % quantidadeParcelas;

  const hoje = new Date();

  for (let numero = 1; numero <= quantidadeParcelas; numero++) {
    const valorCentavos = valorBase + (numero <= resto ? 1 : 0);

    const valorParcela = valorCentavos / 100;

    const vencimento = adicionarMeses(hoje, numero);

    await PedidoModel.criarParcelaPagamento(
      {
        id_pagamento: idPagamento,
        numero_parcela: numero,
        valor_parcela: valorParcela,
        data_vencimento: formatarData(vencimento),
      },
      conexao,
    );
  }
}

// =====================================================
// CONTROLLER
// =====================================================

const PedidoController = {
  // =================================================
  // GERAR RESUMO DO PEDIDO
  // =================================================


  async resumo(req, res, next) {
    let conexao;

    try {
      // ==========================================
      // 1. VALIDAR CLIENTE
      // ==========================================

      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        throw criarErro(401, "Cliente não autenticado.");
      }

      conexao = await pool.getConnection();

      // ==========================================
      // 2. BUSCAR PRODUTOS DO CARRINHO
      // ==========================================

      const itens = await PedidoModel.listarItensCarrinho(
        idCliente,
        conexao
      );

      if (!itens.length) {
        throw criarErro(400, "Seu carrinho está vazio.");
      }

      validarEstoque(itens);

      // ==========================================
      // 3. CALCULAR SUBTOTAL
      // ==========================================

      const subtotal = calcularSubtotal(itens);

      // ==========================================
      // 4. VALIDAR CUPOM
      // ==========================================

      const codigo = String(req.body?.codigoCupom || "")
        .trim()
        .toUpperCase();

      const resultadoCupom = await calcularDesconto(
        conexao,
        codigo,
        subtotal,
        idCliente,
        false
      );

      const desconto = resultadoCupom.desconto;

      // ==========================================
      // 5. BUSCAR MODALIDADE DE ENTREGA
      // ==========================================

      let logistica = null;
      let idLogistica = null;
      let frete = null;

      const valorRecebido = req.body?.id_logistica;

      if (
        valorRecebido !== undefined &&
        valorRecebido !== null &&
        valorRecebido !== ""
      ) {
        idLogistica = Number(valorRecebido);

        if (
          !Number.isSafeInteger(idLogistica) ||
          idLogistica < 1
        ) {
          throw criarErro(
            400,
            "Modalidade de entrega inválida."
          );
        }

        logistica = await PedidoModel.buscarLogistica(
          idLogistica,
          conexao
        );

        if (!logistica) {
          throw criarErro(
            400,
            "Modalidade de entrega não encontrada."
          );
        }

        // ========================================
        // 6. CALCULAR FRETE
        // ========================================

        frete = Number(logistica.valor_frete);

        if (!Number.isFinite(frete) || frete < 0) {
          throw criarErro(
            400,
            "Valor de frete inválido."
          );
        }

        // Valida CEP quando houver entrega.
        const cep = cepLimpo(req.body?.cep);

        if (
          logistica.tipo_entrega !== "RETIRADA_LOJA" &&
          cep.length > 0 &&
          cep.length !== 8
        ) {
          throw criarErro(
            400,
            "Informe um CEP válido com 8 números."
          );
        }
      }

      // ==========================================
      // 7. CALCULAR TOTAL
      // ==========================================

      const total = moeda(
        subtotal -
        desconto +
        (frete ?? 0)
      );

      // ==========================================
      // 8. MENSAGEM DO RESUMO
      // ==========================================

      let observacao =
        "Selecione uma modalidade de entrega.";

      if (logistica) {
        if (logistica.tipo_entrega === "RETIRADA_LOJA") {
          observacao =
            "Retirada na loja selecionada. Frete gratuito.";
        } else if (logistica.tipo_entrega) {
          observacao =
            "Modalidade de entrega selecionada.";
        }
      }

      // ==========================================
      // 9. RETORNAR RESUMO
      // ==========================================

      return res.status(200).json({
        mensagem: "Resumo do pedido calculado com sucesso.",

        resumo: {
          itens,

          quantidadeItens: itens.reduce(
            (soma, item) =>
              soma + Number(item.quantidade),
            0
          ),

          subtotal,
          desconto,
          frete,
          total,

          id_logistica: idLogistica,

          tipo_entrega: logistica
            ? logistica.tipo_entrega
            : null,

          observacao
        }
      });

    } catch (erro) {
      if (erro.status) {
        return res.status(erro.status).json({
          mensagem: erro.message
        });
      }

      return next(erro);

    } finally {
      if (conexao) {
        conexao.release();
      }
    }
  },


  // =================================================
  // CRIAR PEDIDO
  // =================================================

  async criar(req, res, next) {
    let conexao;
    let transacao = false;

    try {
      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        throw criarErro(401, "Cliente não autenticado.");
      }

      // -----------------------------------------
      // VALIDAR FORMA DE PAGAMENTO
      // -----------------------------------------

      const formaFront = String(req.body?.formaPagamento || "")
        .trim()
        .toLowerCase();

      const forma = FORMAS_PAGAMENTO[formaFront];

      if (!forma) {
        throw criarErro(400, "Forma de pagamento inválida.");
      }

      // -----------------------------------------
      // VALIDAR PARCELAMENTO
      // -----------------------------------------

      let parcelas = 1;

      if (forma === "CARTAO_CREDITO") {
        parcelas = Number(req.body?.parcelas || 1);

        if (!Number.isInteger(parcelas) || !PARCELAS_PERMITIDAS.has(parcelas)) {
          throw criarErro(400, "Quantidade de parcelas inválida.");
        }
      }

      // -----------------------------------------
      // VALIDAR MODALIDADE DE ENTREGA
      // -----------------------------------------

      const idLogistica = Number(req.body?.id_logistica);

      if (!Number.isSafeInteger(idLogistica) || idLogistica < 1) {
        throw criarErro(400, "Selecione uma modalidade de entrega válida.");
      }

      // -----------------------------------------
      // ABRIR TRANSAÇÃO
      // -----------------------------------------

      conexao = await pool.getConnection();

      await conexao.beginTransaction();

      transacao = true;

      // -----------------------------------------
      // BUSCAR LOGÍSTICA
      // -----------------------------------------

      const logistica = await PedidoModel.buscarLogistica(
        idLogistica,
        conexao,
        true,
      );

      if (!logistica) {
        throw criarErro(400, "Modalidade de entrega não encontrada.");
      }

      // -----------------------------------------
      // VALIDAR CEP
      // -----------------------------------------

      const cep = cepLimpo(req.body?.cep);

      if (logistica.tipo_entrega === "RETIRADA_LOJA") {
        // Na retirada, o CEP não é obrigatório.
      } else if (cep.length !== 8) {
        throw criarErro(400, "Informe um CEP válido com 8 números.");
      }

      // -----------------------------------------
      // BUSCAR CARRINHO
      // -----------------------------------------

      const itens = await PedidoModel.listarItensCarrinho(
        idCliente,
        conexao,
        true,
      );

      if (!itens.length) {
        throw criarErro(400, "Seu carrinho está vazio.");
      }

      // -----------------------------------------
      // VALIDAR ESTOQUE
      // -----------------------------------------

      validarEstoque(itens);

      // -----------------------------------------
      // CALCULAR SUBTOTAL
      // -----------------------------------------

      const subtotal = calcularSubtotal(itens);

      // -----------------------------------------
      // VALIDAR CUPOM
      // -----------------------------------------

      const codigo = String(req.body?.codigoCupom || "")
        .trim()
        .toUpperCase();

      const resultadoCupom = await calcularDesconto(
        conexao,
        codigo,
        subtotal,
        idCliente,
        true,
      );

      const desconto = resultadoCupom.desconto;
      const idCupom = resultadoCupom.idCupom;

      // -----------------------------------------
      // CALCULAR FRETE
      // -----------------------------------------

      const frete = validarDinheiro(logistica.valor_frete);

      const total = moeda(subtotal - desconto + frete);

      // -----------------------------------------
      // VALIDAR DINHEIRO NA RETIRADA
      // -----------------------------------------

      if (
        forma === "DINHEIRO_RETIRADA" &&
        logistica.tipo_entrega !== "RETIRADA_LOJA"
      ) {
        throw criarErro(
          400,
          "Pagamento em dinheiro só está disponível para retirada na loja.",
        );
      }

      // -----------------------------------------
      // CRIAR VENDA
      // -----------------------------------------

      const idVenda = await PedidoModel.criarVenda(
        {
          id_cliente: idCliente,
          id_logistica: idLogistica,
          forma_pagamento: forma,

          cep_entrega: logistica.tipo_entrega === "RETIRADA_LOJA" ? null : cep,

          parcelas,
          subtotal,
          desconto,
          frete,
          total,
          status_pedido: "aguardando_pagamento",
        },
        conexao,
      );

      // -----------------------------------------
      // REGISTRAR ITENS E BAIXAR ESTOQUE
      // -----------------------------------------

      for (const item of itens) {
        const quantidade = Number(item.quantidade);

        await PedidoModel.criarItemVenda(
          {
            id_venda: idVenda,
            id_produto: item.id_produto,
            quantidade,
            preco_unitario: Number(item.preco),
          },
          conexao,
        );

        const estoqueAtualizado = await PedidoModel.atualizarEstoque(
          item.id_produto,
          quantidade,
          conexao,
        );

        if (estoqueAtualizado !== 1) {
          throw criarErro(
            409,
            `Não foi possível reservar o estoque de ${item.nome_produto}.`,
          );
        }
      }

      // -----------------------------------------
      // CRIAR PAGAMENTO
      // -----------------------------------------

      const idPagamento = await PedidoModel.criarPagamento(
        {
          id_venda: idVenda,
          forma_pagamento: forma,
          valor_total: total,
        },
        conexao,
      );

      // -----------------------------------------
      // CRIAR PARCELAS DO CARTÃO
      // -----------------------------------------

      if (forma === "CARTAO_CREDITO" && total > 0) {
        await registrarParcelas(idPagamento, total, parcelas, conexao);
      }

      // -----------------------------------------
      // REGISTRAR USO DO CUPOM
      // -----------------------------------------

      if (idCupom) {
        await PedidoModel.registrarUtilizacaoCupom(
          idCupom,
          idCliente,
          idVenda,
          conexao,
        );
      }

      // -----------------------------------------
      // LIMPAR CARRINHO
      // -----------------------------------------

      await PedidoModel.limparCarrinho(idCliente, conexao);

      // -----------------------------------------
      // CONFIRMAR TRANSAÇÃO
      // -----------------------------------------

      await conexao.commit();

      transacao = false;

      // -----------------------------------------
      // RESPOSTA
      // -----------------------------------------

      return res.status(201).json({
        mensagem: "Pedido criado. O pagamento está pendente de confirmação.",

        pedido: {
          id_venda: idVenda,
          id_pagamento: idPagamento,

          forma_pagamento: forma,
          parcelas,

          subtotal,
          desconto,
          frete,
          total,

          status_pedido: "aguardando_pagamento",
          status_pagamento: "PENDENTE",

          itens: itens.map((item) => ({
            id_produto: item.id_produto,
            nome_produto: item.nome_produto,
            quantidade: Number(item.quantidade),
            preco_unitario: Number(item.preco),
          })),
        },
      });
    } catch (erro) {
      if (conexao && transacao) {
        await conexao.rollback().catch(() => { });
      }

      if (erro.status) {
        return res.status(erro.status).json({
          mensagem: erro.message,
        });
      }

      return next(erro);
    } finally {
      if (conexao) {
        conexao.release();
      }
    }
  },

  // =================================================
  // LISTAR COMPRAS DO CLIENTE
  // =================================================

  async minhasCompras(req, res, next) {
    try {
      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        throw criarErro(401, "Cliente não autenticado.");
      }

      const compras = await PedidoModel.listarPorCliente(idCliente);

      return res.status(200).json({
        mensagem: "Compras encontradas.",
        dados: compras,
      });
    } catch (erro) {
      if (erro.status) {
        return res.status(erro.status).json({
          mensagem: erro.message,
        });
      }

      return next(erro);
    }
  },
};

module.exports = PedidoController;
