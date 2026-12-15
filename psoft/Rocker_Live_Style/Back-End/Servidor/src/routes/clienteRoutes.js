"use strict";

const express = require("express");

const ClienteController = require("../controllers/clienteController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// ========================================
// ROTAS DO CLIENTE AUTENTICADO
// ========================================

// GET - CONSULTAR MEU PERFIL
// GET /api/clientes/meu-perfil
router.get(
    "/meu-perfil",
    autenticar,
    ClienteController.meuPerfil
);

// PUT - ATUALIZAR MEU PERFIL
// PUT /api/clientes/meu-perfil
router.put(
    "/meu-perfil",
    autenticar,
    ClienteController.atualizarMeuPerfil
);

// ========================================
// ROTAS ADMINISTRATIVAS
// ========================================

// GET - LISTAR TODOS OS CLIENTES
// GET /api/clientes
router.get(
    "/",
    autenticar,
    autorizarAdmin,
    ClienteController.listar
);

// GET - BUSCAR CLIENTE PELO ID
// GET /api/clientes/:id
router.get(
    "/:id",
    autenticar,
    autorizarAdmin,
    ClienteController.buscarPorId
);

module.exports = router;