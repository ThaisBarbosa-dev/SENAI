"use strict";

const express = require("express");

const CategoriaController = require("../controllers/categoriaController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// ========================================
// GET - LISTAR TODAS AS CATEGORIAS
// GET /api/categorias
// Acesso público
// ========================================

router.get(
    "/",
    CategoriaController.listar
);

// ========================================
// GET - BUSCAR CATEGORIA PELO ID
// GET /api/categorias/:id
// Acesso público
// ========================================

router.get(
    "/:id",
    CategoriaController.buscarPorId
);

// ========================================
// POST - CADASTRAR CATEGORIA
// Somente administrador
// ========================================

router.post(
    "/",
    autenticar,
    autorizarAdmin,
    CategoriaController.criar
);

// ========================================
// PUT - ATUALIZAR CATEGORIA
// Somente administrador
// ========================================

router.put(
    "/:id",
    autenticar,
    autorizarAdmin,
    CategoriaController.atualizar
);

// ========================================
// DELETE - EXCLUIR CATEGORIA
// Somente administrador
// ========================================

router.delete(
    "/:id",
    autenticar,
    autorizarAdmin,
    CategoriaController.excluir
);

module.exports = router;