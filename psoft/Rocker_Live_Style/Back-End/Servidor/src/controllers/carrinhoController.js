
const { pool } = require("../config/database");

const MAX_QUANTIDADE = 99;

function inteiroPositivo(valor) {
  const numero = Number(valor);
  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

async function listarItens(idCliente, executor = pool) {
  const [itens] = await executor.execute(
    `SELECT c.id_carrinho, p.id_produto, p.nome_produto,
            p.preco, p.estoque, c.quantidade, cat.nome_categoria
     FROM carrinho c
     INNER JOIN produtos p ON p.id_produto = c.id_produto
     INNER JOIN categorias cat ON cat.id_categoria = p.id_categoria
     WHERE c.id_cliente = ?
     ORDER BY c.adicionado_em DESC, c.id_carrinho DESC`,
    [idCliente]
  );

  return itens;
}

const CarrinhoController = {
  async listar(req, res, next) {
    try {
      return res.json(await listarItens(req.cliente.id_cliente));
    } catch (e) {
      return next(e);
    }
  },

  async resumo(req, res, next) {
    try {
      const itens = await listarItens(req.cliente.id_cliente);

      const subtotal = Math.round(
        itens.reduce(
          (soma, item) => soma + Number(item.preco) * Number(item.quantidade),
          0
        ) * 100
      ) / 100;

      return res.json({
        resumo: {
          itens,
          subtotal,
          desconto: 0,
          frete: 0,
          total: subtotal
        }
      });
    } catch (e) {
      return next(e);
    }
  },

  async adicionar(req, res, next) {
    return salvar(req, res, next, "somar");
  },

  async atualizarQuantidade(req, res, next) {
    return salvar(req, res, next, "definir");
  },

  async remover(req, res, next) {
    try {
      const id = inteiroPositivo(req.params.idProduto);

      if (!id)
        return res.status(400).json({
          mensagem: "ID do produto inválido."
        });

      const [resultado] = await pool.execute(
        "DELETE FROM carrinho WHERE id_cliente = ? AND id_produto = ?",
        [req.cliente.id_cliente, id]
      );

      if (!resultado.affectedRows)
        return res.status(404).json({
          mensagem: "Produto não encontrado no carrinho."
        });

      return res.json({ mensagem: "Produto removido do carrinho." });
    } catch (e) {
      return next(e);
    }
  },

  async esvaziar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        "DELETE FROM carrinho WHERE id_cliente = ?",
        [req.cliente.id_cliente]
      );

      return res.json({
        mensagem: "Carrinho esvaziado.",
        itensRemovidos: resultado.affectedRows
      });
    } catch (e) {
      return next(e);
    }
  }
};

async function salvar(req, res, next, modo) {
  const idProduto = inteiroPositivo(
    modo === "somar" ? req.body.id_produto : req.params.idProduto
  );

  const quantidade = inteiroPositivo(req.body.quantidade ?? 1);

  if (!idProduto)
    return res.status(400).json({ mensagem: "Informe um produto válido." });

  if (!quantidade || quantidade > MAX_QUANTIDADE)
    return res.status(400).json({
      mensagem: "Quantidade deve estar entre 1 e 99."
    });

  let conexao;
  let transacao = false;

  try {
    conexao = await pool.getConnection();

    await conexao.beginTransaction();
    transacao = true;

    const [produtos] = await conexao.execute(
      "SELECT id_produto, estoque FROM produtos WHERE id_produto = ? FOR UPDATE",
      [idProduto]
    );

    if (!produtos.length) {
      await conexao.rollback();
      transacao = false;

      return res.status(404).json({
        mensagem: "Produto não encontrado."
      });
    }

    const [itens] = await conexao.execute(
      `SELECT id_carrinho, quantidade
       FROM carrinho
       WHERE id_cliente = ? AND id_produto = ?
       ORDER BY id_carrinho
       LIMIT 1 FOR UPDATE`,
      [req.cliente.id_cliente, idProduto]
    );

    const quantidadeAtual = itens[0] ? Number(itens[0].quantidade) : 0;

    const novaQuantidade =
      modo === "somar"
        ? quantidadeAtual + quantidade
        : quantidade;

    if (
      novaQuantidade > MAX_QUANTIDADE ||
      novaQuantidade > Number(produtos[0].estoque)
    ) {
      await conexao.rollback();
      transacao = false;

      return res.status(409).json({
        mensagem: `Quantidade indisponível. Estoque: ${produtos[0].estoque}.`
      });
    }

    if (itens[0]) {
      await conexao.execute(
        "UPDATE carrinho SET quantidade = ? WHERE id_carrinho = ?",
        [novaQuantidade, itens[0].id_carrinho]
      );
    } else {
      await conexao.execute(
        `INSERT INTO carrinho (id_cliente, id_produto, quantidade)
         VALUES (?, ?, ?)`,
        [req.cliente.id_cliente, idProduto, novaQuantidade]
      );
    }

    await conexao.commit();
    transacao = false;

    return res.status(itens[0] ? 200 : 201).json({
      mensagem: "Carrinho atualizado.",
      id_produto: idProduto,
      quantidade: novaQuantidade
    });
  } catch (e) {
    if (conexao && transacao)
      await conexao.rollback().catch(() => {});

    return next(e);
  } finally {
    if (conexao) conexao.release();
  }
}

module.exports = CarrinhoController;
