
const { pool } = require("../config/database");

const CategoriaModel = {

    // GET: listar todas as categorias
    async listar() {
        const [categorias] = await pool.query(`
            SELECT
                id_categoria,
                nome_categoria
            FROM categorias
            ORDER BY nome_categoria ASC
        `);

        return categorias;
    },

    // GET: buscar categoria pelo ID
    async buscarPorId(id) {
        const [categorias] = await pool.execute(
            `
                SELECT
                    id_categoria,
                    nome_categoria
                FROM categorias
                WHERE id_categoria = ?
                LIMIT 1
            `,
            [id]
        );

        return categorias[0] || null;
    },

    // VERIFICAR SE A CATEGORIA EXISTE
    async existePorId(id) {
        const [categorias] = await pool.execute(
            `
                SELECT id_categoria
                FROM categorias
                WHERE id_categoria = ?
                LIMIT 1
            `,
            [id]
        );

        return categorias.length > 0;
    },

    // POST: cadastrar categoria
    async criar(categoria) {
        const { nome_categoria } = categoria;

        const [resultado] = await pool.execute(
            `
                INSERT INTO categorias (nome_categoria)
                VALUES (?)
            `,
            [nome_categoria]
        );

        return resultado.insertId;
    },

    // PUT: atualizar categoria
    async atualizar(id, categoria) {
        const { nome_categoria } = categoria;

        const [resultado] = await pool.execute(
            `
                UPDATE categorias
                SET nome_categoria = ?
                WHERE id_categoria = ?
            `,
            [nome_categoria, id]
        );

        return resultado.affectedRows;
    },

    // DELETE: excluir categoria
    async excluir(id) {
        const [resultado] = await pool.execute(
            `
                DELETE FROM categorias
                WHERE id_categoria = ?
            `,
            [id]
        );

        return resultado.affectedRows;
    }

};

module.exports = CategoriaModel;
