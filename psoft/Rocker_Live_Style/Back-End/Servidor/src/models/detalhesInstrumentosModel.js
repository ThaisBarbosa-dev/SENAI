"use strict";

const { pool } = require("../config/database");

// Valida o ID do produto
function validarIdProduto(idProduto) {
  const id = Number(idProduto);

  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error("ID do produto inválido.");
  }

  return id;
}

// Valida o campo eh_kit
function validarEhKit(ehKit) {
  if (ehKit === true || ehKit === 1) {
    return 1;
  }

  if (ehKit === false || ehKit === 0) {
    return 0;
  }

  throw new Error("O campo eh_kit deve ser 0 ou 1.");
}

const DetalhesInstrumentosModel = {
  // Lista todos os detalhes dos instrumentos
  async listar(executor = pool) {
    const [instrumentos] = await executor.execute(`
            SELECT
                di.id_produto,
                p.nome_produto,
                di.personalizacao,
                di.eh_kit
            FROM detalhes_instrumentos AS di
            INNER JOIN produtos AS p
                ON p.id_produto = di.id_produto
            ORDER BY di.id_produto DESC
        `);

    return instrumentos;
  },

  // Busca os detalhes de um instrumento pelo ID do produto
  async buscarPorProduto(idProduto, executor = pool) {
    const id = validarIdProduto(idProduto);

    const [instrumentos] = await executor.execute(
      `
            SELECT
                di.id_produto,
                p.nome_produto,
                di.personalizacao,
                di.eh_kit
            FROM detalhes_instrumentos AS di
            INNER JOIN produtos AS p
                ON p.id_produto = di.id_produto
            WHERE di.id_produto = ?
            LIMIT 1
        `,
      [id],
    );

    return instrumentos[0] || null;
  },

  // Cadastra os detalhes de um instrumento
  async criar(instrumento, executor = pool) {
    if (!instrumento || typeof instrumento !== "object") {
      throw new Error("Dados do instrumento inválidos.");
    }

    const idProduto = validarIdProduto(instrumento.id_produto);
    const personalizacao = instrumento.personalizacao;
    const ehKit = validarEhKit(instrumento.eh_kit);

    if (typeof personalizacao !== "string" || !personalizacao.trim()) {
      throw new Error("A personalização do instrumento é obrigatória.");
    }

    const [resultado] = await executor.execute(
      `
            INSERT INTO detalhes_instrumentos (
                id_produto,
                personalizacao,
                eh_kit
            )
            VALUES (?, ?, ?)
        `,
      [idProduto, personalizacao.trim(), ehKit],
    );

    return {
      id_produto: idProduto,
      linhasAfetadas: resultado.affectedRows,
    };
  },

  // Atualiza os detalhes de um instrumento
  async atualizar(idProduto, instrumento, executor = pool) {
    const id = validarIdProduto(idProduto);

    if (!instrumento || typeof instrumento !== "object") {
      throw new Error("Dados para atualização inválidos.");
    }

    const personalizacao = instrumento.personalizacao;
    const ehKit = validarEhKit(instrumento.eh_kit);

    if (typeof personalizacao !== "string" || !personalizacao.trim()) {
      throw new Error("A personalização do instrumento é obrigatória.");
    }

    const [resultado] = await executor.execute(
      `
            UPDATE detalhes_instrumentos
            SET
                personalizacao = ?,
                eh_kit = ?
            WHERE id_produto = ?
        `,
      [personalizacao.trim(), ehKit, id],
    );

    return resultado.affectedRows;
  },

  // Exclui os detalhes de um instrumento
  async excluir(idProduto, executor = pool) {
    const id = validarIdProduto(idProduto);

    const [resultado] = await executor.execute(
      `
            DELETE FROM detalhes_instrumentos
            WHERE id_produto = ?
        `,
      [id],
    );

    return resultado.affectedRows;
  },
};

module.exports = DetalhesInstrumentosModel;
