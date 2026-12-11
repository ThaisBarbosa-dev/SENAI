const { pool } = require("../config/database");
const { gerarToken } = require("../middleware/auth");
const {
  criarHashSenha,
  compararSenha
} = require("../utils/senha");

// Organiza os textos recebidos
function limparTexto(valor, limite = 255) {
  return String(valor ?? "").trim().slice(0, limite);
}

// Deixa o CPF somente com números
function limparCPF(valor) {
  return String(valor ?? "").replace(/\D/g, "").slice(0, 11);
}

const AuthController = {

  // ========================================
  // CADASTRAR CLIENTE
  // ========================================
  async registrar(req, res) {
    try {
      const nome = limparTexto(req.body.nome, 100);
      const email = limparTexto(req.body.email, 100).toLowerCase();
      const senha = String(req.body.senha || "");
      const cpf = limparCPF(req.body.cpf);
      const telefone = limparTexto(req.body.telefone, 15);
      const endereco = limparTexto(req.body.endereco, 255);
      const cep = String(req.body.cep || "")
        .replace(/\D/g, "")
        .slice(0, 8);

      // Verifica os campos obrigatórios
      if (
        req.body.aceite_termos !== true ||
        !nome ||
        !/^\S+@\S+\.\S+$/.test(email) ||
        senha.length < 8 ||
        cpf.length !== 11 ||
        !endereco ||
        cep.length !== 8
      ) {
        return res.status(400).json({
          mensagem: "Confira os campos. A senha deve ter pelo menos 8 caracteres."
        });
      }

      // Verifica se o e-mail ou CPF já estão cadastrados
      const [clientesExistentes] = await pool.execute(
        `SELECT id_cliente
         FROM clientes
         WHERE email = ? OR cpf = ?
         LIMIT 1`,
        [email, cpf]
      );

      if (clientesExistentes.length > 0) {
        return res.status(409).json({
          mensagem: "Este e-mail ou CPF já está cadastrado."
        });
      }

      // Cria um hash seguro da senha
      const senhaHash = await criarHashSenha(senha);

      // Salva os dados no MySQL
      const [resultado] = await pool.execute(
        `INSERT INTO clientes
         (nome_cliente, cpf, email, telefone, endereco, cep, senha_hash)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          nome,
          cpf,
          email,
          telefone || null,
          endereco,
          cep,
          senhaHash
        ]
      );

      const cliente = {
        id_cliente: resultado.insertId,
        nome_cliente: nome,
        email: email
      };

      return res.status(201).json({
        mensagem: "Conta criada com sucesso!",
        cliente,
        token: gerarToken(cliente)
      });

    } catch (erro) {
      console.error("Erro ao cadastrar cliente:", erro.message);

      return res.status(500).json({
        mensagem: "Não foi possível cadastrar o cliente."
      });
    }
  },

  // ========================================
  // LOGIN DO CLIENTE
  // ========================================
  async login(req, res) {
    try {
      const email = limparTexto(
        req.body.email || req.body.usuario,
        100
      ).toLowerCase();

      const senha = String(req.body.senha || "");

      if (!email || !senha) {
        return res.status(400).json({
          mensagem: "Informe seu e-mail e sua senha."
        });
      }

      // Procura o cliente pelo e-mail
      const [clientes] = await pool.execute(
        `SELECT
          id_cliente,
          nome_cliente,
          email,
          senha_hash
         FROM clientes
         WHERE email = ?
         LIMIT 1`,
        [email]
      );

      const clienteBanco = clientes[0];

      // Confere a senha
      if (
        !clienteBanco ||
        !(await compararSenha(senha, clienteBanco.senha_hash))
      ) {
        return res.status(401).json({
          mensagem: "E-mail ou senha inválidos."
        });
      }

      const cliente = {
        id_cliente: clienteBanco.id_cliente,
        nome_cliente: clienteBanco.nome_cliente,
        email: clienteBanco.email
      };

      return res.status(200).json({
        mensagem: "Login realizado com sucesso!",
        cliente,
        token: gerarToken(cliente)
      });

    } catch (erro) {
      console.error("Erro ao realizar login:", erro.message);

      return res.status(500).json({
        mensagem: "Não foi possível realizar o login."
      });
    }
  }

};

module.exports = AuthController;
//controla as requisiçoes