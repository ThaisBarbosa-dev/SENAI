const test = require("node:test");
const assert = require("node:assert/strict");
process.env.JWT_SECRET = "teste-local-segredo-com-mais-de-32-caracteres-123";
const { gerarToken, verificarToken } = require("../middleware/auth");
test("gera e valida token assinado", () => { const token = gerarToken({ id_cliente: 7, email: "teste@example.com" }); const dados = verificarToken(token); assert.equal(dados.sub, 7); });
test("rejeita token adulterado", () => { const token = gerarToken({ id_cliente: 7, email: "teste@example.com" }); assert.equal(verificarToken(token + "x"), null); });
test("rejeita token vazio", () => assert.equal(verificarToken(""), null));
