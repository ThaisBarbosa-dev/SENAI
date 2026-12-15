"use strict";

const ClienteModel = require("../models/clienteModel");

const { gerarToken } = require("../middleware/auth");

const { criarHashSenha, compararSenha } = require("../utils/senha");

// ========================================
// FUNÇÕES AUXILIARES
// ========================================

// Limpa textos recebidos
function limparTexto(valor) {
  return typeof valor === "string" ? valor.trim() : "";
}

// Remove caracteres que não sejam números
function limparNumeros(valor) {
  return String(valor ?? "").replace(/\D/g, "");
}

// Valida formato básico de e-mail
function emailValido(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

// Organiza os dados públicos do cliente
function dadosPublicos(cliente) {
  return {
    id_cliente: cliente.id_cliente,
    nome_cliente: cliente.nome_cliente,
    email: cliente.email,
  };
}

// ========================================
// AUTH CONTROLLER
// ========================================

const AuthController = {
  // ========================================
  // REGISTRAR CLIENTE
  // POST /api/auth/registrar
  // ========================================

  async registrar(req, res, next) {
    try {
      const dados = req.body || {};

      const nome = limparTexto(dados.nome ?? dados.nome_cliente);

      const email = limparTexto(dados.email).toLowerCase();

      const senha = typeof dados.senha === "string" ? dados.senha : "";

      const cpf = limparNumeros(dados.cpf);

      const telefone = limparNumeros(dados.telefone);

      const endereco = limparTexto(dados.endereco);

      const cep = limparNumeros(dados.cep);

      const aceitouTermos =
        dados.aceite_termos === true || dados.aceite_termos === "true";

      // --------------------------------
      // VALIDAÇÃO DOS DADOS
      // --------------------------------

      if (!nome || nome.length < 2 || nome.length > 100) {
        return res.status(400).json({
          mensagem: "Informe um nome válido.",
        });
      }

      if (!email || email.length > 100 || !emailValido(email)) {
        return res.status(400).json({
          mensagem: "Informe um e-mail válido.",
        });
      }

      if (senha.length < 8 || senha.length > 128) {
        return res.status(400).json({
          mensagem: "A senha deve ter entre 8 e 128 caracteres.",
        });
      }

      if (cpf.length !== 11) {
        return res.status(400).json({
          mensagem: "Informe um CPF com 11 números.",
        });
      }

      if (telefone.length > 15) {
        return res.status(400).json({
          mensagem: "Telefone inválido.",
        });
      }

      if (!endereco || endereco.length > 255) {
        return res.status(400).json({
          mensagem: "Informe um endereço válido.",
        });
      }

      if (cep.length !== 8) {
        return res.status(400).json({
          mensagem: "Informe um CEP com 8 números.",
        });
      }

      if (!aceitouTermos) {
        return res.status(400).json({
          mensagem: "É necessário aceitar os termos.",
        });
      }

      // --------------------------------
      // VERIFICAR DUPLICIDADE
      // --------------------------------

      const clienteExistente = await ClienteModel.buscarPorEmailOuCpf(
        email,
        cpf,
      );

      if (clienteExistente) {
        return res.status(409).json({
          mensagem: "Este e-mail ou CPF já está cadastrado.",
        });
      }

      // --------------------------------
      // PROTEGER A SENHA
      // --------------------------------

      const senhaHash = await criarHashSenha(senha);

      // --------------------------------
      // CADASTRAR NO BANCO
      // --------------------------------

      const idCliente = await ClienteModel.criar({
        nome_cliente: nome,
        cpf,
        email,
        telefone: telefone || null,
        endereco,
        cep,
        senha_hash: senhaHash,
      });

      // Dados que podem ser enviados ao frontend
      const cliente = {
        id_cliente: idCliente,
        nome_cliente: nome,
        email,
      };

      // Gerar token de autenticação
      const token = gerarToken(cliente);

      return res.status(201).json({
        mensagem: "Conta criada com sucesso!",

        cliente,

        token,
      });
    } catch (erro) {
      // Trata também duplicidade causada por requisições simultâneas
      if (erro.code === "ER_DUP_ENTRY") {
        return res.status(409).json({
          mensagem: "Este e-mail ou CPF já está cadastrado.",
        });
      }

      return next(erro);
    }
  },

  // ========================================
  // LOGIN DO CLIENTE
  // POST /api/auth/login
  // ========================================

  async login(req, res, next) {
    try {
      const dados = req.body || {};

      const email = limparTexto(dados.email ?? dados.usuario).toLowerCase();

      const senha = typeof dados.senha === "string" ? dados.senha : "";

      // --------------------------------
      // VALIDAR CAMPOS
      // --------------------------------

      if (!email || !senha) {
        return res.status(400).json({
          mensagem: "Informe seu e-mail e sua senha.",
        });
      }

      if (!emailValido(email) || email.length > 100) {
        return res.status(400).json({
          mensagem: "Informe um e-mail válido.",
        });
      }

      // --------------------------------
      // BUSCAR CLIENTE
      // --------------------------------

      const clienteBanco = await ClienteModel.buscarPorEmailComSenha(email);

      // --------------------------------
      // CONFERIR SENHA
      // --------------------------------

      if (
        !clienteBanco ||
        !(await compararSenha(senha, clienteBanco.senha_hash))
      ) {
        return res.status(401).json({
          mensagem: "E-mail ou senha inválidos.",
        });
      }

      // --------------------------------
      // DADOS PÚBLICOS
      // --------------------------------

      const cliente = dadosPublicos(clienteBanco);

      // Gerar token
      const token = gerarToken(cliente);

      return res.status(200).json({
        mensagem: "Login realizado com sucesso!",

        cliente,

        token,
      });
    } catch (erro) {
      return next(erro);
    }
  },

  // ========================================
  // CONSULTAR PERFIL
  // GET /api/auth/perfil
  // ========================================

  async perfil(req, res, next) {
    try {
      // O middleware auth.js disponibiliza o cliente autenticado
      const idCliente = req.cliente?.id_cliente;

      if (!idCliente) {
        return res.status(401).json({
          mensagem: "Cliente não autenticado.",
        });
      }

      // Buscar dados atualizados no banco
      const cliente = await ClienteModel.buscarPorId(idCliente);

      if (!cliente) {
        return res.status(404).json({
          mensagem: "Cliente não encontrado.",
        });
      }

      return res.status(200).json({
        cliente,
      });
    } catch (erro) {
      return next(erro);
    }
  },
};

// ========================================
// EXPORTAR CONTROLLER
// ========================================

module.exports = AuthController;
