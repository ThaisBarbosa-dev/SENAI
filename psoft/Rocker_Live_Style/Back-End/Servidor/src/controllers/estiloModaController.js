"use strict";

const EstiloModaModel = require("../models/estiloModaModel");

const GENEROS = ["Masculino", "Feminino", "Unissex"];

function validarId(valor) {
    if (
        typeof valor !== "string" &&
        typeof valor !== "number"
    ) {
        return null;
    }

    const texto = String(valor).trim();

    if (!/^[1-9]\d*$/.test(texto)) {
        return null;
    }

    const id = Number(texto);

    return Number.isSafeInteger(id) ? id : null;
}

function validarDados(body) {
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return null;
    }

    const descricao =
        typeof body.descricao_moda === "string"
            ? body.descricao_moda.trim()
            : "";

    const genero =
        typeof body.genero === "string"
            ? body.genero.trim()
            : "";

    if (
        !descricao ||
        descricao.length > 100 ||
        !GENEROS.includes(genero)
    ) {
        return null;
    }

    return {
        descricao_moda: descricao,
        genero
    };
}

const EstiloModaController = {

    // GET: LISTAR TODOS OS ESTILOS
    async listar(req, res, next) {
        try {
            const estilos = await EstiloModaModel.listar();

            return res.status(200).json({
                mensagem: "Estilos encontrados.",
                dados: estilos
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // GET: BUSCAR ESTILO POR ID
    async buscarPorId(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID do estilo inválido."
                });
            }

            const estilo = await EstiloModaModel.buscarPorId(id);

            if (!estilo) {
                return res.status(404).json({
                    mensagem: "Estilo não encontrado."
                });
            }

            return res.status(200).json({
                mensagem: "Estilo encontrado.",
                dados: estilo
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // POST: CADASTRAR ESTILO
    async criar(req, res, next) {
        try {
            const dados = validarDados(req.body);

            if (!dados) {
                return res.status(400).json({
                    mensagem: "Informe uma descrição e um gênero válidos."
                });
            }

            const existente =
                await EstiloModaModel.buscarPorDescricao(
                    dados.descricao_moda
                );

            if (existente) {
                return res.status(409).json({
                    mensagem: "Já existe um estilo com essa descrição."
                });
            }

            const id = await EstiloModaModel.criar(dados);

            return res.status(201).json({
                mensagem: "Estilo cadastrado com sucesso.",
                dados: {
                    id_moda: id,
                    ...dados
                }
            });

        } catch (erro) {
            if (erro.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    mensagem: "Esse estilo já está cadastrado."
                });
            }

            return next(erro);
        }
    },


    // PUT: ATUALIZAR ESTILO
    async atualizar(req, res, next) {
        try {
            const id = validarId(req.params.id);
            const dados = validarDados(req.body);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID do estilo inválido."
                });
            }

            if (!dados) {
                return res.status(400).json({
                    mensagem: "Informe uma descrição e um gênero válidos."
                });
            }

            const estilo = await EstiloModaModel.buscarPorId(id);

            if (!estilo) {
                return res.status(404).json({
                    mensagem: "Estilo não encontrado."
                });
            }

            const outroEstilo =
                await EstiloModaModel.buscarPorDescricao(
                    dados.descricao_moda
                );

            if (outroEstilo && Number(outroEstilo.id_moda) !== id) {
                return res.status(409).json({
                    mensagem: "Já existe outro estilo com essa descrição."
                });
            }

            await EstiloModaModel.atualizar(id, dados);

            return res.status(200).json({
                mensagem: "Estilo atualizado com sucesso.",
                dados: {
                    id_moda: id,
                    ...dados
                }
            });

        } catch (erro) {
            if (erro.code === "ER_DUP_ENTRY") {
                return res.status(409).json({
                    mensagem: "Esse estilo já está cadastrado."
                });
            }

            return next(erro);
        }
    },


    // DELETE: EXCLUIR ESTILO
    async excluir(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID do estilo inválido."
                });
            }

            const estilo = await EstiloModaModel.buscarPorId(id);

            if (!estilo) {
                return res.status(404).json({
                    mensagem: "Estilo não encontrado."
                });
            }

            await EstiloModaModel.excluir(id);

            return res.status(200).json({
                mensagem: "Estilo excluído com sucesso."
            });

        } catch (erro) {
            if (
                erro.code === "ER_ROW_IS_REFERENCED_2" ||
                erro.code === "ER_ROW_IS_REFERENCED"
            ) {
                return res.status(409).json({
                    mensagem: "Esse estilo está vinculado a roupas e não pode ser excluído."
                });
            }

            return next(erro);
        }
    }

};

module.exports = EstiloModaController;