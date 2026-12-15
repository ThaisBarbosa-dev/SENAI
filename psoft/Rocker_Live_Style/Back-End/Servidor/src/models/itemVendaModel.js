"use strict";

const { pool } = require("../config/database");

function validarId(valor, nomeCampo = "ID") {
    if (
        typeof valor !== "string" &&
        typeof valor !== "number"
    ) {
        throw new Error(`${nomeCampo} inválido.`);
    }

    const texto = String(valor).trim();

    if (!/^[1-9]\d*$/.test(texto)) {
        throw new Error(`${nomeCampo} inválido.`);
    }

    const id = Number(texto);

    if (!Number.isSafeInteger(id)) {
        throw new Error(`${nomeCampo} inválido.`);
    }

    return id;
}

function validarQuantidade(valor) {
    if (
        typeof valor === "boolean" ||
        valor === null ||
        valor === ""
    ) {
        throw new Error("Quantidade inválida.");
    }

    const quantidade = Number(valor);

    if (
        !Number.isSafeInteger(quantidade) ||
        quantidade < 1
    ) {
        throw new Error("A quantidade deve ser um número inteiro positivo.");
    }

    return quantidade;
}

function validarPreco(valor) {
    if (
        typeof valor === "boolean" ||
        valor === null ||
        valor === ""
    ) {
        throw new Error("Preço unitário inválido.");
    }

    const preco = Number(valor);

    if (
        !Number.isFinite(preco) ||
        preco <= 0
    ) {
        throw new Error("O preço unitário deve ser maior que zero.");
    }

    return preco;
}

const ItemVendaModel = {

    // Lista todos os itens de uma venda.
    async listarPorVenda(idVenda, executor = pool) {
        const id = validarId(idVenda, "ID da venda");

        const [itens] = await executor.execute(`
            SELECT
                iv.id_item,
                iv.id_venda,
                iv.id_produto,
                p.nome_produto,
                iv.quantidade,
                iv.preco_unitario,
                (iv.quantidade * iv.preco_unitario) AS subtotal_item
            FROM itens_venda AS iv
            INNER JOIN produtos AS p
                ON p.id_produto = iv.id_produto
            WHERE iv.id_venda = ?
            ORDER BY iv.id_item ASC
        `, [id]);

        return itens;
    },


    // Busca um item pelo ID.
    async buscarPorId(idItem, executor = pool) {
        const id = validarId(idItem, "ID do item");

        const [itens] = await executor.execute(`
            SELECT
                iv.id_item,
                iv.id_venda,
                iv.id_produto,
                p.nome_produto,
                iv.quantidade,
                iv.preco_unitario,
                (iv.quantidade * iv.preco_unitario) AS subtotal_item
            FROM itens_venda AS iv
            INNER JOIN produtos AS p
                ON p.id_produto = iv.id_produto
            WHERE iv.id_item = ?
            LIMIT 1
        `, [id]);

        return itens[0] || null;
    },


    // Adiciona um produto a uma venda.
    async criar(item, executor = pool) {
        if (
            !item ||
            typeof item !== "object" ||
            Array.isArray(item)
        ) {
            throw new Error("Dados do item inválidos.");
        }

        const idVenda = validarId(
            item.id_venda,
            "ID da venda"
        );

        const idProduto = validarId(
            item.id_produto,
            "ID do produto"
        );

        const quantidade = validarQuantidade(
            item.quantidade
        );

        const precoUnitario = validarPreco(
            item.preco_unitario
        );

        const [resultado] = await executor.execute(`
            INSERT INTO itens_venda (
                id_venda,
                id_produto,
                quantidade,
                preco_unitario
            )
            VALUES (?, ?, ?, ?)
        `, [
            idVenda,
            idProduto,
            quantidade,
            precoUnitario
        ]);

        return resultado.insertId;
    },


    // Atualiza a quantidade de um item.
    async atualizarQuantidade(idItem, quantidade, executor = pool) {
        const id = validarId(idItem, "ID do item");

        const novaQuantidade = validarQuantidade(quantidade);

        const [resultado] = await executor.execute(`
            UPDATE itens_venda
            SET quantidade = ?
            WHERE id_item = ?
        `, [
            novaQuantidade,
            id
        ]);

        return resultado.affectedRows;
    },


    // Remove um item de uma venda.
    async excluir(idItem, executor = pool) {
        const id = validarId(idItem, "ID do item");

        const [resultado] = await executor.execute(`
            DELETE FROM itens_venda
            WHERE id_item = ?
        `, [id]);

        return resultado.affectedRows;
    },


    // Lista todos os itens cadastrados.
    async listarTodos(executor = pool) {
        const [itens] = await executor.execute(`
            SELECT
                iv.id_item,
                iv.id_venda,
                iv.id_produto,
                p.nome_produto,
                iv.quantidade,
                iv.preco_unitario,
                (iv.quantidade * iv.preco_unitario) AS subtotal_item
            FROM itens_venda AS iv
            INNER JOIN produtos AS p
                ON p.id_produto = iv.id_produto
            ORDER BY iv.id_item DESC
        `);

        return itens;
    }

};

module.exports = ItemVendaModel;