"use strict";

const { pool } = require("../config/database");

// Valida um ID positivo.
function validarId(id, nomeCampo = "ID") {
    const texto = String(id).trim();

    if (!/^[1-9]\d*$/.test(texto)) {
        throw new Error(`${nomeCampo} inválido.`);
    }

    const numero = Number(texto);

    if (!Number.isSafeInteger(numero)) {
        throw new Error(`${nomeCampo} inválido.`);
    }

    return numero;
}

// Valida um valor monetário positivo.
function validarValor(valor) {
    const numero = Number(valor);

    if (
        typeof valor === "boolean" ||
        valor === null ||
        valor === "" ||
        !Number.isFinite(numero) ||
        numero <= 0
    ) {
        throw new Error("Valor total do pagamento inválido.");
    }

    return numero;
}

// Valida textos obrigatórios.
function validarTexto(valor, nomeCampo) {
    if (
        typeof valor !== "string" ||
        !valor.trim()
    ) {
        throw new Error(`${nomeCampo} é obrigatório.`);
    }

    return valor.trim();
}

const PagamentoModel = {

    // Lista todos os pagamentos.
    async listarTodos(executor = pool) {
        const [pagamentos] = await executor.execute(`
            SELECT
                id_pagamento,
                id_venda,
                forma_pagamento,
                valor_total,
                status_pagamento,
                codigo_transacao,
                data_pagamento
            FROM pagamentos
            ORDER BY id_pagamento DESC
        `);

        return pagamentos;
    },


    // Busca um pagamento pelo ID.
    async buscarPorId(idPagamento, executor = pool) {
        const id = validarId(idPagamento, "ID do pagamento");

        const [pagamentos] = await executor.execute(`
            SELECT
                id_pagamento,
                id_venda,
                forma_pagamento,
                valor_total,
                status_pagamento,
                codigo_transacao,
                data_pagamento
            FROM pagamentos
            WHERE id_pagamento = ?
            LIMIT 1
        `, [id]);

        return pagamentos[0] || null;
    },


    // Lista os pagamentos de uma venda.
    async buscarPorVenda(idVenda, executor = pool) {
        const id = validarId(idVenda, "ID da venda");

        const [pagamentos] = await executor.execute(`
            SELECT
                id_pagamento,
                id_venda,
                forma_pagamento,
                valor_total,
                status_pagamento,
                codigo_transacao,
                data_pagamento
            FROM pagamentos
            WHERE id_venda = ?
            ORDER BY id_pagamento DESC
        `, [id]);

        return pagamentos;
    },


    // Cadastra um pagamento.
    async criar(pagamento, executor = pool) {
        if (!pagamento || typeof pagamento !== "object" || Array.isArray(pagamento)) {
            throw new Error("Dados do pagamento inválidos.");
        }

        const idVenda = validarId(
            pagamento.id_venda,
            "ID da venda"
        );

        const formaPagamento = validarTexto(
            pagamento.forma_pagamento,
            "Forma de pagamento"
        );

        const valorTotal = validarValor(
            pagamento.valor_total
        );

        const statusPagamento = pagamento.status_pagamento === undefined
            ? "PENDENTE"
            : validarTexto(
                pagamento.status_pagamento,
                "Status do pagamento"
            ).toUpperCase();

        const statusPermitidos = [
            "PENDENTE",
            "APROVADO",
            "RECUSADO",
            "CANCELADO",
            "REEMBOLSADO"
        ];

        if (!statusPermitidos.includes(statusPagamento)) {
            throw new Error("Status do pagamento inválido.");
        }

        const codigoTransacao =
            pagamento.codigo_transacao == null
                ? null
                : validarTexto(
                    pagamento.codigo_transacao,
                    "Código da transação"
                );

        const dataPagamento =
            pagamento.data_pagamento == null
                ? null
                : pagamento.data_pagamento;

        const [resultado] = await executor.execute(`
            INSERT INTO pagamentos (
                id_venda,
                forma_pagamento,
                valor_total,
                status_pagamento,
                codigo_transacao,
                data_pagamento
            )
            VALUES (?, ?, ?, ?, ?, ?)
        `, [
            idVenda,
            formaPagamento,
            valorTotal,
            statusPagamento,
            codigoTransacao,
            dataPagamento
        ]);

        return resultado.insertId;
    },


    // Atualiza o status de um pagamento.
    async atualizarStatus(idPagamento, status, executor = pool) {
        const id = validarId(
            idPagamento,
            "ID do pagamento"
        );

        const statusPagamento = validarTexto(
            status,
            "Status do pagamento"
        ).toUpperCase();

        const statusPermitidos = [
            "PENDENTE",
            "APROVADO",
            "RECUSADO",
            "CANCELADO",
            "REEMBOLSADO"
        ];

        if (!statusPermitidos.includes(statusPagamento)) {
            throw new Error("Status do pagamento inválido.");
        }

        const [resultado] = await executor.execute(`
            UPDATE pagamentos
            SET
                status_pagamento = ?,
                data_pagamento = CASE
                    WHEN ? = 'APROVADO' THEN NOW()
                    ELSE data_pagamento
                END
            WHERE id_pagamento = ?
        `, [
            statusPagamento,
            statusPagamento,
            id
        ]);

        return resultado.affectedRows;
    },


    // Atualiza o código da transação.
    async atualizarCodigoTransacao(
        idPagamento,
        codigoTransacao,
        executor = pool
    ) {
        const id = validarId(
            idPagamento,
            "ID do pagamento"
        );

        if (
            codigoTransacao !== null &&
            typeof codigoTransacao !== "string"
        ) {
            throw new Error("Código da transação inválido.");
        }

        const codigo = codigoTransacao === null
            ? null
            : codigoTransacao.trim();

        const [resultado] = await executor.execute(`
            UPDATE pagamentos
            SET codigo_transacao = ?
            WHERE id_pagamento = ?
        `, [
            codigo,
            id
        ]);

        return resultado.affectedRows;
    },


    // Exclui um pagamento.
    async excluir(idPagamento, executor = pool) {
        const id = validarId(
            idPagamento,
            "ID do pagamento"
        );

        const [resultado] = await executor.execute(`
            DELETE FROM pagamentos
            WHERE id_pagamento = ?
        `, [id]);

        return resultado.affectedRows;
    }

};

module.exports = PagamentoModel;