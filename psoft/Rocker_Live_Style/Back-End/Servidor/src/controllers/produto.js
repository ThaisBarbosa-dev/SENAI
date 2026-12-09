const ProdutoModel = require("../models/model");

function validarProduto(dados) {
  const id_categoria = Number(dados.id_categoria);
  const preco = Number(dados.preco);
  const estoque = Number(dados.estoque);

  const nome_produto = String(dados.nome_produto || "").trim();

  if (!Number.isInteger(id_categoria) || id_categoria <= 0) {
    return { erro: "Informe uma categoria válida." };
  }

  if (!nome_produto) {
    return { erro: "Informe o nome do produto." };
  }

  if (!Number.isFinite(preco) || preco < 0) {
    return { erro: "Informe um preço válido." };
  }

  if (!Number.isInteger(estoque) || estoque < 0) {
    return { erro: "Informe um estoque válido." };
  }

  return {
    produto: {
      id_categoria,
      nome_produto,
      preco,
      estoque,
    },
  };
}

const ProdutoController = {
  async listar(req, res) {
    try {
      const produtos = await ProdutoModel.listar();

      return res.status(200).json(produtos);
    } catch (erro) {
      console.error("Erro ao listar:", erro);

      return res.status(500).json({
        mensagem: "Erro ao consultar produtos.",
      });
    }
  },

  async buscarPorId(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID inválido.",
        });
      }

      const produto = await ProdutoModel.buscarPorId(id);

      if (!produto) {
        return res.status(404).json({
          mensagem: "Produto não encontrado.",
        });
      }

      return res.status(200).json(produto);
    } catch (erro) {
      console.error("Erro ao buscar:", erro);

      return res.status(500).json({
        mensagem: "Erro ao consultar produto.",
      });
    }
  },

  async criar(req, res) {
    try {
      const validacao = validarProduto(req.body);

      if (validacao.erro) {
        return res.status(400).json({
          mensagem: validacao.erro,
        });
      }

      const id_categoria = validacao.produto.id_categoria;

      const [categorias] = await require("../config/database").pool.execute(
        "SELECT id_categoria FROM categorias WHERE id_categoria = ?",
        [id_categoria],
      );

      if (!categorias.length) {
        return res.status(400).json({
          mensagem: "Categoria não encontrada.",
        });
      }

      const id = await ProdutoModel.criar(validacao.produto);

      return res.status(201).json({
        mensagem: "Produto cadastrado com sucesso.",
        id_produto: id,
      });
    } catch (erro) {
      console.error("Erro ao cadastrar:", erro);

      return res.status(500).json({
        mensagem: "Erro ao cadastrar produto.",
      });
    }
  },

  async atualizar(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID inválido.",
        });
      }

      const validacao = validarProduto(req.body);

      if (validacao.erro) {
        return res.status(400).json({
          mensagem: validacao.erro,
        });
      }

      const existente = await ProdutoModel.buscarPorId(id);

      if (!existente) {
        return res.status(404).json({
          mensagem: "Produto não encontrado.",
        });
      }

      const { pool } = require("../config/database");

      const [categorias] = await pool.execute(
        "SELECT id_categoria FROM categorias WHERE id_categoria = ?",
        [validacao.produto.id_categoria],
      );

      if (!categorias.length) {
        return res.status(400).json({
          mensagem: "Categoria não encontrada.",
        });
      }

      await ProdutoModel.atualizar(id, validacao.produto);

      return res.status(200).json({
        mensagem: "Produto atualizado com sucesso.",
      });
    } catch (erro) {
      console.error("Erro ao atualizar:", erro);

      return res.status(500).json({
        mensagem: "Erro ao atualizar produto.",
      });
    }
  },

  async excluir(req, res) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id <= 0) {
        return res.status(400).json({
          mensagem: "ID inválido.",
        });
      }

      const resultado = await ProdutoModel.excluir(id);

      if (!resultado) {
        return res.status(404).json({
          mensagem: "Produto não encontrado.",
        });
      }

      return res.status(200).json({
        mensagem: "Produto excluído com sucesso.",
      });
    } catch (erro) {
      console.error("Erro ao excluir:", erro);

      return res.status(500).json({
        mensagem:
          "Não foi possível excluir o produto. Verifique se ele está associado a uma venda.",
      });
    }
  },
};

module.exports = ProdutoController;
