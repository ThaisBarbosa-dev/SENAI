"use strict";

const { pool } = require("../config/database");

const EstiloModaModel = {
  // Lista todos os estilos cadastrados
  async listar(executor = pool) {
    const [estilos] = await executor.execute(`
            SELECT
                id_moda,
                descricao_moda,
                genero
            FROM estilos_moda
            ORDER BY id_moda DESC
        `);

    return estilos;
  },

  // Busca um estilo pelo ID
  async buscarPorId(idModa, executor = pool) {
    const [estilos] = await executor.execute(
      `
            SELECT
                id_moda,
                descricao_moda,
                genero
            FROM estilos_moda
            WHERE id_moda = ?
            LIMIT 1
        `,
      [idModa],
    );

    return estilos[0] || null;
  },

  // Busca um estilo pela descrição
  async buscarPorDescricao(descricaoModa, executor = pool) {
    const [estilos] = await executor.execute(
      `
            SELECT
                id_moda,
                descricao_moda,
                genero
            FROM estilos_moda
            WHERE descricao_moda = ?
            LIMIT 1
        `,
      [descricaoModa],
    );

    return estilos[0] || null;
  },

  // Cadastra um novo estilo
  async criar(estilo, executor = pool) {
    const { descricao_moda, genero } = estilo;

    const [resultado] = await executor.execute(
      `
            INSERT INTO estilos_moda (
                descricao_moda,
                genero
            )
            VALUES (?, ?)
        `,
      [descricao_moda, genero],
    );

    return resultado.insertId;
  },

  // Atualiza um estilo existente
  async atualizar(idModa, estilo, executor = pool) {
    const { descricao_moda, genero } = estilo;

    const [resultado] = await executor.execute(
      `
            UPDATE estilos_moda
            SET
                descricao_moda = ?,
                genero = ?
            WHERE id_moda = ?
        `,
      [descricao_moda, genero, idModa],
    );

    return resultado.affectedRows;
  },

  // Exclui um estilo
  async excluir(idModa, executor = pool) {
    const [resultado] = await executor.execute(
      `
            DELETE FROM estilos_moda
            WHERE id_moda = ?
        `,
      [idModa],
    );

    return resultado.affectedRows;
  },
};

module.exports = EstiloModaModel;
