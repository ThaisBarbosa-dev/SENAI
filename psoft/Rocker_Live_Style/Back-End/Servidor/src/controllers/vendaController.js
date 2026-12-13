//administração e consultas de registros de vendas

const { pool } = require("../config/database");

const VendaController = {
  async listar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT v.id_venda, v.id_cliente, c.nome_cliente,
                v.id_logistica, l.tipo_entrega, v.forma_pagamento,
                v.data_venda, v.data_entrega, v.cep_entrega, v.parcelas,
                v.subtotal, v.desconto, v.frete, v.total, v.status_pedido
         FROM vendas v
         INNER JOIN clientes c ON c.id_cliente = v.id_cliente
         INNER JOIN logistica l ON l.id_logistica = v.id_logistica
         ORDER BY v.data_venda DESC`
      );

      return res.json(resultado);
    } catch (e) {
      return next(e);
    }
  },

  async listarMinhas(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_venda, forma_pagamento, data_venda, data_entrega,
                cep_entrega, parcelas, subtotal, desconto, frete,
                total, status_pedido
         FROM vendas
         WHERE id_cliente = ?
         ORDER BY data_venda DESC`,
        [req.cliente.id_cliente]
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
        `SELECT v.*, l.tipo_entrega, l.valor_frete,
                c.nome_cliente, c.email
         FROM vendas v
         INNER JOIN logistica l ON l.id_logistica = v.id_logistica
         INNER JOIN clientes c ON c.id_cliente = v.id_cliente
         WHERE v.id_venda = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({ mensagem: "Venda não encontrada." });

      if (
        req.cliente &&
        req.cliente.tipo_usuario !== "admin" &&
        Number(resultado[0].id_cliente) !== Number(req.cliente.id_cliente)
      ) {
        return res.status(403).json({
          mensagem: "Você não tem acesso a esta venda."
        });
      }

      const [itens] = await pool.execute(
        `SELECT iv.id_item, iv.id_produto, p.nome_produto,
                iv.quantidade, iv.preco_unitario
         FROM itens_venda iv
         INNER JOIN produtos p ON p.id_produto = iv.id_produto
         WHERE iv.id_venda = ?`,
        [id]
      );

      return res.json({ ...resultado[0], itens });
    } catch (e) {
      return next(e);
    }
  },

  async atualizarStatus(req, res, next) {
    try {
      const id = Number(req.params.id);
      const status = String(req.body.status_pedido || "").trim();

      const permitidos = new Set([
        "aguardando_pagamento",
        "pagamento_aprovado",
        "em_preparacao",
        "em_personalizacao",
        "enviado",
        "em_transito",
        "saiu_para_entrega",
        "entregue",
        "cancelado"
      ]);

      if (!Number.isInteger(id) || id < 1 || !permitidos.has(status))
        return res.status(400).json({
          mensagem: "ID ou status inválido."
        });

      const [resultado] = await pool.execute(
        "UPDATE vendas SET status_pedido = ? WHERE id_venda = ?",
        [status, id]
      );

      if (!resultado.affectedRows) {
        const [existente] = await pool.execute(
          "SELECT id_venda FROM vendas WHERE id_venda = ?",
          [id]
        );

        if (!existente.length)
          return res.status(404).json({ mensagem: "Venda não encontrada." });
      }

      return res.json({ mensagem: "Status do pedido atualizado." });
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = VendaController;
