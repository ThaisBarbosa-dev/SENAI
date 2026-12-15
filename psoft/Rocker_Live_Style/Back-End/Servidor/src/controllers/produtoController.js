
"use strict";

const ProdutoModel = require("../models/produtoModel");

const ProdutoController = {

    // GET: LISTAR TODOS OS PRODUTOS
    async listar(req, res, next) {
        try {
            const produtos = await ProdutoModel.listar();

            return res.status(200).json({
                mensagem: "Produtos encontrados.",
                dados: produtos
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // GET: BUSCAR PRODUTO PELO ID
    async buscarPorId(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const produto = await ProdutoModel.buscarPorId(id);

            if (!produto) {
                return res.status(404).json({
                    mensagem: "Produto não encontrado."
                });
            }

            return res.status(200).json({
                dados: produto
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // POST: CADASTRAR PRODUTO
    async criar(req, res, next) {
        try {
            const {
                id_categoria,
                nome_produto,
                preco,
                estoque
            } = req.body;

            if (
                id_categoria === undefined ||
                nome_produto === undefined ||
                preco === undefined ||
                estoque === undefined
            ) {
                return res.status(400).json({
                    mensagem: "Preencha todos os campos."
                });
            }

            const categoria = Number(id_categoria);
            const valor = Number(preco);
            const quantidade = Number(estoque);
            const nome = typeof nome_produto === "string"
                ? nome_produto.trim()
                : "";

            if (!Number.isInteger(categoria) || categoria <= 0) {
                return res.status(400).json({
                    mensagem: "Categoria inválida."
                });
            }

            if (!nome || nome.length > 100) {
                return res.status(400).json({
                    mensagem: "Nome do produto inválido."
                });
            }

            if (!Number.isFinite(valor) || valor < 0) {
                return res.status(400).json({
                    mensagem: "Preço inválido."
                });
            }

            if (!Number.isInteger(quantidade) || quantidade < 0) {
                return res.status(400).json({
                    mensagem: "Estoque inválido."
                });
            }

            const id = await ProdutoModel.criar({
                id_categoria: categoria,
                nome_produto: nome,
                preco: valor,
                estoque: quantidade
            });

            return res.status(201).json({
                mensagem: "Produto cadastrado com sucesso.",
                id_produto: id
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // PUT: ATUALIZAR PRODUTO
    async atualizar(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const {
                id_categoria,
                nome_produto,
                preco,
                estoque
            } = req.body;

            if (
                id_categoria === undefined ||
                nome_produto === undefined ||
                preco === undefined ||
                estoque === undefined
            ) {
                return res.status(400).json({
                    mensagem: "Informe todos os campos."
                });
            }

            const categoria = Number(id_categoria);
            const valor = Number(preco);
            const quantidade = Number(estoque);
            const nome = typeof nome_produto === "string"
                ? nome_produto.trim()
                : "";

            if (
                !Number.isInteger(categoria) ||
                categoria <= 0 ||
                !nome ||
                nome.length > 100 ||
                !Number.isFinite(valor) ||
                valor < 0 ||
                !Number.isInteger(quantidade) ||
                quantidade < 0
            ) {
                return res.status(400).json({
                    mensagem: "Dados do produto inválidos."
                });
            }

            // Verifica se o produto existe antes de atualizar.
            const produtoExistente = await ProdutoModel.buscarPorId(id);

            if (!produtoExistente) {
                return res.status(404).json({
                    mensagem: "Produto não encontrado."
                });
            }

            await ProdutoModel.atualizar(id, {
                id_categoria: categoria,
                nome_produto: nome,
                preco: valor,
                estoque: quantidade
            });

            return res.status(200).json({
                mensagem: "Produto atualizado com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // DELETE: EXCLUIR PRODUTO
    async excluir(req, res, next) {
        try {
            const id = Number(req.params.id);

            if (!Number.isInteger(id) || id <= 0) {
                return res.status(400).json({
                    mensagem: "ID do produto inválido."
                });
            }

            const resultado = await ProdutoModel.excluir(id);

            if (!resultado) {
                return res.status(404).json({
                    mensagem: "Produto não encontrado."
                });
            }

            return res.status(200).json({
                mensagem: "Produto excluído com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = ProdutoController;
