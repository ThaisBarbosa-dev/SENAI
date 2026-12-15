"use strict";

const PagamentoModel = require("../models/pagamentomodel");
const VendaModel = require("../models/vendaModel");

// Valida IDs positivos, sem aceitar booleanos, decimais ou notação científica.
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

    const numero = Number(texto);

    return Number.isSafeInteger(numero) ? numero : null;
}

const PagamentoController = {

    // GET: LISTAR TODOS OS PAGAMENTOS
    async listar(req, res, next) {
        try {
            if (!req.cliente) {
                return res.status(401).json({
                    mensagem: "Usuário não autenticado."
                });
            }

            if (req.cliente.tipo_usuario !== "admin") {
                return res.status(403).json({
                    mensagem: "Acesso restrito à administração."
                });
            }

            const pagamentos = await PagamentoModel.listarTodos();

            return res.status(200).json({
                mensagem: "Pagamentos encontrados.",
                dados: pagamentos
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // GET: BUSCAR PAGAMENTOS DE UMA VENDA
    async buscarPorVenda(req, res, next) {
        try {
            if (!req.cliente) {
                return res.status(401).json({
                    mensagem: "Usuário não autenticado."
                });
            }

            const idVenda = validarId(req.params.idVenda);

            if (!idVenda) {
                return res.status(400).json({
                    mensagem: "ID da venda inválido."
                });
            }

            const ehAdministrador =
                req.cliente.tipo_usuario === "admin";

            // Primeiro verifica se a venda existe.
            const venda = await VendaModel.buscarPorId(idVenda);

            if (!venda) {
                return res.status(404).json({
                    mensagem: "Venda não encontrada."
                });
            }

            // Cliente só pode consultar os próprios pagamentos.
            if (!ehAdministrador) {
                const idCliente = validarId(req.cliente.id_cliente);

                if (!idCliente) {
                    return res.status(401).json({
                        mensagem: "Dados de autenticação inválidos."
                    });
                }

                if (Number(venda.id_cliente) !== idCliente) {
                    return res.status(403).json({
                        mensagem: "Você não tem autorização para consultar esta venda."
                    });
                }
            }

            const pagamentos =
                await PagamentoModel.buscarPorVenda(idVenda);

            return res.status(200).json({
                mensagem: pagamentos.length
                    ? "Pagamentos encontrados."
                    : "Nenhum pagamento encontrado para esta venda.",
                dados: pagamentos
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // PATCH: ATUALIZAR STATUS DO PAGAMENTO
    async atualizarStatus(req, res, next) {
        try {
            const idPagamento = validarId(req.params.id);

            if (!idPagamento) {
                return res.status(400).json({
                    mensagem: "ID do pagamento inválido."
                });
            }

            const statusRecebido = req.body?.status_pagamento;

            if (typeof statusRecebido !== "string") {
                return res.status(400).json({
                    mensagem: "Informe um status de pagamento válido."
                });
            }

            const status = statusRecebido.trim().toUpperCase();

            const statusPermitidos = [
                "PENDENTE",
                "APROVADO",
                "RECUSADO",
                "CANCELADO",
                "REEMBOLSADO"
            ];

            if (!statusPermitidos.includes(status)) {
                return res.status(400).json({
                    mensagem: "Status de pagamento inválido."
                });
            }

            // Esta propriedade só pode ser definida por um middleware
            // que valide a autenticidade da notificação do provedor.
            if (req.pagamentoConfirmado !== true) {
                return res.status(403).json({
                    mensagem: "Atualização não autorizada. É necessária uma confirmação autenticada do provedor de pagamento."
                });
            }

            const pagamento =
                await PagamentoModel.buscarPorId(idPagamento);

            if (!pagamento) {
                return res.status(404).json({
                    mensagem: "Pagamento não encontrado."
                });
            }

            await PagamentoModel.atualizarStatus(
                idPagamento,
                status
            );

            return res.status(200).json({
                mensagem: "Status do pagamento atualizado com sucesso.",
                dados: {
                    id_pagamento: idPagamento,
                    status_pagamento: status
                }
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = PagamentoController;