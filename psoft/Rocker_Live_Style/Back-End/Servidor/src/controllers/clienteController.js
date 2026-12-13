
const { pool } = require("../config/database");

const ClienteController = {
  async meuPerfil(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_cliente, nome_cliente, cpf, email, telefone,
                endereco, cep, tipo_usuario
         FROM clientes
         WHERE id_cliente = ?`,
        [req.cliente.id_cliente]
      );

      if (!resultado.length)
        return res.status(404).json({ mensagem: "Cliente não encontrado." });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  },

  async atualizarMeuPerfil(req, res, next) {
    try {
      const nome = String(req.body.nome_cliente || "").trim();
      const telefone = String(req.body.telefone || "").trim();
      const endereco = String(req.body.endereco || "").trim();
      const cep = String(req.body.cep || "").replace(/\D/g, "");

      if (
        !nome ||
        nome.length > 100 ||
        !endereco ||
        endereco.length > 255 ||
        (cep && cep.length !== 8) ||
        telefone.length > 15
      ) {
        return res.status(400).json({
          mensagem: "Confira nome, telefone, endereço e CEP."
        });
      }

      await pool.execute(
        `UPDATE clientes
         SET nome_cliente = ?, telefone = ?, endereco = ?, cep = ?
         WHERE id_cliente = ?`,
        [
          nome,
          telefone || null,
          endereco,
          cep || null,
          req.cliente.id_cliente
        ]
      );

      return res.json({ mensagem: "Perfil atualizado." });
    } catch (e) {
      return next(e);
    }
  },

  async listar(req, res, next) {
    try {
      const [resultado] = await pool.execute(
        `SELECT id_cliente, nome_cliente, cpf, email, telefone,
                endereco, cep, tipo_usuario
         FROM clientes
         ORDER BY id_cliente DESC`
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
        `SELECT id_cliente, nome_cliente, cpf, email, telefone,
                endereco, cep, tipo_usuario
         FROM clientes
         WHERE id_cliente = ?`,
        [id]
      );

      if (!resultado.length)
        return res.status(404).json({ mensagem: "Cliente não encontrado." });

      return res.json(resultado[0]);
    } catch (e) {
      return next(e);
    }
  }
};

module.exports = ClienteController;
