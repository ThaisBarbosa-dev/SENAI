"use strict";

const { pool } = require("../config/database");

const VendaModel = {

    // CRIAR VENDA
    // Utilizado pelo fluxo de finalização de pedidos.
    async criar(venda, executor = pool) {
        const {
            id_cliente,
            id_logistica,
            forma_pagamento,
            data_entrega,
            cep_entrega,
            parcelas = 1,
            subtotal = 0,
            desconto = 0,
            frete = 0,
            total = 0,
            status_pedido = "aguardando_pagamento"
        } = venda;

        const [resultado] = await executor.execute(
            `
                INSERT INTO vendas (
                    id_cliente,
                    id_logistica,
                    forma_pagamento,
                    data_entrega,
                    cep_entrega,
                    parcelas,
                    subtotal,
                    desconto,
                    frete,
                    total,
                    status_pedido
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                id_cliente,
                id_logistica,
                forma_pagamento,
                data_entrega ?? null,
                cep_entrega ?? null,
                parcelas,
                subtotal,
                desconto,
                frete,
                total,
                status_pedido
            ]
        );

        return resultado.insertId;
    },

    // BUSCAR VENDA PELO ID
    async buscarPorId(idVenda, executor = pool) {
        const [vendas] = await executor.execute(
            `
                SELECT
                    id_venda,
                    id_cliente,
                    id_logistica,
                    forma_pagamento,
                    data_venda,
                    data_entrega,
                    cep_entrega,
                    parcelas,
                    subtotal,
                    desconto,
                    frete,
                    total,
                    status_pedido
                FROM vendas
                WHERE id_venda = ?
                LIMIT 1
            `,
            [idVenda]
        );

        return vendas[0] || null;
    },

    // LISTAR VENDAS DE UM CLIENTE
    async listarPorCliente(idCliente, executor = pool) {
        const [vendas] = await executor.execute(
            `
                SELECT
                    id_venda,
                    id_cliente,
                    id_logistica,
                    forma_pagamento,
                    data_venda,
                    data_entrega,
                    cep_entrega,
                    parcelas,
                    subtotal,
                    desconto,
                    frete,
                    total,
                    status_pedido
                FROM vendas
                WHERE id_cliente = ?
                ORDER BY data_venda DESC
            `,
            [idCliente]
        );

        return vendas;
    },

    // LISTAR TODAS AS VENDAS
    async listarTodas(executor = pool) {
        const [vendas] = await executor.execute(
            `
                SELECT
                    id_venda,
                    id_cliente,
                    id_logistica,
                    forma_pagamento,
                    data_venda,
                    data_entrega,
                    cep_entrega,
                    parcelas,
                    subtotal,
                    desconto,
                    frete,
                    total,
                    status_pedido
                FROM vendas
                ORDER BY data_venda DESC
            `
        );

        return vendas;
    },

    // ATUALIZAR STATUS
    async atualizarStatus(idVenda, status, executor = pool) {
        const [resultado] = await executor.execute(
            `
                UPDATE vendas
                SET status_pedido = ?
                WHERE id_venda = ?
            `,
            [
                status,
                idVenda
            ]
        );

        return resultado.affectedRows;
    },

    // ATUALIZAR DATA DE ENTREGA
    async atualizarDataEntrega(
        idVenda,
        dataEntrega,
        executor = pool
    ) {
        const [resultado] = await executor.execute(
            `
                UPDATE vendas
                SET data_entrega = ?
                WHERE id_venda = ?
            `,
            [
                dataEntrega,
                idVenda
            ]
        );

        return resultado.affectedRows;
    },

    // EXCLUIR VENDA
    // Manter disponível no Model para manutenção controlada.
    async excluir(idVenda, executor = pool) {
        const [resultado] = await executor.execute(
            `
                DELETE FROM vendas
                WHERE id_venda = ?
            `,
            [idVenda]
        );

        return resultado.affectedRows;
    }

};

module.exports = VendaModel;