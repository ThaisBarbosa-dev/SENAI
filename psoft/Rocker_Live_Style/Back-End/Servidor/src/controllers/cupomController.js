"use strict";

const CupomModel = require("../models/cupomModel");

// VALIDAR LIMITES DE UTILIZAÇÃO
function validarLimites(limiteGlobal, limitePorCliente) {
  let global = null;

  if (
    limiteGlobal !== undefined &&
    limiteGlobal !== null &&
    limiteGlobal !== ""
  ) {
    global = Number(limiteGlobal);

    if (!Number.isSafeInteger(global) || global < 1) {
      return {
        valido: false,
        mensagem:
          "O limite global deve ser um número inteiro positivo ou nulo.",
      };
    }
  }

  const porCliente =
    limitePorCliente === undefined ||
    limitePorCliente === null ||
    limitePorCliente === ""
      ? 1
      : Number(limitePorCliente);

  if (!Number.isSafeInteger(porCliente) || porCliente < 1) {
    return {
      valido: false,
      mensagem: "O limite por cliente deve ser um número inteiro positivo.",
    };
  }

  return {
    valido: true,
    dados: {
      limite_global: global,
      limite_por_cliente: porCliente,
    },
  };
}

const CupomController = {
  // GET: LISTAR TODOS OS CUPONS
  async listar(req, res, next) {
    try {
      const cupons = await CupomModel.listar();

      return res.status(200).json({
        mensagem: "Cupons encontrados.",
        dados: cupons,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // GET: BUSCAR CUPOM PELO ID
  async buscarPorId(req, res, next) {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID do cupom inválido.",
        });
      }

      const cupom = await CupomModel.buscarPorId(id);

      if (!cupom) {
        return res.status(404).json({
          mensagem: "Cupom não encontrado.",
        });
      }

      return res.status(200).json({
        mensagem: "Cupom encontrado.",
        dados: cupom,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // GET: BUSCAR CUPOM PELO CÓDIGO
  async buscarPorCodigo(req, res, next) {
    try {
      const codigo = req.params.codigo;

      if (typeof codigo !== "string" || !codigo.trim()) {
        return res.status(400).json({
          mensagem: "Informe o código do cupom.",
        });
      }

      const cupom = await CupomModel.buscarPorCodigo(codigo);

      if (!cupom) {
        return res.status(404).json({
          mensagem: "Cupom não encontrado.",
        });
      }

      return res.status(200).json({
        mensagem: "Cupom encontrado.",
        dados: cupom,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // POST: VALIDAR CUPOM
  async validar(req, res, next) {
    try {
      const { codigo } = req.body || {};

      if (typeof codigo !== "string" || !codigo.trim()) {
        return res.status(400).json({
          mensagem: "Informe o código do cupom.",
        });
      }

      const cupom = await CupomModel.validar(codigo);

      if (!cupom) {
        return res.status(400).json({
          mensagem: "Cupom inválido, inativo ou expirado.",
        });
      }

      return res.status(200).json({
        mensagem: "Cupom válido.",
        dados: {
          codigo: cupom.codigo,
          percentual_desconto: cupom.percentual_desconto,
          valor_desconto: cupom.valor_desconto,
          limite_global: cupom.limite_global,
          limite_por_cliente: cupom.limite_por_cliente,
        },
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // POST: CADASTRAR CUPOM
  async criar(req, res, next) {
    try {
      const {
        codigo,
        percentual_desconto,
        valor_desconto,
        ativo,
        inicio_em,
        fim_em,
        limite_global,
        limite_por_cliente,
      } = req.body || {};

      const codigoNormalizado =
        typeof codigo === "string" ? codigo.trim().toUpperCase() : "";

      const percentual = Number(percentual_desconto ?? 0);
      const valor = Number(valor_desconto ?? 0);

      if (!codigoNormalizado) {
        return res.status(400).json({
          mensagem: "Informe o código do cupom.",
        });
      }

      if (
        !Number.isFinite(percentual) ||
        !Number.isFinite(valor) ||
        percentual < 0 ||
        percentual > 100 ||
        valor < 0
      ) {
        return res.status(400).json({
          mensagem: "Valor de desconto inválido.",
        });
      }

      if (percentual > 0 && valor > 0) {
        return res.status(400).json({
          mensagem: "Escolha desconto percentual ou valor fixo.",
        });
      }

      if (ativo !== undefined && ![0, 1, true, false].includes(ativo)) {
        return res.status(400).json({
          mensagem: "O campo ativo deve ser 0 ou 1.",
        });
      }

      const limites = validarLimites(limite_global, limite_por_cliente);

      if (!limites.valido) {
        return res.status(400).json({
          mensagem: limites.mensagem,
        });
      }

      const id = await CupomModel.criar({
        codigo: codigoNormalizado,
        percentual_desconto: percentual,
        valor_desconto: valor,
        ativo: ativo === undefined ? 1 : Number(ativo),
        inicio_em: inicio_em || null,
        fim_em: fim_em || null,
        limite_global: limites.dados.limite_global,
        limite_por_cliente: limites.dados.limite_por_cliente,
      });

      return res.status(201).json({
        mensagem: "Cupom cadastrado com sucesso.",
        id_cupom: id,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // PUT: ATUALIZAR CUPOM
  async atualizar(req, res, next) {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID do cupom inválido.",
        });
      }

      const {
        codigo,
        percentual_desconto,
        valor_desconto,
        ativo,
        inicio_em,
        fim_em,
        limite_global,
        limite_por_cliente,
      } = req.body || {};

      const codigoNormalizado =
        typeof codigo === "string" ? codigo.trim().toUpperCase() : "";

      const percentual = Number(percentual_desconto ?? 0);
      const valor = Number(valor_desconto ?? 0);

      if (!codigoNormalizado) {
        return res.status(400).json({
          mensagem: "Informe o código do cupom.",
        });
      }

      if (
        !Number.isFinite(percentual) ||
        !Number.isFinite(valor) ||
        percentual < 0 ||
        percentual > 100 ||
        valor < 0
      ) {
        return res.status(400).json({
          mensagem: "Valor de desconto inválido.",
        });
      }

      if (percentual > 0 && valor > 0) {
        return res.status(400).json({
          mensagem: "Escolha desconto percentual ou valor fixo.",
        });
      }

      if (ativo !== undefined && ![0, 1, true, false].includes(ativo)) {
        return res.status(400).json({
          mensagem: "O campo ativo deve ser 0 ou 1.",
        });
      }

      const limites = validarLimites(limite_global, limite_por_cliente);

      if (!limites.valido) {
        return res.status(400).json({
          mensagem: limites.mensagem,
        });
      }

      const cupomExistente = await CupomModel.buscarPorId(id);

      if (!cupomExistente) {
        return res.status(404).json({
          mensagem: "Cupom não encontrado.",
        });
      }

      await CupomModel.atualizar(id, {
        codigo: codigoNormalizado,
        percentual_desconto: percentual,
        valor_desconto: valor,
        ativo: ativo === undefined ? 1 : Number(ativo),
        inicio_em: inicio_em || null,
        fim_em: fim_em || null,
        limite_global: limites.dados.limite_global,
        limite_por_cliente: limites.dados.limite_por_cliente,
      });

      return res.status(200).json({
        mensagem: "Cupom atualizado com sucesso.",
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // DELETE: EXCLUIR CUPOM
  async excluir(req, res, next) {
    try {
      const id = Number(req.params.id);

      if (!Number.isSafeInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID do cupom inválido.",
        });
      }

      const resultado = await CupomModel.excluir(id);

      if (resultado === 0) {
        return res.status(404).json({
          mensagem: "Cupom não encontrado.",
        });
      }

      return res.status(200).json({
        mensagem: "Cupom excluído com sucesso.",
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // POST: CALCULAR DESCONTO
  async calcularDesconto(req, res, next) {
    try {
      const { codigo, subtotal } = req.body || {};

      if (typeof codigo !== "string" || !codigo.trim()) {
        return res.status(400).json({
          mensagem: "Informe o código do cupom.",
        });
      }

      const valorSubtotal = Number(subtotal);

      if (!Number.isFinite(valorSubtotal) || valorSubtotal < 0) {
        return res.status(400).json({
          mensagem: "Subtotal inválido.",
        });
      }

      const resultado = await CupomModel.calcularDesconto(
        codigo,
        valorSubtotal,
      );

      return res.status(200).json({
        mensagem: "Desconto calculado com sucesso.",
        dados: resultado,
      });
    } catch (erro) {
      if (
        erro.message === "Cupom inválido ou expirado." ||
        erro.message === "Subtotal inválido."
      ) {
        return res.status(400).json({
          mensagem: erro.message,
        });
      }

      return next(erro);
    }
  },
};

module.exports = CupomController;
