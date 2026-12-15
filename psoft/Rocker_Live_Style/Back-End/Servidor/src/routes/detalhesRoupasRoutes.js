"use strict";

const express = require("express");

const DetalhesRoupaController = require("../controllers/detalhesRoupaController");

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

// GET - LISTAR DETALHES DAS ROUPAS
router.get("/", DetalhesRoupaController.listar);

// GET - BUSCAR DETALHES PELO ID DO PRODUTO
router.get("/produto/:idProduto", DetalhesRoupaController.buscarPorProduto);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// POST - CADASTRAR DETALHES DE UMA ROUPA
router.post("/", DetalhesRoupaController.criar);

// PUT - ATUALIZAR DETALHES DE UMA ROUPA
router.put("/:id", DetalhesRoupaController.atualizar);

// DELETE - EXCLUIR DETALHES DE UMA ROUPA
router.delete("/:id", DetalhesRoupaController.excluir);

module.exports = router;