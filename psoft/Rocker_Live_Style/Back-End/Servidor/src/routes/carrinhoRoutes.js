const express = require("express");
const { pool } = require("../config/database");
const { autenticar } = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// ========================================
// CONSULTA DOS PRODUTOS DO CARRINHO
// ========================================

const SQL_LISTAR_ITENS = `
    SELECT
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
    ORDER BY c.adicionado_em DESC, c.id_carrinho DESC
`;

function numeroPositivoInteiro(valor) {
  const numero = Number(valor);

  return Number.isInteger(numero) && numero > 0 ? numero : null;
}

async function listarItensDoCliente(idCliente) {
  const [itens] = await pool.execute(SQL_LISTAR_ITENS, [idCliente]);

  return itens;
}

// ========================================
// GET - CONSULTAR CARRINHO
// ========================================

router.get("/", async (req, res, next) => {
  try {
    const itens = await listarItensDoCliente(req.cliente.id_cliente);

    return res.status(200).json(itens);
  } catch (erro) {
    return next(erro);
  }
});

// ========================================
// POST - RESUMO DO CARRINHO
// ========================================

router.post("/resumo", async (req, res, next) => {
  try {
    const codigoCupom = String(req.body.codigoCupom || "")
      .trim()
      .toUpperCase();

    const cep = String(req.body.cep || "").replace(/\D/g, "");

    if (cep && cep.length !== 8) {
      return res.status(400).json({
        mensagem: "Informe um CEP válido com 8 números.",
      });
    }

    // A validação de cupons será implementada
    // posteriormente na parte de pedidos.

    if (codigoCupom) {
      return res.status(422).json({
        mensagem:
          "A validação de cupons ainda não foi implementada no servidor.",
      });
    }

    const itens = await listarItensDoCliente(req.cliente.id_cliente);

    const subtotal = itens.reduce((total, item) => {
      return total + Number(item.preco) * Number(item.quantidade);
    }, 0);

    return res.status(200).json({
      resumo: {
        subtotal: subtotal,

        desconto: 0,

        totalSemFrete: subtotal,

        itens: itens,
      },
    });
  } catch (erro) {
    return next(erro);
  }
});

// ========================================
// FUNÇÃO PARA ADICIONAR OU ATUALIZAR
// ========================================

async function salvarQuantidade(req, res, next, modo) {
  const idCliente = Number(req.cliente.id_cliente);

  const idProduto = numeroPositivoInteiro(
    modo === "somar" ? req.body.id_produto : req.params.idProduto,
  );

  const quantidadeSolicitada = numeroPositivoInteiro(req.body.quantidade ?? 1);

  if (!Number.isInteger(idCliente) || idCliente <= 0) {
    return res.status(401).json({
      mensagem: "Cliente não autenticado.",
    });
  }

  if (!idProduto) {
    return res.status(400).json({
      mensagem: "Informe um produto válido.",
    });
  }

  if (!quantidadeSolicitada || quantidadeSolicitada > 99) {
    return res.status(400).json({
      mensagem: "A quantidade deve estar entre 1 e 99.",
    });
  }

  let conexao;
  let transacaoAtiva = false;

  try {
    conexao = await pool.getConnection();

    await conexao.beginTransaction();

    transacaoAtiva = true;

    // Verifica se o produto existe e consulta o estoque.

    const [produtos] = await conexao.execute(
      `
            SELECT id_produto, estoque
            FROM produtos
            WHERE id_produto = ?
            FOR UPDATE
            `,
      [idProduto],
    );

    if (!produtos.length) {
      await conexao.rollback();
      transacaoAtiva = false;

      return res.status(404).json({
        mensagem: "Produto não encontrado.",
      });
    }

    const estoque = Number(produtos[0].estoque);

    // Verifica se o produto já está no carrinho.

    const [registros] = await conexao.execute(
      `
            SELECT id_carrinho, quantidade
            FROM carrinho
            WHERE id_cliente = ?
            AND id_produto = ?
            ORDER BY id_carrinho
            LIMIT 1
            FOR UPDATE
            `,
      [idCliente, idProduto],
    );

    const itemExistente = registros[0] || null;

    const quantidadeAtual = itemExistente
      ? Number(itemExistente.quantidade)
      : 0;

    // POST soma unidades.
    // PUT define a quantidade exata.

    const novaQuantidade =
      modo === "somar"
        ? quantidadeAtual + quantidadeSolicitada
        : quantidadeSolicitada;

    if (novaQuantidade > 99) {
      await conexao.rollback();
      transacaoAtiva = false;

      return res.status(400).json({
        mensagem: "O limite é de 99 unidades por produto.",
      });
    }

    if (novaQuantidade > estoque) {
      await conexao.rollback();
      transacaoAtiva = false;

      return res.status(409).json({
        mensagem: `Estoque insuficiente. Disponível: ${estoque} unidade(s).`,
      });
    }

    // Atualiza o produto se ele já existir.

    if (itemExistente) {
      await conexao.execute(
        `
                UPDATE carrinho
                SET quantidade = ?
                WHERE id_carrinho = ?
                AND id_cliente = ?
                `,
        [novaQuantidade, itemExistente.id_carrinho, idCliente],
      );
    } else {
      // Caso contrário, cadastra um novo item.

      await conexao.execute(
        `
                INSERT INTO carrinho
                (id_cliente, id_produto, quantidade)
                VALUES (?, ?, ?)
                `,
        [idCliente, idProduto, novaQuantidade],
      );
    }

    await conexao.commit();

    transacaoAtiva = false;

    return res.status(itemExistente ? 200 : 201).json({
      mensagem: "Carrinho atualizado com sucesso.",

      id: idProduto,

      quantidade: novaQuantidade,
    });
  } catch (erro) {
    if (conexao && transacaoAtiva) {
      await conexao.rollback().catch(() => {});
    }

    return next(erro);
  } finally {
    if (conexao) {
      conexao.release();
    }
  }
}

// ========================================
// POST - ADICIONAR PRODUTO
// ========================================

router.post("/", (req, res, next) => {
  return salvarQuantidade(req, res, next, "somar");
});

// ========================================
// PUT - ATUALIZAR QUANTIDADE
// ========================================

router.put("/:idProduto", (req, res, next) => {
  return salvarQuantidade(req, res, next, "definir");
});

// ========================================
// DELETE - REMOVER UM PRODUTO
// ========================================

router.delete("/:idProduto", async (req, res, next) => {
  try {
    const idProduto = numeroPositivoInteiro(req.params.idProduto);

    if (!idProduto) {
      return res.status(400).json({
        mensagem: "ID do produto inválido.",
      });
    }

    const [resultado] = await pool.execute(
      `
            DELETE FROM carrinho
            WHERE id_cliente = ?
            AND id_produto = ?
            `,
      [req.cliente.id_cliente, idProduto],
    );

    if (resultado.affectedRows === 0) {
      return res.status(404).json({
        mensagem: "Item não encontrado no carrinho.",
      });
    }

    return res.status(200).json({
      mensagem: "Produto removido do carrinho.",
    });
  } catch (erro) {
    return next(erro);
  }
});

// ========================================
// DELETE - ESVAZIAR CARRINHO
// ========================================

router.delete("/", async (req, res, next) => {
  try {
    const [resultado] = await pool.execute(
      `
            DELETE FROM carrinho
            WHERE id_cliente = ?
            `,
      [req.cliente.id_cliente],
    );

    return res.status(200).json({
      mensagem: "Carrinho esvaziado.",

      itensRemovidos: resultado.affectedRows,
    });
  } catch (erro) {
    return next(erro);
  }
});

module.exports = router;
