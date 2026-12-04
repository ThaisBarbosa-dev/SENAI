USE loja_rockstyle;

-- 1. PRODUTOS
CREATE TABLE produtos (
    id_produto INT PRIMARY KEY AUTO_INCREMENT,
    id_categoria INT NOT NULL,
    nome_produto VARCHAR(100) NOT NULL,
    preco DECIMAL(10, 2) NOT NULL,
    estoque INT NOT NULL DEFAULT 0,

    FOREIGN KEY (id_categoria)
        REFERENCES categorias(id_categoria)
);

ALTER TABLE produtos
ADD CONSTRAINT chk_produto_estoque
CHECK (estoque >= 0);

ALTER TABLE produtos
ADD CONSTRAINT chk_produto_preco
CHECK (preco >= 0);

-- 2. DETALHES DE ROUPAS
CREATE TABLE detalhes_roupas (
    id_produto INT PRIMARY KEY,
    id_moda INT,
    tamanho VARCHAR(10) NOT NULL,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto)
        ON DELETE CASCADE,

    FOREIGN KEY (id_moda)
        REFERENCES estilos_moda(id_moda)
);

-- 3. DETALHES DE INSTRUMENTOS E KITS
CREATE TABLE detalhes_instrumentos (
    id_produto INT PRIMARY KEY,
    personalizacao VARCHAR(150) NOT NULL,
    eh_kit BOOLEAN NOT NULL DEFAULT FALSE,

    FOREIGN KEY (id_produto)
        REFERENCES produtos(id_produto)
        ON DELETE CASCADE
);