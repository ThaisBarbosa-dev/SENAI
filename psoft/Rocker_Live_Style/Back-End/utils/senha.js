const crypto = require("crypto");
const { promisify } = require("util");

const scrypt = promisify(crypto.scrypt);

// Cria uma versão protegida da senha
async function criarHashSenha(senha) {
  const salt = crypto.randomBytes(16).toString("hex");

  const hash = await scrypt(String(senha), salt, 64);

  return `scrypt$${salt}$${hash.toString("hex")}`;
}

// Compara a senha digitada com a senha armazenada
async function compararSenha(senha, registro) {
  if (!registro || typeof registro !== "string") {
    return false;
  }

  const [algoritmo, salt, hashSalvo] = registro.split("$");

  if (algoritmo !== "scrypt" || !salt || !hashSalvo) {
    return false;
  }

  const hashCalculado = await scrypt(String(senha), salt, 64);
  const hashEsperado = Buffer.from(hashSalvo, "hex");

  return (
    hashEsperado.length === hashCalculado.length &&
    crypto.timingSafeEqual(hashEsperado, hashCalculado)
  );
}

module.exports = {
  criarHashSenha,
  compararSenha
};