"use strict";

const express = require("express");

const DetalhesInstrumentosController = require("../controllers/detalhesInstrumentosController");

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

// GET - LISTAR DETALHES DOS INSTRUMENTOS
// GET /api/detalhes-instrumentos
router.get("/", DetalhesInstrumentosController.listar);

// GET - BUSCAR DETALHES PELO ID DO PRODUTO
// GET /api/detalhes-instrumentos/produto/10
router.get("/produto/:idProduto", DetalhesInstrumentosController.buscarPorProduto);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// POST - CADASTRAR DETALHES DE UM INSTRUMENTO
// POST /api/detalhes-instrumentos
router.post("/", DetalhesInstrumentosController.criar);

// PUT - ATUALIZAR DETALHES DE UM INSTRUMENTO
// PUT /api/detalhes-instrumentos/:id
router.put("/:id", DetalhesInstrumentosController.atualizar);

// DELETE - EXCLUIR DETALHES DE UM INSTRUMENTO
// DELETE /api/detalhes-instrumentos/:id
router.delete("/:id", DetalhesInstrumentosController.excluir);

module.exports = router;