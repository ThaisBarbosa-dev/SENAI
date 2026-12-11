
const { pool } = require("../config/database");

const ProdutoModel = {

    // 1. LISTAR TODOS OS PRODUTOS
    async listar() {

        const [produtos] = await pool.query(`
            SELECT
                p.id_produto,
                p.id_categoria,
                p.nome_produto,
                p.preco,
                p.estoque,
                c.nome_categoria
            FROM produtos p
            INNER JOIN categorias c
                ON c.id_categoria = p.id_categoria
            ORDER BY p.id_produto DESC
        `);

        return produtos;
    },


    // 2. BUSCAR PRODUTO PELO ID
    async buscarPorId(id) {

        const [produtos] = await pool.execute(`
            SELECT
                p.id_produto,
                p.id_categoria,
                p.nome_produto,
                p.preco,
                p.estoque,
                c.nome_categoria
            FROM produtos p
            INNER JOIN categorias c
                ON c.id_categoria = p.id_categoria
            WHERE p.id_produto = ?
        `, [id]);

        return produtos[0] || null;
    },


    // 3. CADASTRAR PRODUTO
    async criar(produto) {

        const {
            id_categoria,
            nome_produto,
            preco,
            estoque
        } = produto;

        const [resultado] = await pool.execute(`
            INSERT INTO produtos
            (id_categoria, nome_produto, preco, estoque)
            VALUES (?, ?, ?, ?)
        `, [
            id_categoria,
            nome_produto,
            preco,
            estoque
        ]);

        return resultado.insertId;
    },


    // 4. ATUALIZAR PRODUTO
    async atualizar(id, produto) {

        const {
            id_categoria,
            nome_produto,
            preco,
            estoque
        } = produto;

        const [resultado] = await pool.execute(`
            UPDATE produtos
            SET
                id_categoria = ?,
                nome_produto = ?,
                preco = ?,
                estoque = ?
            WHERE id_produto = ?
        `, [
            id_categoria,
            nome_produto,
            preco,
            estoque,
            id
        ]);

        return resultado.affectedRows;
    },


    // 5. EXCLUIR PRODUTO
    async excluir(id) {

        const [resultado] = await pool.execute(
            "DELETE FROM produtos WHERE id_produto = ?",
            [id]
        );

        return resultado.affectedRows;
    }

};

module.exports = ProdutoModel;
