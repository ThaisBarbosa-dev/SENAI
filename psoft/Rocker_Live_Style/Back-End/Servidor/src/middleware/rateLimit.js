"use strict";

const { rateLimit } = require("express-rate-limit");

// ========================================
// LIMITADOR DE TENTATIVAS DE LOGIN
// ========================================

const limitarLogin = rateLimit({
  windowMs: 15 * 60 * 1000,

  limit: 5,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    mensagem: "Muitas tentativas de login. Tente novamente em 15 minutos.",
  },

  statusCode: 429,

  // Conta apenas tentativas que não tiveram sucesso.
  skipSuccessfulRequests: true,
});

// ========================================
// LIMITADOR DE CADASTRO
// ========================================

const limitarCadastro = rateLimit({
  windowMs: 60 * 60 * 1000,

  limit: 10,

  standardHeaders: true,

  legacyHeaders: false,

  message: {
    mensagem: "Muitas tentativas de cadastro. Tente novamente mais tarde.",
  },

  statusCode: 429,
});

// ========================================
// EXPORTAR MIDDLEWARES
// ========================================

module.exports = {
  limitarLogin,
  limitarCadastro,
};
