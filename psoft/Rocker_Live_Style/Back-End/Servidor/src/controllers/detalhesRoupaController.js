"use strict";

const { pool } = require("../config/database");

const DetalhesRoupaController = {

    // ========================================
    // GET - LISTAR TODOS OS DETALHES DAS ROUPAS
    // ========================================

    async listar(req, res, next) {
        try {

            const [resultado] = await pool.execute(
                `SELECT
                    dr.id_produto,
                    p.nome_produto,
                    dr.id_moda,
                    em.descricao_moda,
                    em.genero,
                    dr.tamanho
                FROM detalhes_roupas dr
                INNER JOIN produtos p
                    ON p.id_produto = dr.id_produto
                LEFT JOIN estilos_moda em
                    ON em.id_moda = dr.id_moda
                ORDER BY dr.id_produto DESC`
            );

            return res.status(200).json({
                mensagem: "Detalhes das roupas encontrados.",
                dados: resultado
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // ========================================
    // GET - BUSCAR DETALHES PELO PRODUTO
    // ========================================

    async buscarPorProduto(req, res, next) {
        try {

            const id = Number(req.params.idProduto);

            if (!Number.isInteger(id) || id < 1) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const [resultado] = await pool.execute(
                `SELECT
                    dr.id_produto,
                    p.nome_produto,
                    dr.id_moda,
                    em.descricao_moda,
                    em.genero,
                    dr.tamanho
                FROM detalhes_roupas dr
                INNER JOIN produtos p
                    ON p.id_produto = dr.id_produto
                LEFT JOIN estilos_moda em
                    ON em.id_moda = dr.id_moda
                WHERE dr.id_produto = ?`,
                [id]
            );

            if (!resultado.length) {
                return res.status(404).json({
                    mensagem: "Detalhes da roupa não encontrados."
                });
            }

            return res.status(200).json({
                mensagem: "Detalhes encontrados.",
                dados: resultado[0]
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // ========================================
    // POST - CADASTRAR DETALHES
    // ========================================

    async criar(req, res, next) {
        try {

            const id = Number(req.body.id_produto);

            const moda =
                req.body.id_moda == null || req.body.id_moda === ""
                    ? null
                    : Number(req.body.id_moda);

            const tamanho = String(
                req.body.tamanho || ""
            ).trim();

            if (
                !Number.isInteger(id) ||
                id < 1 ||
                (
                    moda !== null &&
                    (!Number.isInteger(moda) || moda < 1)
                ) ||
                !tamanho ||
                tamanho.length > 10
            ) {
                return res.status(400).json({
                    mensagem: "Informe produto, tamanho e estilo válidos."
                });
            }

            await pool.execute(
                `INSERT INTO detalhes_roupas
                    (id_produto, id_moda, tamanho)
                VALUES (?, ?, ?)`,
                [id, moda, tamanho]
            );

            return res.status(201).json({
                mensagem: "Detalhes da roupa cadastrados.",
                id_produto: id
            });

        } catch (erro) {

            if (erro.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    mensagem: "O produto já possui detalhes de roupa."
                });
            }

            if (erro.code === "ER_NO_REFERENCED_ROW_2") {
                return res.status(404).json({
                    mensagem: "Produto ou estilo não encontrado."
                });
            }

            return next(erro);
        }
    },

    // ========================================
    // PUT - ATUALIZAR DETALHES
    // ========================================

    async atualizar(req, res, next) {
        try {

            const id = Number(req.params.id);

            const moda =
                req.body.id_moda == null || req.body.id_moda === ""
                    ? null
                    : Number(req.body.id_moda);

            const tamanho = String(
                req.body.tamanho || ""
            ).trim();

            if (
                !Number.isInteger(id) ||
                id < 1 ||
                (
                    moda !== null &&
                    (!Number.isInteger(moda) || moda < 1)
                ) ||
                !tamanho ||
                tamanho.length > 10
            ) {
                return res.status(400).json({
                    mensagem: "Dados inválidos."
                });
            }

            const [resultado] = await pool.execute(
                `UPDATE detalhes_roupas
                SET id_moda = ?, tamanho = ?
                WHERE id_produto = ?`,
                [moda, tamanho, id]
            );

            if (!resultado.affectedRows) {

                const [existente] = await pool.execute(
                    `SELECT id_produto
                    FROM detalhes_roupas
                    WHERE id_produto = ?`,
                    [id]
                );

                if (!existente.length) {
                    return res.status(404).json({
                        mensagem: "Detalhes não encontrados."
                    });
                }
            }

            return res.status(200).json({
                mensagem: "Detalhes atualizados."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // ========================================
    // DELETE - EXCLUIR DETALHES
    // ========================================

    async excluir(req, res, next) {
        try {

            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id < 1) {
                return res.status(400).json({
                    mensagem: "ID inválido."
                });
            }

            const [resultado] = await pool.execute(
                `DELETE FROM detalhes_roupas
                WHERE id_produto = ?`,
                [id]
            );

            if (!resultado.affectedRows) {
                return res.status(404).json({
                    mensagem: "Detalhes não encontrados."
                });
            }

            return res.status(200).json({
                mensagem: "Detalhes excluídos."
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = DetalhesRoupaController;