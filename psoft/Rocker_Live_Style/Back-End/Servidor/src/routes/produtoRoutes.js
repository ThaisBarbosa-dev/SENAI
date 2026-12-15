"use strict";

const express = require("express");

const ProdutoController = require("../controllers/produtoController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// ========================================
// GET - LISTAR TODOS OS PRODUTOS
// GET /api/produtos
// ========================================
router.get(
    "/",
    ProdutoController.listar
);

// ========================================
// GET - BUSCAR PRODUTO PELO ID
// GET /api/produtos/:id
// ========================================
router.get(
    "/:id",
    ProdutoController.buscarPorId
);

// ========================================
// POST - CADASTRAR PRODUTO
// Somente administrador
// ========================================
router.post(
    "/",
    autenticar,
    autorizarAdmin,
    ProdutoController.criar
);

// ========================================
// PUT - ATUALIZAR PRODUTO
// Somente administrador
// ========================================
router.put(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.atualizar
);

// ========================================
// DELETE - EXCLUIR PRODUTO
// Somente administrador
// ========================================
router.delete(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.excluir
);

module.exports = router;