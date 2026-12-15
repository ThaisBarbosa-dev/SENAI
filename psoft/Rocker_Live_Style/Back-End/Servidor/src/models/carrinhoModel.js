
"use strict";

const { pool } = require("../config/database");

const CarrinhoModel = {

    // Lista os produtos do carrinho de um cliente
    async listarPorCliente(idCliente, executor = pool) {
        const [itens] = await executor.execute(`
            SELECT
                c.id_carrinho,
                c.id_cliente,
                c.id_produto,
                c.quantidade,
                c.adicionado_em,
                p.nome_produto,
                p.preco,
                p.estoque,
                cat.nome_categoria
            FROM carrinho AS c
            INNER JOIN produtos AS p
                ON p.id_produto = c.id_produto
            INNER JOIN categorias AS cat
                ON cat.id_categoria = p.id_categoria
            WHERE c.id_cliente = ?
            ORDER BY c.adicionado_em DESC, c.id_carrinho DESC
        `, [idCliente]);

        return itens;
    },


    // Busca um item específico do carrinho
    async buscarPorId(idCliente, idCarrinho, executor = pool) {
        const [itens] = await executor.execute(`
            SELECT
                c.id_carrinho,
                c.id_cliente,
                c.id_produto,
                c.quantidade,
                p.nome_produto,
                p.preco,
                p.estoque
            FROM carrinho AS c
            INNER JOIN produtos AS p
                ON p.id_produto = c.id_produto
            WHERE c.id_cliente = ?
              AND c.id_carrinho = ?
            LIMIT 1
        `, [idCliente, idCarrinho]);

        return itens[0] || null;
    },


    // Busca um produto dentro do carrinho do cliente
    async buscarPorProduto(idCliente, idProduto, executor = pool) {
        const [itens] = await executor.execute(`
            SELECT
                id_carrinho,
                id_cliente,
                id_produto,
                quantidade
            FROM carrinho
            WHERE id_cliente = ?
              AND id_produto = ?
            LIMIT 1
        `, [idCliente, idProduto]);

        return itens[0] || null;
    },


    // Busca e bloqueia o produto durante uma transação
    async buscarProdutoComBloqueio(idProduto, executor) {
        const [produtos] = await executor.execute(`
            SELECT
                id_produto,
                nome_produto,
                estoque
            FROM produtos
            WHERE id_produto = ?
            FOR UPDATE
        `, [idProduto]);

        return produtos[0] || null;
    },


    // Adiciona um produto ao carrinho
    async adicionar(idCliente, idProduto, quantidade, executor = pool) {
        const [resultado] = await executor.execute(`
            INSERT INTO carrinho (
                id_cliente,
                id_produto,
                quantidade
            )
            VALUES (?, ?, ?)
        `, [idCliente, idProduto, quantidade]);

        return resultado.insertId;
    },


    // Atualiza a quantidade de um produto
    async atualizarQuantidade(
        idCliente,
        idCarrinho,
        quantidade,
        executor = pool
    ) {
        const [resultado] = await executor.execute(`
            UPDATE carrinho
            SET quantidade = ?
            WHERE id_cliente = ?
              AND id_carrinho = ?
        `, [quantidade, idCliente, idCarrinho]);

        return resultado.affectedRows;
    },


    // Remove um produto do carrinho
    async remover(idCliente, idCarrinho, executor = pool) {
        const [resultado] = await executor.execute(`
            DELETE FROM carrinho
            WHERE id_cliente = ?
              AND id_carrinho = ?
        `, [idCliente, idCarrinho]);

        return resultado.affectedRows;
    },


    // Esvazia o carrinho de um cliente
    async limpar(idCliente, executor = pool) {
        const [resultado] = await executor.execute(`
            DELETE FROM carrinho
            WHERE id_cliente = ?
        `, [idCliente]);

        return resultado.affectedRows;
    }

};

module.exports = CarrinhoModel;
