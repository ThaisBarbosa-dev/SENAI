
"use strict";

const CategoriaModel = require("../models/categoriaModel");

const CategoriaController = {

    // GET: LISTAR TODAS AS CATEGORIAS
    async listar(req, res, next) {
        try {
            const categorias = await CategoriaModel.listar();

            return res.status(200).json({
                mensagem: "Categorias encontradas.",
                dados: categorias
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // GET: BUSCAR CATEGORIA PELO ID
    async buscarPorId(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID da categoria inválido."
                });
            }

            const categoria = await CategoriaModel.buscarPorId(id);

            if (!categoria) {
                return res.status(404).json({
                    mensagem: "Categoria não encontrada."
                });
            }

            return res.status(200).json({
                mensagem: "Categoria encontrada.",
                dados: categoria
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // POST: CADASTRAR CATEGORIA
    async criar(req, res, next) {
        try {
            const { nome_categoria } = req.body || {};

            const nome = typeof nome_categoria === "string"
                ? nome_categoria.trim()
                : "";

            if (!nome) {
                return res.status(400).json({
                    mensagem: "Informe o nome da categoria."
                });
            }

            const id = await CategoriaModel.criar({
                nome_categoria: nome
            });

            return res.status(201).json({
                mensagem: "Categoria cadastrada com sucesso.",
                id_categoria: id
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // PUT: ATUALIZAR CATEGORIA
    async atualizar(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID da categoria inválido."
                });
            }

            const { nome_categoria } = req.body || {};

            const nome = typeof nome_categoria === "string"
                ? nome_categoria.trim()
                : "";

            if (!nome) {
                return res.status(400).json({
                    mensagem: "Informe o nome da categoria."
                });
            }

            const categoriaExistente =
                await CategoriaModel.buscarPorId(id);

            if (!categoriaExistente) {
                return res.status(404).json({
                    mensagem: "Categoria não encontrada."
                });
            }

            await CategoriaModel.atualizar(id, {
                nome_categoria: nome
            });

            return res.status(200).json({
                mensagem: "Categoria atualizada com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // DELETE: EXCLUIR CATEGORIA
    async excluir(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID da categoria inválido."
                });
            }

            const resultado = await CategoriaModel.excluir(id);

            if (resultado === 0) {
                return res.status(404).json({
                    mensagem: "Categoria não encontrada."
                });
            }

            return res.status(200).json({
                mensagem: "Categoria excluída com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = CategoriaController;
