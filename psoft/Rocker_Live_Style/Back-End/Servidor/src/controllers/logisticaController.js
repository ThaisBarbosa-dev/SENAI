
const { pool } = require("../config/database");

const LogisticaController = {
  async listar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_logistica, tipo_entrega, valor_frete
         FROM logistica
         ORDER BY id_logistica`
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
        `SELECT id_logistica, tipo_entrega, valor_frete
         FROM logistica
         WHERE id_logistica = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({ mensagem: "Modalidade não encontrada." });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  },

  async criar(req, res, next) {
    try {
      const tipo = String(req.body.tipo_entrega || "").trim();
      const frete = Number(req.body.valor_frete);

      if (
        !tipo ||
        tipo.length > 50 ||
        !Number.isFinite(frete) ||
        frete < 0
      ) {
        return res.status(400).json({
          mensagem: "Informe modalidade e frete válido."
        });
      }

      const [resultado] = await pool.execute(
        "INSERT INTO logistica (tipo_entrega, valor_frete) VALUES (?, ?)",
        [tipo, frete]
      );

      return res.status(201).json({
        mensagem: "Modalidade cadastrada.",
        id_logistica: resultado.insertId
      });
    } catch (e) {
      return next(e);
    }
  },

  async atualizar(req, res, next) {
    try {
      const id = Number(req.params.id);
      const tipo = String(req.body.tipo_entrega || "").trim();
      const frete = Number(req.body.valor_frete);

      if (
        !Number.isInteger(id) ||
        id < 1 ||
        !tipo ||
        tipo.length > 50 ||
        !Number.isFinite(frete) ||
        frete < 0
      ) {
        return res.status(400).json({ mensagem: "Dados inválidos." });
      }

      const [resultado] = await pool.execute(
        `UPDATE logistica
         SET tipo_entrega = ?, valor_frete = ?
         WHERE id_logistica = ?`,
        [tipo, frete, id]
      );

      if (!resultado.affectedRows) {
        const [existente] = await pool.execute(
          "SELECT id_logistica FROM logistica WHERE id_logistica = ?",
          [id]
        );

        if (!existente.length)
          return res.status(404).json({ mensagem: "Modalidade não encontrada." });
      }

      return res.json({ mensagem: "Modalidade atualizada." });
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
        "DELETE FROM logistica WHERE id_logistica = ?",
        [id]
      );

      if (!resultado.affectedRows)
        return res.status(404).json({ mensagem: "Modalidade não encontrada." });

      return res.json({ mensagem: "Modalidade excluída." });
    } catch (e) {
      if (
        e.code === "ER_ROW_IS_REFERENCED_2" ||
        e.code === "ER_ROW_IS_REFERENCED"
      ) {
        return res.status(409).json({
          mensagem: "Modalidade vinculada a vendas; não pode ser excluída."
        });
      }

      return next(e);
    }
  }
};

module.exports = LogisticaController;
