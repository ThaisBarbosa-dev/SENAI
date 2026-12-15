"use strict";

const ClienteModel = require("../models/clienteModel");

// ========================================
// FUNÇÕES AUXILIARES
// ========================================

// Validar ID
function validarId(valor) {
    const id = Number(valor);

    return Number.isInteger(id) && id > 0
        ? id
        : null;
}

// Verificar administrador
function ehAdministrador(req) {
    return req.cliente?.tipo_usuario === "admin";
}

// ========================================
// CLIENTE CONTROLLER
// ========================================

const ClienteController = {

    // ========================================
    // GET: CONSULTAR MEU PERFIL
    // ========================================

    async meuPerfil(req, res, next) {
        try {

            const idCliente = validarId(
                req.cliente?.id_cliente
            );

            if (!idCliente) {
                return res.status(401).json({
                    mensagem: "Cliente não autenticado."
                });
            }

            const cliente = await ClienteModel.buscarPorId(
                idCliente
            );

            if (!cliente) {
                return res.status(404).json({
                    mensagem: "Cliente não encontrado."
                });
            }

            return res.status(200).json({
                mensagem: "Perfil consultado com sucesso.",
                dados: cliente
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // ========================================
    // PUT: ATUALIZAR MEU PERFIL
    // ========================================

    async atualizarMeuPerfil(req, res, next) {
        try {

            const idCliente = validarId(
                req.cliente?.id_cliente
            );

            if (!idCliente) {
                return res.status(401).json({
                    mensagem: "Cliente não autenticado."
                });
            }

            const nome = typeof req.body?.nome_cliente === "string"
                ? req.body.nome_cliente.trim()
                : "";

            const telefone = typeof req.body?.telefone === "string"
                ? req.body.telefone.replace(/\D/g, "")
                : "";

            const endereco = typeof req.body?.endereco === "string"
                ? req.body.endereco.trim()
                : "";

            const cep = typeof req.body?.cep === "string"
                ? req.body.cep.replace(/\D/g, "")
                : "";

            // Validar nome
            if (nome.length < 2 || nome.length > 100) {
                return res.status(400).json({
                    mensagem: "Informe um nome entre 2 e 100 caracteres."
                });
            }

            // Validar telefone
            if (telefone && (telefone.length < 10 || telefone.length > 11)) {
                return res.status(400).json({
                    mensagem: "Informe um telefone válido."
                });
            }

            // Validar endereço
            if (!endereco || endereco.length > 255) {
                return res.status(400).json({
                    mensagem: "Informe um endereço válido."
                });
            }

            // Validar CEP
            if (cep && cep.length !== 8) {
                return res.status(400).json({
                    mensagem: "O CEP deve possuir 8 números."
                });
            }

            // Verificar se o cliente existe
            const clienteExistente = await ClienteModel.buscarPorId(
                idCliente
            );

            if (!clienteExistente) {
                return res.status(404).json({
                    mensagem: "Cliente não encontrado."
                });
            }

            const dados = {
                nome_cliente: nome,
                telefone,
                endereco,
                cep
            };

            await ClienteModel.atualizarPerfil(
                idCliente,
                dados
            );

            const clienteAtualizado = await ClienteModel.buscarPorId(
                idCliente
            );

            return res.status(200).json({
                mensagem: "Perfil atualizado com sucesso.",
                dados: clienteAtualizado
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // ========================================
    // GET: LISTAR TODOS OS CLIENTES
    // ========================================

    async listar(req, res, next) {
        try {

            if (!ehAdministrador(req)) {
                return res.status(403).json({
                    mensagem: "Acesso restrito à administração."
                });
            }

            const clientes = await ClienteModel.listarTodos();

            return res.status(200).json({
                mensagem: "Clientes encontrados.",
                quantidade: clientes.length,
                dados: clientes
            });

        } catch (erro) {
            return next(erro);
        }
    },


    // ========================================
    // GET: BUSCAR CLIENTE PELO ID
    // ========================================

    async buscarPorId(req, res, next) {
        try {

            if (!ehAdministrador(req)) {
                return res.status(403).json({
                    mensagem: "Acesso restrito à administração."
                });
            }

            const id = validarId(req.params.id);

            if (!id) {
                return res.status(400).json({
                    mensagem: "ID do cliente inválido."
                });
            }

            const cliente = await ClienteModel.buscarPorId(id);

            if (!cliente) {
                return res.status(404).json({
                    mensagem: "Cliente não encontrado."
                });
            }

            return res.status(200).json({
                mensagem: "Cliente encontrado.",
                dados: cliente
            });

        } catch (erro) {
            return next(erro);
        }
    }

};

module.exports = ClienteController;