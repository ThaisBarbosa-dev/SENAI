"use strict";

const express = require("express");

const ItemVendaController = require("../controllers/itemVendaController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// Todas as rotas exigem autenticação.
router.use(autenticar);

// Consultas de itens de venda restritas à administração.
router.use(autorizarAdmin);

// GET - LISTAR ITENS DE UMA VENDA
// Exemplo: GET /api/itens-venda/venda/10
router.get("/venda/:idVenda", ItemVendaController.listarPorVenda);

// GET - BUSCAR ITEM PELO ID
// Exemplo: GET /api/itens-venda/5
router.get("/:id", ItemVendaController.buscarPorId);

module.exports = router;