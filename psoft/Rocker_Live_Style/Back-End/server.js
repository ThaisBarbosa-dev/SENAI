require('dotenv').config();

const express = require('express');

const cors = require('cors');

const produtoRota = require("./Servidor/src/routes/produtosRoutes")

const app = express();

app.use(cors());

app.use(express.json())

app.use('/api', (req, res)=>{
    produtoRota
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, ()=>{
    console.log(`servidor rodando em http://localhost:${PORT}`);
});