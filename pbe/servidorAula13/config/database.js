// Importa o pacote do MySQL
const mysql = require('mysql2/promise');

//carregar as variaveis de ambiente do dotEnv
require('dotenv').config();

// Criar um pool de conexões para reutilizar o mysql
const pool = mysql.createPool({
    host: process.env.DB_HOST,  //Endereço do servidor MySQL
    port: Number(process.env.DB_PORT), //Porta do MySQL
    user: process.env.DB_USER,  //Usuário do banco
    password: process.env.DB_PASSWORD, //Senha do banco
    database: process.env.DB_NAME, //Nome do banco de dados
    waitForConnections: true, //Aguarda a conexão ficar disponivel.
    connectionLimit: 10, // Limita a quantidade de conexoes simultaneas
    queueLimit: 0       //Sem limites para fila de requisições
})
//Exporta o pool para os models possam executar comandos no SQL.
module.exports = pool;