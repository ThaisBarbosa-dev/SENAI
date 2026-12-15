"use strict";

const express = require("express");

const PedidoController = require("../controllers/pedidoController");

const { autenticar } = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// ========================================
// POST - GERAR RESUMO DO PEDIDO
// POST /api/pedidos/resumo
// ========================================

router.post(
    "/resumo",
    PedidoController.resumo
);

// ========================================
// POST - FINALIZAR PEDIDO
// POST /api/pedidos
// ========================================

router.post(
    "/",
    PedidoController.criar
);

// ========================================
// GET - LISTAR COMPRAS DO CLIENTE
// GET /api/pedidos/minhas-compras
// ========================================

router.get(
    "/minhas-compras",
    PedidoController.minhasCompras
);

module.exports = router;