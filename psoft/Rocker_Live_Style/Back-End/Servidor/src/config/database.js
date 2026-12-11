const mysql = require("mysql2/promise");

// Verifica as configurações obrigatórias.
const obrigatorias = ["DB_HOST", "DB_USER", "DB_NAME"];

for (const nome of obrigatorias) {
  if (!process.env[nome]) {
    throw new Error(`Configure ${nome} no arquivo .env`);
  }
}

// Configuração do banco de dados.
const pool = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD || "",
  database: process.env.DB_NAME,

  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,

  charset: "utf8mb4",
  decimalNumbers: true,
});

// Testa a conexão com MySQL.
async function testarConexao() {
  let conexao;

  try {
    conexao = await pool.getConnection();

    await conexao.query("SELECT 1");

    console.log("MySQL conectado com sucesso!");

    return true;
  } catch (erro) {
    console.error("Erro ao conectar com MySQL:", erro.message);

    throw erro;
  } finally {
    if (conexao) {
      conexao.release();
    }
  }
}

module.exports = {
  pool,
  testarConexao,
};

//conexão com MySQL
