"use strict";

const express = require("express");

const LogisticaController = require("../controllers/logisticaController");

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

// GET - LISTAR OPÇÕES DE ENTREGA
// GET /api/logistica
router.get("/", LogisticaController.listar);

// GET - BUSCAR OPÇÃO DE ENTREGA PELO ID
// GET /api/logistica/1
router.get("/:id", LogisticaController.buscarPorId);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// POST - CADASTRAR OPÇÃO DE ENTREGA
// POST /api/logistica
router.post("/", LogisticaController.criar);

// PUT - ATUALIZAR OPÇÃO DE ENTREGA
// PUT /api/logistica/:id
router.put("/:id", LogisticaController.atualizar);

// DELETE - EXCLUIR OPÇÃO DE ENTREGA
// DELETE /api/logistica/:id
router.delete("/:id", LogisticaController.excluir);

module.exports = router;