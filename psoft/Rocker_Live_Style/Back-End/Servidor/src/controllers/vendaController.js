"use strict";

const VendaModel = require("../models/vendaModel");

function validarId(valor) {
    const id = Number(valor);

    return Number.isSafeInteger(id) && id > 0
        ? id
        : null;
}

function obterIdCliente(req) {
    return validarId(req.cliente?.id_cliente);
}

function validarTexto(valor, limite = 30) {
    return (
        typeof valor === "string" &&
        valor.trim().length > 0 &&
        valor.trim().length <= limite
    );
}

function validarData(valor) {
    if (typeof valor !== "string" || !valor.trim()) {
        return false;
    }

    const data = new Date(valor);

    return !Number.isNaN(data.getTime());
}

const VendaController = {

    // GET: LISTAR TODAS AS VENDAS
    // IMPORTANTE: proteger a rota com middleware de administrador.
    async listar(req, res, next) {
        try {
            const vendas = await VendaModel.listarTodas();

            return res.status(200).json({
                mensagem: "Vendas encontradas.",
                dados: vendas
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // GET: BUSCAR VENDA PELO ID
    // A rota deve exigir autenticação e autorização adequada.
    async buscarPorId(req, res, next) {
        try {
            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID da venda inválido."
                });
            }

            const venda = await VendaModel.buscarPorId(id);

            if (!venda) {
                return res.status(404).json({
                    mensagem: "Venda não encontrada."
                });
            }

            return res.status(200).json({
                mensagem: "Venda encontrada.",
                dados: venda
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // GET: LISTAR VENDAS DO CLIENTE AUTENTICADO
    async listarPorCliente(req, res, next) {
        try {
            const idCliente = obterIdCliente(req);

            if (!idCliente) {
                return res.status(401).json({
                    mensagem: "Cliente não autenticado."
                });
            }

            const vendas = await VendaModel.listarPorCliente(
                idCliente
            );

            return res.status(200).json({
                mensagem: "Vendas do cliente encontradas.",
                dados: vendas
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // POST: CRIAÇÃO DE VENDA
    // A criação deve ser realizada pelo PedidoController.
    async criar(req, res) {
        return res.status(409).json({
            mensagem:
                "Utilize a finalização de pedido para criar uma venda. Os valores devem ser calculados pelo servidor."
        });
    },

    // PATCH: ATUALIZAR STATUS DA VENDA
    // Proteger a rota com middleware de administrador.
    async atualizarStatus(req, res, next) {
        try {
            const id = validarId(req.params.id);
            const { status_pedido } = req.body;

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID da venda inválido."
                });
            }

            if (!validarTexto(status_pedido, 30)) {
                return res.status(400).json({
                    mensagem: "Informe um status válido com até 30 caracteres."
                });
            }

            const venda = await VendaModel.buscarPorId(id);

            if (!venda) {
                return res.status(404).json({
                    mensagem: "Venda não encontrada."
                });
            }

            await VendaModel.atualizarStatus(
                id,
                status_pedido.trim()
            );

            return res.status(200).json({
                mensagem: "Status da venda atualizado com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // PATCH: ATUALIZAR DATA DE ENTREGA
    // Proteger a rota com middleware de administrador.
    async atualizarDataEntrega(req, res, next) {
        try {
            const id = validarId(req.params.id);
            const { data_entrega } = req.body;

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID da venda inválido."
                });
            }

            if (!validarData(data_entrega)) {
                return res.status(400).json({
                    mensagem: "Informe uma data de entrega válida."
                });
            }

            const venda = await VendaModel.buscarPorId(id);

            if (!venda) {
                return res.status(404).json({
                    mensagem: "Venda não encontrada."
                });
            }

            await VendaModel.atualizarDataEntrega(
                id,
                data_entrega
            );

            return res.status(200).json({
                mensagem: "Data de entrega atualizada com sucesso."
            });

        } catch (erro) {
            return next(erro);
        }
    },

    // DELETE: EXCLUIR VENDA
    // Não permitir exclusão pelo fluxo normal da loja.
    async excluir(req, res) {
        return res.status(409).json({
            mensagem:
                "Vendas são registros financeiros e devem ser preservadas. Utilize o cancelamento do pedido quando necessário."
        });
    }

};

module.exports = VendaController;