"use strict";

const { pool } = require("../config/database");
const CarrinhoModel = require("../models/carrinhoModel");

const MAX_QUANTIDADE = 99;

// Verifica se o ID é um número inteiro positivo
function inteiroPositivo(valor) {
  const numero = Number(valor);

  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

// Obtém o ID do cliente autenticado
function obterIdCliente(req) {
  return inteiroPositivo(req.cliente?.id_cliente);
}

const CarrinhoController = {
  // GET: LISTAR CARRINHO
  async listar(req, res, next) {
    try {
      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        return res.status(401).json({
          mensagem: "Cliente não autenticado.",
        });
      }

      const itens = await CarrinhoModel.listarPorCliente(idCliente);

      return res.status(200).json({
        mensagem: "Carrinho consultado com sucesso.",
        dados: itens,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // GET: RESUMO DO CARRINHO
  async resumo(req, res, next) {
    try {
      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        return res.status(401).json({
          mensagem: "Cliente não autenticado.",
        });
      }

      const itens = await CarrinhoModel.listarPorCliente(idCliente);

      const subtotal = Number(
        itens
          .reduce((soma, item) => {
            return soma + Number(item.preco) * Number(item.quantidade);
          }, 0)
          .toFixed(2),
      );

      return res.status(200).json({
        mensagem: "Resumo do carrinho calculado.",
        resumo: {
          itens,
          quantidadeItens: itens.reduce(
            (soma, item) => soma + Number(item.quantidade),
            0,
          ),
          subtotal,
          desconto: 0,
          frete: 0,
          total: subtotal,
        },
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // POST: ADICIONAR PRODUTO AO CARRINHO
  async adicionar(req, res, next) {
    return salvar(req, res, next, "somar");
  },

  // PUT/PATCH: ATUALIZAR QUANTIDADE
  async atualizarQuantidade(req, res, next) {
    return salvar(req, res, next, "definir");
  },

  // DELETE: REMOVER UM PRODUTO DO CARRINHO
  async remover(req, res, next) {
    try {
      const idCliente = obterIdCliente(req);
      const idProduto = inteiroPositivo(req.params.idProduto);

      if (!idCliente) {
        return res.status(401).json({
          mensagem: "Cliente não autenticado.",
        });
      }

      if (!idProduto) {
        return res.status(400).json({
          mensagem: "ID do produto inválido.",
        });
      }

      const item = await CarrinhoModel.buscarPorProduto(idCliente, idProduto);

      if (!item) {
        return res.status(404).json({
          mensagem: "Produto não encontrado no carrinho.",
        });
      }

      await CarrinhoModel.remover(idCliente, item.id_carrinho);

      return res.status(200).json({
        mensagem: "Produto removido do carrinho.",
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // DELETE: ESVAZIAR CARRINHO
  async esvaziar(req, res, next) {
    try {
      const idCliente = obterIdCliente(req);

      if (!idCliente) {
        return res.status(401).json({
          mensagem: "Cliente não autenticado.",
        });
      }

      const quantidadeRemovida = await CarrinhoModel.limpar(idCliente);

      return res.status(200).json({
        mensagem: "Carrinho esvaziado.",
        itensRemovidos: quantidadeRemovida,
      });
    } catch (erro) {
      return next(erro);
    }
  },
};

// Função interna para adicionar ou atualizar produtos
async function salvar(req, res, next, modo) {
  const idCliente = obterIdCliente(req);

  if (!idCliente) {
    return res.status(401).json({
      mensagem: "Cliente não autenticado.",
    });
  }

  const idProduto = inteiroPositivo(
    modo === "somar" ? req.body?.id_produto : req.params.idProduto,
  );

  const quantidade = inteiroPositivo(req.body?.quantidade ?? 1);

  if (!idProduto) {
    return res.status(400).json({
      mensagem: "Informe um produto válido.",
    });
  }

  if (!quantidade || quantidade > MAX_QUANTIDADE) {
    return res.status(400).json({
      mensagem: "A quantidade deve estar entre 1 e 99.",
    });
  }

  let conexao;
  let transacaoIniciada = false;

  try {
    conexao = await pool.getConnection();

    await conexao.beginTransaction();
    transacaoIniciada = true;

    // Bloqueia o produto durante a operação
    const produto = await CarrinhoModel.buscarProdutoComBloqueio(
      idProduto,
      conexao,
    );

    if (!produto) {
      await conexao.rollback();
      transacaoIniciada = false;

      return res.status(404).json({
        mensagem: "Produto não encontrado.",
      });
    }

    // Busca o produto no carrinho
    const item = await CarrinhoModel.buscarPorProduto(
      idCliente,
      idProduto,
      conexao,
    );

    const quantidadeAtual = item ? Number(item.quantidade) : 0;

    const novaQuantidade =
      modo === "somar" ? quantidadeAtual + quantidade : quantidade;

    if (novaQuantidade > MAX_QUANTIDADE) {
      await conexao.rollback();
      transacaoIniciada = false;

      return res.status(400).json({
        mensagem: "A quantidade máxima permitida é 99.",
      });
    }

    if (novaQuantidade > Number(produto.estoque)) {
      await conexao.rollback();
      transacaoIniciada = false;

      return res.status(409).json({
        mensagem: `Estoque insuficiente. Disponível: ${produto.estoque}.`,
      });
    }

    let idCarrinho;

    if (item) {
      await CarrinhoModel.atualizarQuantidade(
        idCliente,
        item.id_carrinho,
        novaQuantidade,
        conexao,
      );

      idCarrinho = item.id_carrinho;
    } else {
      idCarrinho = await CarrinhoModel.adicionar(
        idCliente,
        idProduto,
        novaQuantidade,
        conexao,
      );
    }

    await conexao.commit();
    transacaoIniciada = false;

    return res.status(item ? 200 : 201).json({
      mensagem: "Carrinho atualizado com sucesso.",
      id_carrinho: idCarrinho,
      id_produto: idProduto,
      quantidade: novaQuantidade,
    });
  } catch (erro) {
    if (conexao && transacaoIniciada) {
      await conexao.rollback().catch(() => {});
    }

    return next(erro);
  } finally {
    if (conexao) {
      conexao.release();
    }
  }
}

module.exports = CarrinhoController;
