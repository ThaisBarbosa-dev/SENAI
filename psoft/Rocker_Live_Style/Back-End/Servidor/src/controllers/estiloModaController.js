
const { pool } = require("../config/database");

const GENEROS = new Set(["Masculino", "Feminino", "Unissex"]);

const EstiloModaController = {
  async listar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_moda, descricao_moda, genero
         FROM estilos_moda
         ORDER BY descricao_moda`
      );

      return res.json(resultado);
    } catch (e) {
      return next(e);
    }
  },

  async buscarPorId(req, res, next) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({ mensagem: "ID inválido." });

      const [resultado] = await pool.execute(
        `SELECT id_moda, descricao_moda, genero
         FROM estilos_moda
         WHERE id_moda = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({ mensagem: "Estilo não encontrado." });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  },

  async criar(req, res, next) {
    try {
      const descricao = String(req.body.descricao_moda || "").trim();
      const genero = String(req.body.genero || "");

      if (
        !descricao ||
        descricao.length > 100 ||
        !GENEROS.has(genero)
      ) {
        return res.status(400).json({
          mensagem: "Informe descrição e gênero válidos."
        });
      }

      const [resultado] = await pool.execute(
        "INSERT INTO estilos_moda (descricao_moda, genero) VALUES (?, ?)",
        [descricao, genero]
      );

      return res.status(201).json({
        mensagem: "Estilo cadastrado.",
        id_moda: resultado.insertId
      });
    } catch (e) {
      return next(e);
    }
  },

  async atualizar(req, res, next) {
    try {
      const id = Number(req.params.id);
      const descricao = String(req.body.descricao_moda || "").trim();
      const genero = String(req.body.genero || "");

      if (
        !Number.isInteger(id) ||
        id < 1 ||
        !descricao ||
        descricao.length > 100 ||
        !GENEROS.has(genero)
      ) {
        return res.status(400).json({ mensagem: "Dados inválidos." });
      }

      const [resultado] = await pool.execute(
        `UPDATE estilos_moda
         SET descricao_moda = ?, genero = ?
         WHERE id_moda = ?`,
        [descricao, genero, id]
      );

      if (!resultado.affectedRows) {
        const [existente] = await pool.execute(
          "SELECT id_moda FROM estilos_moda WHERE id_moda = ?",
          [id]
        );

        if (!existente.length)
          return res.status(404).json({ mensagem: "Estilo não encontrado." });
      }

      return res.json({ mensagem: "Estilo atualizado." });
    } catch (e) {
      return next(e);
    }
  },

  async excluir(req, res, next) {
    try {
      const id = Number(req.params.id);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({ mensagem: "ID inválido." });

      const [resultado] = await pool.execute(
        "DELETE FROM estilos_moda WHERE id_moda = ?",
        [id]
      );

      if (!resultado.affectedRows)
        return res.status(404).json({ mensagem: "Estilo não encontrado." });

      return res.json({ mensagem: "Estilo excluído." });
    } catch (e) {
      if (
        e.code === "ER_ROW_IS_REFERENCED_2" ||
        e.code === "ER_ROW_IS_REFERENCED"
      ) {
        return res.status(409).json({
          mensagem: "Estilo vinculado a roupas; não pode ser excluído."
        });
      }

      return next(e);
    }
  }
};

module.exports = EstiloModaController;
