"use strict";

const { pool } = require("../config/database");

const DetalhesRoupasModel = {

    // Lista todas as roupas com seus estilos
    async listar(executor = pool) {
        const [roupas] = await executor.execute(`
            SELECT
                dr.id_produto,
                p.nome_produto,
                dr.id_moda,
                em.descricao_moda,
                em.genero,
                dr.tamanho
            FROM detalhes_roupas AS dr
            INNER JOIN produtos AS p
                ON p.id_produto = dr.id_produto
            LEFT JOIN estilos_moda AS em
                ON em.id_moda = dr.id_moda
            ORDER BY dr.id_produto DESC
        `);

        return roupas;
    },


    // Busca os detalhes de uma roupa pelo ID do produto
    async buscarPorProduto(idProduto, executor = pool) {
        const [roupas] = await executor.execute(`
            SELECT
                dr.id_produto,
                p.nome_produto,
                dr.id_moda,
                em.descricao_moda,
                em.genero,
                dr.tamanho
            FROM detalhes_roupas AS dr
            INNER JOIN produtos AS p
                ON p.id_produto = dr.id_produto
            LEFT JOIN estilos_moda AS em
                ON em.id_moda = dr.id_moda
            WHERE dr.id_produto = ?
            LIMIT 1
        `, [idProduto]);

        return roupas[0] || null;
    },


    // Cadastra os detalhes de uma roupa
    async criar(roupa, executor = pool) {
        const {
            id_produto,
            id_moda,
            tamanho
        } = roupa;

        const [resultado] = await executor.execute(`
            INSERT INTO detalhes_roupas (
                id_produto,
                id_moda,
                tamanho
            )
            VALUES (?, ?, ?)
        `, [
            id_produto,
            id_moda || null,
            tamanho
        ]);

        return resultado.affectedRows;
    },


    // Atualiza os detalhes de uma roupa
    async atualizar(idProduto, roupa, executor = pool) {
        const {
            id_moda,
            tamanho
        } = roupa;

        const [resultado] = await executor.execute(`
            UPDATE detalhes_roupas
            SET
                id_moda = ?,
                tamanho = ?
            WHERE id_produto = ?
        `, [
            id_moda || null,
            tamanho,
            idProduto
        ]);

        return resultado.affectedRows;
    },


    // Exclui os detalhes de uma roupa
    async excluir(idProduto, executor = pool) {
        const [resultado] = await executor.execute(`
            DELETE FROM detalhes_roupas
            WHERE id_produto = ?
        `, [idProduto]);

        return resultado.affectedRows;
    }

};

module.exports = DetalhesRoupasModel;