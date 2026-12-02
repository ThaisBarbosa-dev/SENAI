
// Importando as bibliotecas
const express = require('express');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

// Criando o servidor
const app = express();

// Configurações
app.use(cors());
app.use(express.json());

// Disponibilizando as imagens
app.use('/uploads', express.static(
    path.join(__dirname, '..', 'uploads')
));

// Rota inicial
app.get('/', (req, res) => {
    res.send('Servidor da loja funcionando!');
});

// Inicializando o servidor
const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Servidor rodando na porta ${PORT}`);
});
