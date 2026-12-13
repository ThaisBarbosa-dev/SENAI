
const { pool } = require("../config/database");

const PagamentoController = {
  async buscarPorVenda(req, res, next) {
    try {
      const id = Number(req.params.idVenda);

      if (!Number.isInteger(id) || id < 1)
        return res.status(400).json({
          mensagem: "ID da venda inválido."
        });

      const [vendas] = await pool.execute(
        "SELECT id_cliente FROM vendas WHERE id_venda = ?",
        [id]
      );

      if (!vendas.length)
        return res.status(404).json({ mensagem: "Venda não encontrada." });

      if (
        req.cliente.tipo_usuario !== "admin" &&
        Number(vendas[0].id_cliente) !== Number(req.cliente.id_cliente)
      ) {
        return res.status(403).json({
          mensagem: "Acesso não autorizado."
        });
      }

      const [resultado] = await pool.execute(
        `SELECT id_pagamento, id_venda, forma_pagamento, valor_total,
                status_pagamento, codigo_transacao, data_pagamento
         FROM pagamentos
         WHERE id_venda = ?
         ORDER BY id_pagamento DESC`,
        [id]
      );

      return res.json(resultado);
    } catch (e) {
      return next(e);
    }
  },

  async listar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_pagamento, id_venda, forma_pagamento, valor_total,
                status_pagamento, codigo_transacao, data_pagamento
         FROM pagamentos
         ORDER BY id_pagamento DESC`
      );

      return res.json(resultado);
    } catch (e) {
      return next(e);
    }
  },

  async atualizarStatus(req, res, next) {
    try {
      const id = Number(req.params.id);
      const status = String(req.body.status_pagamento || "").toUpperCase();

      const permitidos = new Set([
        "PENDENTE",
        "APROVADO",
        "RECUSADO",
        "CANCELADO",
        "REEMBOLSADO"
      ]);

      if (!Number.isInteger(id) || id < 1 || !permitidos.has(status))
        return res.status(400).json({
          mensagem: "ID ou status inválido."
        });

      if (!req.body.confirmacao_provedor)
        return res.status(403).json({
          mensagem: "A alteração de status exige confirmação autenticada do provedor de pagamento. Não atualize manualmente pelo cliente."
        });

      const [resultado] = await pool.execute(
        `UPDATE pagamentos
         SET status_pagamento = ?,
             data_pagamento = IF(? = 'APROVADO', NOW(), data_pagamento)
         WHERE id_pagamento = ?`,
        [status, status, id]
      );

      if (!resultado.affectedRows)
        return res.status(404).json({
          mensagem: "Pagamento não encontrado."
        });

      return res.json({
        mensagem: "Status atualizado mediante confirmação informada."
      });
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = PagamentoController;
