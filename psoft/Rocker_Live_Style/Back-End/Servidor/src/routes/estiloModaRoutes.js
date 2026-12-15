"use strict";

const express = require("express");

const EstiloModaController = require("../controllers/estiloModaController");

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

// GET - LISTAR TODOS OS ESTILOS
// GET /api/estilos-moda
router.get("/", EstiloModaController.listar);

// GET - BUSCAR ESTILO PELO ID
// GET /api/estilos-moda/1
router.get("/:id", EstiloModaController.buscarPorId);

// ========================================
// ROTAS EXCLUSIVAS DA ADMINISTRAÇÃO
// ========================================

router.use(autorizarAdmin);

// POST - CADASTRAR ESTILO
// POST /api/estilos-moda
router.post("/", EstiloModaController.criar);

// PUT - ATUALIZAR ESTILO
// PUT /api/estilos-moda/1
router.put("/:id", EstiloModaController.atualizar);

// DELETE - EXCLUIR ESTILO
// DELETE /api/estilos-moda/1
router.delete("/:id", EstiloModaController.excluir);

module.exports = router;