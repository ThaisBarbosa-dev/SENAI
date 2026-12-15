"use strict";

const express = require("express");

const CarrinhoController = require("../controllers/carrinhoController");

const { autenticar } = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// ========================================
// GET - LISTAR CARRINHO
// GET /api/carrinho
// ========================================

router.get(
    "/",
    CarrinhoController.listar
);

// ========================================
// GET - RESUMO DO CARRINHO
// GET /api/carrinho/resumo
// ========================================

router.get(
    "/resumo",
    CarrinhoController.resumo
);

// ========================================
// POST - ADICIONAR PRODUTO
// POST /api/carrinho
// ========================================

router.post(
    "/",
    CarrinhoController.adicionar
);

// ========================================
// PUT - ATUALIZAR QUANTIDADE
// PUT /api/carrinho/:idProduto
// ========================================

router.put(
    "/:idProduto",
    CarrinhoController.atualizarQuantidade
);

// ========================================
// DELETE - REMOVER PRODUTO
// DELETE /api/carrinho/:idProduto
// ========================================

router.delete(
    "/:idProduto",
    CarrinhoController.remover
);

// ========================================
// DELETE - ESVAZIAR CARRINHO
// DELETE /api/carrinho
// ========================================

router.delete(
    "/",
    CarrinhoController.esvaziar
);

module.exports = router;