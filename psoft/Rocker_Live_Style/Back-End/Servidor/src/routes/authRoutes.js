"use strict";

const express = require("express");

const AuthController = require("../controllers/authController");

const {
    autenticar
} = require("../middleware/auth");

const {
    limitarLogin,
    limitarCadastro
} = require("../middleware/rateLimit");

const router = express.Router();

// ========================================
// CADASTRAR CLIENTE
// POST /api/auth/registrar
// ========================================

router.post(
    "/registrar",
    limitarCadastro,
    AuthController.registrar
);

// ========================================
// LOGIN
// POST /api/auth/login
// ========================================

router.post(
    "/login",
    limitarLogin,
    AuthController.login
);

// ========================================
// CONSULTAR PERFIL
// GET /api/auth/perfil
// ========================================

router.get(
    "/perfil",
    autenticar,
    AuthController.perfil
);

module.exports = router;