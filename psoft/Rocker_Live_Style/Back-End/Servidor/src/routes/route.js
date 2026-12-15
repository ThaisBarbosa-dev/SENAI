
const express = require("express");

const ProdutoController = require("../controllers/produto");

const {
    autenticar,
    autorizarAdmin
} = require("../middleware/auth");

const router = express.Router();

// LISTAR PRODUTOS
router.get("/", ProdutoController.listar);

// BUSCAR PRODUTO PELO ID
router.get("/:id", ProdutoController.buscarPorId);

// CADASTRAR PRODUTO
router.post(
    "/",
    autenticar,
    autorizarAdmin,
    ProdutoController.criar
);

// ATUALIZAR PRODUTO
router.put(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.atualizar
);

// EXCLUIR PRODUTO
router.delete(
    "/:id",
    autenticar,
    autorizarAdmin,
    ProdutoController.excluir
);

module.exports = router;
