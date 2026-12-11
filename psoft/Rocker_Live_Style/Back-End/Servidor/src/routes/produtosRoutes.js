
const express = require("express");

const router = express.Router();

const ProdutoController = require("../controllers/produtoController");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

// Consultar todos os produtos
router.get("/", ProdutoController.listarTudo);

// Consultar um produto pelo ID
router.get("/:id", ProdutoController.buscarPorId);

// Cadastrar produto - somente administrador
router.post(
    "/",
    autenticar,
    autorizarAdmin,
    ProdutoController.criar
);

// Atualizar produto - somente administrador
router.put(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.atualizar
);

// Excluir produto - somente administrador
router.delete(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.excluir
);

module.exports = router;
