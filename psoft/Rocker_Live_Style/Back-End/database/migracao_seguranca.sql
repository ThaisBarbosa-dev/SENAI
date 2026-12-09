USE loja_rockstyle;
-- Migração aditiva: não apaga tabelas nem dados existentes.
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS senha_hash VARCHAR(255) NULL;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS cep VARCHAR(8) NULL;
ALTER TABLE clientes ADD COLUMN IF NOT EXISTS tipo_usuario ENUM('cliente','admin') NOT NULL DEFAULT 'cliente';
-- IMPORTANTE: após criar sua conta normal, promova manualmente um usuário confiável:
-- UPDATE clientes SET tipo_usuario = 'admin' WHERE email = 'SEU_EMAIL_DE_ADMIN';
-- Execute a instrução acima somente depois de conferir o e-mail e ter acesso ao banco.
