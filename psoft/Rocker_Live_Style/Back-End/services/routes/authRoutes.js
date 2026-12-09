const express = require("express");
const AuthController = require("../controllers/auth");

const router = express.Router();

// Rota para cadastrar um cliente
router.post("/registrar", AuthController.registrar);

// Rota para fazer login
router.post("/login", AuthController.login);

module.exports = router;