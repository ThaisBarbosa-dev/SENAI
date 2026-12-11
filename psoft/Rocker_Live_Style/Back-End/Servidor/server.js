
"use strict";

// Carrega as variáveis do arquivo .env.
require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Conexão com o banco.
const { testarConexao } = require("./src/config/database");

// Importação das rotas.
const produtoRoutes = require("./src/routes/produtosRoutes");
const authRoutes = require("./src/routes/authRoutes");
const carrinhoRoutes = require("./src/routes/carrinhoRoutes");
const pedidosRoutes = require("./src/routes/pedidosRoutes");

// Criação do servidor.
const app = express();

const PORT = Number(process.env.PORT) || 3000;

// ======================================
// CONFIGURAÇÃO DO CORS
// ======================================

const origensPermitidas = (
    process.env.CORS_ORIGIN ||
    "http://localhost:5500,http://127.0.0.1:5500"
)
    .split(",")
    .map(origem => origem.trim())
    .filter(Boolean);

app.use(cors({
    origin(origem, callback) {

        if (!origem || origensPermitidas.includes(origem)) {
            return callback(null, true);
        }

        return callback(
            new Error("Origem não permitida pelo CORS.")
        );
    }
}));

// ======================================
// RECEBIMENTO DE DADOS
// ======================================

app.use(express.json({
    limit: "1mb"
}));

app.use(express.urlencoded({
    extended: true,
    limit: "1mb"
}));

// ======================================
// STATUS DA API
// ======================================

app.get("/api/status", (req, res) => {

    res.status(200).json({
        mensagem: "API RockLife Store funcionando!",
        status: "online"
    });

});

// ======================================
// ROTAS
// ======================================

//app.use("/api/auth", authRoutes);

app.use("/api/produtos", produtoRoutes);

//app.use("/api/carrinho", carrinhoRoutes);

//app.use("/api/pedidos", pedidosRoutes);

// ======================================
// ROTA NÃO ENCONTRADA
// ======================================

app.use((req, res) => {

    res.status(404).json({
        mensagem: "Rota não encontrada."
    });

});

// ======================================
// TRATAMENTO DE ERROS
// ======================================

app.use((erro, req, res, next) => {

    console.error("Erro na API:", erro.message);

    if (res.headersSent) {
        return next(erro);
    }

    const status = erro.message.includes("CORS")
        ? 403
        : 500;

    res.status(status).json({
        mensagem: status === 403
            ? "Origem não permitida."
            : "Ocorreu um erro interno no servidor."
    });

});

// ======================================
// INICIALIZAÇÃO
// ======================================

async function iniciarServidor() {

    try {

        console.log("Verificando conexão com MySQL...");

        await testarConexao();

        app.listen(PORT, () => {

            console.log("--------------------------------");
            console.log(" ROCKLIFE STORE - API ONLINE");
            console.log("--------------------------------");

            console.log(
                `Servidor: http://localhost:${PORT}`
            );

            console.log(
                `Status: http://localhost:${PORT}/api/status`
            );

            console.log("--------------------------------");

        });

    } catch (erro) {

        console.error(
            "Não foi possível iniciar o servidor."
        );

        console.error(erro.message);

        process.exitCode = 1;

    }

}

iniciarServidor();
