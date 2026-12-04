# Banco de Dados — Loja Rocker

## 1. Descrição

Banco de dados desenvolvido para gerenciar uma loja de produtos relacionados ao universo Rock, incluindo roupas, acessórios, instrumentos musicais e kits personalizados.

## 2. Tecnologias

- MySQL
- SQL

## 3. Organização

- `01_Modelagem`: diagramas DER, MER e documentação.
- `02_DDL_Estrutura`: criação do banco e das tabelas.
- `03_DML_Dados`: inserção e manipulação dos registros.
- `04_DQL_Consultas`: consultas e relatórios.
- `05_Scripts_Administrativos`: manutenção e verificações.
- `06_Versoes_Anteriores`: estruturas antigas preservadas.
- `07_Documentacao`: documentação técnica.
- `08_PDFs`: documentos e diagramas exportados.

## 4. Ordem de execução

1. `00_criar_banco.sql`
2. `01_tabelas_base.sql`
3. `02_produtos.sql`
4. `03_compras.sql`
5. `01_cadastros.sql`
6. `02_produtos.sql` (DML)
7. `03_compras.sql` (DML)
8. Executar as consultas da pasta DQL.

## 5. Principais tabelas

- categorias
- estilos_moda
- clientes
- logistica
- produtos
- detalhes_roupas
- detalhes_instrumentos
- carrinho
- vendas
- itens_venda

## 6. Observação

As versões anteriores do banco foram preservadas para consulta e comparação. A estrutura principal utiliza `loja_rockstyle`.
