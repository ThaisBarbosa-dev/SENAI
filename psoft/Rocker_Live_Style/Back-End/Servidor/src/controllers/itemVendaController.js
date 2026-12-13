
const { pool } = require("../config/database");

const ItemVendaController = {
  async listarPorVenda(req, res, next) {
    try {
      const id = Number(req.params.idVenda);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({
          mensagem: "ID da venda inválido."
        });

      const [resultado] = await pool.execute(
        `SELECT iv.id_item, iv.id_venda, iv.id_produto,
                p.nome_produto, iv.quantidade, iv.preco_unitario,
                (iv.quantidade * iv.preco_unitario) AS total_item
         FROM itens_venda iv
         INNER JOIN produtos p ON p.id_produto = iv.id_produto
         WHERE iv.id_venda = ?
         ORDER BY iv.id_item`,
        [id]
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
        `SELECT id_item, id_venda, id_produto, quantidade, preco_unitario
         FROM itens_venda
         WHERE id_item = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({
          mensagem: "Item da venda não encontrado."
        });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = ItemVendaController;
