"use strict";

const express = require("express");

const VendaController = require("../controllers/vendaController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// ========================================
// ROTAS PARA CLIENTES AUTENTICADOS
// ========================================

// GET - LISTAR AS VENDAS DO CLIENTE LOGADO
// GET /api/vendas/minhas-vendas
router.get("/minhas-vendas", VendaController.listarPorCliente);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// GET - LISTAR TODAS AS VENDAS
// GET /api/vendas
router.get("/", VendaController.listar);

// GET - BUSCAR VENDA PELO ID
// GET /api/vendas/10
router.get("/:id", VendaController.buscarPorId);

// PATCH - ATUALIZAR STATUS DA VENDA
// PATCH /api/vendas/10/status
router.patch("/:id/status", VendaController.atualizarStatus);

// PATCH - ATUALIZAR DATA DE ENTREGA
// PATCH /api/vendas/10/data-entrega
router.patch("/:id/data-entrega", VendaController.atualizarDataEntrega);

module.exports = router;