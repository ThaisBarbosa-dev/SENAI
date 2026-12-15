"use strict";

const LogisticaModel = require("../models/logisticaModel");

function validarId(id) {
    const numero = Number(id);

    return Number.isSafeInteger(numero) && numero > 0
        ? numero
        : null;
}

function validarDados(dados) {
    if (
        !dados ||
        typeof dados.tipo_entrega !== "string" ||
        !dados.tipo_entrega.trim() ||
        dados.tipo_entrega.trim().length > 50 ||
        dados.valor_frete === undefined ||
        dados.valor_frete === null ||
        dados.valor_frete === ""
    ) {
        return null;
    }

    const frete = Number(dados.valor_frete);

    if (!Number.isFinite(frete) || frete < 0) {
        return null;
    }

    return {
        tipo_entrega: dados.tipo_entrega.trim(),
        valor_frete: frete
    };
}

const LogisticaController = {

    // GET: LISTAR TODAS AS MODALIDADES
    async listar(req, res, next) {
        try {
            const modalidades = await LogisticaModel.listar();

            return res.status(200).json({
                mensagem: "Modalidades de entrega encontradas.",
                dados: modalidades
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // GET: BUSCAR MODALIDADE POR ID
    async buscarPorId(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID da modalidade inválido."
                });
            }

            const modalidade = await LogisticaModel.buscarPorId(id);

            if (!modalidade) {
                return res.status(404).json({
                    mensagem: "Modalidade de entrega não encontrada."
                });
            }

            return res.status(200).json({
                mensagem: "Modalidade encontrada.",
                dados: modalidade
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // POST: CADASTRAR MODALIDADE
    async criar(req, res, next) {
        try {
            const dados = validarDados(req.body);

            if (!dados) {
                return res.status(400).json({
                    mensagem: "Informe uma modalidade válida e um valor de frete igual ou maior que zero."
                });
            }

            const id = await LogisticaModel.criar(dados);

            return res.status(201).json({
                mensagem: "Modalidade de entrega cadastrada com sucesso.",
                id_logistica: id
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // PUT: ATUALIZAR MODALIDADE
    async atualizar(req, res, next) {
        try {
            const id = validarId(req.params.id);
            const dados = validarDados(req.body);

            if (!id || !dados) {
                return res.status(400).json({
                    mensagem: "ID ou dados da modalidade inválidos."
                });
            }

            const modalidadeExistente =
                await LogisticaModel.buscarPorId(id);

            if (!modalidadeExistente) {
                return res.status(404).json({
                    mensagem: "Modalidade de entrega não encontrada."
                });
            }

            await LogisticaModel.atualizar(id, dados);

            return res.status(200).json({
                mensagem: "Modalidade de entrega atualizada com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // DELETE: EXCLUIR MODALIDADE
    async excluir(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID da modalidade inválido."
                });
            }

            const modalidadeExistente =
                await LogisticaModel.buscarPorId(id);

            if (!modalidadeExistente) {
                return res.status(404).json({
                    mensagem: "Modalidade de entrega não encontrada."
                });
            }

            await LogisticaModel.excluir(id);

            return res.status(200).json({
                mensagem: "Modalidade de entrega excluída com sucesso."
            });

        } catch (erro) {
            if (
                erro.code === "ER_ROW_IS_REFERENCED_2" ||
                erro.code === "ER_ROW_IS_REFERENCED"
            ) {
                return res.status(409).json({
                    mensagem: "Essa modalidade está vinculada a vendas e não pode ser excluída."
                });
            }

            return next(erro);
        }
    }
};

module.exports = LogisticaController;