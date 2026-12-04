USE loja_rockstyle;

-- 1. CATEGORIAS
CREATE TABLE categorias (
    id_categoria INT PRIMARY KEY AUTO_INCREMENT,
    nome_categoria VARCHAR(50) NOT NULL UNIQUE
);

-- 2. ESTILOS DE MODA
CREATE TABLE estilos_moda (
    id_moda INT PRIMARY KEY AUTO_INCREMENT,
    descricao_moda VARCHAR(100) NOT NULL,
    genero ENUM('Masculino', 'Feminino', 'Unissex') NOT NULL
);

-- 3. CLIENTES
CREATE TABLE clientes (
    id_cliente INT PRIMARY KEY AUTO_INCREMENT,
    nome_cliente VARCHAR(100) NOT NULL,
    cpf VARCHAR(14) UNIQUE NOT NULL,
    email VARCHAR(100) UNIQUE NOT NULL,
    telefone VARCHAR(15),
    endereco VARCHAR(255) NOT NULL
);

-- 4. LOGÍSTICA
CREATE TABLE logistica (
    id_logistica INT PRIMARY KEY AUTO_INCREMENT,
    tipo_entrega VARCHAR(50) NOT NULL,
    valor_frete DECIMAL(10, 2) NOT NULL DEFAULT 0.00
);