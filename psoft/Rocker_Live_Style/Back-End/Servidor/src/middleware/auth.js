const crypto = require("crypto");

function segredo() {
  const valor = process.env.JWT_SECRET;
  if (!valor || valor.length < 32) throw new Error("JWT_SECRET ausente ou muito curto.");
  return valor;
}
function gerarToken(cliente) {
  const agora = Math.floor(Date.now() / 1000);
  const payload = Buffer.from(JSON.stringify({ sub: Number(cliente.id_cliente), iat: agora, exp: agora + 60 * 60 * 8 })).toString("base64url");
  const assinatura = crypto.createHmac("sha256", segredo()).update(payload).digest("base64url");
  return `${payload}.${assinatura}`;
}
function verificarToken(token) {
  try {
    const partes = String(token || "").split(".");
    if (partes.length !== 2) return null;
    const [payload, assinatura] = partes;
    const esperada = crypto.createHmac("sha256", segredo()).update(payload).digest();
    const recebida = Buffer.from(assinatura, "base64url");
    if (recebida.length !== esperada.length || !crypto.timingSafeEqual(recebida, esperada)) return null;
    const dados = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    const agora = Math.floor(Date.now() / 1000);
    if (!Number.isInteger(Number(dados.sub)) || Number(dados.sub) <= 0 || !Number.isInteger(dados.exp) || dados.exp <= agora || dados.iat > agora + 60) return null;
    return dados;
  } catch { return null; }
}
async function autenticar(req, res, next) {
  const cabecalho = req.headers.authorization || "";
  const dados = cabecalho.startsWith("Bearer ") ? verificarToken(cabecalho.slice(7)) : null;
  if (!dados) return res.status(401).json({ mensagem: "Sessão inválida ou expirada. Entre novamente." });
  try {
    const { pool } = require("../config/database");
    const [linhas] = await pool.execute("SELECT id_cliente, nome_cliente, email, tipo_usuario FROM clientes WHERE id_cliente = ? LIMIT 1", [dados.sub]);
    if (!linhas.length) return res.status(401).json({ mensagem: "Conta não encontrada." });
    req.cliente = linhas[0];
    next();
  } catch (erro) { next(erro); }
}
function autorizarAdmin(req, res, next) {
  if (req.cliente?.tipo_usuario !== "admin") return res.status(403).json({ mensagem: "Acesso restrito à administração." });
  next();
}
module.exports = { gerarToken, verificarToken, autenticar, autorizarAdmin };
