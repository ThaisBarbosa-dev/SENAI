"use strict";

const express = require("express");

const CupomController = require("../controllers/cupomController");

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

// POST - VALIDAR CUPOM
// POST /api/cupons/validar
router.post("/validar", CupomController.validar);

// POST - CALCULAR DESCONTO
// POST /api/cupons/calcular-desconto
router.post("/calcular-desconto", CupomController.calcularDesconto);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

// A partir daqui, somente administradores podem acessar.
router.use(autorizarAdmin);

// GET - LISTAR TODOS OS CUPONS
// GET /api/cupons
router.get("/", CupomController.listar);

// GET - BUSCAR CUPOM PELO CÓDIGO
// GET /api/cupons/codigo/:codigo
router.get("/codigo/:codigo", CupomController.buscarPorCodigo);

// GET - BUSCAR CUPOM PELO ID
// GET /api/cupons/:id
router.get("/:id", CupomController.buscarPorId);

// POST - CADASTRAR CUPOM
// POST /api/cupons
router.post("/", CupomController.criar);

// PUT - ATUALIZAR CUPOM
// PUT /api/cupons/:id
router.put("/:id", CupomController.atualizar);

// DELETE - EXCLUIR CUPOM
// DELETE /api/cupons/:id
router.delete("/:id", CupomController.excluir);

module.exports = router;