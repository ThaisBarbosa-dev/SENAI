// Carrega as variaveis do arquivo .env antes de iniciar a aplicacao
require('dotenv').config();

// Importar o Express, responsavel pelo servidor HTTP
const express = require('express');

// Importa o CORS para permitir requisicoes do Front-End em outras origens.
const cors = require('cors');

// Importa as rotas de produtos.
const produtoRoutes = require('./routes/produtoRoutes.js');
const usuarioRoutes = require('./routes/usuarioRoutes.js');

// cria a aplicacao Express
const app = express()

// Permite requisições de origens diferentes durante o desenvolvimento
app.use(cors());

// Permite que o servidor interprete corpos de requisicoes em JSON
app.use(express.json());

// Disponibiliza os arquivos HTML, CSS E JS da pasta public
app.use(express.static('public'));

// Define o caminho base da API para todas as rotas de produtos;
app.use('/api/produtos', produtoRoutes);
app.use('/api/usuarios', usuarioRoutes);

//Rota simples para verificar se a API esta funcionando.
app.get('/api', (req, res) => {
    res.json({mensagem: 'API de produtos funcionando!'})
})

//define a porta pelo .env ou utiliza a 3000 como padrão
const PORT = process.env.PORT || 3000;

//Inicia o servidor e mostra o endereco no terminal
app.listen(PORT, () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
})