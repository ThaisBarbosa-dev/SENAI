"use strict";

const DetalhesInstrumentosModel = require("../models/detalhesInstrumentosModel");

function validarId(valor) {
    if (
        typeof valor !== "string" ||
        !/^[1-9]\d*$/.test(valor.trim())
    ) {
        return null;
    }

    const numero = Number(valor);

    return Number.isSafeInteger(numero) ? numero : null;
}

function validarEhKit(valor) {
    if (valor === true || valor === 1 || valor === "1") {
        return 1;
    }

    if (valor === false || valor === 0 || valor === "0") {
        return 0;
    }

    return null;
}

const DetalhesInstrumentosController = {

    // GET: LISTAR TODOS OS DETALHES
    async listar(req, res, next) {
        try {
            const instrumentos = await DetalhesInstrumentosModel.listar();

            return res.status(200).json({
                mensagem: "Detalhes dos instrumentos encontrados.",
                dados: instrumentos
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // GET: BUSCAR DETALHES POR PRODUTO
    async buscarPorProduto(req, res, next) {
        try {
            const idProduto = validarId(req.params.idProduto);

            if (!idProduto) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const instrumento =
                await DetalhesInstrumentosModel.buscarPorProduto(idProduto);

            if (!instrumento) {
                return res.status(404).json({
                    mensagem: "Detalhes do instrumento não encontrados."
                });
            }

            return res.status(200).json({
                mensagem: "Detalhes encontrados.",
                dados: instrumento
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // POST: CADASTRAR DETALHES DO INSTRUMENTO
    async criar(req, res, next) {
        try {
            const idProduto = validarId(req.body?.id_produto);

            const personalizacao =
                typeof req.body?.personalizacao === "string"
                    ? req.body.personalizacao.trim()
                    : "";

            const ehKit = validarEhKit(req.body?.eh_kit);

            if (!idProduto || !personalizacao || personalizacao.length > 150 || ehKit === null) {
                return res.status(400).json({
                    mensagem: "Informe produto, personalização e tipo de kit válidos."
                });
            }

            await DetalhesInstrumentosModel.criar({
                id_produto: idProduto,
                personalizacao,
                eh_kit: ehKit
            });

            return res.status(201).json({
                mensagem: "Detalhes do instrumento cadastrados.",
                id_produto: idProduto
            });

        } catch (erro) {
            if (erro.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    mensagem: "O produto já possui detalhes de instrumento."
                });
            }

            if (
                erro.code === "ER_NO_REFERENCED_ROW_2" ||
                erro.code === "ER_NO_REFERENCED_ROW"
            ) {
                return res.status(404).json({
                    mensagem: "Produto não encontrado."
                });
            }

            return next(erro);
        }
    },


    // PUT: ATUALIZAR DETALHES DO INSTRUMENTO
    async atualizar(req, res, next) {
        try {
            const idProduto = validarId(req.params.idProduto);

            const personalizacao =
                typeof req.body?.personalizacao === "string"
                    ? req.body.personalizacao.trim()
                    : "";

            const ehKit = validarEhKit(req.body?.eh_kit);

            if (!idProduto || !personalizacao || personalizacao.length > 150 || ehKit === null) {
                return res.status(400).json({
                    mensagem: "Informe dados válidos para atualização."
                });
            }

            const instrumentoExistente =
                await DetalhesInstrumentosModel.buscarPorProduto(idProduto);

            if (!instrumentoExistente) {
                return res.status(404).json({
                    mensagem: "Detalhes do instrumento não encontrados."
                });
            }

            await DetalhesInstrumentosModel.atualizar(idProduto, {
                personalizacao,
                eh_kit: ehKit
            });

            return res.status(200).json({
                mensagem: "Detalhes do instrumento atualizados."
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // DELETE: EXCLUIR DETALHES DO INSTRUMENTO
    async excluir(req, res, next) {
        try {
            const idProduto = validarId(req.params.idProduto);

            if (!idProduto) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const quantidadeRemovida =
                await DetalhesInstrumentosModel.excluir(idProduto);

            if (!quantidadeRemovida) {
                return res.status(404).json({
                    mensagem: "Detalhes do instrumento não encontrados."
                });
            }

            return res.status(200).json({
                mensagem: "Detalhes do instrumento excluídos."
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = DetalhesInstrumentosController;