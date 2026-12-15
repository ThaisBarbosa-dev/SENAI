"use strict";

const express = require("express");

const PagamentoController = require("../controllers/pagamentoController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// ========================================
// CONSULTA DE PAGAMENTO POR VENDA
// ========================================

// GET - BUSCAR PAGAMENTO DE UMA VENDA
// GET /api/pagamentos/venda/10
router.get("/venda/:idVenda", PagamentoController.buscarPorVenda);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// GET - LISTAR TODOS OS PAGAMENTOS
// GET /api/pagamentos
router.get("/", PagamentoController.listar);

// PATCH - ATUALIZAR STATUS DO PAGAMENTO
// PATCH /api/pagamentos/:id/status
router.patch("/:id/status", PagamentoController.atualizarStatus);

module.exports = router;