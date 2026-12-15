"use strict";

const ItemVendaModel = require("../models/itemVendaModel");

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

const ItemVendaController = {

    // GET: LISTAR ITENS DE UMA VENDA
    async listarPorVenda(req, res, next) {
        try {
            const idVenda = validarId(req.params.idVenda);

            if (!idVenda) {
                return res.status(400).json({
                    mensagem: "ID da venda inválido."
                });
            }

            const itens = await ItemVendaModel.listarPorVenda(idVenda);

            return res.status(200).json({
                mensagem: itens.length
                    ? "Itens da venda encontrados."
                    : "Nenhum item encontrado para esta venda.",
                dados: itens
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // GET: BUSCAR ITEM PELO ID
    async buscarPorId(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID do item inválido."
                });
            }

            const item = await ItemVendaModel.buscarPorId(id);

            if (!item) {
                return res.status(404).json({
                    mensagem: "Item da venda não encontrado."
                });
            }

            return res.status(200).json({
                mensagem: "Item da venda encontrado.",
                dados: item
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = ItemVendaController;