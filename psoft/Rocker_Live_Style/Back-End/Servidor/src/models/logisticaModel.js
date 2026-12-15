"use strict";

const { pool } = require("../config/database");

const LogisticaModel = {

    // LISTAR TODAS AS MODALIDADES
    async listar(executor = pool) {
        const [modalidades] = await executor.execute(`
            SELECT
                id_logistica,
                tipo_entrega,
                valor_frete
            FROM logistica
            ORDER BY id_logistica DESC
        `);

        return modalidades;
    },

    // BUSCAR MODALIDADE POR ID
    async buscarPorId(idLogistica, executor = pool) {
        const [modalidades] = await executor.execute(
            `
                SELECT
                    id_logistica,
                    tipo_entrega,
                    valor_frete
                FROM logistica
                WHERE id_logistica = ?
                LIMIT 1
            `,
            [idLogistica]
        );

        return modalidades[0] || null;
    },

    // BUSCAR MODALIDADE PELO TIPO
    async buscarPorTipo(tipoEntrega, executor = pool) {
        const [modalidades] = await executor.execute(
            `
                SELECT
                    id_logistica,
                    tipo_entrega,
                    valor_frete
                FROM logistica
                WHERE tipo_entrega = ?
                LIMIT 1
            `,
            [tipoEntrega]
        );

        return modalidades[0] || null;
    },

    // CADASTRAR MODALIDADE
    async criar(logistica, executor = pool) {
        const {
            tipo_entrega,
            valor_frete
        } = logistica;

        const [resultado] = await executor.execute(
            `
                INSERT INTO logistica (
                    tipo_entrega,
                    valor_frete
                )
                VALUES (?, ?)
            `,
            [
                tipo_entrega,
                valor_frete
            ]
        );

        return resultado.insertId;
    },

    // ATUALIZAR MODALIDADE
    async atualizar(idLogistica, logistica, executor = pool) {
        const {
            tipo_entrega,
            valor_frete
        } = logistica;

        const [resultado] = await executor.execute(
            `
                UPDATE logistica
                SET
                    tipo_entrega = ?,
                    valor_frete = ?
                WHERE id_logistica = ?
            `,
            [
                tipo_entrega,
                valor_frete,
                idLogistica
            ]
        );

        return resultado.affectedRows;
    },

    // EXCLUIR MODALIDADE
    async excluir(idLogistica, executor = pool) {
        const [resultado] = await executor.execute(
            `
                DELETE FROM logistica
                WHERE id_logistica = ?
            `,
            [idLogistica]
        );

        return resultado.affectedRows;
    }
};

module.exports = LogisticaModel;