"use strict";

const { pool } = require("../config/database");

function validarLimites(limiteGlobal, limitePorCliente) {
    const global =
        limiteGlobal === null || limiteGlobal === undefined || limiteGlobal === ""
            ? null
            : Number(limiteGlobal);

    const porCliente = Number(limitePorCliente ?? 1);

    if (
        global !== null &&
        (!Number.isSafeInteger(global) || global < 1)
    ) {
        throw new Error("O limite global deve ser um número inteiro positivo ou nulo.");
    }

    if (
        !Number.isSafeInteger(porCliente) ||
        porCliente < 1
    ) {
        throw new Error("O limite por cliente deve ser um número inteiro positivo.");
    }

    return {
        limite_global: global,
        limite_por_cliente: porCliente
    };
}

function validarDesconto(percentualDesconto, valorDesconto) {
    const percentual = Number(percentualDesconto ?? 0);
    const valor = Number(valorDesconto ?? 0);

    if (
        !Number.isFinite(percentual) ||
        !Number.isFinite(valor) ||
        percentual < 0 ||
        percentual > 100 ||
        valor < 0
    ) {
        throw new Error("Valor de desconto inválido.");
    }

    if (percentual > 0 && valor > 0) {
        throw new Error("Escolha desconto percentual ou valor fixo.");
    }

    return { percentual, valor };
}

const CupomModel = {

    // LISTAR TODOS OS CUPONS
    async listar() {
        const [cupons] = await pool.execute(`
            SELECT
                id_cupom,
                codigo,
                percentual_desconto,
                valor_desconto,
                ativo,
                inicio_em,
                fim_em,
                limite_global,
                limite_por_cliente
            FROM cupons
            ORDER BY id_cupom DESC
        `);

        return cupons;
    },

    // BUSCAR CUPOM PELO ID
    async buscarPorId(id) {
        const [cupons] = await pool.execute(
            `
                SELECT *
                FROM cupons
                WHERE id_cupom = ?
                LIMIT 1
            `,
            [id]
        );

        return cupons[0] || null;
    },

    // BUSCAR CUPOM PELO CÓDIGO
    async buscarPorCodigo(codigo) {
        if (typeof codigo !== "string" || !codigo.trim()) {
            return null;
        }

        const [cupons] = await pool.execute(
            `
                SELECT *
                FROM cupons
                WHERE codigo = ?
                LIMIT 1
            `,
            [codigo.trim().toUpperCase()]
        );

        return cupons[0] || null;
    },

    // VERIFICAR SE O CUPOM ESTÁ ATIVO E NO PRAZO
    async validar(codigo) {
        if (typeof codigo !== "string" || !codigo.trim()) {
            return null;
        }

        const [cupons] = await pool.execute(
            `
                SELECT *
                FROM cupons
                WHERE codigo = ?
                  AND ativo = 1
                  AND (
                      inicio_em IS NULL
                      OR inicio_em <= NOW()
                  )
                  AND (
                      fim_em IS NULL
                      OR fim_em >= NOW()
                  )
                LIMIT 1
            `,
            [codigo.trim().toUpperCase()]
        );

        return cupons[0] || null;
    },

    // CADASTRAR CUPOM
    async criar(cupom) {
        const {
            codigo,
            percentual_desconto,
            valor_desconto,
            ativo,
            inicio_em,
            fim_em,
            limite_global,
            limite_por_cliente
        } = cupom;

        if (typeof codigo !== "string" || !codigo.trim()) {
            throw new Error("Informe um código de cupom válido.");
        }

        const { percentual, valor } = validarDesconto(
            percentual_desconto,
            valor_desconto
        );

        const limites = validarLimites(
            limite_global,
            limite_por_cliente
        );

        const [resultado] = await pool.execute(
            `
                INSERT INTO cupons (
                    codigo,
                    percentual_desconto,
                    valor_desconto,
                    ativo,
                    inicio_em,
                    fim_em,
                    limite_global,
                    limite_por_cliente
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            `,
            [
                codigo.trim().toUpperCase(),
                percentual,
                valor,
                ativo ?? 1,
                inicio_em ?? null,
                fim_em ?? null,
                limites.limite_global,
                limites.limite_por_cliente
            ]
        );

        return resultado.insertId;
    },

    // ATUALIZAR CUPOM
    async atualizar(id, cupom) {
        const {
            codigo,
            percentual_desconto,
            valor_desconto,
            ativo,
            inicio_em,
            fim_em,
            limite_global,
            limite_por_cliente
        } = cupom;

        if (typeof codigo !== "string" || !codigo.trim()) {
            throw new Error("Informe um código de cupom válido.");
        }

        const { percentual, valor } = validarDesconto(
            percentual_desconto,
            valor_desconto
        );

        const limites = validarLimites(
            limite_global,
            limite_por_cliente
        );

        const [resultado] = await pool.execute(
            `
                UPDATE cupons
                SET
                    codigo = ?,
                    percentual_desconto = ?,
                    valor_desconto = ?,
                    ativo = ?,
                    inicio_em = ?,
                    fim_em = ?,
                    limite_global = ?,
                    limite_por_cliente = ?
                WHERE id_cupom = ?
            `,
            [
                codigo.trim().toUpperCase(),
                percentual,
                valor,
                ativo ?? 1,
                inicio_em ?? null,
                fim_em ?? null,
                limites.limite_global,
                limites.limite_por_cliente,
                id
            ]
        );

        return resultado.affectedRows;
    },

    // EXCLUIR CUPOM
    async excluir(id) {
        const [resultado] = await pool.execute(
            `
                DELETE FROM cupons
                WHERE id_cupom = ?
            `,
            [id]
        );

        return resultado.affectedRows;
    },

    // CALCULAR DESCONTO
    async calcularDesconto(codigo, subtotal) {
        const valorSubtotal = Number(subtotal);

        if (
            !Number.isFinite(valorSubtotal) ||
            valorSubtotal < 0
        ) {
            throw new Error("Subtotal inválido.");
        }

        const cupom = await this.validar(codigo);

        if (!cupom) {
            throw new Error("Cupom inválido ou expirado.");
        }

        let desconto = 0;

        if (Number(cupom.percentual_desconto) > 0) {
            desconto =
                valorSubtotal *
                (Number(cupom.percentual_desconto) / 100);
        } else {
            desconto = Number(cupom.valor_desconto);
        }

        desconto = Math.min(desconto, valorSubtotal);
        desconto = Number(desconto.toFixed(2));

        const total = Number(
            (valorSubtotal - desconto).toFixed(2)
        );

        return {
            codigo: cupom.codigo,
            subtotal: valorSubtotal,
            desconto,
            total
        };
    }
};

module.exports = CupomModel;