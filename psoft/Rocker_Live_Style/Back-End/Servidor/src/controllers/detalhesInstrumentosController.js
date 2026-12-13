
const { pool } = require("../config/database");

const DetalhesInstrumentosController = {
  async buscarPorProduto(req, res, next) {
    try {
      const id = Number(req.params.idProduto);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({
          mensagem: "ID do produto inválido."
        });

      const [resultado] = await pool.execute(
        `SELECT di.id_produto, p.nome_produto,
                di.personalizacao, di.eh_kit
         FROM detalhes_instrumentos di
         INNER JOIN produtos p ON p.id_produto = di.id_produto
         WHERE di.id_produto = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({
          mensagem: "Detalhes do instrumento não encontrados."
        });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  },

  async criar(req, res, next) {
    try {
      const id = Number(req.body.id_produto);
      const personalizacao = String(req.body.personalizacao || "").trim();
      const ehKit = req.body.eh_kit ? 1 : 0;

      if (
        !Number.isInteger(id) ||
        id < 1 ||
        !personalizacao ||
        personalizacao.length > 150
      ) {
        return res.status(400).json({
          mensagem: "Informe produto e personalização válidos."
        });
      }

      await pool.execute(
        `INSERT INTO detalhes_instrumentos
         (id_produto, personalizacao, eh_kit)
         VALUES (?, ?, ?)`,
        [id, personalizacao, ehKit]
      );

      return res.status(201).json({
        mensagem: "Detalhes do instrumento cadastrados.",
        id_produto: id
      });
    } catch (e) {
      if (e.code === "ER_DUP_ENTRY")
        return res.status(409).json({
          mensagem: "O produto já possui detalhes de instrumento."
        });

      if (e.code === "ER_NO_REFERENCED_ROW_2")
        return res.status(404).json({
          mensagem: "Produto não encontrado."
        });

      return next(e);
    }
  },

  async atualizar(req, res, next) {
    try {
      const id = Number(req.params.idProduto);
      const personalizacao = String(req.body.personalizacao || "").trim();
      const ehKit = req.body.eh_kit ? 1 : 0;

      if (
        !Number.isInteger(id) ||
        id < 1 ||
        !personalizacao ||
        personalizacao.length > 150
      ) {
        return res.status(400).json({ mensagem: "Dados inválidos." });
      }

      const [resultado] = await pool.execute(
        `UPDATE detalhes_instrumentos
         SET personalizacao = ?, eh_kit = ?
         WHERE id_produto = ?`,
        [personalizacao, ehKit, id]
      );

      if (!resultado.affectedRows) {
        const [existente] = await pool.execute(
          "SELECT id_produto FROM detalhes_instrumentos WHERE id_produto = ?",
          [id]
        );

        if (!existente.length)
          return res.status(404).json({
            mensagem: "Detalhes não encontrados."
          });
      }

      return res.json({ mensagem: "Detalhes atualizados." });
    } catch (e) {
      return next(e);
    }
  },

  async excluir(req, res, next) {
    try {
      const id = Number(req.params.idProduto);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({ mensagem: "ID inválido." });

      const [resultado] = await pool.execute(
        "DELETE FROM detalhes_instrumentos WHERE id_produto = ?",
        [id]
      );

      if (!resultado.affectedRows)
        return res.status(404).json({
          mensagem: "Detalhes não encontrados."
        });

      return res.json({ mensagem: "Detalhes excluídos." });
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = DetalhesInstrumentosController;
