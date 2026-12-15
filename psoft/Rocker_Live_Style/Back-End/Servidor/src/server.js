"use strict";

// ======================================
// CONFIGURAÇÕES INICIAIS
// ======================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");

// Conexão com o banco de dados.
const { testarConexao } = require("./config/database");

// ======================================
// IMPORTAÇÃO DAS ROTAS
// ======================================

const authRoutes = require("./routes/authRoutes");
const produtoRoutes = require("./routes/produtoRoutes");
const categoriaRoutes = require("./routes/categoriaRoutes");
const clienteRoutes = require("./routes/clienteRoutes");
const carrinhoRoutes = require("./routes/carrinhoRoutes");
const pedidosRoutes = require("./routes/pedidosRoutes");
const vendaRoutes = require("./routes/vendaRoutes");
const itemVendaRoutes = require("./routes/itemVendaRoutes");
const cupomRoutes = require("./routes/cupomRoutes");
const logisticaRoutes = require("./routes/logisticaRoutes");
const pagamentoRoutes = require("./routes/pagamentoRoutes");
const estiloModaRoutes = require("./routes/estiloModaRoutes");
const detalhesInstrumentosRoutes = require("./routes/detalhesInstrumentosRoutes");
const detalhesRoupasRoutes = require("./routes/detalhesRoupasRoutes");

// ======================================
// CRIAÇÃO DO SERVIDOR
// ======================================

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

    return res.status(200).json({
        mensagem: "API RockLife Store funcionando!",
        status: "online"
    });

});

// ======================================
// REGISTRO DAS ROTAS
// ======================================

app.use("/api/auth", authRoutes);

app.use("/api/produtos", produtoRoutes);

app.use("/api/categorias", categoriaRoutes);

app.use("/api/clientes", clienteRoutes);

app.use("/api/carrinho", carrinhoRoutes);

app.use("/api/pedidos", pedidosRoutes);

app.use("/api/vendas", vendaRoutes);

app.use("/api/itens-venda", itemVendaRoutes);

app.use("/api/cupons", cupomRoutes);

app.use("/api/logistica", logisticaRoutes);

app.use("/api/pagamentos", pagamentoRoutes);

app.use("/api/estilos-moda", estiloModaRoutes);

app.use("/api/detalhes-instrumentos", detalhesInstrumentosRoutes);

app.use("/api/detalhes-roupas", detalhesRoupasRoutes);

// ======================================
// ROTA NÃO ENCONTRADA
// ======================================

app.use((req, res) => {

    return res.status(404).json({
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

    return res.status(status).json({
        mensagem: status === 403
            ? "Origem não permitida."
            : "Ocorreu um erro interno no servidor."
    });

});

// ======================================
// INICIALIZAÇÃO DO SERVIDOR
// ======================================

async function iniciarServidor() {

    try {

        console.log("Verificando conexão com MySQL...");

        await testarConexao();

        app.listen(PORT, () => {

            console.log("------------------------------------");
            console.log("       ROCKLIFE STORE - API");
            console.log("------------------------------------");

            console.log(`Servidor: http://localhost:${PORT}`);

            console.log(`Status: http://localhost:${PORT}/api/status`);

            console.log("------------------------------------");
            console.log("API iniciada com sucesso!");
            console.log("------------------------------------");

        });

    } catch (erro) {

        console.error("------------------------------------");
        console.error("Não foi possível iniciar o servidor.");
        console.error("------------------------------------");

        console.error(erro.message);

        process.exitCode = 1;

    }

}

iniciarServidor();

// Exportação para facilitar testes automatizados.
module.exports = app;